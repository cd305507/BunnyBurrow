import {
  Anchor,
  ArrowUp,
  Clover,
  DoorOpen,
  Droplets,
  Fish,
  Flag,
  Flame,
  Gift,
  Hammer,
  Hand,
  Heart,
  MessageCircle,
  Moon,
  RefreshCw,
  ShoppingBag,
  Sprout,
  Users,
  Waves,
  Zap,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot;
  onMove: (x: number, y: number, sprint: boolean) => void;
  onJump: () => void;
  onBoostChange: (active: boolean) => void;
  onInteract: () => void;
  onStartFishing: () => void;
}

function BunnyHeadIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
      <ellipse cx="11.5" cy="9" rx="3.1" ry="7.2" transform="rotate(-8 11.5 9)" fill="#ffffff" stroke="#28a85a" strokeWidth="1.8" />
      <ellipse cx="20.5" cy="9" rx="3.1" ry="7.2" transform="rotate(8 20.5 9)" fill="#ffffff" stroke="#28a85a" strokeWidth="1.8" />
      <ellipse cx="11.5" cy="9.2" rx="1.4" ry="4.2" transform="rotate(-8 11.5 9.2)" fill="#ff9ebb" />
      <ellipse cx="20.5" cy="9.2" rx="1.4" ry="4.2" transform="rotate(8 20.5 9.2)" fill="#ff9ebb" />
      <ellipse cx="16" cy="20.5" rx="8.5" ry="7.2" fill="#ffffff" stroke="#28a85a" strokeWidth="1.8" />
      <circle cx="13" cy="19.6" r="1.25" fill="#1d3526" />
      <circle cx="19" cy="19.6" r="1.25" fill="#1d3526" />
      <ellipse cx="16" cy="22.1" rx="1.45" ry="1.05" fill="#ff749b" />
    </svg>
  );
}

export function TouchControls({
  hud,
  onMove,
  onJump,
  onBoostChange,
  onInteract,
  onStartFishing,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);
  const lastVecRef = useRef({ x: 0, y: 0 });

  const maxRadius = 48;
  const deadzone = 0.11;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });

    const rawMag = Math.min(1, dist / maxRadius);
    if (rawMag <= deadzone) {
      lastVecRef.current = { x: 0, y: 0 };
      onMove(0, 0, sprintLocked);
      return;
    }
    const rescaled = (rawMag - deadzone) / (1 - deadzone);
    // Smooth, full-range response so normal thumb pushes hit full walk speed easily
    const curvedMag = Math.min(1, Math.pow(rescaled, 0.95));
    const nx = dx / (dist || 1);
    const ny = -dy / (dist || 1);
    const normX = nx * curvedMag;
    const normY = ny * curvedMag;
    lastVecRef.current = { x: normX, y: normY };
    onMove(normX, normY, sprintLocked);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    lastVecRef.current = { x: 0, y: 0 };
    onMove(0, 0, sprintLocked);
  };

  useEffect(() => {
    onMove(lastVecRef.current.x, lastVecRef.current.y, sprintLocked);
  }, [sprintLocked, onMove]);

  useEffect(() => {
    return () => onMove(0, 0, false);
  }, [onMove]);

  // Block iOS Safari left-edge swipe-back when pushing right on the movement stick
  useEffect(() => {
    const el = padRef.current;
    if (!el) return;
    const blockEdgeSwipe = (e: TouchEvent) => {
      e.preventDefault();
    };
    el.addEventListener('touchstart', blockEdgeSwipe, { passive: false });
    el.addEventListener('touchmove', blockEdgeSwipe, { passive: false });
    return () => {
      el.removeEventListener('touchstart', blockEdgeSwipe);
      el.removeEventListener('touchmove', blockEdgeSwipe);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  if (hud.activeFishing) return null;

  const isBoating = Boolean(hud.activeBoat);
  const nearby = hud.nearbyInteractable;
  const isBabyAction =
    nearby && (nearby.kind === 'baby_rescue' || nearby.kind === 'village_baby');
  const isBoatAction =
    nearby &&
    (nearby.kind === 'boat_enter' ||
      nearby.kind === 'boat_exit' ||
      nearby.kind === 'tackle_shop' ||
      nearby.kind === 'sunken_chest' ||
      nearby.kind === 'river_race' ||
      nearby.kind === 'pie_ferry' ||
      nearby.kind === 'fish_spot' ||
      nearby.kind === 'free_rod_stand');
  const isGardenAction =
    nearby && (nearby.kind === 'garden_patch' || nearby.kind === 'seed_shop');
  const isWaterAction = nearby?.kind === 'garden_patch' && nearby.actionShort === 'Water';
  const isSpecialReady =
    nearby &&
    nearby.canAct !== false &&
    (nearby.kind === 'quest' ||
      nearby.kind === 'order_board' ||
      nearby.kind === 'trial' ||
      nearby.kind === 'regrow' ||
      nearby.kind === 'brigade_post' ||
      nearby.kind === 'hop_run_booth' ||
      nearby.kind === 'hare_vester_booth' ||
      nearby.kind === 'root_loot_arch' ||
      nearby.kind === 'burrow_bedtime_table' ||
      nearby.kind === 'costume_bubble');

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between pt-2"
      style={{
        paddingLeft: 'max(24px, calc(env(safe-area-inset-left) + 16px))',
        paddingRight: 'max(18px, calc(env(safe-area-inset-right) + 12px))',
        paddingBottom: 'max(26px, calc(env(safe-area-inset-bottom) + 18px))',
      }}
    >
      {/* Left Thumb Zone: Frosted Mint & Bunny-Head Movement Stick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={padRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          aria-label="Move bunny joystick"
          className="relative flex h-32 w-32 items-center justify-center rounded-full border-2 border-white/85 bg-[#9ee5be]/35 shadow-lg"
        >
          <div className="pointer-events-none h-20 w-20 rounded-full border-2 border-white/45" />
          <div
            className="pointer-events-none absolute flex h-13 w-13 items-center justify-center rounded-full border-2 border-[#3cc770] bg-white shadow-md"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          >
            <BunnyHeadIcon />
          </div>
        </div>
        <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-small font-extrabold text-[#1d3526] shadow-sm">
          Move
        </span>
      </div>

      {/* Right Thumb Zone: Action (Violet/Amber), Sprint (Sky), & Hop (Green) */}
      <div
        className="pointer-events-auto flex items-end gap-3"
        style={{ touchAction: 'none' }}
      >
        <div className="flex flex-col items-center gap-2">
          {hud.canFishHere &&
            !isBoating &&
            nearby?.kind !== 'fish_spot' &&
            nearby?.kind !== 'free_rod_stand' && (
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onStartFishing();
                  }}
                  aria-label="Start fishing"
                  className="flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-white bg-[#0284c7] text-white shadow-xl transition-transform active:scale-95"
                >
                  <Fish className="h-6 w-6 stroke-[2.4]" />
                </button>
                <span className="rounded-full bg-white/90 px-2 py-0.5 text-tiny font-extrabold text-[#0369a1] shadow-sm">
                  Fish
                </span>
              </div>
            )}

          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setSprintLocked((s) => !s);
              }}
              aria-label="Toggle run speed"
              className={`flex h-13 w-13 items-center justify-center rounded-full border-2 shadow-lg transition-transform active:scale-95 ${
                sprintLocked
                  ? 'border-white bg-[#2da0e8] text-white'
                  : 'border-[#7ecdf2] bg-white/95 text-[#1b7fb8]'
              }`}
            >
              <Zap className="h-5 w-5" />
            </button>
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-tiny font-extrabold text-[#1d3526] shadow-sm">
              {sprintLocked ? 'Fast' : 'Run'}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          {nearby && (
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onInteract();
                }}
                aria-label={nearby.actionShort}
                className={`flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-white text-white shadow-xl transition-transform active:scale-95 ${
                  isBabyAction
                    ? 'bg-[#e64072]'
                    : isBoatAction
                      ? 'bg-[#1995ad]'
                      : isWaterAction
                        ? 'bg-[#0284c7]'
                        : isGardenAction
                          ? 'bg-[#22a055]'
                          : isSpecialReady
                            ? 'bg-[#7c4dff]'
                            : 'bg-[#ff8c24]'
                }`}
              >
                {nearby.kind === 'enter_house' || nearby.kind === 'exit_house' ? (
                  <DoorOpen className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'fish_spot' || nearby.kind === 'free_rod_stand' ? (
                  <Fish className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'boat_enter' || nearby.kind === 'boat_exit' ? (
                  <Waves className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'tackle_shop' ? (
                  <Anchor className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'burrow_dig' ? (
                  <Hammer className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'sunken_chest' ||
                  nearby.kind === 'land_chest' ||
                  nearby.kind === 'lodge_search' ||
                  nearby.kind === 'lodge_golden_carrot' ||
                  nearby.kind === 'lodge_keepsake_shelf' ? (
                  <Gift className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'river_race' || nearby.kind === 'pie_ferry' ? (
                  <Flag className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'baby_rescue' || nearby.kind === 'village_baby' ? (
                  <Heart className="h-7 w-7 fill-current stroke-[2.2]" />
                ) : isWaterAction ? (
                  <Droplets className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'garden_patch' ? (
                  <Sprout className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'seed_shop' ? (
                  <ShoppingBag className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'brigade_post' ? (
                  <Users className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'hop_run_booth' ? (
                  <Flag className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'hare_vester_booth' ? (
                  <Flag className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'root_loot_arch' ? (
                  <Clover className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'burrow_bedtime_table' ? (
                  <Moon className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'trial' ? (
                  <Flag className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'regrow' ? (
                  <RefreshCw className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'costume_bubble' ? (
                  <Gift className="h-7 w-7 stroke-[2.4]" />
                ) : nearby.kind === 'npc' ? (
                  <MessageCircle className="h-7 w-7 stroke-[2.4]" />
                ) : (
                  <Hand className="h-7 w-7 stroke-[2.4]" />
                )}
              </button>
              <span className="max-w-[132px] rounded-2xl bg-white/95 px-2.5 py-0.5 text-center text-tiny font-extrabold leading-tight text-[#1d3526] shadow break-words">
                {nearby.actionShort}
              </span>
            </div>
          )}

          <div className="flex flex-col items-center gap-1">
            {isBoating ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onBoostChange(true);
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onBoostChange(false);
                }}
                onPointerCancel={() => onBoostChange(false)}
                onPointerLeave={() => onBoostChange(false)}
                aria-label="Boat turbo boost"
                className={`flex h-[68px] w-[68px] items-center justify-center rounded-full border-[3px] border-white text-white shadow-xl transition-transform active:scale-95 ${
                  hud.activeBoat?.isBoosting
                    ? 'bg-[#ff5e1f] ring-4 ring-[#ffd04b]/60'
                    : 'bg-[#ff8c24]'
                }`}
              >
                <Flame className="h-8 w-8 stroke-[2.5]" />
              </button>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onJump();
                }}
                aria-label="Hop or jump"
                className="flex h-[68px] w-[68px] items-center justify-center rounded-full border-[3px] border-white bg-[#34c268] text-white shadow-xl active:scale-95"
              >
                <ArrowUp className="h-8 w-8 stroke-[2.75]" />
              </button>
            )}
            <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-small font-extrabold text-[#1d3526] shadow-sm">
              {isBoating ? 'Boost' : 'Hop'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
