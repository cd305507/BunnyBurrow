import {
  Check,
  Grid,
  Lock,
  Paintbrush,
  Palette,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BASE_DECOR_ITEMS,
  DECOR_ITEMS_BY_ID,
  DECOR_SETS,
  DECOR_SLOT_LABELS,
  DECOR_SPOTS_BY_ROOM,
  ROOM_FLOORINGS,
  ROOM_WALLPAPERS,
  getItemsForSpot,
} from '../game/burrowDecor';
import { BURROW_ROOMS } from '../game/burrowMansion';
import { HudSnapshot } from '../game/types';
import { ViewportLayout } from '../hooks/useViewportLayout';
import { DecorItemIcon } from './DecorItemIcon';

interface BurrowDecorBarProps {
  hud: HudSnapshot;
  viewport: ViewportLayout;
  onSetDecorMode: (active: boolean) => void;
  onSelectSpot: (spotId: string | null) => void;
  onPreviewItem: (itemId: string | null) => void;
  onPlaceItem: (spotId: string, itemId: string) => boolean;
  onRemoveItem: (spotId: string) => void;
  onSetWallpaper: (roomId: NonNullable<HudSnapshot['activeBurrowRoom']>, wallpaperId: string) => void;
  onSetFlooring: (roomId: NonNullable<HudSnapshot['activeBurrowRoom']>, flooringId: string) => void;
  onOpenCollection: () => void;
}

type DecorTab = 'spots' | 'wall' | 'floor';

export function BurrowDecorBar({
  hud,
  viewport,
  onSetDecorMode,
  onSelectSpot,
  onPreviewItem,
  onPlaceItem,
  onRemoveItem,
  onSetWallpaper,
  onSetFlooring,
  onOpenCollection,
}: BurrowDecorBarProps) {
  const [tab, setTab] = useState<DecorTab>('spots');
  const roomId = hud.activeBurrowRoom;

  const spots = useMemo(
    () => (roomId ? DECOR_SPOTS_BY_ROOM[roomId] ?? [] : []),
    [roomId],
  );

  // When entering decor mode in a room with no spot chosen yet, leave null so player can tap any glowing 3D spot OR pick from the strip.
  const activeSpot = useMemo(
    () => spots.find((s) => s.id === hud.selectedDecorSpotId) ?? null,
    [spots, hud.selectedDecorSpotId],
  );

  // Jump back to Spots tab only when selectedDecorSpotId actually changes (e.g. tapping a glowing 3D spot).
  const prevSpotIdRef = useRef<string | null>(hud.selectedDecorSpotId);
  useEffect(() => {
    if (hud.selectedDecorSpotId && hud.selectedDecorSpotId !== prevSpotIdRef.current) {
      setTab('spots');
    }
    prevSpotIdRef.current = hud.selectedDecorSpotId;
  }, [hud.selectedDecorSpotId]);

  if (!roomId) return null;

  const roomMeta = BURROW_ROOMS[roomId];
  const ownedSet = new Set(hud.decor.ownedItemIds);
  const ownedBaseCount = BASE_DECOR_ITEMS.filter((i) => ownedSet.has(i.id)).length;
  const activeWallpaper = hud.decor.roomWallpapers[roomId] ?? 'warm_plaster';
  const activeFlooring = hud.decor.roomFloorings[roomId] ?? 'warm_oak';
  const roomPlacements = hud.decor.placements[roomId] ?? {};

  // ---- Compact idle launcher buttons inside the mansion ----
  if (!hud.decorMode) {
    const posClass = viewport.isCompactLandscape
      ? 'top-[96px] left-3'
      : viewport.isDesktop
        ? 'bottom-5 left-5'
        : 'top-[108px] left-3';
    return (
      <div className={`pointer-events-none fixed ${posClass} z-25 flex items-center gap-1.5`}>
        <button
          type="button"
          onClick={() => {
            setTab('spots');
            onSetDecorMode(true);
          }}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#7ad39c] bg-[#fffdf7] px-3 py-1.5 text-xs font-extrabold text-[#1d4b2f] shadow-[0_3px_0_#4c9e6c] transition hover:bg-[#effcf3] active:translate-y-0.5 sm:px-3.5 sm:py-2 sm:text-[13px]"
        >
          <Paintbrush className="h-3.5 w-3.5 text-[#239c50] sm:h-4 sm:w-4" />
          <span>Decorate</span>
        </button>
        <button
          type="button"
          onClick={onOpenCollection}
          aria-label="Open Decor Collection"
          className="pointer-events-auto inline-flex items-center gap-1 rounded-2xl border-2 border-[#e3c894] bg-[#fffdf7] px-2.5 py-1.5 text-[11px] font-extrabold text-[#704b12] shadow-[0_3px_0_#c29f61] transition hover:bg-[#fff7e3] active:translate-y-0.5 sm:px-3 sm:py-2 sm:text-xs"
        >
          <Grid className="h-3.5 w-3.5 text-[#c77e14]" />
          <span>{ownedBaseCount}/48</span>
        </button>
      </div>
    );
  }

  // ---- Active Decorate Mode: 3 distinct layouts keeping the 3D room unobstructed ----
  const placedItemId = activeSpot ? roomPlacements[activeSpot.id] : undefined;
  const previewItemId = hud.previewDecorItemId;
  const selectedItemId = previewItemId ?? placedItemId ?? null;
  const matchingItems = activeSpot
    ? [...getItemsForSpot(activeSpot.slot)].sort((a, b) => {
        const aOwned = ownedSet.has(a.id) ? 0 : 1;
        const bOwned = ownedSet.has(b.id) ? 0 : 1;
        if (aOwned !== bOwned) return aOwned - bOwned;
        return a.name.localeCompare(b.name);
      })
    : [];

  const canCommitPreview = Boolean(
    activeSpot && previewItemId && ownedSet.has(previewItemId) && previewItemId !== placedItemId,
  );
  const previewMeta = previewItemId ? DECOR_ITEMS_BY_ID.get(previewItemId) : undefined;
  const placedMeta = placedItemId ? DECOR_ITEMS_BY_ID.get(placedItemId) : undefined;

  const isLandscape = viewport.isCompactLandscape;
  const isPortrait = viewport.isPhonePortrait;

  // Room label + quick actions strip (safely below TopHud on mobile; docked above bottom panel on desktop)
  const topChipPos = isLandscape
    ? 'top-[94px] left-3 right-3'
    : 'top-[106px] left-3 right-3';

  const headerChipRow = (
    <div className="pointer-events-none flex w-full items-center justify-between gap-2">
      <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#7ad39c] bg-[#fffdf7] px-2.5 py-1 text-[11px] font-extrabold text-[#1d3526] shadow-md sm:px-3 sm:py-1.5 sm:text-xs">
        <Sparkles className="h-3.5 w-3.5 text-[#239c50]" />
        <span>{roomMeta.name}</span>
        {!isLandscape && (
          <span className="hidden text-[#5a7c66] sm:inline">
            · {activeSpot ? activeSpot.label : 'Tap a glowing spot'}
          </span>
        )}
      </div>
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenCollection}
          className="inline-flex items-center gap-1 rounded-2xl border-2 border-[#e3c894] bg-[#fffdf7] px-2.5 py-1 text-[11px] font-extrabold text-[#704b12] shadow-md hover:bg-[#fff7e3] sm:px-3 sm:py-1.5 sm:text-xs"
        >
          <Grid className="h-3.5 w-3.5 text-[#c77e14]" />
          <span>{ownedBaseCount}/48</span>
        </button>
        <button
          type="button"
          onClick={() => onSetDecorMode(false)}
          className="inline-flex items-center gap-1 rounded-2xl border-2 border-[#25964d] bg-[#2eb85c] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md hover:bg-[#25a450] sm:px-3.5 sm:py-1.5 sm:text-xs"
        >
          <Check className="h-3.5 w-3.5" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top lightweight badge + Done / Collection */}
      {!viewport.isDesktop && (
        <div className={`pointer-events-none fixed ${topChipPos} z-30`}>{headerChipRow}</div>
      )}

      {/* Bottom Dock — distinctly shaped for Portrait, Landscape, and Desktop */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 ${
          isLandscape ? 'px-2 pb-1.5' : isPortrait ? 'px-2 pb-2' : 'px-4 pb-4'
        }`}
        style={
          isLandscape || isPortrait
            ? { paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }
            : undefined
        }
      >
        {viewport.isDesktop && (
          <div className="w-full max-w-[780px]">{headerChipRow}</div>
        )}
        <div
          className={`pointer-events-auto w-full border-[2.5px] border-[#8fd6a8] bg-[#fffdf7] text-[#1d3526] shadow-2xl ${
            isLandscape
              ? 'max-w-[820px] rounded-2xl px-2.5 py-1.5'
              : isPortrait
                ? 'max-h-[34vh] rounded-[22px] px-2.5 py-2'
                : 'max-w-[780px] rounded-[26px] px-4 py-3'
          }`}
        >
          {/* Compact header row: tabs + commit/remove controls */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'spots', label: 'Spots' },
                  { id: 'wall', label: 'Wall' },
                  { id: 'floor', label: 'Floor' },
                ] as Array<{ id: DecorTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1 rounded-xl font-extrabold transition ${
                    isLandscape ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11px] sm:text-xs'
                  } ${
                    tab === t.id
                      ? 'bg-[#2eb85c] text-white shadow-sm'
                      : 'border border-[#d5eadc] bg-[#f4fbf6] text-[#355c44] hover:bg-[#e7f7ed]'
                  }`}
                >
                  {t.id === 'spots' && <Paintbrush className="h-3 w-3" />}
                  {t.id !== 'spots' && <Palette className="h-3 w-3" />}
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'spots' && activeSpot && (
              <div className="flex items-center gap-1">
                {canCommitPreview && previewItemId && (
                  <button
                    type="button"
                    onClick={() => onPlaceItem(activeSpot.id, previewItemId)}
                    className={`inline-flex items-center gap-1 rounded-xl bg-[#2eb85c] font-extrabold text-white shadow-[0_2px_0_#1e8a42] hover:bg-[#25a450] ${
                      isLandscape ? 'px-2.5 py-0.5 text-[10.5px]' : 'px-3 py-1 text-[11px] sm:text-xs'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                    Place {previewMeta ? previewMeta.name.split(' ')[0] : ''}
                  </button>
                )}
                {previewItemId && (
                  <button
                    type="button"
                    onClick={() => onPreviewItem(null)}
                    aria-label="Cancel preview"
                    className="inline-flex items-center rounded-xl border border-[#d6e4da] bg-white px-2 py-1 text-[10.5px] font-bold text-[#526e5c] hover:bg-[#f2f7f3]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
                {placedItemId && (
                  <button
                    type="button"
                    onClick={() => onRemoveItem(activeSpot.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border border-[#f0c7be] bg-[#fff4f2] font-extrabold text-[#b53d28] hover:bg-[#ffe8e3] ${
                      isLandscape ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11px]'
                    }`}
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Tab content */}
          {tab === 'spots' && (
            <div className={isLandscape ? 'mt-1.5 flex items-center gap-2' : 'mt-2 space-y-2'}>
              {/* Spot selector strip */}
              <div
                className={`flex gap-1.5 overflow-x-auto pb-0.5 ${
                  isLandscape ? 'max-w-[34%] shrink-0' : ''
                }`}
              >
                {spots.map((spot) => {
                  const isActive = activeSpot?.id === spot.id;
                  const hasPlaced = Boolean(roomPlacements[spot.id]);
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => onSelectSpot(spot.id)}
                      className={`shrink-0 rounded-xl border font-extrabold transition ${
                        isLandscape
                          ? 'px-2 py-1 text-[10px]'
                          : 'px-2.5 py-1 text-[11px]'
                      } ${
                        isActive
                          ? 'border-[#25964d] bg-[#2eb85c] text-white'
                          : hasPlaced
                            ? 'border-[#9adcb1] bg-[#eefcf2] text-[#1c5c34]'
                            : 'border-[#ddebe2] bg-white text-[#4b6957] hover:bg-[#f2fbf5]'
                      }`}
                    >
                      {spot.label}
                    </button>
                  );
                })}
              </div>

              {/* Matching item swipe picker */}
              {activeSpot ? (
                <div className="flex min-w-0 flex-1 items-stretch gap-1.5 overflow-x-auto pb-0.5">
                  {matchingItems.map((item) => {
                    const owned = ownedSet.has(item.id);
                    const isPlaced = placedItemId === item.id;
                    const isPreviewing = previewItemId === item.id;
                    const setMeta = DECOR_SETS[item.setId];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (!owned) return;
                          if (isPreviewing && !isPlaced) {
                            onPlaceItem(activeSpot.id, item.id);
                          } else {
                            onPreviewItem(item.id);
                          }
                        }}
                        disabled={!owned}
                        title={owned ? `${item.name} — tap to preview, tap again to place` : item.hint}
                        className={`flex shrink-0 items-center gap-1.5 overflow-hidden rounded-xl border-2 text-left transition ${
                          isLandscape
                            ? 'w-[138px] px-2 py-1'
                            : isPortrait
                              ? 'w-[112px] flex-col items-center px-2 py-1.5 text-center'
                              : 'w-[124px] flex-col items-center px-2 py-2 text-center'
                        } ${
                          !owned
                            ? 'cursor-not-allowed border-dashed border-[#cad8ce] bg-[#f4f7f5] opacity-75'
                            : isPreviewing
                              ? 'border-[#e88a24] bg-[#fff5e4] shadow-sm'
                              : isPlaced
                                ? 'border-[#2eb85c] bg-[#edfff3]'
                                : 'border-[#dcebe1] bg-white hover:border-[#8fd6a8] hover:bg-[#f6fcf8]'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <DecorItemIcon
                            slot={item.slot}
                            setId={item.setId}
                            accentHex={item.accentHex}
                            secondaryHex={item.secondaryHex}
                            locked={!owned}
                            className={isLandscape ? 'h-8 w-8' : 'h-9 w-9 sm:h-10 sm:w-10'}
                          />
                          {!owned && (
                            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#e4ece7] text-[#6b8274]">
                              <Lock className="h-2.5 w-2.5" />
                            </span>
                          )}
                          {isPlaced && (
                            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2eb85c] text-white">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <div className={isLandscape ? 'min-w-0 flex-1' : 'w-full min-w-0'}>
                          <p className="truncate text-[10px] font-extrabold leading-tight text-[#1d3526] sm:text-[10.5px]">
                            {item.name}
                          </p>
                          <p className="truncate text-[9px] font-bold text-[#617d6b]">
                            {!owned
                              ? item.source === 'shop'
                                ? 'Shop'
                                : item.source === 'orders'
                                  ? 'Orders'
                                  : item.source === 'fishing'
                                    ? 'Fishing'
                                    : item.source === 'lodge'
                                      ? 'Lodge'
                                      : 'Set Bonus'
                              : isPreviewing
                                ? 'Tap to Place'
                                : isPlaced
                                  ? 'Placed'
                                  : setMeta.name.split(' ')[0]}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[#b6dcc3] bg-[#f4fbf6] px-3 py-2 text-center text-[11px] font-bold text-[#416b50]">
                  Tap a glowing spot in the room or pick a spot name to preview furniture live.
                </div>
              )}

              {/* Subtle helper line on portrait/desktop */}
              {!isLandscape && activeSpot && (
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#5a7965]">
                  <span className="truncate">
                    {activeSpot.id === 'br_bed'
                      ? 'Nap works with any bed placed here! '
                      : ''}
                    {previewMeta
                      ? `Previewing: ${previewMeta.name}`
                      : placedMeta
                        ? `Placed: ${placedMeta.name} (swapping & removing are free)`
                        : `${DECOR_SLOT_LABELS[activeSpot.slot]} spot · ${matchingItems.filter((i) => ownedSet.has(i.id)).length} owned`}
                  </span>
                  {selectedItemId && !previewItemId && (
                    <span className="shrink-0 text-[#258246]">Tap item to swap</span>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'wall' && (
            <div className={`flex gap-1.5 overflow-x-auto pb-0.5 ${isLandscape ? 'mt-1.5' : 'mt-2.5'}`}>
              {ROOM_WALLPAPERS.map((wp) => {
                const active = activeWallpaper === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onSetWallpaper(roomId, wp.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-xl border-2 transition ${
                      isLandscape ? 'px-2 py-1' : 'px-2.5 py-2'
                    } ${
                      active
                        ? 'border-[#2eb85c] bg-[#edfff3]'
                        : 'border-[#dcebe1] bg-white hover:border-[#8fd6a8]'
                    }`}
                  >
                    <span
                      className={`${isLandscape ? 'h-5 w-5' : 'h-7 w-7'} rounded-lg border border-black/15 shadow-inner`}
                      style={{
                        background: `linear-gradient(135deg, ${wp.swatchHex} 55%, ${wp.accentHex} 55%)`,
                      }}
                    />
                    <span className="whitespace-nowrap text-[11px] font-extrabold text-[#233d2e]">
                      {wp.name}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-[#229e4c]" />}
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'floor' && (
            <div className={`flex gap-1.5 overflow-x-auto pb-0.5 ${isLandscape ? 'mt-1.5' : 'mt-2.5'}`}>
              {ROOM_FLOORINGS.map((fl) => {
                const active = activeFlooring === fl.id;
                return (
                  <button
                    key={fl.id}
                    type="button"
                    onClick={() => onSetFlooring(roomId, fl.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-xl border-2 transition ${
                      isLandscape ? 'px-2 py-1' : 'px-2.5 py-2'
                    } ${
                      active
                        ? 'border-[#2eb85c] bg-[#edfff3]'
                        : 'border-[#dcebe1] bg-white hover:border-[#8fd6a8]'
                    }`}
                  >
                    <span
                      className={`${isLandscape ? 'h-5 w-5' : 'h-7 w-7'} rounded-lg border border-black/15 shadow-inner`}
                      style={{
                        background: `linear-gradient(135deg, ${fl.swatchHex} 55%, ${fl.accentHex} 55%)`,
                      }}
                    />
                    <span className="whitespace-nowrap text-[11px] font-extrabold text-[#233d2e]">
                      {fl.name}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-[#229e4c]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
