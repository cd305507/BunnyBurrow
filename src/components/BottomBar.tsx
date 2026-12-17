import {
  Anchor,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Droplets,
  Flag,
  Flame,
  Gift,
  Hand,
  Heart,
  MessageCircle,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Sprout,
  Users,
  Waves,
} from 'lucide-react';
import { useState } from 'react';
import { HudSnapshot } from '../game/types';

interface BottomBarProps {
  hud: HudSnapshot;
  onSqueak: () => void;
  onInteract: () => void;
}

export function BottomBar({ hud, onSqueak, onInteract }: BottomBarProps) {
  const [controlsExpanded, setControlsExpanded] = useState(true);
  const nearby = hud.nearbyInteractable;
  const activeBoat = hud.activeBoat;
  const isBabyAction =
    nearby && (nearby.kind === 'baby_rescue' || nearby.kind === 'village_baby');
  const isGardenAction =
    nearby && (nearby.kind === 'garden_patch' || nearby.kind === 'seed_shop');
  const isWaterAction =
    (nearby?.kind === 'garden_patch' && nearby.actionShort === 'Water') ||
    nearby?.kind === 'boat_enter' ||
    nearby?.kind === 'boat_exit' ||
    nearby?.kind === 'sunken_chest' ||
    nearby?.kind === 'river_race';
  const isSpecialReady =
    nearby &&
    nearby.canAct !== false &&
    (nearby.kind === 'quest' ||
      nearby.kind === 'order_board' ||
      nearby.kind === 'trial' ||
      nearby.kind === 'regrow' ||
      nearby.kind === 'brigade_post' ||
      nearby.kind === 'costume_bubble' ||
      nearby.kind === 'tackle_shop' ||
      nearby.kind === 'pie_ferry');

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2.5 px-3 sm:px-4">
      {/* Active Boat Speed & Boost Gauge (desktop bottom-center, zero overlap with top HUD) */}
      {activeBoat && (
        <div className="pointer-events-none flex flex-col items-center gap-1.5">
          {activeBoat.bigAirTimer > 0 && (
            <div className="animate-bounce rounded-full border-2 border-[#fff0a6] bg-gradient-to-r from-[#ff7b1c] to-[#ffb72b] px-4 py-1 font-display text-sm font-extrabold text-white shadow-xl">
              Big Air! +{activeBoat.bigAirXp} XP
            </div>
          )}
          <div className="flex items-center gap-3 rounded-full border-2 border-[#67d5f0] bg-[#0e394f]/90 px-4 py-1.5 text-white shadow-xl backdrop-blur-sm">
            <div className="flex items-center gap-1.5">
              <Anchor className="h-3.5 w-3.5 text-[#7be7ff]" />
              <span className="text-xs font-extrabold">{activeBoat.boatName}</span>
              {activeBoat.passengerCount > 0 && (
                <span className="rounded-full bg-[#ec4880] px-1.5 py-0.5 text-[10px] font-extrabold">
                  +{activeBoat.passengerCount} Baby
                </span>
              )}
            </div>
            <span className="font-mono text-xs font-extrabold text-[#ffe478] tabular-nums">
              {Math.round(activeBoat.speedKmh)} km/h
            </span>
            <div className="flex items-center gap-1.5">
              <Flame
                className={`h-3.5 w-3.5 ${
                  activeBoat.isBoosting ? 'text-[#ff8c24]' : 'text-[#7be7ff]/80'
                }`}
              />
              <div className="h-2 w-20 overflow-hidden rounded-full bg-white/20">
                <div
                  className={`h-full rounded-full transition-all duration-75 ${
                    activeBoat.isBoosting
                      ? 'bg-gradient-to-r from-[#ff7b1c] to-[#ffe154]'
                      : 'bg-gradient-to-r from-[#38bdf8] to-[#7be7ff]'
                  }`}
                  style={{ width: `${Math.round(activeBoat.boostCharge * 100)}%` }}
                />
              </div>
            </div>
            {activeBoat.inRapids && (
              <span className="rounded-full bg-[#38bdf8]/25 px-2 py-0.5 text-[10px] font-extrabold text-[#b8f1ff]">
                Rapids!
              </span>
            )}
          </div>
        </div>
      )}

      {/* Bold Tactile Action Button */}
      {nearby && (
        <button
          type="button"
          onClick={onInteract}
          className={`pointer-events-auto animate-toast-in flex w-fit max-w-[calc(100vw-1.5rem)] items-center gap-3 overflow-hidden rounded-full border-[3px] border-white py-1.5 pl-2 pr-4 shadow-xl transition-transform hover:scale-[1.03] active:scale-95 sm:pr-5 ${
            isBabyAction
              ? 'bg-[#e64072] text-white'
              : isWaterAction
                ? 'bg-[#0284c7] text-white'
                : isGardenAction
                  ? 'bg-[#22a055] text-white'
                  : isSpecialReady
                    ? 'bg-[#7c4dff] text-white'
                    : 'bg-[#ff8c24] text-white'
          }`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white font-mono text-sm font-extrabold shadow-inner ${
              isBabyAction
                ? 'text-[#d42a5f]'
                : isWaterAction
                  ? 'text-[#0284c7]'
                  : isGardenAction
                    ? 'text-[#1b8546]'
                    : isSpecialReady
                      ? 'text-[#5b2be0]'
                      : 'text-[#c96206]'
            }`}
          >
            {nearby.kind === 'enter_house' || nearby.kind === 'exit_house' ? (
              <DoorOpen className="h-4 w-4" />
            ) : nearby.kind === 'baby_rescue' || nearby.kind === 'village_baby' ? (
              <Heart className="h-4 w-4 fill-current" />
            ) : nearby.kind === 'boat_enter' || nearby.kind === 'boat_exit' ? (
              <Anchor className="h-4 w-4" />
            ) : nearby.kind === 'tackle_shop' ? (
              <ShoppingBag className="h-4 w-4" />
            ) : nearby.kind === 'sunken_chest' ? (
              <Gift className="h-4 w-4" />
            ) : nearby.kind === 'river_race' ? (
              <Flag className="h-4 w-4" />
            ) : nearby.kind === 'pie_ferry' ? (
              <Waves className="h-4 w-4" />
            ) : isWaterAction ? (
              <Droplets className="h-4 w-4" />
            ) : nearby.kind === 'garden_patch' ? (
              <Sprout className="h-4 w-4" />
            ) : nearby.kind === 'seed_shop' ? (
              <ShoppingBag className="h-4 w-4" />
            ) : nearby.kind === 'brigade_post' ? (
              <Users className="h-4 w-4" />
            ) : nearby.kind === 'trial' ? (
              <Flag className="h-4 w-4" />
            ) : nearby.kind === 'regrow' ? (
              <RefreshCw className="h-4 w-4" />
            ) : nearby.kind === 'costume_bubble' ? (
              <Gift className="h-4 w-4" />
            ) : nearby.kind === 'npc' ? (
              <MessageCircle className="h-4 w-4" />
            ) : (
              <Hand className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0 text-left leading-tight">
            <p className="text-xs font-extrabold tracking-tight break-words">
              {nearby.actionShort}
            </p>
            <p className="text-[10px] font-bold text-white/90">
              Click or Press Enter / E
            </p>
          </div>
        </button>
      )}

      {/* Collapsible Bright Controls Dock */}
      <div className="pointer-events-auto flex flex-col items-center">
        <button
          type="button"
          onClick={() => setControlsExpanded((prev) => !prev)}
          className="mb-1 flex items-center gap-1 rounded-full border-2 border-[#a4dfba] bg-white/95 px-3 py-1 text-[11px] font-bold text-[#1d3526] shadow-sm transition-colors hover:bg-[#e5f8ec]"
        >
          {controlsExpanded ? (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-[#28a85a]" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-[#28a85a]" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {controlsExpanded && (
          <div className="flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-2xl border-2 border-[#a4dfba] bg-white/95 px-4 py-2 text-xs font-semibold text-[#1d3526] shadow-lg">
            {activeBoat ? (
              <>
                <span>
                  <strong className="font-mono text-[#0284c7]">WASD / Arrows</strong> Steer Boat
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#d97214]">Shift</strong> Super Boost
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#7c4dff]">E</strong> Hop Out
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#1b7fb8]">Drag</strong> Camera
                </span>
              </>
            ) : (
              <>
                <span>
                  <strong className="font-mono text-[#1b7fb8]">WASD / Arrows</strong> Move
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#1b7fb8]">Drag</strong> Look
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#1b7fb8]">Shift</strong> Sprint
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#d97214]">Shift+Z</strong> Super Fast
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#1b7fb8]">Space</strong> Hop
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-[#7c4dff]">Click / Enter / E</strong> Interact
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onSqueak}
                  className="flex items-center gap-1 rounded-full border border-[#f5a7c0] bg-[#fff0f5] px-2.5 py-0.5 font-bold text-[#d4356a] transition-colors hover:bg-[#ffe1eb]"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>F Squeak</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
