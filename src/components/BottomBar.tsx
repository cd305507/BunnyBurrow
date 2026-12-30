import {
  Anchor,
  Apple,
  Cake,
  ChevronDown,
  ChevronUp,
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
  Sparkles,
  Sprout,
  Users,
  Waves,
  Wind,
} from 'lucide-react';
import React, { useState } from 'react';
import { HudSnapshot } from '../game/types';

interface BottomBarProps {
  hud: HudSnapshot;
  miniMapVisible?: boolean;
  onSqueak: () => void;
  onInteract: () => void;
  onStartFishing: () => void;
}

export const BottomBar = React.memo(function BottomBar({
  hud,
  miniMapVisible = false,
  onSqueak,
  onInteract,
  onStartFishing,
}: BottomBarProps) {
  const [controlsExpanded, setControlsExpanded] = useState(true);
  if (hud.activeFishing) return null;

  const nearby = hud.nearbyInteractable;
  const activeBoat = hud.activeBoat;
  const isBabyAction =
    nearby &&
    (nearby.kind === 'baby_rescue' ||
      nearby.kind === 'village_baby' ||
      nearby.kind === 'farm_animal');
  const isGardenAction =
    nearby &&
    (nearby.kind === 'garden_patch' ||
      nearby.kind === 'seed_shop' ||
      nearby.kind === 'apple_tree');
  const isWaterAction =
    (nearby?.kind === 'garden_patch' && nearby.actionShort === 'Water') ||
    nearby?.kind === 'boat_enter' ||
    nearby?.kind === 'boat_exit' ||
    nearby?.kind === 'sunken_chest' ||
    nearby?.kind === 'river_race' ||
    nearby?.kind === 'fish_spot' ||
    nearby?.kind === 'free_rod_stand';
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
      nearby.kind === 'costume_bubble' ||
      nearby.kind === 'tackle_shop' ||
      nearby.kind === 'pie_ferry' ||
      nearby.kind === 'land_chest' ||
      nearby.kind === 'lodge_search' ||
      nearby.kind === 'lodge_golden_carrot' ||
      nearby.kind === 'lodge_keepsake_shelf' ||
      nearby.kind === 'windmill' ||
      nearby.kind === 'celebration_cake' ||
      nearby.kind === 'village_project');

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2.5 px-3 transition-[padding] duration-200 sm:px-4 ${
        miniMapVisible ? 'md:pl-[196px] xl:pl-4' : ''
      }`}
      style={{ paddingBottom: 'max(16px, calc(env(safe-area-inset-bottom) + 10px))' }}
    >
      {/* Active Boat Speed & Boost Gauge (desktop bottom-center, zero overlap with top HUD) */}
      {activeBoat && (
        <div className="pointer-events-none flex flex-col items-center gap-1.5">
          {activeBoat.bigAirTimer > 0 && (
            <div className="animate-bounce rounded-full border-2 border-[#fff0a6] bg-gradient-to-r from-[#ff7b1c] to-[#ffb72b] px-4 py-1 text-sm font-extrabold text-white shadow-xl">
              Big Air! +{activeBoat.bigAirXp} XP
            </div>
          )}
          <div className="flex items-center gap-3 rounded-full border-2 border-[#67d5f0] bg-[#0e394f]/95 px-4 py-1.5 text-white shadow-xl">
            <div className="flex items-center gap-1.5">
              <Anchor className="h-3.5 w-3.5 text-[#7be7ff]" />
              <span className="text-xs font-extrabold">{activeBoat.boatName}</span>
              {activeBoat.passengerCount > 0 && (
                <span className="rounded-full bg-[#ec4880] px-1.5 py-0.5 text-tiny font-extrabold">
                  +{activeBoat.passengerCount} Baby
                </span>
              )}
            </div>
            <span className="tabular-nums text-xs font-extrabold text-[#ffe478]">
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
              <span className="rounded-full bg-[#38bdf8]/25 px-2 py-0.5 text-tiny font-extrabold text-[#b8f1ff]">
                Rapids!
              </span>
            )}
          </div>
        </div>
      )}

      {/* Bold, Easy-to-Spot Tactile Action Button on Desktop & Tablet */}
      {nearby && (
        <button
          type="button"
          onClick={onInteract}
          className={`pointer-events-auto animate-toast-in flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 overflow-hidden rounded-full border-[3px] border-white py-2 pl-2.5 pr-5 shadow-[0_12px_32px_rgba(0,0,0,0.34)] ring-4 ring-black/15 transition-transform hover:scale-[1.04] active:scale-95 md:gap-4 md:border-4 md:py-3.5 md:pl-3.5 md:pr-8 md:ring-[6px] md:ring-white/35 ${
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
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white tabular-nums text-sm font-extrabold shadow-inner md:h-14 md:w-14 ${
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
              <DoorOpen className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'baby_rescue' ||
              nearby.kind === 'village_baby' ||
              nearby.kind === 'farm_animal' ? (
              <Heart className="h-5 w-5 fill-current md:h-7 md:w-7" />
            ) : nearby.kind === 'fish_spot' || nearby.kind === 'free_rod_stand' ? (
              <Fish className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'boat_enter' || nearby.kind === 'boat_exit' ? (
              <Anchor className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'tackle_shop' ? (
              <ShoppingBag className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'sunken_chest' ||
              nearby.kind === 'land_chest' ||
              nearby.kind === 'lodge_search' ||
              nearby.kind === 'lodge_golden_carrot' ||
              nearby.kind === 'lodge_keepsake_shelf' ? (
              <Gift className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'apple_tree' ? (
              <Apple className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'windmill' ? (
              <Wind className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'celebration_cake' ? (
              <Cake className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'village_project' ? (
              <Hammer className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'river_race' ? (
              <Flag className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'pie_ferry' ? (
              <Waves className="h-5 w-5 md:h-7 md:w-7" />
            ) : isWaterAction ? (
              <Droplets className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'garden_patch' ? (
              <Sprout className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'seed_shop' ? (
              <ShoppingBag className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'brigade_post' ? (
              <Users className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'hop_run_booth' ? (
              <Flag className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'hare_vester_booth' ? (
              <Flag className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'root_loot_arch' ? (
              <Clover className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'burrow_bedtime_table' ? (
              <Moon className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'trial' ? (
              <Flag className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'regrow' ? (
              <RefreshCw className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'costume_bubble' ? (
              <Gift className="h-5 w-5 md:h-7 md:w-7" />
            ) : nearby.kind === 'npc' ? (
              <MessageCircle className="h-5 w-5 md:h-7 md:w-7" />
            ) : (
              <Hand className="h-5 w-5 md:h-7 md:w-7" />
            )}
          </span>
          <div className="min-w-0 text-left leading-tight">
            <p className="text-sm font-extrabold tracking-tight break-words md:text-xl">
              {nearby.actionShort}
            </p>
            <p className="mt-0.5 text-small font-bold text-white/95 md:mt-1 md:text-sm">
              Click or Press{' '}
              <span className="rounded-md bg-white/25 px-2 py-0.5 tabular-nums font-extrabold text-white shadow-sm">
                Enter
              </span>{' '}
              /{' '}
              <span className="rounded-md bg-white/25 px-2 py-0.5 tabular-nums font-extrabold text-white shadow-sm">
                E
              </span>
            </p>
          </div>
        </button>
      )}

      {/* Always-available Quick Fish prompt whenever standing near any accessible shore */}
      {hud.canFishHere &&
        !activeBoat &&
        nearby?.kind !== 'fish_spot' &&
        nearby?.kind !== 'free_rod_stand' && (
          <button
            type="button"
            onClick={onStartFishing}
            className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-[#7dd3fc] bg-[#0284c7] px-4 py-1.5 text-xs font-extrabold text-white shadow-xl transition-transform hover:scale-[1.03] hover:bg-[#0369a1] active:scale-95"
          >
            <Fish className="h-4 w-4 text-[#bae6fd]" />
            <span>
              {hud.fishing.hasRod
                ? `Fish ${hud.nearWaterLabel ?? 'Water'}`
                : `Fish ${hud.nearWaterLabel ?? 'Water'} (Get Free Rod)`}
            </span>
            <span className="rounded bg-black/20 px-1.5 py-0.5 tabular-nums text-small">G</span>
          </button>
        )}

      {/* Collapsible Bright Controls Dock (Never Overlaps MiniMap!) */}
      <div className="pointer-events-auto flex max-w-full flex-col items-center">
        <button
          type="button"
          onClick={() => setControlsExpanded((prev) => !prev)}
          className="mb-1 flex items-center gap-1 rounded-full border-2 border-[#a4dfba] bg-white/95 px-3 py-1 text-small font-bold text-[#1d3526] shadow-sm transition-colors hover:bg-[#e5f8ec]"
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
          <div className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border-2 border-[#a4dfba] bg-white/95 px-3 py-1.5 text-small font-semibold text-[#1d3526] shadow-lg xl:gap-x-3 xl:px-4 xl:py-2 xl:text-xs">
            {activeBoat ? (
              <>
                <span>
                  <strong className="tabular-nums text-[#0284c7]">WASD / Arrows</strong> Steer Boat
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#d97214]">Shift</strong> Boost
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#7c4dff]">E</strong> Hop Out
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#1b7fb8]">Drag</strong> Look
                </span>
              </>
            ) : (
              <>
                <span>
                  <strong className="tabular-nums text-[#1b7fb8]">WASD / Arrows</strong> Move
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#1b7fb8]">Drag</strong> Look
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#1b7fb8]">Shift</strong> Sprint
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#d97214]">Shift+Z</strong> Zoom
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#1b7fb8]">Space</strong> Hop
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#7c4dff]">Enter / E</strong> Act
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <span>
                  <strong className="tabular-nums text-[#0284c7]">G</strong> Fish
                </span>
                <span className="text-[#9cc7ad]" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onSqueak}
                  className="flex items-center gap-1 rounded-full border border-[#f5a7c0] bg-[#fff0f5] px-2 py-0.5 font-bold text-[#d4356a] transition-colors hover:bg-[#ffe1eb]"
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
});
