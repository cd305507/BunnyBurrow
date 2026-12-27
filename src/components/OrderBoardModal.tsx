import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  Lock,
  Navigation,
  PackageCheck,
  Sparkles,
  Sprout,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatGardenTimer } from '../game/garden';
import { createOrderBoardChoices } from '../game/storage';
import {
  BunnyAppearance,
  CountrysideOrder,
  GARDEN_MAX_PATCHES,
  GARDEN_PATCH_UNLOCK_COST,
  GARDEN_SEEDS,
  GardenSeedId,
  HudSnapshot,
  QuestCost,
  getGardenLevelInfo,
} from '../game/types';
import { NPCS } from '../game/worldData';
import { MERCHANT_TRADES, MerchantTradeOffer } from '../game/worldEvents';
import {
  BerryIcon,
  CarrotIcon,
  CloverIcon,
  CollectibleIcon,
  CollectibleIconKind,
  GoldenCarrotIcon,
  MushroomIcon,
} from './CollectibleIcons';
import { BunnyPortraitSvg } from './CustomizeModal';

export type VillageMarketTab = 'orders' | 'seeds' | 'trades';

interface OrderBoardModalProps {
  hud: HudSnapshot;
  initialTab?: VillageMarketTab;
  onDeliverOrder: (order: CountrysideOrder) => boolean;
  onDeliverAllReady: () => { count: number; xp: number; score: number };
  onTrackOrder: (order: CountrysideOrder) => void;
  onBuySeed: (seedId: GardenSeedId, qty?: number) => boolean;
  onUnlockPatches: () => boolean;
  onExecuteTrade: (offer: MerchantTradeOffer) => boolean;
  onClose: () => void;
}

interface IngredientRow {
  key: keyof QuestCost;
  iconKind: CollectibleIconKind;
  label: string;
  have: number;
  need: number;
}

const SEED_ORDER: GardenSeedId[] = ['clover', 'carrot', 'berry', 'sunflower', 'golden_carrot'];

const ORDER_NOTES: Record<string, string> = {
  "Hazel's Morning Pastry Batch": 'Fresh out of the oven once we get crisp carrots & sweet berries!',
  "Poppy's Clover Garland": 'Weaving a lucky welcome wreath for all our rescued little bunnies.',
  "Oliver's Trail Provisions": 'Packing warm snacks for a scouting hike toward Whispering Woods.',
  "Barnaby's Starlight Tea": 'Brewing a glowing clover & forest mushroom blend for stargazing.',
  "Maple's Blossom Jam Jars": 'Simmering sunny orchard jam—bring juicy berries & garden carrots!',
  "Bramble's Woodland Stew": 'A hearty kettle of forest mushrooms & sweet root veggies for the square.',
  "Maple's Warm Apple Cider": 'Pressing crisp orchard apples & wild berries for spiced sunset cider!',
  "Hazel's Harvest Apple Pie": 'Baking flaky golden apple pies—fresh orchard apples & carrots please!',
  "Poppy's Meadow Picnic Basket": 'Packing a joyful picnic basket for the rescued bunnies by the brook.',
  "Oliver's Riverfront Lunchbox": 'Stocking up on apples, berries & mushrooms for a riverside boat voyage!',
};

function findRequesterAppearance(requester: string): BunnyAppearance {
  const lower = requester.toLowerCase();
  const match = NPCS.find((n) => lower.includes(n.name.toLowerCase()));
  return (
    match?.appearance ?? {
      furColor: 'honey',
      earStyle: 'upright',
      scarfColor: 'clover',
      hatStyle: 'straw',
      earAccessory: 'none',
      packStyle: 'explorer',
      glasses: 'none',
      eyeColor: 'espresso',
    }
  );
}

function canAffordTrade(hud: HudSnapshot, cost: QuestCost): boolean {
  if ((cost.carrots ?? 0) > hud.carrots) return false;
  if ((cost.goldenCarrots ?? 0) > hud.goldenCarrots) return false;
  if ((cost.berries ?? 0) > hud.berries) return false;
  if ((cost.mushrooms ?? 0) > hud.mushrooms) return false;
  if ((cost.clovers ?? 0) > hud.clovers) return false;
  return true;
}

function SeedIcon({ seedId, className = 'h-6 w-6' }: { seedId: GardenSeedId; className?: string }) {
  if (seedId === 'sunflower') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        {Array.from({ length: 10 }).map((_, idx) => (
          <ellipse
            key={idx}
            cx="12"
            cy="4.5"
            rx="2.1"
            ry="4"
            fill="#ffd02b"
            stroke="#c47f00"
            strokeWidth="0.7"
            transform={`rotate(${idx * 36} 12 12)`}
          />
        ))}
        <circle cx="12" cy="12" r="4.6" fill="#5e3619" stroke="#3b200d" strokeWidth="1" />
      </svg>
    );
  }
  return <CollectibleIcon kind={seedId} className={className} />;
}

export function OrderBoardModal({
  hud,
  initialTab = 'orders',
  onDeliverOrder,
  onDeliverAllReady,
  onTrackOrder,
  onBuySeed,
  onUnlockPatches,
  onExecuteTrade,
  onClose,
}: OrderBoardModalProps) {
  const [tab, setTab] = useState<VillageMarketTab>(initialTab);
  const [stampedIds, setStampedIds] = useState<string[]>([]);
  const [sessionTotal, setSessionTotal] = useState<{ count: number; xp: number; score: number }>({
    count: 0,
    xp: 0,
    score: 0,
  });
  const [lastTradeNote, setLastTradeNote] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const orders = useMemo(
    () => createOrderBoardChoices(hud.ordersCompleted),
    [hud.ordersCompleted],
  );

  const getRows = (cost: QuestCost): IngredientRow[] => {
    const rows: IngredientRow[] = [];
    if (cost.carrots) {
      rows.push({
        key: 'carrots',
        iconKind: 'carrots',
        label: 'Carrots',
        have: hud.carrots,
        need: cost.carrots,
      });
    }
    if (cost.goldenCarrots) {
      rows.push({
        key: 'goldenCarrots',
        iconKind: 'goldenCarrots',
        label: 'Golden',
        have: hud.goldenCarrots,
        need: cost.goldenCarrots,
      });
    }
    if (cost.berries) {
      rows.push({
        key: 'berries',
        iconKind: 'berries',
        label: 'Berries',
        have: hud.berries,
        need: cost.berries,
      });
    }
    if (cost.mushrooms) {
      rows.push({
        key: 'mushrooms',
        iconKind: 'mushrooms',
        label: 'Mushrooms',
        have: hud.mushrooms,
        need: cost.mushrooms,
      });
    }
    if (cost.clovers) {
      rows.push({
        key: 'clovers',
        iconKind: 'clovers',
        label: 'Clovers',
        have: hud.clovers,
        need: cost.clovers,
      });
    }
    if (cost.apples) {
      rows.push({
        key: 'apples',
        iconKind: 'apples',
        label: 'Apples',
        have: hud.apples,
        need: cost.apples,
      });
    }
    return rows;
  };

  const readyOrders = orders.filter((o) => getRows(o.cost).every((r) => r.have >= r.need));
  const affordableTradesCount = MERCHANT_TRADES.filter((o) => canAffordTrade(hud, o.cost)).length;

  const gInfo = getGardenLevelInfo(hud.garden.totalHarvests);
  const canExpand = hud.garden.unlockedPatches < GARDEN_MAX_PATCHES;
  const canAffordExpand = hud.carrots >= GARDEN_PATCH_UNLOCK_COST;

  const handleDeliverSingle = (order: CountrysideOrder) => {
    if (stampedIds.length > 0) return;
    setStampedIds([order.id]);
    window.setTimeout(() => {
      const ok = onDeliverOrder(order);
      if (ok) {
        setSessionTotal((prev) => ({
          count: prev.count + 1,
          xp: prev.xp + order.xpReward,
          score: prev.score + order.scoreReward,
        }));
      }
      setStampedIds([]);
    }, 220);
  };

  const handleDeliverAll = () => {
    if (stampedIds.length > 0 || readyOrders.length === 0) return;
    setStampedIds(readyOrders.map((o) => o.id));
    window.setTimeout(() => {
      const res = onDeliverAllReady();
      if (res.count > 0) {
        setSessionTotal((prev) => ({
          count: prev.count + res.count,
          xp: prev.xp + res.xp,
          score: prev.score + res.score,
        }));
      }
      setStampedIds([]);
    }, 240);
  };

  const handleTrade = (offer: MerchantTradeOffer) => {
    if (onExecuteTrade(offer)) {
      setLastTradeNote(`Swapped for ${offer.title} (${offer.rewardLabel})`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#183828]/50 p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[min(88vh,640px)] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] border-2 border-[#a4dfba] bg-[#fffef9] text-[#1d3526] shadow-2xl">
        {/* Storybook Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#dff0e5] bg-[#f4fbf6] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#27a85a] text-white shadow-sm">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight text-[#1d3526] sm:text-xl">
                Cloverfield Village Market
              </h2>
              <p className="truncate text-xs font-semibold text-[#4e6f5b]">
                {hud.ordersCompleted} orders delivered · Garden Lv.{gInfo.level} · One stop for
                orders, seeds &amp; trades
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Village Market"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#cde6d6] bg-white text-[#2f573f] transition-colors hover:bg-[#ebf8f0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean 3-Tab Segmented Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5f1e9] bg-[#fafdf9] px-4 py-2.5 sm:px-5">
          <div className="inline-flex items-center gap-1 rounded-xl bg-[#eaf4ee] p-1">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors sm:text-[13px] ${
                tab === 'orders'
                  ? 'bg-white text-[#1d3526] shadow-sm'
                  : 'text-[#4c6b58] hover:text-[#1d3526]'
              }`}
            >
              <ClipboardList className="h-4 w-4 text-[#27a85a]" />
              <span>Orders{readyOrders.length > 0 ? ` (${readyOrders.length})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('seeds')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors sm:text-[13px] ${
                tab === 'seeds'
                  ? 'bg-white text-[#1d3526] shadow-sm'
                  : 'text-[#4c6b58] hover:text-[#1d3526]'
              }`}
            >
              <Sprout className="h-4 w-4 text-[#27a85a]" />
              <span>Seeds &amp; Garden</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('trades')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors sm:text-[13px] ${
                tab === 'trades'
                  ? 'bg-white text-[#1d3526] shadow-sm'
                  : 'text-[#4c6b58] hover:text-[#1d3526]'
              }`}
            >
              <ArrowLeftRight className="h-4 w-4 text-[#c97416]" />
              <span>Trades{affordableTradesCount > 0 ? ` (${affordableTradesCount})` : ''}</span>
            </button>
          </div>

          {tab === 'orders' && readyOrders.length > 0 && (
            <button
              type="button"
              disabled={stampedIds.length > 0}
              onClick={handleDeliverAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#27a85a] px-3.5 text-xs font-extrabold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#1f914c] active:scale-[0.98]"
            >
              <Layers className="h-4 w-4" />
              <span>Deliver All Ready ({readyOrders.length})</span>
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'orders' && (
            <div className="space-y-4">
              {sessionTotal.count > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#bfe6cd] bg-[#eefbf2] px-4 py-2.5 text-xs font-extrabold text-[#1c6b3a]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <PackageCheck className="h-4 w-4 text-[#27a85a]" />
                    Delivered {sessionTotal.count} {sessionTotal.count === 1 ? 'order' : 'orders'}{' '}
                    this visit (+{sessionTotal.xp} XP · +{sessionTotal.score} pts)
                  </span>
                  <span className="text-[11px] font-semibold text-[#3f7553]">
                    New slips cycle in automatically
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 items-stretch gap-3.5 md:grid-cols-3">
                {orders.map((order) => {
                  const rows = getRows(order.cost);
                  const isReady = rows.every((r) => r.have >= r.need);
                  const isFeatured = hud.activeOrder?.id === order.id;
                  const isStamped = stampedIds.includes(order.id);
                  const portrait = findRequesterAppearance(order.requester);
                  const note =
                    ORDER_NOTES[order.title] ??
                    'Drop your fresh harvest right into the woven basket!';

                  return (
                    <div
                      key={order.id}
                      className={`relative flex h-full min-h-[288px] flex-col justify-between rounded-2xl border p-4 transition-colors ${
                        isReady
                          ? 'border-[#7fd39e] bg-[#f7fdf9] shadow-sm'
                          : 'border-[#e4e9e1] bg-white'
                      }`}
                    >
                      {isStamped && (
                        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#fffef9]/80">
                          <div className="-rotate-6 rounded-2xl border-2 border-[#27a85a] bg-[#edfff3] px-4 py-2 text-center shadow-md">
                            <p className="font-display text-base font-black text-[#187a40]">
                              Delivered!
                            </p>
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-2.5 border-b border-[#edf2eb] pb-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e2ebe4] bg-[#fafdf9]">
                            <BunnyPortraitSvg appearance={portrait} className="h-10 w-10" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-bold text-[#617d6b]">
                              {order.requester}
                            </p>
                            <h3 className="font-display text-sm font-extrabold leading-snug text-[#1d3526]">
                              {order.title}
                            </h3>
                          </div>
                        </div>

                        <p className="mt-2.5 line-clamp-2 min-h-[32px] text-xs font-medium leading-snug text-[#566e5f]">
                          &ldquo;{note}&rdquo;
                        </p>

                        <div className="mt-3 space-y-1.5">
                          {rows.map((row) => {
                            const met = row.have >= row.need;
                            return (
                              <div
                                key={row.key}
                                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                                  met
                                    ? 'border-[#a4dfba] bg-[#eefcf2] text-[#176e38]'
                                    : 'border-[#e8ece6] bg-[#fafcf9] text-[#4e6356]'
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <CollectibleIcon kind={row.iconKind} className="h-4 w-4 shrink-0" />
                                  <span>{row.label}</span>
                                </div>
                                <div className="flex items-center gap-1 font-mono text-[11px] font-extrabold tabular-nums">
                                  <span>
                                    {Math.min(row.have, row.need)}/{row.need}
                                  </span>
                                  {met && <CheckCircle2 className="h-3.5 w-3.5 text-[#27a85a]" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-4 border-t border-[#edf2eb] pt-3">
                        <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-[#6c7d72] tabular-nums">
                          <span className="inline-flex items-center gap-1 text-[#b56d09]">
                            <Sparkles className="h-3.5 w-3.5" />+{order.xpReward} XP
                          </span>
                          <span>+{order.scoreReward} pts</span>
                        </div>

                        {isReady ? (
                          <button
                            type="button"
                            disabled={stampedIds.length > 0}
                            onClick={() => handleDeliverSingle(order)}
                            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#27a85a] px-3 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#1f914c] active:scale-[0.98]"
                          >
                            <PackageCheck className="h-4 w-4" />
                            <span>Deliver Goods</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onTrackOrder(order);
                              onClose();
                            }}
                            className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition-colors ${
                              isFeatured
                                ? 'border-[#e6a62e] bg-[#fff5db] text-[#8a520e]'
                                : 'border-[#d6e3da] bg-white text-[#2f523c] hover:bg-[#f2faf5]'
                            }`}
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            <span>{isFeatured ? 'Pinned to Compass' : 'Pin & Gather'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'seeds' && (
            <div className="space-y-3.5">
              {/* Burrow Garden Expansion Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d5eadc] bg-[#f4fbf6] p-4">
                <div>
                  <div className="text-sm font-extrabold text-[#1d3526] tabular-nums">
                    Burrow Garden · {hud.garden.unlockedPatches} / {GARDEN_MAX_PATCHES} Patches
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[#4d6e5a]">
                    {canExpand
                      ? 'Add 3 more raised soil beds right outside your Home Burrow.'
                      : 'All 12 garden patches are unlocked.'}
                  </p>
                </div>
                {canExpand ? (
                  <button
                    type="button"
                    disabled={!canAffordExpand}
                    onClick={() => onUnlockPatches()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#27a85a] px-4 text-xs font-extrabold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#1f914c] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Unlock +3 Patches</span>
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      (<CarrotIcon className="h-3.5 w-3.5" />
                      {GARDEN_PATCH_UNLOCK_COST})
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1b7a40]">
                    <Check className="h-4 w-4" /> Fully Expanded
                  </span>
                )}
              </div>

              {hud.carrots < 3 && (
                <div className="flex items-center gap-2 rounded-2xl border border-[#f2d396] bg-[#fffaf0] px-4 py-2.5 text-xs font-semibold text-[#8c520d]">
                  <CarrotIcon className="h-4 w-4 shrink-0" />
                  <span>
                    Pick up 3 crisp carrots around Cloverfield Village—Lucky Clover seeds start at
                    just 3 carrots.
                  </span>
                </div>
              )}

              {/* Seed Catalog */}
              <div className="space-y-2.5">
                {SEED_ORDER.map((seedId) => {
                  const def = GARDEN_SEEDS[seedId];
                  const owned = hud.garden.seeds[seedId] ?? 0;
                  const unlocked = gInfo.level >= def.unlockGardenLevel;
                  const price = def.costCarrots;
                  const canBuy1 = price !== null && unlocked && hud.carrots >= price;
                  const canBuy5 = price !== null && unlocked && hud.carrots >= price * 5;

                  return (
                    <div
                      key={seedId}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center ${
                        unlocked && price !== null
                          ? 'border-[#dbeae0] bg-white'
                          : 'border-[#e6ece8] bg-[#f7faf8]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f1f9f3]">
                          <SeedIcon seedId={seedId} className="h-7 w-7" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="text-sm font-extrabold text-[#1d3526]">{def.name}</span>
                            <span className="text-xs font-bold text-[#2b7547] tabular-nums">
                              In Pouch: {owned}
                            </span>
                            {seedId === 'sunflower' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#b45309]">
                                <Sun className="h-3 w-3" /> Full Garden = +1 Brigade Bunny
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#51725d] tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatGardenTimer(def.growDurationSec)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{def.yieldLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>+{def.xpReward} XP</span>
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-[#5e7867]">
                            {def.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {price === null ? (
                          <span className="text-xs font-bold text-[#94580d]">
                            Garden Quest Reward
                          </span>
                        ) : !unlocked ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5e7566]">
                            <Lock className="h-3.5 w-3.5" />
                            Garden Lv.{def.unlockGardenLevel}
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={!canBuy1}
                              onClick={() => onBuySeed(seedId, 1)}
                              className="inline-flex h-10 items-center gap-1 rounded-xl bg-[#27a85a] px-3.5 text-xs font-extrabold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#1f914c] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 tabular-nums"
                            >
                              <span>Buy 1</span>
                              <CarrotIcon className="h-3.5 w-3.5" />
                              <span>{price}</span>
                            </button>
                            <button
                              type="button"
                              disabled={!canBuy5}
                              onClick={() => onBuySeed(seedId, 5)}
                              className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#9adbb2] bg-[#f1fcf5] px-3 text-xs font-extrabold whitespace-nowrap text-[#196e3b] transition-colors hover:bg-[#e1f8ea] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 tabular-nums"
                            >
                              <span>Buy 5</span>
                              <CarrotIcon className="h-3.5 w-3.5" />
                              <span>{price * 5}</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'trades' && (
            <div className="space-y-3">
              {lastTradeNote && (
                <div className="flex items-center gap-2 rounded-2xl border border-[#a4dfba] bg-[#eefbf2] px-4 py-2.5 text-xs font-extrabold text-[#18733c]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#27a85a]" />
                  <span>{lastTradeNote}</span>
                </div>
              )}

              <p className="text-xs font-semibold text-[#557260]">
                Pippin&apos;s Valley Swaps · Trade extra forage for golden carrots, bundles, and
                bonus XP.
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {MERCHANT_TRADES.map((offer) => {
                  const ok = canAffordTrade(hud, offer.cost);
                  return (
                    <div
                      key={offer.id}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
                        ok ? 'border-[#bde6cb] bg-white shadow-sm' : 'border-[#e4ebe6] bg-[#fafcf9]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-sm font-extrabold text-[#1d3526]">
                            {offer.title}
                          </h3>
                          <span className="shrink-0 text-xs font-extrabold text-[#b36606]">
                            {offer.rewardLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#587061]">{offer.subtitle}</p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2ee] pt-3">
                        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs font-extrabold tabular-nums">
                          {offer.cost.carrots && (
                            <span className="inline-flex items-center gap-1 text-[#c25408]">
                              <CarrotIcon className="h-3.5 w-3.5" />
                              {hud.carrots}/{offer.cost.carrots}
                            </span>
                          )}
                          {offer.cost.goldenCarrots && (
                            <span className="inline-flex items-center gap-1 text-[#a87000]">
                              <GoldenCarrotIcon className="h-3.5 w-3.5" />
                              {hud.goldenCarrots}/{offer.cost.goldenCarrots}
                            </span>
                          )}
                          {offer.cost.berries && (
                            <span className="inline-flex items-center gap-1 text-[#bd295c]">
                              <BerryIcon className="h-3.5 w-3.5" />
                              {hud.berries}/{offer.cost.berries}
                            </span>
                          )}
                          {offer.cost.mushrooms && (
                            <span className="inline-flex items-center gap-1 text-[#b55c09]">
                              <MushroomIcon className="h-3.5 w-3.5" />
                              {hud.mushrooms}/{offer.cost.mushrooms}
                            </span>
                          )}
                          {offer.cost.clovers && (
                            <span className="inline-flex items-center gap-1 text-[#188740]">
                              <CloverIcon className="h-3.5 w-3.5" />
                              {hud.clovers}/{offer.cost.clovers}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!ok}
                          onClick={() => handleTrade(offer)}
                          className={`h-9 rounded-xl px-4 text-xs font-extrabold whitespace-nowrap transition-colors ${
                            ok
                              ? 'bg-[#27a85a] text-white shadow-sm hover:bg-[#1f914c] active:scale-[0.98]'
                              : 'cursor-not-allowed bg-[#e9efeb] text-[#7c9184]'
                          }`}
                        >
                          {ok ? 'Swap' : 'Need More'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Satchel Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dff0e5] bg-[#f4fbf6] px-4 py-2.5 text-xs font-extrabold text-[#2a4a36] sm:px-5">
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#c25408]" title="Carrots">
              <CollectibleIcon kind="carrot" className="h-4 w-4" />
              {hud.carrots}
            </span>
            <span className="inline-flex items-center gap-1 text-[#a87000]" title="Golden Carrots">
              <GoldenCarrotIcon className="h-4 w-4" />
              {hud.goldenCarrots}
            </span>
            <span className="inline-flex items-center gap-1 text-[#bd295c]" title="Wild Berries">
              <CollectibleIcon kind="berry" className="h-4 w-4" />
              {hud.berries}
            </span>
            <span className="inline-flex items-center gap-1 text-[#b55c09]" title="Mushrooms">
              <CollectibleIcon kind="mushroom" className="h-4 w-4" />
              {hud.mushrooms}
            </span>
            <span className="inline-flex items-center gap-1 text-[#188740]" title="Lucky Clovers">
              <CollectibleIcon kind="clover" className="h-4 w-4" />
              {hud.clovers}
            </span>
            <span className="inline-flex items-center gap-1 text-[#c92a2a]" title="Apples">
              <CollectibleIcon kind="apple" className="h-4 w-4" />
              {hud.apples}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-[#cde6d6] bg-white px-4 text-xs font-extrabold whitespace-nowrap text-[#244a32] transition-colors hover:bg-[#ebf8f0]"
          >
            {sessionTotal.count > 0 && tab === 'orders' ? 'Done & Toss Into Basket' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
