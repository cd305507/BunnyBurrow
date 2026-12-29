import { CheckCircle2, Compass, Home, Lock, Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DECOR_CATALOG,
  DECOR_FIND_SOURCE_LABELS,
  DECOR_TIERS,
  DecorCatalogItem,
  DecorFindSource,
} from '../game/decorCatalog';
import {
  GRAND_LODGE_BATHHOUSE_ID,
  GRAND_LODGE_COSTUME_ATTIC_ID,
  GRAND_LODGE_OBSERVATORY_ID,
  GRAND_LODGE_TOY_WORKSHOP_ID,
} from '../game/grandLodgeRooms';
import { BATHHOUSE_TREASURES } from '../game/lodgeRoomsExtra';
import { TOP_ROOM_TREASURES } from '../game/lodgeTopRooms';
import { DecorTypeTag, HudSnapshot, LODGE_KEEPSAKES } from '../game/types';
import { DecorCatalogThumb } from './DecorCatalogThumb';

interface DecorCollectionModalProps {
  hud: HudSnapshot;
  highlightItemId?: string | null;
  onClose: () => void;
}

type CollectionTab = 'mine' | 'lodge' | 'world' | 'shop';
type OwnedFilter = 'all' | 'owned' | 'missing';
type MineSourceFilter = 'all' | 'finds' | 'shop';

const TYPE_OPTIONS: Array<{ id: DecorTypeTag | 'all'; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'seating', label: 'Seating' },
  { id: 'beds', label: 'Beds' },
  { id: 'tables', label: 'Tables' },
  { id: 'lights', label: 'Lights' },
  { id: 'rugs', label: 'Rugs' },
  { id: 'plants', label: 'Plants' },
  { id: 'wall', label: 'Wall' },
  { id: 'ceiling', label: 'Ceiling' },
  { id: 'clutter', label: 'Decor' },
  { id: 'weird', label: 'Wild' },
];

const TIER_ACCENT: Record<DecorCatalogItem['tier'], string> = {
  cozy: '#2c7a4b',
  fancy: '#9c6c18',
  silly: '#c45b1a',
  ridiculous: '#8a2b6e',
  unhinged: '#be185d',
};

const WORLD_SOURCE_ORDER: Array<{
  key: Exclude<DecorFindSource, 'lodge'> | 'mystery';
  title: string;
  subtitle: string;
}> = [
  {
    key: 'chests',
    title: 'Treasure Chests',
    subtitle: 'Found inside wooden chests scattered across meadows, hills, and woods.',
  },
  {
    key: 'fishing',
    title: 'Fishing & Ponds',
    subtitle: 'Reeled up alongside rare catches at rivers, lakes, and ponds.',
  },
  {
    key: 'garden',
    title: 'Burrow Garden',
    subtitle: 'Harvested while growing and tending crops in your home garden.',
  },
  {
    key: 'orders',
    title: 'Village Market Orders',
    subtitle: 'Bonus furniture gifted by grateful villagers when completing orders.',
  },
  {
    key: 'minigames',
    title: 'Mini-Games & Courses',
    subtitle: 'Earned from Hop Dash courses, Hop-Run, Corn Derby, and Bunny Brigade.',
  },
  {
    key: 'digging',
    title: 'Burrow Room Excavations',
    subtitle: 'Signature centerpieces unlocked as you dig out new rooms in your Burrow.',
  },
  {
    key: 'mystery',
    title: 'Mystery Crates & Rare Finds',
    subtitle: 'Surprises inside Mystery Furniture Crates and world finds.',
  },
];

const LODGE_ROOM_GROUPS: Array<{
  roomId: string;
  title: string;
  subtitle: string;
  treasures: ReadonlyArray<{ id: string; name: string; accentHex: number }>;
}> = [
  {
    roomId: GRAND_LODGE_BATHHOUSE_ID,
    title: 'Bubble Bathhouse',
    subtitle: 'First Balcony · Search spots, bubble duck challenge & 6 bathhouse shelf treasures',
    treasures: BATHHOUSE_TREASURES,
  },
  {
    roomId: GRAND_LODGE_OBSERVATORY_ID,
    title: 'Starlight Observatory',
    subtitle: 'Top Balcony · Search spots, constellation challenge & 6 starlight shelf treasures',
    treasures: TOP_ROOM_TREASURES[GRAND_LODGE_OBSERVATORY_ID],
  },
  {
    roomId: GRAND_LODGE_COSTUME_ATTIC_ID,
    title: 'Costume Attic',
    subtitle: 'Top Balcony · Search spots, portrait dress-up challenge & 6 backstage treasures',
    treasures: TOP_ROOM_TREASURES[GRAND_LODGE_COSTUME_ATTIC_ID],
  },
  {
    roomId: GRAND_LODGE_TOY_WORKSHOP_ID,
    title: 'Toy Workshop',
    subtitle: 'Top Balcony · Search spots, toy train repair challenge & 6 workshop treasures',
    treasures: TOP_ROOM_TREASURES[GRAND_LODGE_TOY_WORKSHOP_ID],
  },
];

function getCatalogSourceLabel(item: DecorCatalogItem): string {
  if (item.findSource === 'lodge') {
    if (item.lodgeRoomId === GRAND_LODGE_BATHHOUSE_ID) return 'Lodge · Bubble Bathhouse';
    if (item.lodgeRoomId === GRAND_LODGE_OBSERVATORY_ID) return 'Lodge · Observatory';
    if (item.lodgeRoomId === GRAND_LODGE_COSTUME_ATTIC_ID) return 'Lodge · Costume Attic';
    if (item.lodgeRoomId === GRAND_LODGE_TOY_WORKSHOP_ID) return 'Lodge · Toy Workshop';
    return 'Grand Hare Lodge';
  }
  if (item.findSource) return DECOR_FIND_SOURCE_LABELS[item.findSource];
  if (item.foundOnly) return 'Mystery Crates';
  if (item.priceGolden) return `Shop · ${item.priceGolden} Golden`;
  if (item.priceCarrots) return `Shop · ${item.priceCarrots} Carrots`;
  return 'Burrow Starter';
}

function isLodgeItem(item: DecorCatalogItem): boolean {
  return item.findSource === 'lodge' || Boolean(item.lodgeRoomId);
}

function isShopItem(item: DecorCatalogItem): boolean {
  return !item.foundOnly && !item.findSource && !item.lodgeRoomId;
}

function isWorldFindItem(item: DecorCatalogItem): boolean {
  return !isShopItem(item) && !isLodgeItem(item);
}

function hexNumToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export function DecorCollectionModal({
  hud,
  highlightItemId = null,
  onClose,
}: DecorCollectionModalProps) {
  const initialTab: CollectionTab = useMemo(() => {
    if (highlightItemId) {
      const target = DECOR_CATALOG.find((i) => i.id === highlightItemId);
      if (target) {
        if (isLodgeItem(target)) return 'lodge';
        return 'mine';
      }
    }
    return 'mine';
  }, [highlightItemId]);

  const [tab, setTab] = useState<CollectionTab>(initialTab);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<DecorTypeTag | 'all'>('all');
  const [ownedFilter, setOwnedFilter] = useState<OwnedFilter>('all');
  const [mineSource, setMineSource] = useState<MineSourceFilter>('all');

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

  const placedCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const placements of Object.values(hud.decor.freePlacements ?? {})) {
      if (!placements) continue;
      for (const p of placements) {
        map.set(p.i, (map.get(p.i) ?? 0) + 1);
      }
    }
    return map;
  }, [hud.decor.freePlacements]);

  const foundKeepsakesSet = useMemo(() => {
    const s = new Set<string>(hud.lodge.foundKeepsakes ?? []);
    for (const id of hud.decor.lodgeKeepsakes ?? []) s.add(id);
    return s;
  }, [hud.lodge.foundKeepsakes, hud.decor.lodgeKeepsakes]);

  // Summary counts
  const {
    ownedCatalogCount,
    lodgeFurnitureItems,
    lodgeFurnitureOwned,
    worldFindItems,
    worldFindOwned,
    shopItems,
    shopOwned,
    totalRoomTreasuresFound,
    totalRoomTreasuresMax,
  } = useMemo(() => {
    const lodgeList = DECOR_CATALOG.filter(isLodgeItem);
    const worldList = DECOR_CATALOG.filter(isWorldFindItem);
    const shopList = DECOR_CATALOG.filter(isShopItem);
    let roomFound = 0;
    let roomMax = 0;
    for (const grp of LODGE_ROOM_GROUPS) {
      roomMax += grp.treasures.length;
      const foundList = hud.lodge.roomTreasures?.[grp.roomId] ?? [];
      roomFound += grp.treasures.filter((t) => foundList.includes(t.id)).length;
    }
    return {
      ownedCatalogCount: DECOR_CATALOG.filter((i) => ownedSet.has(i.id)).length,
      lodgeFurnitureItems: lodgeList,
      lodgeFurnitureOwned: lodgeList.filter((i) => ownedSet.has(i.id)).length,
      worldFindItems: worldList,
      worldFindOwned: worldList.filter((i) => ownedSet.has(i.id)).length,
      shopItems: shopList,
      shopOwned: shopList.filter((i) => ownedSet.has(i.id)).length,
      totalRoomTreasuresFound: roomFound,
      totalRoomTreasuresMax: roomMax,
    };
  }, [ownedSet, hud.lodge.roomTreasures]);

  const query = search.trim().toLowerCase();

  const matchesSearchAndType = (item: DecorCatalogItem): boolean => {
    if (typeFilter !== 'all' && item.type !== typeFilter) return false;
    if (!query) return true;
    const hay = `${item.name} ${item.tier} ${item.type} ${item.hint} ${getCatalogSourceLabel(item)}`.toLowerCase();
    return hay.includes(query);
  };

  // Tab 1: My Collection (owned items, Lodge & World Finds prioritized before Shop items!)
  const myOwnedItems = useMemo(() => {
    const list = DECOR_CATALOG.filter((item) => {
      if (!ownedSet.has(item.id)) return false;
      if (mineSource === 'finds' && isShopItem(item)) return false;
      if (mineSource === 'shop' && !isShopItem(item)) return false;
      return matchesSearchAndType(item);
    });
    return list.sort((a, b) => {
      if (highlightItemId) {
        if (a.id === highlightItemId && b.id !== highlightItemId) return -1;
        if (b.id === highlightItemId && a.id !== highlightItemId) return 1;
      }
      const rank = (it: DecorCatalogItem) => (isLodgeItem(it) ? 0 : isWorldFindItem(it) ? 1 : 2);
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name);
    });
  }, [ownedSet, mineSource, highlightItemId, typeFilter, query]);

  // Tab 2: Lodge Hall furniture (non-room-specific)
  const lodgeHallItems = useMemo(() => {
    return lodgeFurnitureItems
      .filter((item) => !item.lodgeRoomId)
      .filter((item) => {
        if (ownedFilter === 'owned' && !ownedSet.has(item.id)) return false;
        if (ownedFilter === 'missing' && ownedSet.has(item.id)) return false;
        return matchesSearchAndType(item);
      })
      .sort((a, b) => {
        if (highlightItemId) {
          if (a.id === highlightItemId) return -1;
          if (b.id === highlightItemId) return 1;
        }
        return (ownedSet.has(b.id) ? 1 : 0) - (ownedSet.has(a.id) ? 1 : 0);
      });
  }, [lodgeFurnitureItems, ownedFilter, ownedSet, highlightItemId, typeFilter, query]);

  // Tab 4: Shop items
  const filteredShopItems = useMemo(() => {
    return shopItems
      .filter((item) => {
        if (ownedFilter === 'owned' && !ownedSet.has(item.id)) return false;
        if (ownedFilter === 'missing' && ownedSet.has(item.id)) return false;
        return matchesSearchAndType(item);
      })
      .sort((a, b) => {
        const ao = ownedSet.has(a.id) ? 1 : 0;
        const bo = ownedSet.has(b.id) ? 1 : 0;
        if (ao !== bo) return bo - ao;
        const pa = a.priceGolden ? 1000 + a.priceGolden * 100 : a.priceCarrots ?? 0;
        const pb = b.priceGolden ? 1000 + b.priceGolden * 100 : b.priceCarrots ?? 0;
        return pa - pb;
      });
  }, [shopItems, ownedFilter, ownedSet, typeFilter, query]);

  const renderFurnitureCard = (item: DecorCatalogItem) => {
    const owned = ownedSet.has(item.id);
    const stored = Math.max(0, Math.floor(hud.decor.storedCounts?.[item.id] ?? 0));
    const placed = placedCounts.get(item.id) ?? 0;
    const totalCopies = Math.max(owned ? 1 : 0, stored + placed);
    const isHighlighted = Boolean(highlightItemId && item.id === highlightItemId);
    const tierLabel = DECOR_TIERS[item.tier]?.label ?? item.tier;
    const tierColor = TIER_ACCENT[item.tier] ?? '#4b6e58';

    return (
      <div
        key={item.id}
        className={`flex flex-col justify-between rounded-2xl border p-3 transition ${
          isHighlighted
            ? 'border-[#e09d1f] bg-[#fffaf0] ring-2 ring-[#f6cf70]'
            : owned
              ? 'border-[#d8e9de] bg-white'
              : 'border-dashed border-[#cdd9d1] bg-[#f7faf8]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border ${
              owned
                ? 'border-[#e5f1e9] bg-[#f6fcf8]'
                : 'border-[#dce5df] bg-[#eef3f0]'
            }`}
          >
            <DecorCatalogThumb itemId={item.id} locked={!owned} className="h-12 w-12" />
          </div>

          <div className="flex flex-col items-end gap-0.5 text-right">
            {owned ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#18793c] tabular-nums">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {isHighlighted ? 'Just Won' : totalCopies > 1 ? `×${totalCopies}` : 'Owned'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#687a6f]">
                <Lock className="h-3 w-3 shrink-0" />
                Locked
              </span>
            )}
            <span
              className="text-[11px] font-bold"
              style={{ color: owned ? tierColor : '#7a8a80' }}
            >
              {tierLabel}
            </span>
          </div>
        </div>

        <div className="mt-2.5">
          <p
            className={`text-[13px] font-extrabold leading-snug ${
              owned ? 'text-[#1b3324]' : 'text-[#5b6c61]'
            }`}
          >
            {item.name}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#546e5e]">
            {owned
              ? placed > 0
                ? `${getCatalogSourceLabel(item)} · ${placed} placed${stored > 0 ? `, ${stored} stored` : ''}`
                : stored > 0
                  ? `${getCatalogSourceLabel(item)} · ${stored} ready to place`
                  : getCatalogSourceLabel(item)
              : item.hint}
          </p>
        </div>
      </div>
    );
  };

  const progressPct = Math.round((ownedCatalogCount / Math.max(1, DECOR_CATALOG.length)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#15281c]/65 p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[26px] border-2 border-[#8fd6a8] bg-[#fffdf8] text-[#1b3324] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#d8ece0] bg-[#f3fbf6] px-4 py-3.5 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#27a855] text-white sm:h-10 sm:w-10">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-extrabold text-[#1b3324] sm:text-xl">
                  Burrow Decor Collection
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-bold text-[#4a6b56] tabular-nums sm:text-xs">
                  <span>
                    {ownedCatalogCount} of {DECOR_CATALOG.length} Furniture ({progressPct}%)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Lodge: {lodgeFurnitureOwned}/{lodgeFurnitureItems.length} Furniture,{' '}
                    {foundKeepsakesSet.size}/{LODGE_KEEPSAKES.length} Keepsakes,{' '}
                    {totalRoomTreasuresFound}/{totalRoomTreasuresMax} Room Treasures
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-2.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-[#dceee2]">
              <div
                className="h-full rounded-full bg-[#27a855] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Decor Collection"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c7e2d1] bg-white text-[#355943] transition hover:bg-[#eaf7ef]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Primary Navigation Tabs (4 clear mutually exclusive spaces) */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#e2f0e7] bg-white px-4 py-2.5 sm:px-6">
          {(
            [
              {
                id: 'mine',
                label: 'My Collection',
                count: `${ownedCatalogCount}`,
                Icon: Sparkles,
              },
              {
                id: 'lodge',
                label: 'Grand Hare Lodge',
                count: `${lodgeFurnitureOwned}/${lodgeFurnitureItems.length}`,
                Icon: Home,
              },
              {
                id: 'world',
                label: 'World Finds',
                count: `${worldFindOwned}/${worldFindItems.length}`,
                Icon: Compass,
              },
              {
                id: 'shop',
                label: 'Furniture Shop',
                count: `${shopOwned}/${shopItems.length}`,
                Icon: ShoppingBag,
              },
            ] as const
          ).map(({ id, label, count, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-[13px] ${
                  active
                    ? 'bg-[#1b3324] text-white'
                    : 'bg-[#f2f8f4] text-[#355843] hover:bg-[#e5f3ea]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
                <span
                  className={`tabular-nums ${active ? 'text-[#9ce8b6]' : 'text-[#5b7a67]'}`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Unified Search & Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e8f2ec] bg-[#f8fcf9] px-4 py-2 sm:px-6">
          <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#648270]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search furniture by name or room..."
              className="h-9 w-full rounded-xl border border-[#d4e5da] bg-white pl-8 pr-7 text-xs font-semibold text-[#1b3324] placeholder:text-[#7c9486] focus:border-[#27a855] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#648270] hover:text-[#1b3324]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as DecorTypeTag | 'all')}
            aria-label="Filter by furniture type"
            className="h-9 rounded-xl border border-[#d4e5da] bg-white px-2.5 text-xs font-bold text-[#2b4c38] focus:border-[#27a855] focus:outline-none"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          {tab === 'mine' ? (
            <div className="flex items-center gap-1 rounded-xl border border-[#d4e5da] bg-white p-0.5">
              {(
                [
                  { id: 'all', label: 'All Owned' },
                  { id: 'finds', label: 'Lodge & Finds' },
                  { id: 'shop', label: 'Shop' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMineSource(opt.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                    mineSource === opt.id
                      ? 'bg-[#27a855] text-white'
                      : 'text-[#486855] hover:bg-[#eef8f1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-1 rounded-xl border border-[#d4e5da] bg-white p-0.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'owned', label: 'Collected' },
                  { id: 'missing', label: 'Missing' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOwnedFilter(opt.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                    ownedFilter === opt.id
                      ? 'bg-[#27a855] text-white'
                      : 'text-[#486855] hover:bg-[#eef8f1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* TAB 1: MY COLLECTION */}
          {tab === 'mine' && (
            <>
              {myOwnedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#cbe2d2] bg-[#f7fcf9] px-6 py-12 text-center">
                  <p className="font-display text-sm font-extrabold text-[#2a4a36] sm:text-base">
                    No matching furniture in your collection yet
                  </p>
                  <p className="mt-1 max-w-sm text-xs font-semibold text-[#5b7967]">
                    Clear your filter or explore the Grand Hare Lodge, Treasure Chests, and Carpenter Furniture Shop to collect pieces for your Burrow Mansion.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="mb-3 text-xs font-semibold text-[#53705e]">
                    Showing {myOwnedItems.length} owned items · Grand Hare Lodge &amp; World Finds appear first. Open Decorate inside your Burrow Mansion to place any of these.
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {myOwnedItems.map(renderFurnitureCard)}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: GRAND HARE LODGE (All Lodge Furniture + Keepsakes + Room Treasure Shelves) */}
          {tab === 'lodge' && (
            <div className="space-y-7">
              {/* Section A: Grand Hall Fireplace Keepsakes */}
              <section>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e4efe8] pb-2">
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#1b3324] sm:text-base">
                      Grand Hall Fireplace Keepsakes
                    </h3>
                    <p className="text-xs font-semibold text-[#577362]">
                      Found by searching cupboards, chests, and trunks across the Lodge · Displayed on the Hall Fireplace &amp; Burrow Trophy Shelf
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#1c7c41] tabular-nums">
                    {foundKeepsakesSet.size} / {LODGE_KEEPSAKES.length} Found
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {LODGE_KEEPSAKES.map((ks) => {
                    const found = foundKeepsakesSet.has(ks.id);
                    return (
                      <div
                        key={ks.id}
                        className={`rounded-xl border p-2.5 ${
                          found
                            ? 'border-[#d6e9dd] bg-white'
                            : 'border-dashed border-[#cdd9d1] bg-[#f7faf8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: found ? ks.accentHex : '#cdd6d0' }}
                          />
                          {found ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#18793c]" />
                          ) : (
                            <Lock className="h-3 w-3 text-[#7a8b80]" />
                          )}
                        </div>
                        <p
                          className={`mt-1.5 text-xs font-extrabold leading-snug ${
                            found ? 'text-[#1b3324]' : 'text-[#627368]'
                          }`}
                        >
                          {ks.name}
                        </p>
                        <p className="mt-0.5 text-[10.5px] font-semibold leading-snug text-[#5a7364]">
                          {found
                            ? 'Displayed on the Fireplace & Burrow Trophy Shelf'
                            : 'Search Lodge spots to discover'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Section B: Grand Hall Mansion Furniture */}
              <section>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e4efe8] pb-2">
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#1b3324] sm:text-base">
                      Grand Hall &amp; Wing Furniture
                    </h3>
                    <p className="text-xs font-semibold text-[#577362]">
                      Burrow Mansion furniture discovered when searching Grand Hare Lodge spots
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#1c7c41] tabular-nums">
                    {lodgeFurnitureItems.filter((i) => !i.lodgeRoomId && ownedSet.has(i.id)).length}{' '}
                    / {lodgeFurnitureItems.filter((i) => !i.lodgeRoomId).length} Collected
                  </span>
                </div>
                {lodgeHallItems.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {lodgeHallItems.map(renderFurnitureCard)}
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-[#607a6a]">
                    No Grand Hall furniture matches the current filter.
                  </p>
                )}
              </section>

              {/* Section C: Themed Wing Rooms (4 furniture rewards + 6 room shelf treasures each) */}
              {LODGE_ROOM_GROUPS.map((grp) => {
                const roomFurnitureAll = lodgeFurnitureItems.filter(
                  (i) => i.lodgeRoomId === grp.roomId,
                );
                const roomFurnitureFiltered = roomFurnitureAll.filter((item) => {
                  if (ownedFilter === 'owned' && !ownedSet.has(item.id)) return false;
                  if (ownedFilter === 'missing' && ownedSet.has(item.id)) return false;
                  return matchesSearchAndType(item);
                });
                const roomFurnitureOwnedCount = roomFurnitureAll.filter((i) =>
                  ownedSet.has(i.id),
                ).length;
                const foundTreasures = new Set(hud.lodge.roomTreasures?.[grp.roomId] ?? []);
                const foundTreasureCount = grp.treasures.filter((t) =>
                  foundTreasures.has(t.id),
                ).length;

                return (
                  <section
                    key={grp.roomId}
                    className="rounded-2xl border border-[#dcece2] bg-[#fafdfb] p-3.5 sm:p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-extrabold text-[#1b3324] sm:text-base">
                          {grp.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#577362]">{grp.subtitle}</p>
                      </div>
                      <div className="text-xs font-extrabold text-[#1c7c41] tabular-nums">
                        {roomFurnitureOwnedCount}/{roomFurnitureAll.length} Furniture ·{' '}
                        {foundTreasureCount}/{grp.treasures.length} Shelf Treasures
                      </div>
                    </div>

                    {/* Room Shelf Treasures strip */}
                    <div className="mb-3.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                      {grp.treasures.map((tr) => {
                        const got = foundTreasures.has(tr.id);
                        return (
                          <div
                            key={tr.id}
                            className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 ${
                              got
                                ? 'border-[#d6e9dd] bg-white text-[#1b3324]'
                                : 'border-dashed border-[#cedad2] bg-[#f4f8f5] text-[#66786d]'
                            }`}
                          >
                            <span
                              className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                              style={{ backgroundColor: got ? hexNumToCss(tr.accentHex) : '#cbd5ce' }}
                            />
                            <span className="truncate text-[11px] font-bold">
                              {got ? tr.name : 'Undiscovered'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Room-Exclusive Burrow Furniture Rewards */}
                    {roomFurnitureFiltered.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {roomFurnitureFiltered.map(renderFurnitureCard)}
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-[#607a6a]">
                        No furniture in {grp.title} matches the current filter.
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* TAB 3: WORLD FINDS (Cleanly grouped by activity source) */}
          {tab === 'world' && (
            <div className="space-y-6">
              {WORLD_SOURCE_ORDER.map((group) => {
                const groupAll = worldFindItems.filter((item) =>
                  group.key === 'mystery'
                    ? !item.findSource
                    : item.findSource === group.key,
                );
                if (groupAll.length === 0) return null;
                const groupOwnedCount = groupAll.filter((i) => ownedSet.has(i.id)).length;
                const visible = groupAll
                  .filter((item) => {
                    if (ownedFilter === 'owned' && !ownedSet.has(item.id)) return false;
                    if (ownedFilter === 'missing' && ownedSet.has(item.id)) return false;
                    return matchesSearchAndType(item);
                  })
                  .sort((a, b) => (ownedSet.has(b.id) ? 1 : 0) - (ownedSet.has(a.id) ? 1 : 0));

                if (visible.length === 0) return null;

                return (
                  <section key={group.key}>
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e4efe8] pb-2">
                      <div>
                        <h3 className="font-display text-sm font-extrabold text-[#1b3324] sm:text-base">
                          {group.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#577362]">{group.subtitle}</p>
                      </div>
                      <span className="text-xs font-extrabold text-[#1c7c41] tabular-nums">
                        {groupOwnedCount} / {groupAll.length} Collected
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {visible.map(renderFurnitureCard)}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* TAB 4: FURNITURE SHOP */}
          {tab === 'shop' && (
            <>
              {filteredShopItems.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#cbe2d2] bg-[#f7fcf9] px-6 py-10 text-center">
                  <p className="font-display text-sm font-extrabold text-[#2a4a36]">
                    No shop furniture matches your search or filter
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {filteredShopItems.map(renderFurnitureCard)}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
