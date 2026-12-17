import {
  Anchor,
  Check,
  CheckCircle2,
  Compass,
  Fish,
  Flag,
  Flame,
  Lock,
  Paintbrush,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Waves,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  BOAT_CATALOG,
  BOAT_DECORS,
  BOAT_FLAGS,
  BOAT_ORDER,
  BOAT_PAINTS,
  RIVER_QUESTS,
  RIVER_RACE_BRONZE_SEC,
  RIVER_RACE_GOLD_SEC,
  RIVER_RACE_SILVER_SEC,
  RIVER_RING_TRAILS,
  SUNKEN_CHESTS,
} from '../game/riverData';
import {
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatTypeId,
  HudSnapshot,
} from '../game/types';
import { CarrotIcon } from './CollectibleIcons';

interface TackleShopModalProps {
  hud: HudSnapshot;
  onUnlockBoat: (boatId: BoatTypeId) => boolean;
  onSelectFavoriteBoat: (boatId: BoatTypeId) => void;
  onSetBoatPaint: (paintId: BoatPaintId) => boolean;
  onSetBoatFlag: (flagId: BoatFlagId) => boolean;
  onSetBoatDecor: (decorId: BoatDecorId) => boolean;
  onSummonBoat: () => boolean;
  onStartRiverRace: () => boolean;
  onStartPieFerry: () => boolean;
  onClose: () => void;
}

type ShopTab = 'boats' | 'customize' | 'quests';

export function TackleShopModal({
  hud,
  onUnlockBoat,
  onSelectFavoriteBoat,
  onSetBoatPaint,
  onSetBoatFlag,
  onSetBoatDecor,
  onSummonBoat,
  onStartRiverRace,
  onStartPieFerry,
  onClose,
}: TackleShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('boats');
  const boating = hud.boating;

  const paintKeys = Object.keys(BOAT_PAINTS) as BoatPaintId[];
  const flagKeys = Object.keys(BOAT_FLAGS) as BoatFlagId[];
  const decorKeys = Object.keys(BOAT_DECORS) as BoatDecorId[];

  const bestMedal =
    boating.bestRiverRaceTime === null
      ? null
      : boating.bestRiverRaceTime <= RIVER_RACE_GOLD_SEC
        ? 'Gold'
        : boating.bestRiverRaceTime <= RIVER_RACE_SILVER_SEC
          ? 'Silver'
          : boating.bestRiverRaceTime <= RIVER_RACE_BRONZE_SEC
            ? 'Bronze'
            : 'Finisher';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f2c33]/45 p-3 sm:p-4">
      <div className="flex max-h-[91vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-[#67c4d6] bg-[#f8fdfe] text-[#14333b] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#d2eef3] bg-gradient-to-r from-[#e5f8fc] via-[#f1fcfe] to-[#fff8eb] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#1995ad] text-white shadow-sm">
              <Anchor className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#14333b] sm:text-xl">
                Toad&apos;s Tackle &amp; Boat Shop
              </h2>
              <p className="text-[11px] font-semibold text-[#3c6b75]">
                Bramble River Fleet · Custom Paints &amp; River Adventures
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-[#f5c787] bg-white px-2.5 py-1 shadow-sm">
              <CarrotIcon className="h-4 w-4" />
              <span className="font-mono text-xs font-extrabold text-[#c95308] tabular-nums">
                {hud.carrots}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-[#3c6b75] transition-colors hover:bg-[#ddf4f8] hover:text-[#14333b]"
              aria-label="Close boat shop"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#dcf0f4] bg-white px-4 py-2.5 sm:px-6">
          {(
            [
              { id: 'boats', label: 'Boats & Race', icon: Waves },
              { id: 'customize', label: 'Paint & Flags', icon: Paintbrush },
              {
                id: 'quests',
                label: `Quests (${boating.completedRiverQuests.length}/${RIVER_QUESTS.length})`,
                icon: Compass,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
                  active
                    ? 'bg-[#1995ad] text-white shadow-sm'
                    : 'border border-[#d8eef2] bg-[#f3fbfd] text-[#2c5c66] hover:bg-[#e5f6fa]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {tab === 'boats' && (
            <>
              {/* Quick River Activities Launcher */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl border-2 border-[#ffd47a] bg-[#fffaf0] p-3.5 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Trophy className="h-4 w-4 text-[#d97706]" />
                        <h3 className="text-xs font-extrabold text-[#14333b]">
                          Bramble River Race
                        </h3>
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-[#5c5138]">
                        Waterfall → Village Dock · Gold &le; {RIVER_RACE_GOLD_SEC}s unlocks Captain Hat!
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] font-extrabold text-[#b45309]">
                        {boating.bestRiverRaceTime !== null
                          ? `Best: ${boating.bestRiverRaceTime.toFixed(2)}s (${bestMedal})`
                          : `Bronze ${RIVER_RACE_BRONZE_SEC}s · Silver ${RIVER_RACE_SILVER_SEC}s · Gold ${RIVER_RACE_GOLD_SEC}s`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartRiverRace();
                      onClose();
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#f59e0b] px-3 py-2 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#d97706]"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>Launch River Race</span>
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border-2 border-[#a8e2c4] bg-[#f2fdf7] p-3.5 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Timer className="h-4 w-4 text-[#1f9d55]" />
                      <h3 className="text-xs font-extrabold text-[#14333b]">
                        Hazel&apos;s Warm Pie Ferry
                      </h3>
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-[#3b614d]">
                      Deliver fresh baked pies downstream to Meadow Picnic Dock before they cool (75s)!
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onStartPieFerry();
                          onClose();
                        }}
                        className="flex-1 rounded-xl bg-[#22a055] px-3 py-2 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#1a8746]"
                      >
                        Start Ferry
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSummonBoat();
                          onClose();
                        }}
                        className="rounded-xl border border-[#8bd4ae] bg-white px-3 py-2 text-xs font-extrabold text-[#1a7a42] transition-colors hover:bg-[#e7faef]"
                      >
                        Summon Boat
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 5 Drivable Boats Grid */}
              <div className="space-y-2.5">
                {BOAT_ORDER.map((id) => {
                  const spec = BOAT_CATALOG[id];
                  const unlocked = boating.unlockedBoats.includes(id);
                  const isFav = boating.favoriteBoat === id;
                  const levelEligible =
                    spec.unlockLevel !== undefined && hud.levelInfo.level >= spec.unlockLevel;
                  const canAfford = hud.carrots >= spec.unlockCostCarrots;

                  const speedPct = Math.min(100, Math.round((spec.boostSpeed / 29) * 100));
                  const turnPct = Math.min(100, Math.round((spec.turnRate / 3.5) * 100));
                  const rapidsPct = Math.min(100, Math.round(spec.rapidsStability * 100));

                  return (
                    <div
                      key={id}
                      className={`rounded-2xl border-2 p-3.5 transition-colors ${
                        isFav
                          ? 'border-[#1995ad] bg-[#eefafd]'
                          : unlocked
                            ? 'border-[#d2eef3] bg-white'
                            : 'border-[#e4ecee] bg-[#f7fafb]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                              style={{ backgroundColor: spec.accentHex }}
                            />
                            <h3 className="font-display text-sm font-bold text-[#14333b]">
                              {spec.name}
                            </h3>
                            {isFav && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#1995ad] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                <Star className="h-2.5 w-2.5 fill-current" />
                                Home Dock Favorite
                              </span>
                            )}
                            {spec.passengerSeats >= 3 && (
                              <span className="rounded-full bg-[#e6faef] px-2 py-0.5 text-[10px] font-extrabold text-[#167d42]">
                                Seats {spec.passengerSeats} Baby Bunnies
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] font-medium text-[#466c75]">
                            {spec.tagline}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {unlocked ? (
                            isFav ? (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-[#daf4f9] px-3 py-1.5 text-xs font-extrabold text-[#126e80]">
                                <Check className="h-3.5 w-3.5" />
                                Equipped
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSelectFavoriteBoat(id)}
                                className="rounded-xl bg-[#1995ad] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#137c91]"
                              >
                                Set Favorite
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              disabled={!levelEligible && !canAfford}
                              onClick={() => onUnlockBoat(id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-sm ${
                                levelEligible
                                  ? 'bg-[#22a055] text-white hover:bg-[#1a8746]'
                                  : canAfford
                                    ? 'bg-[#ff8c24] text-white hover:bg-[#e57816]'
                                    : 'cursor-not-allowed bg-[#d8e3e6] text-[#6d858c]'
                              }`}
                            >
                              {levelEligible ? (
                                <>
                                  <Sparkles className="h-3.5 w-3.5" />
                                  <span>Claim Lv {spec.unlockLevel} Free</span>
                                </>
                              ) : (
                                <>
                                  <CarrotIcon className="h-3.5 w-3.5" />
                                  <span>Unlock ({spec.unlockCostCarrots})</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Mini Stat Bars */}
                      <div className="mt-3 grid grid-cols-3 gap-2.5 text-[10px] font-bold text-[#466c75]">
                        <div>
                          <div className="flex justify-between">
                            <span>Top Speed</span>
                            <span>{Math.round(spec.boostSpeed * 1.9)} km/h</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                            <div
                              className="h-full rounded-full bg-[#ff8c24]"
                              style={{ width: `${speedPct}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span>Handling</span>
                            <span>{turnPct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                            <div
                              className="h-full rounded-full bg-[#22a055]"
                              style={{ width: `${turnPct}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span>Rapids Grip</span>
                            <span>{rapidsPct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                            <div
                              className="h-full rounded-full bg-[#1995ad]"
                              style={{ width: `${rapidsPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'customize' && (
            <div className="space-y-5">
              {/* Boat Hull Paint */}
              <div>
                <h3 className="text-xs font-extrabold text-[#3c6b75]">Hull Paint Colors</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {paintKeys.map((pid) => {
                    const p = BOAT_PAINTS[pid];
                    const owned = boating.unlockedPaints.includes(pid);
                    const active = boating.paintColor === pid;
                    const canBuy = hud.carrots >= p.costCarrots;
                    return (
                      <button
                        key={pid}
                        type="button"
                        disabled={!owned && !canBuy}
                        onClick={() => onSetBoatPaint(pid)}
                        className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#1995ad] bg-[#e9f9fc]'
                            : owned
                              ? 'border-[#d8eef2] bg-white hover:bg-[#f2fbfd]'
                              : canBuy
                                ? 'border-[#f5d29c] bg-[#fffaf0] hover:bg-[#fff2d9]'
                                : 'cursor-not-allowed border-[#e4ecee] bg-[#f5f8f9] opacity-70'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex h-7 w-7 shrink-0 overflow-hidden rounded-full border border-black/15">
                            <span className="w-1/2" style={{ backgroundColor: p.hullHex }} />
                            <span className="w-1/2" style={{ backgroundColor: p.trimHex }} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-[#14333b]">
                              {p.name}
                            </p>
                            <p className="text-[10px] font-bold text-[#4c717a]">
                              {active ? 'Active' : owned ? 'Owned' : `${p.costCarrots} Carrots`}
                            </p>
                          </div>
                        </div>
                        {active ? (
                          <Check className="h-4 w-4 shrink-0 text-[#1995ad]" />
                        ) : !owned ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#8ca3a8]" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stern Flags */}
              <div>
                <h3 className="text-xs font-extrabold text-[#3c6b75]">Stern Pennant Flags</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {flagKeys.map((fid) => {
                    const f = BOAT_FLAGS[fid];
                    const owned = boating.unlockedFlags.includes(fid);
                    const active = boating.flagStyle === fid;
                    const canBuy = hud.carrots >= f.costCarrots;
                    return (
                      <button
                        key={fid}
                        type="button"
                        disabled={!owned && !canBuy}
                        onClick={() => onSetBoatFlag(fid)}
                        className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#1995ad] bg-[#e9f9fc]'
                            : owned
                              ? 'border-[#d8eef2] bg-white hover:bg-[#f2fbfd]'
                              : canBuy
                                ? 'border-[#f5d29c] bg-[#fffaf0] hover:bg-[#fff2d9]'
                                : 'cursor-not-allowed border-[#e4ecee] bg-[#f5f8f9] opacity-70'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-black/15"
                            style={{ backgroundColor: f.primaryHex, color: f.accentHex }}
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-[#14333b]">
                              {f.name}
                            </p>
                            <p className="text-[10px] font-bold text-[#4c717a]">
                              {active ? 'Active' : owned ? 'Owned' : `${f.costCarrots} Carrots`}
                            </p>
                          </div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-[#1995ad]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Boat Decorations */}
              <div>
                <h3 className="text-xs font-extrabold text-[#3c6b75]">Deck Decorations</h3>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {decorKeys.map((did) => {
                    const d = BOAT_DECORS[did];
                    const owned = boating.unlockedDecors.includes(did);
                    const active = boating.decorStyle === did;
                    const canBuy = hud.carrots >= d.costCarrots;
                    return (
                      <button
                        key={did}
                        type="button"
                        disabled={!owned && !canBuy}
                        onClick={() => onSetBoatDecor(did)}
                        className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-3 text-left transition-colors ${
                          active
                            ? 'border-[#1995ad] bg-[#e9f9fc]'
                            : owned
                              ? 'border-[#d8eef2] bg-white hover:bg-[#f2fbfd]'
                              : canBuy
                                ? 'border-[#f5d29c] bg-[#fffaf0] hover:bg-[#fff2d9]'
                                : 'cursor-not-allowed border-[#e4ecee] bg-[#f5f8f9] opacity-70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#14333b]">{d.name}</p>
                          <p className="mt-0.5 text-[10.5px] font-medium text-[#4c717a]">
                            {d.description}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-xl bg-white/90 px-2.5 py-1 text-[10.5px] font-extrabold text-[#1995ad]">
                          {active ? 'Active' : owned ? 'Equip' : `${d.costCarrots} 🥕`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-4">
              {/* River Exploration Counters */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-[#d2eef3] bg-white p-3 text-center">
                  <p className="font-mono text-base font-extrabold text-[#1995ad] tabular-nums">
                    {boating.completedRingTrails.length}/{RIVER_RING_TRAILS.length}
                  </p>
                  <p className="text-[10.5px] font-bold text-[#4c717a]">Ring Trails</p>
                </div>
                <div className="rounded-2xl border border-[#f5d29c] bg-[#fffaf0] p-3 text-center">
                  <p className="font-mono text-base font-extrabold text-[#c96a08] tabular-nums">
                    {boating.openedChests.length}/{SUNKEN_CHESTS.length}
                  </p>
                  <p className="text-[10.5px] font-bold text-[#6e5628]">Sunken Chests</p>
                </div>
                <div className="rounded-2xl border border-[#a8e2c4] bg-[#f2fdf7] p-3 text-center">
                  <p className="font-mono text-base font-extrabold text-[#1f9d55] tabular-nums">
                    {boating.islandBabyRescued ? 'Rescued!' : '0/1'}
                  </p>
                  <p className="text-[10.5px] font-bold text-[#3b614d]">Island Baby</p>
                </div>
              </div>

              {/* All 6 River Quests */}
              <div className="space-y-2">
                {RIVER_QUESTS.map((q) => {
                  const done = boating.completedRiverQuests.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className={`flex items-start gap-3 rounded-2xl border-2 p-3 ${
                        done
                          ? 'border-[#86dba4] bg-[#eefcf3]'
                          : 'border-[#d8eef2] bg-white'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          done ? 'bg-[#22a055] text-white' : 'bg-[#e5f4f7] text-[#1995ad]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Waves className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <p className="text-xs font-extrabold text-[#14333b]">{q.title}</p>
                          <span className="font-mono text-[10px] font-extrabold text-[#1995ad]">
                            +{q.xpReward} XP · +{q.carrotReward} 🥕
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-[#4c717a]">
                          {q.description}
                        </p>
                        <p className="mt-1 text-[10.5px] font-extrabold text-[#1f9d55]">
                          {q.unlockRewardLabel}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Fishing Preview Card (Tie-in to upcoming Fishing Update!) */}
              <div className="rounded-2xl border-2 border-dashed border-[#7ec8d9] bg-[#eefafd] p-4">
                <div className="flex items-center gap-2">
                  <Fish className="h-5 w-5 text-[#1995ad]" />
                  <h3 className="font-display text-sm font-bold text-[#14333b]">
                    Toad&apos;s Fishing Tackle &amp; Pinecrest Lake (Coming Soon!)
                  </h3>
                </div>
                <p className="mt-1 text-[11px] font-medium text-[#3c6b75]">
                  Old Toad is carving bamboo rods and tying clover lures! Soon you&apos;ll be able to
                  cast right from any boat on Bramble River and Pinecrest Mountain Lake to reel in
                  rare river trout, starlight koi, and golden minnows.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#d2eef3] bg-white px-4 py-3 sm:px-6">
          <p className="text-[11px] font-semibold text-[#4c717a]">
            Controls: WASD / Joystick to steer · Shift / Boost to surge upstream · E to Hop In/Out
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl bg-[#1995ad] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#137c91]"
          >
            Set Sail!
          </button>
        </div>
      </div>
    </div>
  );
}
