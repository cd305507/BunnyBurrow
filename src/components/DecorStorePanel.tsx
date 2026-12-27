import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Copy,
  Gift,
  Magnet,
  Paintbrush,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Store,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ROOM_FLOORINGS, ROOM_WALLPAPERS } from '../game/burrowDecor';
import { BURROW_ROOMS } from '../game/burrowMansion';
import {
  DECOR_CATALOG_BY_ID,
  DECOR_ROOM_FILTERS,
  DECOR_TIERS,
  DECOR_TYPE_FILTERS,
  DecorCatalogItem,
  FREE_DECOR_COLORS,
  MYSTERY_CRATE_COST_CARROTS,
  SILLY_PITY_THRESHOLD,
  formatItemPrice,
  getFilteredCatalog,
  getFullSellRefund,
} from '../game/decorCatalog';
import {
  BurrowRoomId,
  DecorRoomTag,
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
  /** Current room inside the mansion, or null when opened from Carpenter's Workshop sign outdoors. */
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
  onOpenMysteryCrate: () => { ok: boolean; itemId?: string; bonusCarrots?: number; wasPity?: boolean; reason?: string };
  onDeselect: () => void;
  onClose: () => void;
}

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
  onDeselect,
  onClose,
}) => {
  const [tab, setTab] = useState<'shop' | 'surfaces' | 'crate'>('shop');
  const [roomFilter, setRoomFilter] = useState<DecorRoomTag | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<DecorTypeTag | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'default' | 'price_asc' | 'price_desc'>('default');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [crateReveal, setCrateReveal] = useState<CrateRevealState | null>(null);
  const [crateMsg, setCrateMsg] = useState<string | null>(null);
  const [buyFeedback, setBuyFeedback] = useState<string | null>(null);

  const ownedSet = useMemo(() => new Set(hud.decor.ownedItemIds), [hud.decor.ownedItemIds]);
  const isOutdoors = activeRoom === null;
  const roomDef = activeRoom ? BURROW_ROOMS[activeRoom] : null;

  const filteredItems = useMemo(
    () =>
      getFilteredCatalog({
        room: roomFilter,
        type: typeFilter,
        search,
        sort,
        onlyOwned,
        ownedIds: ownedSet,
      }),
    [roomFilter, typeFilter, search, sort, onlyOwned, ownedSet],
  );

  const activeEdit = previewPlacement ?? selectedPlacement;
  const activeItem = activeEdit ? DECOR_CATALOG_BY_ID.get(activeEdit.i) ?? null : null;
  const isPreviewMode = Boolean(previewPlacement);
  const activeUnlockedLevel = activeItem ? hud.decor.upgrades?.[activeItem.id] ?? 0 : 0;
  const activeRefund = activeItem ? getFullSellRefund(activeItem, activeEdit?.v ?? 0) : null;

  const canAfford = (item: DecorCatalogItem): boolean => {
    if (item.foundOnly) return false;
    if (item.priceGolden && hud.goldenCarrots < item.priceGolden) return false;
    if (item.priceCarrots && hud.carrots < item.priceCarrots) return false;
    return true;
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

  const pityLeft = Math.max(0, SILLY_PITY_THRESHOLD - (hud.decor.findsWithoutSilly ?? 0));
  const currentWall = activeRoom ? hud.decor.roomWallpapers[activeRoom] ?? '' : '';
  const currentFloor = activeRoom ? hud.decor.roomFloorings[activeRoom] ?? '' : '';

  return (
    <>
      {/* ================================================================
          ONE STORE DOCK — Responsive 3 layouts:
          · Portrait phone (390×844): bottom sheet (max-h-[44dvh])
          · Landscape phone (844×390): right side rail (w-[330px])
          · Desktop (1440×900): wide bottom catalog (max-h-[296px])
         ================================================================ */}
      <div
        data-testid="decor-store-panel"
        className="pointer-events-auto fixed bottom-0 left-0 right-0 z-40 flex max-h-[44dvh] flex-col rounded-t-3xl border-t-2 border-[#e3d2b6] bg-[#fffaf0] text-[#3b2c20] shadow-[0_-8px_28px_rgba(45,28,12,0.22)] sm:bottom-3 sm:left-3 sm:right-3 sm:max-h-[296px] sm:rounded-3xl sm:border-2 landscape:sm:bottom-2 landscape:sm:left-auto landscape:sm:right-2 landscape:sm:top-2 landscape:sm:max-h-none landscape:sm:w-[336px] lg:landscape:bottom-3 lg:landscape:left-3 lg:landscape:right-3 lg:landscape:top-auto lg:landscape:w-auto lg:landscape:max-h-[290px]"
      >
        {/* Top Bar: Title + Carrots Owned + Snap + Undo + Close */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#eadcc4] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#4c9a63] text-white shadow-sm">
              <Store className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-black leading-tight text-[#3b2c20]">
                {isOutdoors ? 'Burrow Furniture Store' : `${roomDef?.shortLabel ?? 'Mansion'} · Decorate`}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#6e5642]">
                <span className="inline-flex items-center gap-0.5 tabular-nums" data-testid="decor-carrots">
                  <CarrotIcon className="h-3.5 w-3.5" /> {hud.carrots}
                </span>
                <span className="inline-flex items-center gap-0.5 tabular-nums">
                  <GoldenCarrotIcon className="h-3.5 w-3.5" /> {hud.goldenCarrots}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isOutdoors && (
              <>
                <button
                  type="button"
                  onClick={onToggleSnap}
                  data-testid="decor-snap-toggle"
                  className={`flex items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-extrabold transition ${
                    hud.decor.snapEnabled
                      ? 'border-[#4c9a63] bg-[#e6f7eb] text-[#1e6a37]'
                      : 'border-[#d7c6ab] bg-white text-[#7b6550]'
                  }`}
                  title="Toggle gentle snapping"
                >
                  <Magnet className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Snap</span>
                </button>
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  data-testid="decor-undo-btn"
                  className="flex items-center gap-1 rounded-xl border border-[#d7c6ab] bg-white px-2 py-1 text-[11px] font-extrabold text-[#4b3828] disabled:opacity-40"
                  title="Undo last move or change"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Undo</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              data-testid="decor-close-btn"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e3c9b5] bg-[#fff0e6] text-[#9b3d25] active:scale-95"
              aria-label="Close store"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Item Edit / Live Free Preview Strip */}
        {activeEdit && activeItem && !isOutdoors && (
          <div
            data-testid="decor-selection-bar"
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#e8d2ad] bg-[#fff2d4] px-3 py-1.5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <DecorCatalogThumb itemId={activeItem.id} variant={activeEdit.v ?? 0} className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-xs font-black text-[#3b2c20]">
                  {activeItem.upgrades?.[activeEdit.v ?? 0]?.name ?? activeItem.name}
                  {isPreviewMode && (
                    <span className="ml-1.5 rounded bg-[#4c9a63] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      TRYING FREE
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-bold text-[#7c5c39]">
                  {activeItem.mount === 'c'
                    ? 'Drag ceiling · Turn/Size below'
                    : activeItem.canSupportStack
                      ? 'Drag floor · Drop clutter on top!'
                      : 'Drag to move · Turn & resize'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {/* Rotate */}
              <button
                type="button"
                onClick={() => onRotateSelected(-15)}
                data-testid="decor-rot-left"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d6c29d] bg-white text-[#4b3828] active:scale-95"
                title="Rotate left"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRotateSelected(15)}
                data-testid="decor-rot-right"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d6c29d] bg-white text-[#4b3828] active:scale-95"
                title="Rotate right"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>

              {/* Size */}
              <button
                type="button"
                onClick={() => onScaleSelected(-0.15)}
                data-testid="decor-scale-down"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d6c29d] bg-white text-[#4b3828] active:scale-95"
                title="Smaller"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onScaleSelected(0.15)}
                data-testid="decor-scale-up"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d6c29d] bg-white text-[#4b3828] active:scale-95"
                title="Bigger"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>

              {/* Free Color Swatches */}
              <div className="mx-0.5 flex items-center gap-0.5">
                {FREE_DECOR_COLORS.slice(0, 6).map((sw) => (
                  <button
                    key={sw.index}
                    type="button"
                    onClick={() => onColorSelected(sw.index)}
                    className={`h-5 w-5 rounded-full border-2 ${
                      (activeEdit.c ?? 0) === sw.index ? 'border-[#3b2c20] scale-110' : 'border-white'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                    title={`${sw.name} (Free)`}
                  />
                ))}
              </div>

              {/* Fun action test */}
              {activeItem.fun && !isPreviewMode && (activeItem.id !== 'plush_sofa' || (activeEdit.v ?? 0) >= 2) && (
                <button
                  type="button"
                  onClick={onTriggerSelectedFun}
                  data-testid="decor-fun-btn"
                  className="flex h-7 items-center gap-1 rounded-lg bg-[#9c4bb8] px-2 text-[11px] font-black text-white active:scale-95"
                >
                  <Sparkles className="h-3 w-3" /> Play
                </button>
              )}

              {/* Upgrade / Switch Style (for upgradeable items like plush_sofa) */}
              {!isPreviewMode && activeItem.upgrades && (
                <div className="flex items-center gap-1">
                  {activeUnlockedLevel < 2 && (() => {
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
                        className="flex h-7 items-center gap-1 rounded-lg bg-[#e09d2c] px-2 text-[11px] font-black text-white disabled:opacity-45 active:scale-95"
                        title={upg?.tagline}
                      >
                        <ArrowUpCircle className="h-3.5 w-3.5" />
                        Lv{nextLv} ({needC})
                      </button>
                    );
                  })()}
                  {activeUnlockedLevel > 0 && (
                    <div className="flex items-center gap-0.5 rounded-lg border border-[#d6c29d] bg-white p-0.5">
                      {([0, 1, 2] as const)
                        .filter((lv) => lv <= activeUnlockedLevel)
                        .map((lv) => (
                          <button
                            key={lv}
                            type="button"
                            onClick={() => onSetItemVariant(activeItem.id, lv)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                              (activeEdit.v ?? 0) === lv
                                ? 'bg-[#3b2c20] text-white'
                                : 'text-[#6e5642]'
                            }`}
                          >
                            {lv === 0 ? 'I' : lv === 1 ? 'II' : 'III'}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* Preview Buy / Cancel OR Placed Actions */}
              {isPreviewMode ? (
                <>
                  <button
                    type="button"
                    onClick={onCancelPreview}
                    data-testid="decor-cancel-preview"
                    className="h-7 rounded-lg border border-[#d6c29d] bg-white px-2.5 text-[11px] font-black text-[#6d4c32]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ok = onBuyPreview();
                      if (ok) {
                        setBuyFeedback(`Placed ${activeItem.name}!`);
                        window.setTimeout(() => setBuyFeedback(null), 1800);
                      } else {
                        setBuyFeedback('Not enough carrots!');
                        window.setTimeout(() => setBuyFeedback(null), 1800);
                      }
                    }}
                    disabled={!ownedSet.has(activeItem.id) && !canAfford(activeItem)}
                    data-testid="decor-buy-preview"
                    className="h-7 rounded-lg bg-[#2e9453] px-3 text-[11px] font-black text-white disabled:opacity-45 active:scale-95"
                  >
                    {ownedSet.has(activeItem.id) && !activeItem.priceCarrots && !activeItem.priceGolden
                      ? 'Place Free'
                      : activeItem.foundOnly
                        ? 'Place Free'
                        : `Buy · ${formatItemPrice(activeItem)}`}
                  </button>
                </>
              ) : (
                <>
                  {!activeItem.foundOnly && (
                    <button
                      type="button"
                      onClick={onDuplicateSelected}
                      disabled={!canAfford(activeItem)}
                      data-testid="decor-duplicate-btn"
                      className="flex h-7 items-center gap-1 rounded-lg border border-[#9fd4b1] bg-[#ebf9ef] px-2 text-[11px] font-black text-[#1d6e3b] disabled:opacity-40"
                      title="Buy & place another copy"
                    >
                      <Copy className="h-3 w-3" /> +1
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onPutAwaySelected}
                    data-testid="decor-putaway-btn"
                    className="h-7 rounded-lg border border-[#d6c29d] bg-white px-2 text-[11px] font-black text-[#5c4632]"
                  >
                    Put Away
                  </button>
                  {activeRefund && (activeRefund.carrots > 0 || activeRefund.goldenCarrots > 0) && (
                    <button
                      type="button"
                      onClick={onSellSelected}
                      data-testid="decor-sell-btn"
                      className="flex h-7 items-center gap-1 rounded-lg border border-[#ebb7a4] bg-[#fff0ea] px-2 text-[11px] font-black text-[#a63d21]"
                      title="Full 100% refund including upgrades!"
                    >
                      <Trash2 className="h-3 w-3" /> Sell +{activeRefund.carrots || activeRefund.goldenCarrots}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onDeselect}
                    className="h-7 rounded-lg bg-[#e8dcc7] px-2 text-[11px] font-black text-[#4b3828]"
                  >
                    Done
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {buyFeedback && (
          <div className="shrink-0 bg-[#2e9453] px-3 py-1 text-center text-[11px] font-black text-white">
            {buyFeedback}
          </div>
        )}

        {/* Store Mode Tabs */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#eadcc4] px-3 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('shop')}
              data-testid="decor-tab-shop"
              className={`rounded-xl px-2.5 py-1 text-xs font-black transition ${
                tab === 'shop' ? 'bg-[#3b2c20] text-white' : 'bg-[#f3e9d6] text-[#5e4733]'
              }`}
            >
              Furniture ({filteredItems.length})
            </button>
            {!isOutdoors && (
              <button
                type="button"
                onClick={() => setTab('surfaces')}
                data-testid="decor-tab-surfaces"
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black transition ${
                  tab === 'surfaces' ? 'bg-[#3b2c20] text-white' : 'bg-[#f3e9d6] text-[#5e4733]'
                }`}
              >
                <Paintbrush className="h-3 w-3" /> Walls & Floor
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('crate')}
              data-testid="decor-tab-crate"
              className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black transition ${
                tab === 'crate' ? 'bg-[#a84c20] text-white' : 'bg-[#ffefd9] text-[#8d421d]'
              }`}
            >
              <Gift className="h-3 w-3" /> Crate ({MYSTERY_CRATE_COST_CARROTS})
            </button>
          </div>

          {isOutdoors && (
            <span className="hidden text-[11px] font-bold text-[#6e5642] sm:inline">
              Visit your Home Burrow to place & drag items!
            </span>
          )}
        </div>

        {/* Body Content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          {tab === 'shop' && (
            <div className="flex flex-col gap-2">
              {/* Compact Filters Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative min-w-[120px] flex-1 max-w-[200px]">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7059]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search..."
                    className="w-full rounded-xl border border-[#ddccb0] bg-white py-1 pl-7 pr-2 text-xs font-semibold text-[#3b2c20] outline-none focus:border-[#4c9a63]"
                  />
                </div>
                <select
                  value={roomFilter}
                  onChange={(e) => setRoomFilter(e.target.value as DecorRoomTag | 'all')}
                  className="rounded-xl border border-[#ddccb0] bg-white px-2 py-1 text-xs font-bold text-[#4b3828]"
                  aria-label="Filter by room"
                >
                  {DECOR_ROOM_FILTERS.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as DecorTypeTag | 'all')}
                  className="rounded-xl border border-[#ddccb0] bg-white px-2 py-1 text-xs font-bold text-[#4b3828]"
                  aria-label="Filter by type"
                >
                  {DECOR_TYPE_FILTERS.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as 'default' | 'price_asc' | 'price_desc')}
                  className="rounded-xl border border-[#ddccb0] bg-white px-2 py-1 text-xs font-bold text-[#4b3828]"
                  aria-label="Sort by price"
                >
                  <option value="default">Silliness</option>
                  <option value="price_asc">Low Price</option>
                  <option value="price_desc">High Price</option>
                </select>
                <button
                  type="button"
                  onClick={() => setOnlyOwned((v) => !v)}
                  className={`rounded-xl border px-2 py-1 text-xs font-black ${
                    onlyOwned
                      ? 'border-[#4c9a63] bg-[#e6f7eb] text-[#1f6a37]'
                      : 'border-[#ddccb0] bg-white text-[#6e5642]'
                  }`}
                >
                  Already Mine
                </button>
              </div>

              {/* Big-Thumbnail Catalog Grid (ALL 8 hero cards in one clean row on desktop!) */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 landscape:sm:grid-cols-2 xl:grid-cols-8 xl:landscape:grid-cols-8">
                {filteredItems.map((item) => {
                  const tier = DECOR_TIERS[item.tier];
                  const owned = ownedSet.has(item.id);
                  const isLockedFound = Boolean(item.foundOnly && !owned);
                  const unlockedLv = hud.decor.upgrades?.[item.id] ?? 0;
                  const selected = previewPlacement?.i === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`decor-card-${item.id}`}
                      onClick={() => {
                        if (isLockedFound) return;
                        if (isOutdoors) return;
                        onStartPreview(item.id);
                      }}
                      className={`group flex flex-col items-center rounded-2xl border-2 p-1.5 text-center transition active:scale-[0.98] ${
                        selected
                          ? 'border-[#2e9453] bg-[#ecfff2] shadow-sm'
                          : isLockedFound
                            ? 'border-dashed border-[#c7b8e8] bg-[#f8f5ff]'
                            : 'border-[#e8d9c0] bg-white hover:border-[#b79a72]'
                      }`}
                    >
                      <div className="relative flex h-14 w-14 items-center justify-center">
                        <DecorCatalogThumb
                          itemId={item.id}
                          variant={item.id === 'plush_sofa' ? unlockedLv : 0}
                          locked={isLockedFound}
                          className="h-14 w-14"
                        />
                        {owned && !isLockedFound && (
                          <span className="absolute -right-1 -top-1 rounded-full bg-[#2e9453] px-1.5 py-0.5 text-[9px] font-black text-white">
                            MINE
                          </span>
                        )}
                      </div>
                      <div className="mt-1 line-clamp-1 w-full text-[11px] font-black text-[#3b2c20]">
                        {isLockedFound ? '??? Mystery' : item.name}
                      </div>
                      <span
                        className="mt-0.5 rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide"
                        style={{
                          backgroundColor: tier.softBgHex,
                          color: tier.colorHex,
                        }}
                      >
                        {tier.label}
                      </span>
                      <div className="mt-1 text-[10px] font-black text-[#6d4e2d]">
                        {isLockedFound ? (
                          <span className="line-clamp-2 font-bold text-[#5d4699]">{item.hint}</span>
                        ) : item.foundOnly ? (
                          'Owned · Place Free'
                        ) : (
                          formatItemPrice(item)
                        )}
                      </div>
                    </button>
                  );
                })}
                {filteredItems.length === 0 && (
                  <div className="col-span-full py-6 text-center text-xs font-bold text-[#7c6550]">
                    No items match those filters yet.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'surfaces' && !isOutdoors && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 text-[11px] font-black uppercase tracking-wide text-[#6e5642]">
                  Wall Color
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {ROOM_WALLPAPERS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onSetWallpaper(w.id)}
                      className={`flex flex-col items-center rounded-xl border-2 p-1.5 ${
                        currentWall === w.id ? 'border-[#3b2c20] bg-[#fff5e2]' : 'border-[#e8d9c0] bg-white'
                      }`}
                    >
                      <span className="h-6 w-full rounded-lg border border-black/10" style={{ backgroundColor: w.swatchHex }} />
                      <span className="mt-1 truncate text-[10px] font-bold text-[#4b3828]">{w.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-[11px] font-black uppercase tracking-wide text-[#6e5642]">
                  Floor Style
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {ROOM_FLOORINGS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onSetFlooring(f.id)}
                      className={`flex flex-col items-center rounded-xl border-2 p-1.5 ${
                        currentFloor === f.id ? 'border-[#3b2c20] bg-[#fff5e2]' : 'border-[#e8d9c0] bg-white'
                      }`}
                    >
                      <span className="h-6 w-full rounded-lg border border-black/10" style={{ backgroundColor: f.swatchHex }} />
                      <span className="mt-1 truncate text-[10px] font-bold text-[#4b3828]">{f.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'crate' && (
            <div className="flex flex-col items-center justify-center gap-2 py-2 sm:flex-row sm:gap-5">
              <div className={crateReveal?.phase === 'wobble' ? 'animate-bounce' : ''}>
                <DecorCatalogThumb itemId="mystery_crate" className="h-20 w-20" />
              </div>
              <div className="max-w-sm text-center sm:text-left">
                <div className="font-display text-base font-black text-[#3b2c20]">
                  Mystery Furniture Crate
                </div>
                <div className="text-xs font-semibold text-[#6e5642]">
                  Always gives an item you don&apos;t own yet — including secret found-only treasures!
                  {pityLeft === 0
                    ? ' Next crate guarantees Silly or wilder!'
                    : ` ${pityLeft} more finds until guaranteed Silly+.`}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <button
                    type="button"
                    data-testid="decor-open-crate-btn"
                    onClick={handleOpenCrate}
                    disabled={crateReveal?.phase === 'wobble'}
                    className="flex items-center gap-1.5 rounded-xl bg-[#a84c20] px-4 py-2 text-xs font-black text-white shadow-sm active:scale-95 disabled:opacity-50"
                  >
                    <Gift className="h-4 w-4" />
                    Open Crate · {MYSTERY_CRATE_COST_CARROTS} carrots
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
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex w-full max-w-xs flex-col items-center rounded-3xl border-2 border-[#e3c898] bg-[#fffaf0] p-5 text-center shadow-2xl">
            <div className="text-[11px] font-black uppercase tracking-wider text-[#9c4bb8]">
              {crateReveal.wasPity ? 'Lucky Pity Pull!' : 'Crate Opened!'}
            </div>
            <div className="my-2">
              <DecorCatalogThumb
                itemId={crateReveal.item ? crateReveal.item.id : 'mystery_crate'}
                className="h-24 w-24"
              />
            </div>
            {crateReveal.item ? (
              <>
                <div className="font-display text-lg font-black text-[#3b2c20]">
                  {crateReveal.item.name}
                </div>
                <span
                  className="mt-1 rounded px-2 py-0.5 text-[10px] font-black uppercase"
                  style={{
                    backgroundColor: DECOR_TIERS[crateReveal.item.tier].softBgHex,
                    color: DECOR_TIERS[crateReveal.item.tier].colorHex,
                  }}
                >
                  {DECOR_TIERS[crateReveal.item.tier].label}
                </span>
                <p className="mt-2 text-xs font-semibold text-[#6e5642]">{crateReveal.item.hint}</p>
              </>
            ) : (
              <div className="font-display text-base font-black text-[#3b2c20]">
                All collected! +{crateReveal.bonusCarrots ?? 60} carrots!
              </div>
            )}
            <div className="mt-4 flex gap-2">
              {crateReveal.item && !isOutdoors && (
                <button
                  type="button"
                  onClick={() => {
                    const id = crateReveal.item!.id;
                    setCrateReveal(null);
                    setTab('shop');
                    onStartPreview(id);
                  }}
                  className="rounded-xl bg-[#2e9453] px-4 py-2 text-xs font-black text-white"
                >
                  Place Now
                </button>
              )}
              <button
                type="button"
                onClick={() => setCrateReveal(null)}
                className="rounded-xl border border-[#d6c29d] bg-white px-4 py-2 text-xs font-black text-[#4b3828]"
              >
                Awesome!
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
