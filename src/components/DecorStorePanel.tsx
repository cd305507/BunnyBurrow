import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  ArrowUpCircle,
  BedDouble,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Flower2,
  Frame,
  Gift,
  Lamp,
  Layers,
  LayoutGrid,
  Lock,
  Magnet,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Package,
  Paintbrush,
  Palette,
  RotateCcw,
  RotateCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ROOM_FLOORINGS, ROOM_WALLPAPERS } from '../game/burrowDecor';
import { BURROW_ROOMS } from '../game/burrowMansion';
import {
  DECOR_CATALOG,
  DECOR_CATALOG_BY_ID,
  DECOR_FIND_SOURCE_LABELS,
  DECOR_TIERS,
  DecorCatalogItem,
  FREE_DECOR_COLORS,
  MYSTERY_CRATE_COST_CARROTS,
  SILLY_PITY_THRESHOLD,
  formatItemPrice,
  getFullSellRefund,
} from '../game/decorCatalog';
import {
  BurrowRoomId,
  DecorTypeTag,
  FreeDecorPlacement,
  HudSnapshot,
} from '../game/types';
import { CarrotIcon, GoldenCarrotIcon } from './CollectibleIcons';
import { DecorCatalogThumb } from './DecorCatalogThumb';

export interface CrateRevealState {
  phase: 'wobble' | 'open';
  item: DecorCatalogItem | null;
  bonusCarrots?: number;
  wasPity?: boolean;
}

interface DecorStorePanelProps {
  hud: HudSnapshot;
  /** Current room inside the mansion, or null when opened from outside. */
  activeRoom: BurrowRoomId | null;
  selectedPlacement: FreeDecorPlacement | null;
  previewPlacement: FreeDecorPlacement | null;
  canUndo: boolean;
  onStartPreview: (itemId: string) => void;
  onBuyPreview: () => boolean;
  onCancelPreview: () => void;
  onRotateSelected: (deltaDeg: number) => void;
  onScaleSelected: (deltaScale: number) => void;
  onColorSelected: (colorIdx: number) => void;
  onDuplicateSelected: () => boolean;
  onPutAwaySelected: () => void;
  onSellSelected: () => void;
  onUpgradeItem: (itemId: string) => boolean;
  onSetItemVariant: (itemId: string, level: 0 | 1 | 2) => void;
  onTriggerSelectedFun: () => void;
  onUndo: () => void;
  onToggleSnap: () => void;
  onSetWallpaper: (wallId: string) => void;
  onSetFlooring: (floorId: string) => void;
  onOpenMysteryCrate: () => {
    ok: boolean;
    itemId?: string;
    bonusCarrots?: number;
    wasPity?: boolean;
    reason?: string;
  };
  onOrbitRoom?: (deltaYawDeg: number) => void;
  onDeselect: () => void;
  onClose: () => void;
}

type MainDecorTab = 'mine' | 'shop' | 'surfaces' | 'crate';
type TierGroupFilter = 'all' | 'cozy' | 'fancy' | 'wild';
type MobileEditPopover = 'none' | 'paint' | 'more';
type DesktopPanelSize = 'compact' | 'large' | 'full';
type MineSourceFilter = 'all' | 'finds' | 'shop';

const DESKTOP_PANEL_SIZE_KEY = 'bunny_decor_panel_size';

function loadDesktopPanelSize(): DesktopPanelSize {
  try {
    const v = window.localStorage.getItem(DESKTOP_PANEL_SIZE_KEY);
    if (v === 'compact' || v === 'large' || v === 'full') return v;
  } catch {
    // ignore
  }
  return 'large';
}

const TIER_FILTERS: { id: TierGroupFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'cozy', label: 'Cozy' },
  { id: 'fancy', label: 'Fancy' },
  { id: 'wild', label: 'Wild' },
];

function matchesTierGroup(tier: DecorCatalogItem['tier'], group: TierGroupFilter): boolean {
  if (group === 'all') return true;
  if (group === 'cozy') return tier === 'cozy';
  if (group === 'fancy') return tier === 'fancy';
  return tier === 'silly' || tier === 'ridiculous' || tier === 'unhinged';
}

interface CategoryPill {
  id: DecorTypeTag | 'all';
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const CATEGORY_PILLS: CategoryPill[] = [
  { id: 'all', label: 'All', Icon: LayoutGrid },
  { id: 'seating', label: 'Seating', Icon: Armchair },
  { id: 'beds', label: 'Beds', Icon: BedDouble },
  { id: 'tables', label: 'Tables', Icon: Layers },
  { id: 'lights', label: 'Lights', Icon: Lamp },
  { id: 'rugs', label: 'Rugs', Icon: Square },
  { id: 'plants', label: 'Plants', Icon: Flower2 },
  { id: 'wall', label: 'Wall', Icon: Frame },
  { id: 'ceiling', label: 'Ceiling', Icon: Sun },
  { id: 'clutter', label: 'Clutter', Icon: Package },
  { id: 'weird', label: 'Wild', Icon: Sparkles },
];

export const DecorStorePanel: React.FC<DecorStorePanelProps> = ({
  hud,
  activeRoom,
  selectedPlacement,
  previewPlacement,
  canUndo,
  onStartPreview,
  onBuyPreview,
  onCancelPreview,
  onRotateSelected,
  onScaleSelected,
  onColorSelected,
  onDuplicateSelected,
  onPutAwaySelected,
  onSellSelected,
  onUpgradeItem,
  onSetItemVariant,
  onTriggerSelectedFun,
  onUndo,
  onToggleSnap,
  onSetWallpaper,
  onSetFlooring,
  onOpenMysteryCrate,
  onOrbitRoom,
  onDeselect,
  onClose,
}) => {
  const isOutdoors = activeRoom === null;
  const ownedSet = useMemo(() => {
    const s = new Set(hud.decor.ownedItemIds);
    for (const [id, count] of Object.entries(hud.decor.storedCounts ?? {})) {
      if (count > 0) s.add(id);
    }
    for (const placements of Object.values(hud.decor.freePlacements ?? {})) {
      if (!placements) continue;
      for (const p of placements) s.add(p.i);
    }
    return s;
  }, [hud.decor.ownedItemIds, hud.decor.storedCounts, hud.decor.freePlacements]);

  const [tab, setTab] = useState<MainDecorTab>(() =>
    !isOutdoors && ownedSet.size > 0 ? 'mine' : 'shop',
  );
  const [typeFilter, setTypeFilter] = useState<DecorTypeTag | 'all'>('all');
  const [tierFilter, setTierFilter] = useState<TierGroupFilter>('all');
  const [mineSourceFilter, setMineSourceFilter] = useState<MineSourceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minimized, setMinimized] = useState(false);
  /** Desktop panel height/width preset: 'compact' (peek room), 'large' (balanced), 'full' (big catalog). */
  const [desktopSize, setDesktopSize] = useState<DesktopPanelSize>(loadDesktopPanelSize);
  /** Portrait mobile bottom sheet mode: compact horizontal swipe rail ('peek') vs tall 3-col grid ('expanded'). */
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [mobilePopover, setMobilePopover] = useState<MobileEditPopover>('none');
  const [crateReveal, setCrateReveal] = useState<CrateRevealState | null>(null);
  const [crateMsg, setCrateMsg] = useState<string | null>(null);
  const [buyFeedback, setBuyFeedback] = useState<string | null>(null);

  const cycleDesktopSize = () => {
    setDesktopSize((prev) => {
      const next: DesktopPanelSize =
        prev === 'compact' ? 'large' : prev === 'large' ? 'full' : 'compact';
      try {
        window.localStorage.setItem(DESKTOP_PANEL_SIZE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const dragStartYRef = useRef<number | null>(null);

  const activeEdit = previewPlacement ?? selectedPlacement;
  const activeItem = activeEdit ? DECOR_CATALOG_BY_ID.get(activeEdit.i) ?? null : null;
  const isPreviewMode = Boolean(previewPlacement);
  const activeEditUid = activeEdit?.u ?? null;

  // Close mobile edit popovers whenever selection changes
  useEffect(() => {
    setMobilePopover('none');
  }, [activeEditUid, isPreviewMode]);

  const roomDef = activeRoom ? BURROW_ROOMS[activeRoom] : null;
  const effectiveTab: MainDecorTab = isOutdoors && tab === 'surfaces' ? 'shop' : tab;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = (item: DecorCatalogItem): boolean => {
    if (!normalizedQuery) return true;
    const src = item.findSource ? DECOR_FIND_SOURCE_LABELS[item.findSource] : '';
    const hay = `${item.name} ${item.tier} ${item.type} ${src} ${item.hint}`.toLowerCase();
    return hay.includes(normalizedQuery);
  };

  // Owned items (ready to place immediately! Lodge & World Finds sorted first so newly won items shine.)
  const ownedItems = useMemo(() => {
    return DECOR_CATALOG.filter((item) => {
      if (!ownedSet.has(item.id)) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!matchesTierGroup(item.tier, tierFilter)) return false;
      const isFind = Boolean(item.foundOnly || item.findSource || item.lodgeRoomId);
      if (mineSourceFilter === 'finds' && !isFind) return false;
      if (mineSourceFilter === 'shop' && isFind) return false;
      return matchesSearch(item);
    }).sort((a, b) => {
      const rank = (it: DecorCatalogItem) =>
        it.findSource === 'lodge' || it.lodgeRoomId ? 0 : it.foundOnly || it.findSource ? 1 : 2;
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      return 0;
    });
  }, [ownedSet, typeFilter, tierFilter, mineSourceFilter, normalizedQuery]);

  // Shop items: buyable items first, locked found-only treasures neatly separated below
  const { buyableShopItems, lockedMysteryItems } = useMemo(() => {
    const buyable: DecorCatalogItem[] = [];
    const locked: DecorCatalogItem[] = [];
    for (const item of DECOR_CATALOG) {
      if (typeFilter !== 'all' && item.type !== typeFilter) continue;
      if (!matchesTierGroup(item.tier, tierFilter)) continue;
      if (!matchesSearch(item)) continue;
      if (item.foundOnly && !ownedSet.has(item.id)) {
        locked.push(item);
      } else if (!item.foundOnly) {
        buyable.push(item);
      }
    }
    return { buyableShopItems: buyable, lockedMysteryItems: locked };
  }, [ownedSet, typeFilter, tierFilter, normalizedQuery]);

  const totalOwnedCount = useMemo(
    () => DECOR_CATALOG.filter((item) => ownedSet.has(item.id)).length,
    [ownedSet],
  );
  const collectionPct = Math.round((totalOwnedCount / Math.max(1, DECOR_CATALOG.length)) * 100);

  const getStoredCount = (id: string): number =>
    Math.max(0, Math.floor(hud.decor.storedCounts?.[id] ?? 0));

  const activeUnlockedLevel = activeItem ? hud.decor.upgrades?.[activeItem.id] ?? 0 : 0;
  const activeOtherCopies = useMemo(() => {
    if (!activeItem || !activeEdit) return 0;
    let count = Math.max(0, Math.floor(hud.decor.storedCounts?.[activeItem.id] ?? 0));
    const rooms = hud.decor.freePlacements ?? {};
    for (const [rId, list] of Object.entries(rooms)) {
      if (!Array.isArray(list)) continue;
      for (const p of list) {
        if (p.i !== activeItem.id) continue;
        if (rId === activeRoom && p.u === activeEdit.u) continue;
        count += 1;
      }
    }
    return count;
  }, [activeItem, activeEdit, activeRoom, hud.decor.freePlacements, hud.decor.storedCounts]);
  const activeRefund = activeItem
    ? getFullSellRefund(activeItem, activeOtherCopies === 0 ? activeUnlockedLevel : 0)
    : null;

  const canAfford = (item: DecorCatalogItem): boolean => {
    if (item.foundOnly) return false;
    if (item.priceGolden && hud.goldenCarrots < item.priceGolden) return false;
    if (item.priceCarrots && hud.carrots < item.priceCarrots) return false;
    return true;
  };

  const cycleTierFilter = () => {
    const idx = TIER_FILTERS.findIndex((t) => t.id === tierFilter);
    setTierFilter(TIER_FILTERS[(idx + 1) % TIER_FILTERS.length].id);
  };

  const handleOpenCrate = () => {
    if (hud.carrots < MYSTERY_CRATE_COST_CARROTS) {
      setCrateMsg(`Need ${MYSTERY_CRATE_COST_CARROTS - hud.carrots} more carrots!`);
      return;
    }
    setCrateMsg(null);
    setCrateReveal({ phase: 'wobble', item: null });
    window.setTimeout(() => {
      const res = onOpenMysteryCrate();
      if (!res.ok) {
        setCrateReveal(null);
        setCrateMsg(res.reason ?? 'Could not open crate right now.');
        return;
      }
      const wonItem = res.itemId ? DECOR_CATALOG_BY_ID.get(res.itemId) ?? null : null;
      setCrateReveal({
        phase: 'open',
        item: wonItem,
        bonusCarrots: res.bonusCarrots,
        wasPity: res.wasPity,
      });
    }, 680);
  };

  const handleHandleTouchStart = (e: React.TouchEvent) => {
    dragStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleHandleTouchEnd = (e: React.TouchEvent) => {
    const startY = dragStartYRef.current;
    dragStartYRef.current = null;
    if (startY === null) return;
    const endY = e.changedTouches[0]?.clientY ?? startY;
    const dy = endY - startY;
    if (dy < -24) {
      setMobileExpanded(true);
    } else if (dy > 28) {
      if (mobileExpanded) {
        setMobileExpanded(false);
      } else if (!isOutdoors) {
        setMinimized(true);
      }
    }
  };

  const pityLeft = Math.max(0, SILLY_PITY_THRESHOLD - (hud.decor.findsWithoutSilly ?? 0));
  const currentWall = activeRoom ? hud.decor.roomWallpapers[activeRoom] ?? '' : '';
  const currentFloor = activeRoom ? hud.decor.roomFloorings[activeRoom] ?? '' : '';

  const showToastFeedback = (msg: string) => {
    setBuyFeedback(msg);
    window.setTimeout(() => setBuyFeedback(null), 1800);
  };

  // =========================================================================
  // MODE 1: THUMB-FRIENDLY FLOATING EDIT BAR
  // Mobile (< sm): Big 44px thumb targets for Turn, Size, Paint popover, and
  // safe More (⋯) menu so destructive actions (Put Away / Sell) are never hit
  // by mistake. Desktop (sm+): One-click inline controls.
  // =========================================================================
  if (activeEdit && activeItem && !isOutdoors) {
    const itemDisplayName = activeItem.upgrades?.[activeEdit.v ?? 0]?.name ?? activeItem.name;
    const storedForActive = getStoredCount(activeItem.id);
    const isFreeToPlace =
      storedForActive > 0 ||
      Boolean(activeItem.foundOnly && ownedSet.has(activeItem.id)) ||
      (!activeItem.priceCarrots && !activeItem.priceGolden);
    const canPlaceNow = isFreeToPlace || canAfford(activeItem);
    const canDuplicateActive =
      storedForActive > 0 || (!activeItem.foundOnly && canAfford(activeItem));
    const currentSwatch =
      FREE_DECOR_COLORS[activeEdit.c ?? 0] ?? FREE_DECOR_COLORS[0];
    const hasFunAction = Boolean(
      activeItem.fun && (activeItem.id !== 'plush_sofa' || (activeEdit.v ?? 0) >= 2),
    );

    return (
      <div
        data-testid="decor-selection-bar"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center px-2 pb-2 sm:px-4 sm:pb-4"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
      >
        {buyFeedback && (
          <div className="mb-2 rounded-full bg-[#249a50] px-4 py-1 text-xs font-extrabold text-white shadow-lg">
            {buyFeedback}
          </div>
        )}

        {/* Mobile Floating Paint Swatch Tray */}
        {mobilePopover === 'paint' && (
          <div className="pointer-events-auto mb-2 flex w-full max-w-[360px] items-center justify-between gap-2 rounded-2xl border-2 border-[#a4dfba] bg-[#fffef9]/96 px-3 py-2.5 shadow-xl backdrop-blur-md sm:hidden">
            <span className="text-[11px] font-extrabold text-[#3c5e49]">Paint</span>
            <div className="flex items-center gap-2">
              {FREE_DECOR_COLORS.slice(0, 6).map((sw) => {
                const isSelectedColor = (activeEdit.c ?? 0) === sw.index;
                return (
                  <button
                    key={sw.index}
                    type="button"
                    onClick={() => onColorSelected(sw.index)}
                    className={`h-9 w-9 rounded-full border-2 transition active:scale-90 ${
                      isSelectedColor
                        ? 'scale-110 border-[#1d3526] ring-2 ring-[#7ad39c]'
                        : 'border-black/15'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                    title={`${sw.name} (Free)`}
                    aria-label={`Color ${sw.name}`}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Mobile Floating Safe More (⋯) Menu */}
        {mobilePopover === 'more' && (
          <div className="pointer-events-auto mb-2 flex w-full max-w-[380px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-[#a4dfba] bg-[#fffef9]/96 p-2.5 shadow-xl backdrop-blur-md sm:hidden">
            <button
              type="button"
              onClick={onToggleSnap}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold active:scale-95 ${
                hud.decor.snapEnabled
                  ? 'border-[#58be7d] bg-[#e6f8ec] text-[#1a6b39]'
                  : 'border-[#d6e5db] bg-white text-[#5d7767]'
              }`}
            >
              <Magnet className="h-4 w-4" />
              <span>{hud.decor.snapEnabled ? 'Snap On' : 'Snap Off'}</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#d6e5db] bg-white px-3 text-xs font-extrabold text-[#2d523c] disabled:opacity-35 active:scale-95"
            >
              <Undo2 className="h-4 w-4" />
              <span>Undo</span>
            </button>

            {onOrbitRoom && (
              <button
                type="button"
                onClick={() => onOrbitRoom(45)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#cde3d4] bg-[#f4fbf6] px-3 text-xs font-extrabold text-[#235437] active:scale-95"
              >
                <Compass className="h-4 w-4" />
                <span>Turn Room</span>
              </button>
            )}

            {!isPreviewMode && activeItem.upgrades && activeUnlockedLevel < 2 && (() => {
              const nextLv = (activeUnlockedLevel + 1) as 1 | 2;
              const upg = activeItem.upgrades[nextLv];
              const needC = upg?.priceCarrots ?? 0;
              const affordable = hud.carrots >= needC;
              return (
                <button
                  type="button"
                  onClick={() => onUpgradeItem(activeItem.id)}
                  disabled={!affordable}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#d98a1c] px-3 text-xs font-extrabold text-white disabled:opacity-45 active:scale-95"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  <span>Upgrade ({needC})</span>
                </button>
              );
            })()}

            {!isPreviewMode && activeItem.upgrades && activeUnlockedLevel > 0 && (
              <div className="flex items-center gap-1 rounded-xl border border-[#d6ecdd] bg-[#f4fbf6] p-1">
                {([0, 1, 2] as const)
                  .filter((lv) => lv <= activeUnlockedLevel)
                  .map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => onSetItemVariant(activeItem.id, lv)}
                      className={`h-8 rounded-lg px-2.5 text-xs font-extrabold ${
                        (activeEdit.v ?? 0) === lv
                          ? 'bg-[#1d3526] text-white'
                          : 'text-[#4c6b58]'
                      }`}
                    >
                      {lv === 0 ? 'I' : lv === 1 ? 'II' : 'III'}
                    </button>
                  ))}
              </div>
            )}

            {!isPreviewMode && (!activeItem.foundOnly || storedForActive > 0) && (
              <button
                type="button"
                onClick={onDuplicateSelected}
                disabled={!canDuplicateActive}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#9adbb1] bg-[#eefcf2] px-3 text-xs font-extrabold text-[#1c6b3b] disabled:opacity-40 active:scale-95"
              >
                <Copy className="h-4 w-4" />
                <span>{storedForActive > 0 ? 'Copy +1 (Free)' : 'Copy +1'}</span>
              </button>
            )}

            {!isPreviewMode && (
              <button
                type="button"
                onClick={onPutAwaySelected}
                className="inline-flex h-10 items-center rounded-xl border border-[#d6e5db] bg-white px-3 text-xs font-extrabold text-[#476654] active:scale-95"
              >
                Put Away
              </button>
            )}

            {!isPreviewMode &&
              activeRefund &&
              (activeRefund.carrots > 0 || activeRefund.goldenCarrots > 0) && (
                <button
                  type="button"
                  onClick={onSellSelected}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#f0c7be] bg-[#fff4f2] px-3 text-xs font-extrabold text-[#b53d28] active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="tabular-nums">
                    Sell +{activeRefund.carrots || activeRefund.goldenCarrots}
                  </span>
                </button>
              )}
          </div>
        )}

        <div className="pointer-events-auto w-full max-w-[680px] rounded-[22px] border-2 border-[#a4dfba] bg-[#fffef9]/96 text-[#1d3526] shadow-[0_14px_38px_rgba(16,44,26,0.28)] backdrop-blur-md">
          {/* Row 1: Item identity + Primary Commit / Back to Catalog */}
          <div className="flex items-center justify-between gap-2 border-b border-[#e4f2e8] px-3 py-2 sm:px-3.5 sm:py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d6ecdd] bg-[#f4fbf6] sm:h-10 sm:w-10 sm:rounded-2xl">
                <DecorCatalogThumb
                  itemId={activeItem.id}
                  variant={activeEdit.v ?? 0}
                  className="h-8 w-8 sm:h-9 sm:w-9"
                />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-extrabold leading-tight text-[#1d3526] sm:text-sm">
                  {itemDisplayName}
                </div>
                <div className="truncate text-[10px] font-semibold text-[#557461] sm:text-[11px]">
                  {isPreviewMode
                    ? activeItem.mount === 'c'
                      ? 'Tap or drag on ceiling · Tap Place'
                      : 'Tap floor or drag · Tap Place to keep'
                    : activeItem.canSupportStack
                      ? 'Tap floor or drag · Stack small items on top'
                      : 'Tap floor to move · Drag to fine-tune'}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {isPreviewMode ? (
                <>
                  <button
                    type="button"
                    onClick={onCancelPreview}
                    data-testid="decor-cancel-preview"
                    className="min-h-[40px] whitespace-nowrap rounded-xl border border-[#cde3d4] bg-white px-3 text-xs font-extrabold text-[#476654] transition hover:bg-[#f3faf5] active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ok = onBuyPreview();
                      if (ok) {
                        showToastFeedback(`Placed ${activeItem.name}!`);
                      } else {
                        showToastFeedback('Not enough carrots!');
                      }
                    }}
                    disabled={!canPlaceNow}
                    data-testid="decor-buy-preview"
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#34c768] to-[#23a452] px-3.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 disabled:opacity-45 active:scale-95"
                  >
                    <Check className="h-4 w-4 shrink-0" />
                    <span>
                      {storedForActive > 0
                        ? 'Place (Stored)'
                        : isFreeToPlace
                          ? 'Place'
                          : `Buy · ${formatItemPrice(activeItem)}`}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onDeselect();
                      setMinimized(false);
                    }}
                    className="min-h-[40px] whitespace-nowrap rounded-xl border border-[#cde3d4] bg-white px-3 text-xs font-extrabold text-[#2a5c3d] transition hover:bg-[#eefaf2] active:scale-95"
                  >
                    Catalog
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    data-testid="decor-close-btn"
                    className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#34c768] to-[#23a452] px-3.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-95"
                  >
                    <Check className="h-4 w-4 shrink-0" />
                    <span>Done</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Row 2A: MOBILE THUMB BAR (< sm) — Generous 44px targets, zero accidental taps */}
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 sm:hidden">
            <div className="flex items-center gap-1 rounded-xl border border-[#d6ecdd] bg-[#f4fbf6] p-0.5">
              <button
                type="button"
                onClick={() => onRotateSelected(-15)}
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs active:scale-95"
                aria-label="Turn left"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onRotateSelected(15)}
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs active:scale-95"
                aria-label="Turn right"
              >
                <RotateCw className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-[#d6ecdd] bg-[#f4fbf6] p-0.5">
              <button
                type="button"
                onClick={() => onScaleSelected(-0.15)}
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs active:scale-95"
                aria-label="Make smaller"
              >
                <ZoomOut className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onScaleSelected(0.15)}
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs active:scale-95"
                aria-label="Make bigger"
              >
                <ZoomIn className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobilePopover((p) => (p === 'paint' ? 'none' : 'paint'))}
              className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition active:scale-95 ${
                mobilePopover === 'paint'
                  ? 'border-[#28b45a] bg-[#e6f8ec] text-[#1a6b39]'
                  : 'border-[#d6e5db] bg-white text-[#244a33]'
              }`}
              aria-label="Paint colors"
            >
              <Palette className="h-5 w-5" />
              <span
                className="absolute bottom-1 right-1 h-3 w-3 rounded-full border border-black/25"
                style={{ backgroundColor: currentSwatch.hex }}
              />
            </button>

            {!isPreviewMode && hasFunAction && (
              <button
                type="button"
                onClick={onTriggerSelectedFun}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8b4bc4] text-white shadow-xs active:scale-95"
                aria-label="Play item animation"
              >
                <Sparkles className="h-5 w-5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobilePopover((p) => (p === 'more' ? 'none' : 'more'))}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition active:scale-95 ${
                mobilePopover === 'more'
                  ? 'border-[#1d3526] bg-[#1d3526] text-white'
                  : 'border-[#d6e5db] bg-white text-[#2d523c]'
              }`}
              aria-label="More item actions"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>

          {/* Row 2B: DESKTOP / TABLET STRIP (sm+) — Fast one-click inline controls */}
          <div className="hidden flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:flex">
            {/* Transform cluster: Turn + Size + Snap + Undo + Room Orbit */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 rounded-xl border border-[#d6ecdd] bg-[#f4fbf6] p-0.5">
                <button
                  type="button"
                  onClick={() => onRotateSelected(-15)}
                  data-testid="decor-rot-left"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs transition hover:bg-[#eaf8ef] active:scale-95"
                  title="Turn left"
                  aria-label="Turn left"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRotateSelected(15)}
                  data-testid="decor-rot-right"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs transition hover:bg-[#eaf8ef] active:scale-95"
                  title="Turn right"
                  aria-label="Turn right"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[#d6ecdd] bg-[#f4fbf6] p-0.5">
                <button
                  type="button"
                  onClick={() => onScaleSelected(-0.15)}
                  data-testid="decor-scale-down"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs transition hover:bg-[#eaf8ef] active:scale-95"
                  title="Smaller"
                  aria-label="Make smaller"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onScaleSelected(0.15)}
                  data-testid="decor-scale-up"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#244a33] shadow-xs transition hover:bg-[#eaf8ef] active:scale-95"
                  title="Bigger"
                  aria-label="Make bigger"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleSnap}
                data-testid="decor-snap-toggle"
                className={`flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition active:scale-95 ${
                  hud.decor.snapEnabled
                    ? 'border-[#58be7d] bg-[#e6f8ec] text-[#1a6b39]'
                    : 'border-[#d6e5db] bg-white text-[#5d7767]'
                }`}
                title="Toggle gentle grid snapping"
              >
                <Magnet className="h-3.5 w-3.5 shrink-0" />
                <span>Snap</span>
              </button>

              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                data-testid="decor-undo-btn"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6e5db] bg-white text-[#2d523c] transition hover:bg-[#f2faf5] disabled:opacity-35 active:scale-95"
                title="Undo"
                aria-label="Undo last change"
              >
                <Undo2 className="h-4 w-4" />
              </button>

              {onOrbitRoom && (
                <button
                  type="button"
                  onClick={() => onOrbitRoom(45)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6e5db] bg-white text-[#2d523c] transition hover:bg-[#f2faf5] active:scale-95"
                  title="Turn room view"
                  aria-label="Turn room view"
                >
                  <Compass className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Free Paint Swatches */}
            <div className="flex items-center gap-1.5">
              {FREE_DECOR_COLORS.slice(0, 6).map((sw) => {
                const isSelectedColor = (activeEdit.c ?? 0) === sw.index;
                return (
                  <button
                    key={sw.index}
                    type="button"
                    onClick={() => onColorSelected(sw.index)}
                    className={`h-7 w-7 rounded-full border-2 transition active:scale-90 ${
                      isSelectedColor
                        ? 'scale-110 border-[#1d3526] ring-2 ring-[#7ad39c]'
                        : 'border-black/15 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                    title={`${sw.name} (Free)`}
                    aria-label={`Color ${sw.name}`}
                  />
                );
              })}
            </div>

            {/* Secondary Actions (Placed Mode Only) */}
            {!isPreviewMode && (
              <div className="flex flex-wrap items-center gap-1.5">
                {hasFunAction && (
                  <button
                    type="button"
                    onClick={onTriggerSelectedFun}
                    data-testid="decor-fun-btn"
                    className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl bg-[#8b4bc4] px-3 text-xs font-extrabold text-white shadow-xs transition hover:brightness-105 active:scale-95"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Play</span>
                  </button>
                )}

                {activeItem.upgrades && (
                  <div className="flex items-center gap-1">
                    {activeUnlockedLevel < 2 &&
                      (() => {
                        const nextLv = (activeUnlockedLevel + 1) as 1 | 2;
                        const upg = activeItem.upgrades[nextLv];
                        const needC = upg?.priceCarrots ?? 0;
                        const affordable = hud.carrots >= needC;
                        return (
                          <button
                            type="button"
                            onClick={() => onUpgradeItem(activeItem.id)}
                            disabled={!affordable}
                            data-testid="decor-upgrade-btn"
                            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl bg-[#d98a1c] px-2.5 text-xs font-extrabold text-white disabled:opacity-45 active:scale-95"
                            title={upg?.tagline}
                          >
                            <ArrowUpCircle className="h-3.5 w-3.5" />
                            <span>Upgrade ({needC})</span>
                          </button>
                        );
                      })()}
                    {activeUnlockedLevel > 0 && (
                      <div className="flex items-center gap-0.5 rounded-xl border border-[#d6ecdd] bg-[#f4fbf6] p-0.5">
                        {([0, 1, 2] as const)
                          .filter((lv) => lv <= activeUnlockedLevel)
                          .map((lv) => (
                            <button
                              key={lv}
                              type="button"
                              onClick={() => onSetItemVariant(activeItem.id, lv)}
                              className={`h-8 rounded-lg px-2 text-xs font-extrabold ${
                                (activeEdit.v ?? 0) === lv
                                  ? 'bg-[#1d3526] text-white'
                                  : 'text-[#4c6b58]'
                              }`}
                            >
                              {lv === 0 ? 'I' : lv === 1 ? 'II' : 'III'}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {(!activeItem.foundOnly || storedForActive > 0) && (
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    disabled={!canDuplicateActive}
                    data-testid="decor-duplicate-btn"
                    className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-[#9adbb1] bg-[#eefcf2] px-2.5 text-xs font-extrabold text-[#1c6b3b] disabled:opacity-40 active:scale-95"
                    title={storedForActive > 0 ? 'Place another stored copy for free' : 'Buy & place another copy'}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{storedForActive > 0 ? '+1 Free' : '+1'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onPutAwaySelected}
                  data-testid="decor-putaway-btn"
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-xl border border-[#d6e5db] bg-white px-2.5 text-xs font-extrabold text-[#476654] transition hover:bg-[#f3faf5] active:scale-95"
                >
                  Put Away
                </button>

                {activeRefund &&
                  (activeRefund.carrots > 0 || activeRefund.goldenCarrots > 0) && (
                    <button
                      type="button"
                      onClick={onSellSelected}
                      data-testid="decor-sell-btn"
                      className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-[#f0c7be] bg-[#fff4f2] px-2.5 text-xs font-extrabold text-[#b53d28] transition hover:bg-[#ffe8e3] active:scale-95"
                      title="Full 100% refund"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="tabular-nums">
                        Sell +{activeRefund.carrots || activeRefund.goldenCarrots}
                      </span>
                    </button>
                  )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE 2A: MINIMIZED TRAY (Admire your 3D room unobstructed while staying in
  // Decorate mode — tap any placed item in 3D, orbit walls, or open catalog!)
  // =========================================================================
  if (minimized && !isOutdoors) {
    return (
      <div
        data-testid="decor-store-panel"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 sm:pb-4"
        style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
      >
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border-2 border-[#a4dfba] bg-[#fffef9]/96 px-2.5 py-1.5 text-[#1d3526] shadow-[0_10px_28px_rgba(16,44,26,0.24)] backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#eefcf2] px-3.5 text-xs font-extrabold text-[#1c6b3b] transition hover:bg-[#dff7e7] active:scale-95"
          >
            <ChevronUp className="h-4 w-4" />
            <span>Catalog</span>
          </button>
          <span className="hidden text-xs font-semibold text-[#5c7a67] sm:inline">
            Tap any item to move it · Swipe floor to turn
          </span>
          {onOrbitRoom && (
            <button
              type="button"
              onClick={() => onOrbitRoom(45)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d6e5db] bg-white text-[#2d523c] active:scale-95"
              title="Turn room view"
              aria-label="Turn room view"
            >
              <Compass className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            data-testid="decor-undo-btn"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d6e5db] bg-white text-[#2d523c] disabled:opacity-35 active:scale-95"
            title="Undo"
            aria-label="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            data-testid="decor-close-btn"
            className="inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-b from-[#34c768] to-[#23a452] px-3.5 text-xs font-extrabold text-white shadow-sm active:scale-95"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Done</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE 2B: MOBILE-FIRST PULL-UP BOTTOM SHEET + SLIM LANDSCAPE RAIL
  // =========================================================================
  const renderItemCard = (item: DecorCatalogItem, railMode = false) => {
    const owned = ownedSet.has(item.id);
    const storedCount = getStoredCount(item.id);
    const isLockedFound = Boolean(item.foundOnly && !owned);
    const unlockedLv = hud.decor.upgrades?.[item.id] ?? 0;
    const tier = DECOR_TIERS[item.tier];
    const sourceLabel = item.findSource
      ? DECOR_FIND_SOURCE_LABELS[item.findSource]
      : 'World Finds & Crates';
    const priceText = isLockedFound
      ? sourceLabel
      : storedCount > 0
        ? `Free (${storedCount} stored)`
        : item.foundOnly
          ? 'Free'
          : formatItemPrice(item);

    return (
      <button
        key={item.id}
        type="button"
        data-testid={`decor-card-${item.id}`}
        title={isLockedFound ? `${sourceLabel} — ${item.hint}` : item.hint}
        onClick={() => {
          if (isLockedFound || isOutdoors) return;
          setMobileExpanded(false);
          onStartPreview(item.id);
        }}
        className={`group flex flex-col items-center rounded-2xl border-2 text-center transition active:scale-[0.96] ${
          railMode ? 'w-[104px] shrink-0 snap-start p-2' : 'p-2 sm:p-2.5'
        } ${
          isLockedFound
            ? 'cursor-default border-dashed border-[#d4e1d8] bg-[#f7faf8] opacity-85'
            : 'border-[#dfeee4] bg-white hover:border-[#6ec991] hover:bg-[#f6fdf8]'
        }`}
      >
        <div
          className={`relative flex items-center justify-center ${
            railMode ? 'h-12 w-12' : 'h-12 w-12 sm:h-15 sm:w-15'
          }`}
        >
          <DecorCatalogThumb
            itemId={item.id}
            variant={item.id === 'plush_sofa' ? unlockedLv : 0}
            locked={isLockedFound}
            className={railMode ? 'h-12 w-12' : 'h-12 w-12 sm:h-15 sm:w-15'}
          />
          {isLockedFound && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#d6e4da] bg-white text-[#678070] shadow-xs">
              <Lock className="h-3 w-3" />
            </span>
          )}
        </div>

        <div className="mt-1 line-clamp-1 w-full text-[11px] font-extrabold text-[#1d3526] sm:text-xs">
          {isLockedFound ? 'Mystery' : item.name}
        </div>

        <div className="mt-0.5 line-clamp-1 w-full text-[10px] font-semibold text-[#5a7965] tabular-nums sm:text-[11px]">
          {isLockedFound ? (
            <span className="text-[#2a6e46]">{priceText}</span>
          ) : (
            <>
              <span style={{ color: tier.colorHex }}>{tier.label}</span>
              <span aria-hidden="true"> · </span>
              <span>{priceText}</span>
            </>
          )}
        </div>
      </button>
    );
  };

  const tierLabel = TIER_FILTERS.find((t) => t.id === tierFilter)?.label ?? 'All';
  const showMobileQuickRail = !mobileExpanded && (effectiveTab === 'mine' || effectiveTab === 'shop');
  const desktopSizeClasses =
    desktopSize === 'full'
      ? 'sm:max-h-[82vh] sm:max-w-[1260px] lg:landscape:max-h-[82vh]'
      : desktopSize === 'large'
        ? 'sm:max-h-[56vh] sm:max-w-[1140px] lg:landscape:max-h-[56vh]'
        : 'sm:max-h-[308px] sm:max-w-[960px] lg:landscape:max-h-[308px]';
  const desktopSizeLabel =
    desktopSize === 'compact' ? 'Larger' : desktopSize === 'large' ? 'Full Size' : 'Compact';

  return (
    <>
      <div
        data-testid="decor-store-panel"
        className={`pointer-events-auto fixed bottom-0 left-0 right-0 z-40 flex flex-col rounded-t-[24px] border-t-2 border-[#a4dfba] bg-[#fffef9]/96 text-[#1d3526] shadow-[0_-10px_32px_rgba(16,44,26,0.22)] backdrop-blur-md transition-[max-height,max-width] duration-200 sm:bottom-3 sm:left-3 sm:right-3 sm:mx-auto sm:rounded-[26px] sm:border-2 landscape:sm:bottom-2 landscape:sm:left-auto landscape:sm:right-2 landscape:sm:top-2 landscape:sm:mx-0 landscape:sm:max-h-none landscape:sm:w-[272px] lg:landscape:bottom-3 lg:landscape:left-3 lg:landscape:right-3 lg:landscape:top-auto lg:landscape:mx-auto lg:landscape:w-auto ${desktopSizeClasses} ${
          mobileExpanded ? 'max-h-[76dvh]' : 'max-h-[36dvh]'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* Mobile Pull-Up Drag Handle (Portrait phones only) */}
        <button
          type="button"
          onTouchStart={handleHandleTouchStart}
          onTouchEnd={handleHandleTouchEnd}
          onClick={() => setMobileExpanded((v) => !v)}
          className="flex shrink-0 flex-col items-center justify-center pb-0.5 pt-2 sm:hidden"
          aria-label={mobileExpanded ? 'Collapse catalog' : 'Expand catalog'}
        >
          <span className="h-1.5 w-10 rounded-full bg-[#b9dec6]" />
        </button>

        {/* Row 1: Compact Header (Balances + Progress + Room Orbit / Undo / Hide / Done) */}
        <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[#e4f2e8] px-3 py-1.5 sm:gap-2 sm:px-3.5 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#34c768] to-[#23a452] text-white shadow-xs sm:flex">
              <Paintbrush className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-xs font-extrabold leading-tight text-[#1d3526] sm:text-sm">
                {isOutdoors ? 'Burrow Shop' : `${roomDef?.shortLabel ?? 'Burrow'} Decorator`}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-[#557461] tabular-nums">
                <span className="inline-flex items-center gap-0.5" data-testid="decor-carrots">
                  <CarrotIcon className="h-3.5 w-3.5" /> {hud.carrots}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <GoldenCarrotIcon className="h-3.5 w-3.5" /> {hud.goldenCarrots}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-[#2b6b43]"
                  title={`${collectionPct}% of catalog collected`}
                >
                  <span>
                    {totalOwnedCount}/{DECOR_CATALOG.length}
                  </span>
                  <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-[#dceee2] sm:inline-block landscape:sm:hidden lg:landscape:inline-block">
                    <span
                      className="block h-full rounded-full bg-[#2eb85c] transition-all"
                      style={{ width: `${Math.min(100, collectionPct)}%` }}
                    />
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {!isOutdoors && (
              <>
                {onOrbitRoom && (
                  <button
                    type="button"
                    onClick={() => onOrbitRoom(45)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6e5db] bg-white text-[#2d523c] transition hover:bg-[#f2faf5] active:scale-95"
                    title="Turn room view"
                    aria-label="Turn room view"
                  >
                    <Compass className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleSnap}
                  data-testid="decor-snap-toggle"
                  className={`hidden h-9 items-center gap-1 whitespace-nowrap rounded-xl border px-2.5 text-xs font-extrabold transition active:scale-95 sm:flex landscape:sm:hidden lg:landscape:flex ${
                    hud.decor.snapEnabled
                      ? 'border-[#58be7d] bg-[#e6f8ec] text-[#1a6b39]'
                      : 'border-[#d6e5db] bg-white text-[#5d7767]'
                  }`}
                  title="Toggle gentle snapping"
                >
                  <Magnet className="h-3.5 w-3.5 shrink-0" />
                  <span>Snap</span>
                </button>
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  data-testid="decor-undo-btn"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6e5db] bg-white text-[#2d523c] transition hover:bg-[#f2faf5] disabled:opacity-35 active:scale-95"
                  title="Undo last change"
                  aria-label="Undo"
                >
                  <Undo2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMinimized(true)}
                  className="flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-[#d6e5db] bg-white px-2 text-xs font-extrabold text-[#3d5e4a] transition hover:bg-[#f2faf5] active:scale-95 sm:px-2.5"
                  title="Hide catalog to view room"
                  aria-label="Hide catalog tray"
                >
                  <ChevronDown className="h-4 w-4 shrink-0" />
                  <span className="hidden md:inline">Hide</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={cycleDesktopSize}
              data-testid="decor-resize-btn"
              className="hidden h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-[#b9dec6] bg-[#eefaf2] px-2.5 text-xs font-extrabold text-[#1c6b3b] transition hover:bg-[#dff4e6] active:scale-95 sm:inline-flex landscape:sm:hidden lg:landscape:inline-flex"
              title="Resize decorator panel (Compact / Large / Full)"
              aria-label={`Switch panel to ${desktopSizeLabel}`}
            >
              {desktopSize === 'full' ? (
                <Minimize2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{desktopSizeLabel}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              data-testid="decor-close-btn"
              className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#34c768] to-[#23a452] px-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-95 sm:px-3"
              aria-label="Finish decorating"
            >
              {isOutdoors ? <X className="h-4 w-4" /> : <Check className="h-3.5 w-3.5" />}
              <span>{isOutdoors ? 'Close' : 'Done'}</span>
            </button>
          </div>
        </div>

        {/* Row 2: Compact Primary Tabs + Single Tier Chip (mobile) / 4-Segment Toggle (desktop) */}
        <div className="flex shrink-0 items-center justify-between gap-1 border-b border-[#e8f3eb] px-2.5 py-1.5 sm:gap-1.5 sm:px-3.5 sm:py-2">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setTab('mine')}
              data-testid="decor-tab-mine"
              className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-[11px] font-extrabold transition active:scale-95 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                effectiveTab === 'mine'
                  ? 'bg-[#1d3526] text-white shadow-xs'
                  : 'bg-[#eff8f2] text-[#355c44] hover:bg-[#e2f4e8]'
              }`}
            >
              <Package className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Mine</span>
              <span className="hidden sm:inline landscape:sm:hidden lg:landscape:inline">My Items</span>
              <span className="hidden landscape:sm:inline lg:landscape:hidden">Mine</span>
              <span className="opacity-75 tabular-nums">({totalOwnedCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('shop')}
              data-testid="decor-tab-shop"
              className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-[11px] font-extrabold transition active:scale-95 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                effectiveTab === 'shop'
                  ? 'bg-[#1d3526] text-white shadow-xs'
                  : 'bg-[#eff8f2] text-[#355c44] hover:bg-[#e2f4e8]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>Shop</span>
            </button>

            {!isOutdoors && (
              <button
                type="button"
                onClick={() => {
                  setTab('surfaces');
                  setMobileExpanded(true);
                }}
                data-testid="decor-tab-surfaces"
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-[11px] font-extrabold transition active:scale-95 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                  effectiveTab === 'surfaces'
                    ? 'bg-[#1d3526] text-white shadow-xs'
                    : 'bg-[#eff8f2] text-[#355c44] hover:bg-[#e2f4e8]'
                }`}
              >
                <Paintbrush className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Walls</span>
                <span className="hidden sm:inline landscape:sm:hidden lg:landscape:inline">Walls &amp; Floor</span>
                <span className="hidden landscape:sm:inline lg:landscape:hidden">Walls</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setTab('crate');
                setMobileExpanded(true);
              }}
              data-testid="decor-tab-crate"
              className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-[11px] font-extrabold transition active:scale-95 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                effectiveTab === 'crate'
                  ? 'bg-[#c96a1c] text-white shadow-xs'
                  : 'bg-[#fff3e2] text-[#9b4c14] hover:bg-[#ffe8c8]'
              }`}
            >
              <Gift className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Crate</span>
              <span className="hidden sm:inline landscape:sm:hidden lg:landscape:inline">Mystery Crate</span>
              <span className="hidden landscape:sm:inline lg:landscape:hidden">Crate</span>
            </button>
          </div>

          {(effectiveTab === 'mine' || effectiveTab === 'shop') && (
            <>
              {/* Mobile & Slim Landscape Rail: Compact single-tap tier cycle chip */}
              <button
                type="button"
                onClick={cycleTierFilter}
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border px-2 text-[11px] font-extrabold transition active:scale-95 lg:hidden ${
                  tierFilter === 'all'
                    ? 'border-[#d6e5db] bg-[#f4fbf6] text-[#446652]'
                    : 'border-[#28b45a] bg-[#e6f8ec] text-[#1a6b39]'
                }`}
                title="Filter by tier (All / Cozy / Fancy / Wild)"
              >
                <SlidersHorizontal className="h-3 w-3 shrink-0" />
                <span>{tierLabel}</span>
              </button>

              {/* Desktop (lg+): Full 4-segment tier toggle */}
              <div className="ml-auto hidden shrink-0 items-center gap-0.5 rounded-xl border border-[#dcece1] bg-[#f4fbf6] p-0.5 lg:flex">
                {TIER_FILTERS.map((tf) => {
                  const active = tierFilter === tf.id;
                  return (
                    <button
                      key={tf.id}
                      type="button"
                      onClick={() => setTierFilter(tf.id)}
                      className={`h-7 whitespace-nowrap rounded-lg px-2 text-[11px] font-extrabold transition active:scale-95 ${
                        active
                          ? 'bg-[#1d3526] text-white shadow-xs'
                          : 'text-[#4d6e5a] hover:bg-[#e4f5ea]'
                      }`}
                    >
                      {tf.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Row 3 (Browse Tabs Only): Category Strip + Desktop Search & Origin Filter */}
        {(effectiveTab === 'mine' || effectiveTab === 'shop') && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-[#edf5ef] bg-[#f8fdf9] px-2.5 py-1.5 sm:px-3.5">
            <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
              {CATEGORY_PILLS.map(({ id, label, Icon }) => {
                const active = typeFilter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTypeFilter(id)}
                    className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-extrabold transition active:scale-95 ${
                      active
                        ? 'bg-[#28b45a] text-white shadow-xs'
                        : 'text-[#496956] hover:bg-[#e6f5eb]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden shrink-0 items-center gap-1.5 sm:flex landscape:sm:hidden lg:landscape:flex">
              {effectiveTab === 'mine' && (
                <div className="flex items-center gap-0.5 rounded-lg border border-[#d6e7dc] bg-white p-0.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'finds', label: 'Lodge & Finds' },
                      { id: 'shop', label: 'Shop' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMineSourceFilter(opt.id)}
                      className={`h-6 rounded-md px-2 text-[10.5px] font-extrabold transition ${
                        mineSourceFilter === opt.id
                          ? 'bg-[#1d3526] text-white'
                          : 'text-[#4c6b58] hover:bg-[#eef7f1]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative w-40 md:w-48">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#648270]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items..."
                  className="h-8 w-full rounded-lg border border-[#d6e7dc] bg-white pl-7 pr-6 text-[11px] font-semibold text-[#1d3526] placeholder:text-[#7c9486] focus:border-[#28b45a] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear item search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#648270] hover:text-[#1d3526]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2.5 sm:px-3.5 sm:py-3">
          {effectiveTab === 'mine' && (
            <>
              {ownedItems.length > 0 ? (
                <>
                  {/* Portrait Mobile Peek: Ultra-fast Horizontal Swipe Rail so room stays ~70% open! */}
                  {showMobileQuickRail && (
                    <div className="sm:hidden">
                      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
                        {ownedItems.map((item) => renderItemCard(item, true))}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-[#62806d]">
                        <span>Swipe sideways · Tap any item to place</span>
                        <button
                          type="button"
                          onClick={() => setMobileExpanded(true)}
                          className="font-extrabold text-[#1e7b42]"
                        >
                          See all ({ownedItems.length})
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Expanded Mobile 3-col Grid & Desktop/Landscape Grid */}
                  <div
                    className={`${
                      showMobileQuickRail ? 'hidden sm:grid' : 'grid'
                    } grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 landscape:sm:grid-cols-2 lg:landscape:grid-cols-6`}
                  >
                    {ownedItems.map((item) => renderItemCard(item, false))}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 py-4 text-center sm:py-6">
                  <p className="text-xs font-bold text-[#557461]">
                    No owned items in this filter yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('shop')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#28b45a] px-4 text-xs font-extrabold text-white shadow-xs active:scale-95"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>Browse Shop</span>
                  </button>
                </div>
              )}
            </>
          )}

          {effectiveTab === 'shop' && (
            <div className="space-y-4">
              {/* Portrait Mobile Peek: Horizontal Swipe Rail for Buyable Items */}
              {showMobileQuickRail && (
                <div className="sm:hidden">
                  {buyableShopItems.length > 0 ? (
                    <>
                      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
                        {buyableShopItems.map((item) => renderItemCard(item, true))}
                        {lockedMysteryItems.slice(0, 6).map((item) => renderItemCard(item, true))}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-[#62806d]">
                        <span>Swipe items · Pull up for full catalog</span>
                        <button
                          type="button"
                          onClick={() => setMobileExpanded(true)}
                          className="font-extrabold text-[#1e7b42]"
                        >
                          Expand grid ({buyableShopItems.length + lockedMysteryItems.length})
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="py-3 text-center text-xs font-bold text-[#557461]">
                      No shop items in this filter.
                    </div>
                  )}
                </div>
              )}

              {/* Expanded Mobile 3-col Grid & Desktop/Landscape Grid */}
              <div className={showMobileQuickRail ? 'hidden space-y-4 sm:block' : 'space-y-4'}>
                {buyableShopItems.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 landscape:sm:grid-cols-2 lg:landscape:grid-cols-6">
                    {buyableShopItems.map((item) => renderItemCard(item, false))}
                  </div>
                ) : (
                  <div className="py-5 text-center text-xs font-bold text-[#557461]">
                    No shop items in this filter.
                  </div>
                )}

                {lockedMysteryItems.length > 0 && (
                  <div className="border-t border-[#e4f2e8] pt-3">
                    <div className="mb-2 text-xs font-extrabold text-[#557461]">
                      Hidden Treasures · Collect Across Bunnyburrow &amp; Mystery Crates (
                      {lockedMysteryItems.length})
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 landscape:sm:grid-cols-2 lg:landscape:grid-cols-6">
                      {lockedMysteryItems.map((item) => renderItemCard(item, false))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {effectiveTab === 'surfaces' && !isOutdoors && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 landscape:sm:grid-cols-1 lg:landscape:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-extrabold text-[#385c45]">Wall Paint</div>
                <div className="grid grid-cols-4 gap-2 landscape:sm:grid-cols-3 lg:landscape:grid-cols-4">
                  {ROOM_WALLPAPERS.map((w) => {
                    const active = currentWall === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onSetWallpaper(w.id)}
                        className={`flex flex-col items-center rounded-2xl border-2 p-1.5 transition active:scale-95 ${
                          active
                            ? 'border-[#28b45a] bg-[#eefcf2]'
                            : 'border-[#dfeee4] bg-white hover:border-[#8fd6a8]'
                        }`}
                      >
                        <span
                          className="relative flex h-9 w-full items-center justify-center rounded-xl border border-black/10"
                          style={{ backgroundColor: w.swatchHex }}
                        >
                          {active && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#28b45a] text-white shadow-xs">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </span>
                        <span className="mt-1 truncate text-[10px] font-bold text-[#2b4936] sm:text-[11px]">
                          {w.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="mb-2 text-xs font-extrabold text-[#385c45]">Floor Wood</div>
                <div className="grid grid-cols-4 gap-2 landscape:sm:grid-cols-3 lg:landscape:grid-cols-4">
                  {ROOM_FLOORINGS.map((f) => {
                    const active = currentFloor === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onSetFlooring(f.id)}
                        className={`flex flex-col items-center rounded-2xl border-2 p-1.5 transition active:scale-95 ${
                          active
                            ? 'border-[#28b45a] bg-[#eefcf2]'
                            : 'border-[#dfeee4] bg-white hover:border-[#8fd6a8]'
                        }`}
                      >
                        <span
                          className="relative flex h-9 w-full items-center justify-center rounded-xl border border-black/10"
                          style={{ backgroundColor: f.swatchHex }}
                        >
                          {active && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#28b45a] text-white shadow-xs">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </span>
                        <span className="mt-1 truncate text-[10px] font-bold text-[#2b4936] sm:text-[11px]">
                          {f.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {effectiveTab === 'crate' && (
            <div className="flex flex-col items-center justify-center gap-3 py-2 sm:flex-row sm:gap-6 landscape:sm:flex-col lg:landscape:flex-row">
              <div className={crateReveal?.phase === 'wobble' ? 'animate-bounce' : ''}>
                <DecorCatalogThumb itemId="mystery_crate" className="h-18 w-18 sm:h-20 sm:w-20" />
              </div>
              <div className="max-w-sm text-center sm:text-left landscape:sm:text-center lg:landscape:text-left">
                <div className="font-display text-base font-extrabold text-[#1d3526]">
                  Mystery Furniture Crate
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#557461]">
                  Always unlocks an item you don&apos;t own yet, including hidden treasures.
                  {pityLeft === 0
                    ? ' Next crate guarantees a Silly or rarer surprise.'
                    : ` ${pityLeft} more finds until a guaranteed Silly+ surprise.`}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start landscape:sm:justify-center lg:landscape:justify-start">
                  <button
                    type="button"
                    data-testid="decor-open-crate-btn"
                    onClick={handleOpenCrate}
                    disabled={crateReveal?.phase === 'wobble'}
                    className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#df7b24] to-[#bd5a14] px-4 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 disabled:opacity-50 active:scale-95"
                  >
                    <Gift className="h-4 w-4" />
                    <span className="tabular-nums">
                      Open Crate · {MYSTERY_CRATE_COST_CARROTS} carrots
                    </span>
                  </button>
                  {crateMsg && <span className="text-xs font-bold text-[#b84021]">{crateMsg}</span>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mystery Crate Reveal Celebration Modal */}
      {crateReveal && crateReveal.phase === 'open' && (
        <div
          data-testid="decor-crate-reveal"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="flex w-full max-w-xs flex-col items-center rounded-[28px] border-2 border-[#a4dfba] bg-[#fffef9] p-6 text-center shadow-2xl">
            <div className="text-xs font-extrabold text-[#25964d]">
              {crateReveal.wasPity ? 'Lucky Surprise Pull' : 'Crate Opened'}
            </div>
            <div className="my-3 flex h-24 w-24 items-center justify-center rounded-3xl bg-[#f3fbf6]">
              <DecorCatalogThumb
                itemId={crateReveal.item ? crateReveal.item.id : 'mystery_crate'}
                className="h-20 w-20"
              />
            </div>
            {crateReveal.item ? (
              <>
                <div className="font-display text-lg font-extrabold text-[#1d3526]">
                  {crateReveal.item.name}
                </div>
                <div
                  className="mt-0.5 text-xs font-bold"
                  style={{ color: DECOR_TIERS[crateReveal.item.tier].colorHex }}
                >
                  {DECOR_TIERS[crateReveal.item.tier].label}
                </div>
                <p className="mt-2 text-xs font-semibold text-[#557461]">
                  {crateReveal.item.hint}
                </p>
              </>
            ) : (
              <div className="font-display text-base font-extrabold text-[#1d3526]">
                Collection complete · +{crateReveal.bonusCarrots ?? 60} carrots
              </div>
            )}
            <div className="mt-5 flex w-full gap-2">
              {crateReveal.item && !isOutdoors && (
                <button
                  type="button"
                  onClick={() => {
                    const id = crateReveal.item!.id;
                    setCrateReveal(null);
                    setTab('mine');
                    setMobileExpanded(false);
                    onStartPreview(id);
                  }}
                  className="h-11 flex-1 rounded-xl bg-gradient-to-b from-[#34c768] to-[#23a452] px-4 text-xs font-extrabold text-white shadow-sm active:scale-95"
                >
                  Place Now
                </button>
              )}
              <button
                type="button"
                onClick={() => setCrateReveal(null)}
                className="h-11 flex-1 rounded-xl border border-[#cde3d4] bg-white px-4 text-xs font-extrabold text-[#385c45] active:scale-95"
              >
                Keep
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
