import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Crown,
  Droplets,
  Fish,
  Heart,
  Lock,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  FISH_SPECIES,
  FISHING_GOALS,
  FishSpeciesDef,
  RARITY_META,
} from '../game/fishingData';
import { formatGardenTimer, getPatchGrowthStatus } from '../game/garden';
import { FishingWaterBody } from '../game/riverData';
import {
  BabyBunnyDef,
  FUR_PALETTES,
  FishingSaveState,
  GARDEN_MAX_PATCHES,
  GARDEN_SEEDS,
  GardenSaveState,
  GardenSeedId,
  LEVEL_MILESTONES,
  LEVEL_TITLE_TIERS,
  LevelInfo,
  MAX_PLAYER_LEVEL,
  RegionId,
  SCARF_PALETTES,
  getGardenLevelInfo,
} from '../game/types';
import { BABY_BUNNIES } from '../game/worldData';
import { FishIllustrationSvg } from './FishIllustrations';

interface JournalModalProps {
  levelInfo: LevelInfo;
  totalXp: number;
  rescuedBabies: string[];
  completedQuests: string[];
  brigadeStartingSquad: number;
  garden: GardenSaveState;
  fishing: FishingSaveState;
  sunflowerBrigadeBonus: boolean;
  initialPage?: 'bunnies' | 'fish' | 'garden' | 'levels';
  onOpenBrigade: () => void;
  onOpenSeedShop: () => void;
  onClose: () => void;
}

const REGION_LABELS: Record<RegionId, string> = {
  village: 'Cloverfield Village',
  meadows: 'Buttercup Meadows',
  woods: 'Whispering Woods',
  orchard: 'Blossom Orchard',
  ridge: 'Starlight Ridge',
  mountain: 'Pinecrest Lake & Peaks',
};

const MILESTONES = [
  { count: 6, label: 'Sunbeam Scarf', detail: 'New scarf color' },
  { count: 12, label: 'Acorn Cap', detail: 'New explorer hat' },
  { count: 18, label: "Hazel's Cake", detail: 'Celebration quest' },
  { count: 24, label: 'Burrow Guardian', detail: '+1 Golden Carrot & Title' },
];

const GARDEN_UNLOCK_MILESTONES = [
  { level: 2, harvests: 3, label: 'Wild Berry Seeds', detail: "Oliver's Stall" },
  { level: 3, harvests: 6, label: 'Sunflower Seeds', detail: '+30 XP & Bonus' },
  { level: 5, harvests: 15, label: 'Cozy Scarecrow', detail: 'Garden Decor' },
];

const SEED_EMOJI: Record<GardenSeedId, string> = {
  clover: '🍀',
  carrot: '🥕',
  berry: '🫐',
  sunflower: '🌻',
  golden_carrot: '✨🥕',
};

const BabyPortraitSvg: React.FC<{ baby: BabyBunnyDef; rescued: boolean }> = ({
  baby,
  rescued,
}) => {
  const fur = FUR_PALETTES[baby.furColor] ?? FUR_PALETTES.cream;
  const scarf = SCARF_PALETTES[baby.scarfColor] ?? SCARF_PALETTES.clover;

  if (!rescued) {
    return (
      <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
        <path
          d="M 26 29 C 21.5 22 17.5 13 19.2 7 C 20.5 3.2 26.5 3.2 28.2 7.5 C 30.2 13.5 30 22 29.8 28 Z"
          fill="#cbd5cb"
        />
        <path
          d="M 38 29 C 42.5 22 46.5 13 44.8 7 C 43.5 3.2 37.5 3.2 35.8 7.5 C 33.8 13.5 34 22 34.2 28 Z"
          fill="#cbd5cb"
        />
        <circle cx="32" cy="39" r="16" fill="#cbd5cb" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="16"
          fontWeight="900"
          fill="#6b7f70"
        >
          ?
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
      <path
        d="M 26 28 C 21.5 21 17.5 12.2 19.2 6.5 C 20.5 2.8 26.6 2.8 28.3 7.2 C 30.2 13 30 21.5 29.8 27.5 Z"
        fill={fur.primary}
        stroke="#274331"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M 26 25 C 23.2 19.5 20.8 13.2 21.8 9.2 C 22.6 7.0 25.6 7.0 26.5 9.4 C 27.6 13.5 27.8 19.5 28 24.5 Z"
        fill={fur.innerEar}
      />
      <path
        d="M 38 28 C 42.5 21 46.5 12.2 44.8 6.5 C 43.5 2.8 37.4 2.8 35.7 7.2 C 33.8 13 34 21.5 34.2 27.5 Z"
        fill={fur.primary}
        stroke="#274331"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M 38 25 C 40.8 19.5 43.2 13.2 42.2 9.2 C 41.4 7.0 38.4 7.0 37.5 9.4 C 36.4 13.5 36.2 19.5 36 24.5 Z"
        fill={fur.innerEar}
      />
      <circle
        cx="32"
        cy="37"
        r="15.5"
        fill={fur.primary}
        stroke="#274331"
        strokeWidth="1.8"
      />
      <ellipse cx="32" cy="41.5" rx="9.5" ry="7.5" fill={fur.belly} />
      <circle cx="25.5" cy="35.5" r="2.3" fill="#1e1511" />
      <circle cx="38.5" cy="35.5" r="2.3" fill="#1e1511" />
      <circle cx="26.2" cy="34.7" r="0.8" fill="#ffffff" />
      <circle cx="39.2" cy="34.7" r="0.8" fill="#ffffff" />
      <ellipse cx="21.5" cy="39.5" rx="2.5" ry="1.4" fill="#f49aa6" opacity="0.7" />
      <ellipse cx="42.5" cy="39.5" rx="2.5" ry="1.4" fill="#f49aa6" opacity="0.7" />
      <ellipse cx="32" cy="39.5" rx="2.6" ry="1.8" fill="#f27d8e" />
      {/* Tiny scarf */}
      <rect
        x="19"
        y="48"
        width="26"
        height="7"
        rx="3.5"
        fill={scarf.hex}
        stroke="#274331"
        strokeWidth="1.5"
      />
      <rect x="37" y="52" width="5.5" height="8" rx="2.5" fill={scarf.hex} stroke="#274331" strokeWidth="1.4" />
    </svg>
  );
};

export const JournalModal: React.FC<JournalModalProps> = ({
  levelInfo,
  totalXp,
  rescuedBabies,
  completedQuests,
  brigadeStartingSquad,
  garden,
  fishing,
  sunflowerBrigadeBonus,
  initialPage = 'bunnies',
  onOpenBrigade,
  onOpenSeedShop,
  onClose,
}) => {
  const [page, setPage] = useState<'bunnies' | 'fish' | 'garden' | 'levels'>(initialPage);
  const [regionFilter, setRegionFilter] = useState<'all' | RegionId>('all');
  const [fishFilter, setFishFilter] = useState<'all' | FishingWaterBody | 'surprise'>('all');
  const [selectedFish, setSelectedFish] = useState<FishSpeciesDef | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (page !== 'garden') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [page]);

  const rescuedSet = useMemo(() => new Set(rescuedBabies), [rescuedBabies]);
  const rescuedCount = rescuedBabies.length;
  const totalCount = BABY_BUNNIES.length;
  const find3Done = completedQuests.includes('find_3_babies');
  const cakeDone = completedQuests.includes('hazel_celebration_cake');

  const discoveredFishCount = useMemo(
    () => Object.keys(fishing.records).length,
    [fishing.records],
  );
  const filteredFish = useMemo(() => {
    if (fishFilter === 'all') return FISH_SPECIES;
    if (fishFilter === 'surprise') return FISH_SPECIES.filter((f) => f.isSurprise);
    return FISH_SPECIES.filter((f) => f.habitats.includes(fishFilter));
  }, [fishFilter]);

  const gInfo = getGardenLevelInfo(garden.totalHarvests);
  const qFirstCarrot = completedQuests.includes('garden_first_carrot');
  const qHarvest10 = completedQuests.includes('garden_harvest_10');
  const qGiantCrop = completedQuests.includes('garden_giant_crop');

  const filteredBabies = useMemo(
    () =>
      regionFilter === 'all'
        ? BABY_BUNNIES
        : BABY_BUNNIES.filter((b) => b.region === regionFilter),
    [regionFilter],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102418]/75 p-3">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-[#7ad492] bg-[#fffdf7] text-[#183322] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#e5f0df] bg-[#f4fbf0] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                page === 'fish'
                  ? 'bg-[#e0f2fe] text-[#0284c7]'
                  : page === 'garden'
                    ? 'bg-[#dcfce7] text-[#15803d]'
                    : page === 'levels'
                      ? 'bg-[#fef3c7] text-[#b45309]'
                      : 'bg-[#fce7f3] text-[#db2777]'
              }`}
            >
              {page === 'fish' ? (
                <Fish className="h-5 w-5" />
              ) : page === 'garden' ? (
                <Sprout className="h-5 w-5" />
              ) : page === 'levels' ? (
                <Award className="h-5 w-5" />
              ) : (
                <BookOpen className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="line-clamp-2 font-display text-lg leading-tight text-[#183322] sm:text-xl">
                {page === 'fish'
                  ? 'Countryside Journal · Fish & Surprises'
                  : page === 'garden'
                    ? 'Countryside Journal · Your Burrow Garden'
                    : page === 'levels'
                      ? 'Countryside Journal · Levels & Milestones'
                      : 'Countryside Journal · Lost Bunnies'}
              </h2>
              <p className="truncate text-xs font-semibold text-[#477554]">
                {page === 'fish'
                  ? `${discoveredFishCount} / ${FISH_SPECIES.length} species discovered · ${fishing.totalCaught} total catches · ${fishing.hotspotCatches} hotspot catches`
                  : page === 'garden'
                    ? `Garden Lv.${gInfo.level} (${gInfo.title}) · ${garden.totalHarvests} total harvests`
                    : page === 'levels'
                      ? `Level ${levelInfo.level} / ${MAX_PLAYER_LEVEL} · ${levelInfo.title}`
                      : `${rescuedCount} / ${totalCount} baby bunnies rescued & living in Cloverfield Village`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Journal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d6e6d0] bg-white text-[#285235] transition hover:bg-[#eef7ea]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Journal Page Switcher */}
        <div className="flex gap-1.5 border-b border-[#e8f2e2] bg-[#fafdf8] px-3 py-2 sm:gap-2 sm:px-5">
          <button
            type="button"
            onClick={() => setPage('bunnies')}
            className={`flex-1 rounded-xl border px-1 py-1.5 text-tiny font-extrabold transition sm:px-2.5 sm:text-xs ${
              page === 'bunnies'
                ? 'border-[#db2777] bg-[#db2777] text-white shadow-sm'
                : 'border-[#d6e6d0] bg-white text-[#275136] hover:bg-[#eef7ea]'
            }`}
          >
            🐰 Bunnies ({rescuedCount}/{totalCount})
          </button>
          <button
            type="button"
            onClick={() => setPage('fish')}
            className={`flex-1 rounded-xl border px-1 py-1.5 text-tiny font-extrabold transition sm:px-2.5 sm:text-xs ${
              page === 'fish'
                ? 'border-[#0284c7] bg-[#0284c7] text-white shadow-sm'
                : 'border-[#d6e6d0] bg-white text-[#275136] hover:bg-[#eef7ea]'
            }`}
          >
            🐟 Fish ({discoveredFishCount}/{FISH_SPECIES.length})
          </button>
          <button
            type="button"
            onClick={() => setPage('garden')}
            className={`flex-1 rounded-xl border px-1 py-1.5 text-tiny font-extrabold transition sm:px-2.5 sm:text-xs ${
              page === 'garden'
                ? 'border-[#26a65b] bg-[#26a65b] text-white shadow-sm'
                : 'border-[#d6e6d0] bg-white text-[#275136] hover:bg-[#eef7ea]'
            }`}
          >
            🌱 Garden (Lv.{gInfo.level})
          </button>
          <button
            type="button"
            onClick={() => setPage('levels')}
            className={`flex-1 rounded-xl border px-1 py-1.5 text-tiny font-extrabold transition sm:px-2.5 sm:text-xs ${
              page === 'levels'
                ? 'border-[#d97706] bg-[#d97706] text-white shadow-sm'
                : 'border-[#d6e6d0] bg-white text-[#275136] hover:bg-[#eef7ea]'
            }`}
          >
            ⭐ Levels ({levelInfo.level}/{MAX_PLAYER_LEVEL})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {page === 'fish' ? (
            <>
              {/* Fishing Summary Cards */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#bae6fd] bg-[#f0f9ff] p-3">
                  <div className="text-small font-bold text-[#0c5e82]">Species Found</div>
                  <div className="mt-0.5 text-2xl font-black text-[#0a4461]">
                    {discoveredFishCount} / {FISH_SPECIES.length}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#cde9d5] bg-[#f4fbf6] p-3">
                  <div className="text-small font-bold text-[#2b6b43]">Total Catches</div>
                  <div className="mt-0.5 text-2xl font-black text-[#183322]">
                    {fishing.totalCaught}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#f5d588] bg-[#fffbf0] p-3">
                  <div className="text-small font-bold text-[#9a5c00]">Hotspot Catches</div>
                  <div className="mt-0.5 text-2xl font-black text-[#804800]">
                    {fishing.hotspotCatches}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#d6e9f2] bg-white p-3">
                  <div className="text-small font-bold text-[#3f6b7d]">Released Safely</div>
                  <div className="mt-0.5 text-2xl font-black text-[#155a75]">
                    {fishing.totalReleased}
                  </div>
                </div>
              </div>

              {/* Fishing Goals Strip */}
              <div className="rounded-2xl border border-[#d3ecf5] bg-[#f5fbfe] p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-xs font-black uppercase tracking-wide text-[#0c5e82]">
                    Angler Goals ({fishing.completedGoals.length}/{FISHING_GOALS.length})
                  </div>
                  <span className="text-small font-bold text-[#3f6b7d]">
                    Press G near any shore to fish!
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {FISHING_GOALS.map((goal) => {
                    const done = fishing.completedGoals.includes(goal.id);
                    const prog = goal.getProgress(fishing);
                    return (
                      <span
                        key={goal.id}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-small font-extrabold ${
                          done
                            ? 'border-[#86dba4] bg-[#dcfce7] text-[#156534]'
                            : 'border-[#cde6f0] bg-white text-[#2c5c6e]'
                        }`}
                      >
                        <Sparkles className="h-3 w-3 shrink-0" />
                        <span>{goal.title}</span>
                        <span className="tabular-nums text-tiny opacity-80">
                          {done ? '✓' : `${prog}/${goal.targetCount}`}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Habitat Filter Pills */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${FISH_SPECIES.length})` },
                    { id: 'river', label: 'Bramble River' },
                    { id: 'pond', label: 'Starlight Pond' },
                    { id: 'sunbeam_lake', label: 'Sunbeam Lake' },
                    { id: 'pinecrest_lake', label: 'Pinecrest Lake' },
                    { id: 'surprise', label: 'Surprises' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFishFilter(opt.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                      fishFilter === opt.id
                        ? 'border-[#0284c7] bg-[#0284c7] text-white'
                        : 'border-[#d3e7ef] bg-white text-[#23546b] hover:bg-[#edf8fd]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Selected Species Detail Card */}
              {selectedFish && (() => {
                const rec = fishing.records[selectedFish.id];
                const caughtBefore = Boolean(rec && rec.count > 0);
                const rm = RARITY_META[selectedFish.rarity];
                return (
                  <div
                    className="rounded-2xl border-2 p-4 flex flex-col sm:flex-row items-center gap-4"
                    style={{ backgroundColor: rm.bgHex, borderColor: rm.borderHex }}
                  >
                    <div className="h-24 w-32 shrink-0 rounded-2xl border bg-white/90 p-2" style={{ borderColor: rm.borderHex }}>
                      <FishIllustrationSvg species={selectedFish} discovered={caughtBefore} />
                    </div>
                    <div className="min-w-0 flex-1 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h3 className="text-base font-black text-[#14332a]">
                          {caughtBefore ? selectedFish.name : 'Undiscovered Species'}
                        </h3>
                        <span
                          className="rounded-full border bg-white px-2 py-0.5 text-tiny font-black uppercase"
                          style={{ color: rm.textHex, borderColor: rm.borderHex }}
                        >
                          {rm.label}
                        </span>
                        <span className="text-small font-bold text-[#3f6454]">
                          {selectedFish.habitatLabel}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-[#2d5041]">
                        {caughtBefore ? selectedFish.description : `Habitat Hint: ${selectedFish.clue}`}
                      </p>
                      <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-2 text-small font-extrabold">
                        {caughtBefore && rec ? (
                          <>
                            <span className="rounded-lg bg-white/90 px-2.5 py-1 text-[#1c5c39]">
                              Caught: ×{rec.count}
                            </span>
                            <span className="rounded-lg bg-white/90 px-2.5 py-1 text-[#0c5e82]">
                              Personal Record: {rec.bestSizeCm.toFixed(1)} cm
                            </span>
                            <span className="rounded-lg bg-white/90 px-2.5 py-1 text-[#9a5c00]">
                              Typical Range: {selectedFish.minCm}–{selectedFish.maxCm} cm
                            </span>
                          </>
                        ) : (
                          <span className="rounded-lg bg-white/90 px-2.5 py-1 text-[#4c6b5d]">
                            Not caught yet — try casting in {selectedFish.habitatLabel}!
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFish(null)}
                      className="rounded-xl bg-white/80 p-1.5 text-[#365a4b] hover:bg-white cursor-pointer"
                      aria-label="Close fish detail"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })()}

              {/* Illustrated 22-Species Grid */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {filteredFish.map((sp) => {
                  const rec = fishing.records[sp.id];
                  const discovered = Boolean(rec && rec.count > 0);
                  const rm = RARITY_META[sp.rarity];
                  const isSel = selectedFish?.id === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setSelectedFish(sp)}
                      className={`flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition hover:scale-[1.01] cursor-pointer ${
                        isSel
                          ? 'ring-2 ring-[#0284c7]'
                          : ''
                      }`}
                      style={{
                        borderColor: discovered ? rm.borderHex : '#dce6e1',
                        backgroundColor: discovered ? '#ffffff' : '#f4f8f6',
                      }}
                    >
                      <div
                        className="mb-1.5 flex h-16 w-full items-center justify-center rounded-xl p-1"
                        style={{ backgroundColor: discovered ? rm.bgHex : '#e9f0ec' }}
                      >
                        <FishIllustrationSvg species={sp} discovered={discovered} className="h-full w-24" />
                      </div>
                      <span
                        className="rounded-full px-2 py-0.5 text-micro font-black uppercase"
                        style={{
                          backgroundColor: rm.bgHex,
                          color: rm.textHex,
                        }}
                      >
                        {rm.label}
                      </span>
                      <div className="mt-1 w-full truncate text-xs font-black text-[#183322]">
                        {discovered ? sp.name : '???'}
                      </div>
                      {discovered && rec ? (
                        <div className="mt-1 flex w-full items-center justify-between text-tiny font-bold text-[#3f6752] px-1">
                          <span>×{rec.count}</span>
                          <span>{rec.bestSizeCm.toFixed(1)} cm</span>
                        </div>
                      ) : (
                        <p className="mt-1 line-clamp-2 text-tiny font-semibold leading-snug text-[#5b7668]">
                          {sp.clue}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : page === 'levels' ? (
            <>
              {/* Current Level Banner */}
              <div className="rounded-2xl border border-[#f2d68a] bg-gradient-to-br from-[#fffdf4] via-[#fff9e6] to-[#fef3c7]/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f59e0b] text-xl font-black text-white shadow-sm">
                      {levelInfo.level}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-base font-black text-[#183322]">
                        <span>{levelInfo.title}</span>
                        {levelInfo.level >= MAX_PLAYER_LEVEL && (
                          <Crown className="h-4 w-4 text-[#d97706]" />
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#7c5310]">
                        {levelInfo.level >= MAX_PLAYER_LEVEL
                          ? `Max Level Reached! · ${totalXp.toLocaleString()} Total XP`
                          : `${levelInfo.xpIntoLevel.toLocaleString()} / ${levelInfo.xpForNextLevel.toLocaleString()} XP to Level ${levelInfo.level + 1} · ${totalXp.toLocaleString()} Total XP`}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-black text-[#b45309] shadow-xs">
                    <Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#f59e0b]" />
                    Cap: Lv.{MAX_PLAYER_LEVEL}
                  </span>
                </div>

                <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#f5e3b0]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#ea580c] transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (levelInfo.level >= MAX_PLAYER_LEVEL ? 1 : levelInfo.progress) * 100,
                      )}%`,
                    }}
                  />
                </div>
                {(() => {
                  const nextMilestone = LEVEL_MILESTONES.find((m) => m.level > levelInfo.level);
                  if (!nextMilestone) return null;
                  const lvlsAway = nextMilestone.level - levelInfo.level;
                  return (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f2d68a]/80 bg-white/80 px-3 py-1.5 text-xs">
                      <span className="font-extrabold text-[#7c5310]">
                        Next Milestone: Lv.{nextMilestone.level} {nextMilestone.title} ({lvlsAway}{' '}
                        {lvlsAway === 1 ? 'level' : 'levels'} away)
                      </span>
                      <span className="font-bold text-[#9a5c14]">{nextMilestone.rewardLabel}</span>
                    </div>
                  );
                })()}
              </div>

              {/* Level 5–100 Reward Milestones */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-xs font-black uppercase tracking-wide text-[#4a7457]">
                    Level Milestones &amp; Bonus Rewards (Lv.5 – Lv.{MAX_PLAYER_LEVEL})
                  </div>
                  <div className="text-xs font-extrabold text-[#b45309]">
                    {LEVEL_MILESTONES.filter((m) => levelInfo.level >= m.level).length} /{' '}
                    {LEVEL_MILESTONES.length} Claimed
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {LEVEL_MILESTONES.map((m) => {
                    const reached = levelInfo.level >= m.level;
                    const isPrestige = m.level >= 50;
                    return (
                      <div
                        key={m.level}
                        className={`flex items-start justify-between gap-2.5 rounded-2xl border p-3 transition ${
                          reached
                            ? isPrestige
                              ? 'border-[#f4b942] bg-[#fffbeb] text-[#78350f] shadow-xs'
                              : 'border-[#7ad492] bg-[#ecfdf3] text-[#14532d]'
                            : 'border-[#dfe8dc] bg-white text-[#526d5b]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-lg px-2 py-0.5 text-small font-black ${
                                reached
                                  ? isPrestige
                                    ? 'bg-[#f59e0b] text-white'
                                    : 'bg-[#16a34a] text-white'
                                  : 'bg-[#eef3ec] text-[#4b6754]'
                              }`}
                            >
                              Lv.{m.level}
                            </span>
                            <span className="truncate text-sm font-black">{m.title}</span>
                          </div>
                          <div className="mt-1 text-xs font-bold opacity-90">{m.rewardLabel}</div>
                        </div>
                        <div className="mt-0.5 shrink-0">
                          {reached ? (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#dcfce7] text-[#15803d]">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f1f5f0] text-[#7b9282]">
                              <Lock className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Explorer Title Ladder (Lv.1–100) */}
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-wide text-[#4a7457]">
                  Explorer Title Ranks (Lv.1 – Lv.{MAX_PLAYER_LEVEL})
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {LEVEL_TITLE_TIERS.map((tier, idx) => {
                    const unlocked = levelInfo.level >= tier.minLevel;
                    const nextTier = LEVEL_TITLE_TIERS[idx + 1];
                    const isCurrent =
                      levelInfo.level >= tier.minLevel &&
                      (!nextTier || levelInfo.level < nextTier.minLevel);
                    return (
                      <div
                        key={tier.minLevel}
                        className={`rounded-xl border px-2.5 py-2 text-xs ${
                          isCurrent
                            ? 'border-[#f59e0b] bg-[#fffbeb] text-[#92400e] ring-2 ring-[#fde68a]'
                            : unlocked
                              ? 'border-[#86d99a] bg-[#f4fbf5] text-[#183322]'
                              : 'border-[#e2ebe0] bg-[#f8faf7] text-[#6b8071]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-black">
                          <span>Lv.{tier.minLevel}+</span>
                          {isCurrent ? (
                            <span className="rounded-md bg-[#f59e0b] px-1.5 py-0.5 text-micro text-white">
                              NOW
                            </span>
                          ) : unlocked ? (
                            <Check className="h-3 w-3 text-[#16a34a]" />
                          ) : (
                            <Lock className="h-3 w-3 opacity-60" />
                          )}
                        </div>
                        <div className="mt-0.5 truncate font-extrabold">{tier.title}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : page === 'garden' ? (
            <>
              {/* Garden Summary Stats */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#dcecd6] bg-[#f8fdf5] p-3">
                  <div className="text-small font-bold text-[#4a7457]">Total Harvests</div>
                  <div className="mt-0.5 text-2xl font-black text-[#183322]">
                    {garden.totalHarvests}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#dcecd6] bg-[#f8fdf5] p-3">
                  <div className="text-small font-bold text-[#4a7457]">Patches Unlocked</div>
                  <div className="mt-0.5 text-2xl font-black text-[#183322]">
                    {garden.unlockedPatches} / {GARDEN_MAX_PATCHES}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#f2e2b6] bg-[#fffcf2] p-3">
                  <div className="flex items-center gap-1 text-small font-bold text-[#9a6312]">
                    <Trophy className="h-3.5 w-3.5" /> Best Crop
                  </div>
                  <div className="mt-1 truncate text-sm font-black text-[#6b4209]">
                    {garden.bestCropLabel || 'None yet'}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#f5d0e3] bg-[#fff5fa] p-3">
                  <div className="flex items-center gap-1 text-small font-bold text-[#a61c5c]">
                    <Sparkles className="h-3.5 w-3.5" /> Giant Crops
                  </div>
                  <div className="mt-0.5 text-2xl font-black text-[#9d174d]">
                    {garden.giantHarvests}
                  </div>
                </div>
              </div>

              {/* Garden Level & Unlocks */}
              <div className="rounded-2xl border border-[#e3efd9] bg-[#f8fdf5] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-[#183322]">
                      Garden Level {gInfo.level} · {gInfo.title}
                    </div>
                    <p className="text-small font-semibold text-[#4c7559]">
                      {gInfo.nextUnlockLabel
                        ? `${Math.max(1, gInfo.harvestsForNext - gInfo.harvestsInLevel)} more harvests to Level ${gInfo.level + 1} · ${gInfo.nextUnlockLabel}`
                        : `${Math.max(1, gInfo.harvestsForNext - gInfo.harvestsInLevel)} more harvests to next Garden Level`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSeedShop}
                    className="rounded-xl bg-[#f59e0b] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#d97706]"
                  >
                    🛒 Oliver&apos;s Seed Shop
                  </button>
                </div>

                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#dfecda]">
                  <div
                    className="h-full rounded-full bg-[#26a65b] transition-all duration-300"
                    style={{ width: `${Math.round(gInfo.progress * 100)}%` }}
                  />
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {GARDEN_UNLOCK_MILESTONES.map((m) => {
                    const unlocked = gInfo.level >= m.level;
                    return (
                      <div
                        key={m.level}
                        className={`rounded-xl border px-3 py-2 text-xs ${
                          unlocked
                            ? 'border-[#7ad492] bg-[#ecfdf3] text-[#14532d]'
                            : 'border-[#dfe8dc] bg-white text-[#5c7564]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-black">
                          <span>Lv.{m.level} ({m.harvests} Harvests)</span>
                          {unlocked ? (
                            <Check className="h-3.5 w-3.5 text-[#16a34a]" />
                          ) : (
                            <Lock className="h-3 w-3 opacity-60" />
                          )}
                        </div>
                        <div className="mt-0.5 font-extrabold">{m.label}</div>
                        <div className="text-tiny font-semibold opacity-80">{m.detail}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Sunflower Brigade Bonus Banner */}
                <div
                  className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                    sunflowerBrigadeBonus
                      ? 'border-[#f4b942] bg-[#fef9c3] text-[#854d0e]'
                      : 'border-[#e4eadf] bg-white text-[#4b6e56]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sun className="h-4 w-4 text-[#eab308]" />
                    {sunflowerBrigadeBonus
                      ? 'Full Sunflower Garden Active! +1 Starting Bunny in Bunny Brigade!'
                      : 'Tip: Fill every unlocked patch with blooming Sunflowers for +1 starting bunny in Bunny Brigade!'}
                  </span>
                </div>

                {/* Garden Quests */}
                <div className="mt-2.5 flex flex-wrap gap-2 text-small font-bold">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                      qFirstCarrot
                        ? 'bg-[#dcfce7] text-[#166534]'
                        : 'bg-[#fff7ed] text-[#9a3412]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Plant your first carrot {qFirstCarrot ? '✓' : '(+1 Golden Seed)'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                      qHarvest10
                        ? 'bg-[#dcfce7] text-[#166534]'
                        : 'bg-[#fff7ed] text-[#9a3412]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Harvest 10 crops ({Math.min(10, garden.totalHarvests)}/10)
                    {qHarvest10 ? ' ✓' : ''}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                      qGiantCrop
                        ? 'bg-[#dcfce7] text-[#166534]'
                        : 'bg-[#fff7ed] text-[#9a3412]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Grow a Giant crop {qGiantCrop ? '✓' : '(+2 Golden Seeds)'}
                  </span>
                </div>
              </div>

              {/* Seed Pouch Strip */}
              <div className="rounded-2xl border border-[#e3efd9] bg-white p-3.5">
                <div className="text-xs font-black uppercase tracking-wide text-[#4a7457]">
                  Your Seed Pouch
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(['clover', 'carrot', 'berry', 'sunflower', 'golden_carrot'] as GardenSeedId[]).map(
                    (sid) => (
                      <div
                        key={sid}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfecda] bg-[#f8fdf5] px-2.5 py-1.5 text-xs font-extrabold text-[#1d3e28]"
                      >
                        <span>{SEED_EMOJI[sid]}</span>
                        <span>{GARDEN_SEEDS[sid].shortName}</span>
                        <span className="rounded-md bg-[#dcfce7] px-1.5 py-0.5 text-small font-black text-[#166534]">
                          ×{garden.seeds[sid] ?? 0}
                        </span>
                      </div>
                    ),
                  )}
                </div>
              </div>

              {/* Live 12-Patch Garden Plot Status */}
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-wide text-[#4a7457]">
                  Live Burrow Garden Patches (Grows in Real Time!)
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {garden.patches.map((patch, idx) => {
                    const unlocked = idx < garden.unlockedPatches;
                    if (!unlocked) {
                      return (
                        <div
                          key={patch.id}
                          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#d4dfd0] bg-[#f4f7f3] p-3 text-center text-[#6b8071]"
                        >
                          <Lock className="h-4 w-4 opacity-70" />
                          <div className="mt-1 text-xs font-black">Patch #{idx + 1}</div>
                          <div className="text-tiny font-semibold">150 Carrots (+3)</div>
                        </div>
                      );
                    }
                    if (!patch.seed) {
                      return (
                        <div
                          key={patch.id}
                          className="flex flex-col items-center justify-center rounded-2xl border border-[#dcecd6] bg-[#fafdf8] p-3 text-center"
                        >
                          <span className="text-lg">🟫</span>
                          <div className="mt-0.5 text-xs font-black text-[#264b33]">
                            Patch #{idx + 1}
                          </div>
                          <div className="text-tiny font-semibold text-[#5b7e66]">
                            Empty soil · Ready to plant
                          </div>
                        </div>
                      );
                    }

                    const def = GARDEN_SEEDS[patch.seed];
                    const status = getPatchGrowthStatus(patch, nowMs);
                    return (
                      <div
                        key={patch.id}
                        className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center ${
                          status.isReady
                            ? 'border-[#f4b942] bg-[#fffbeb] shadow-sm'
                            : 'border-[#86d99a] bg-white'
                        }`}
                      >
                        <div className="text-xl">{SEED_EMOJI[patch.seed]}</div>
                        <div className="mt-0.5 text-xs font-black text-[#183322]">
                          {def.shortName}
                        </div>
                        {status.isReady ? (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2 py-0.5 text-tiny font-black text-[#b45309]">
                            <Sparkles className="h-3 w-3" /> Ready to Harvest!
                          </span>
                        ) : (
                          <div className="mt-1 flex items-center gap-1 text-small font-bold text-[#336947]">
                            <span>{formatGardenTimer(status.remainingSec)}</span>
                            {patch.watered ? (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#e0f2fe] px-1.5 py-0.5 text-tiny font-extrabold text-[#0369a1]">
                                <Droplets className="h-2.5 w-2.5" /> +25%
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#fff1f2] px-1.5 py-0.5 text-tiny font-extrabold text-[#be123c]">
                                Thirsty
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Progress + Milestones Banner */}
              <div className="rounded-2xl border border-[#e3efd9] bg-[#f8fdf5] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 fill-[#ec4899] text-[#ec4899]" />
                <span className="text-base font-black text-[#183322]">
                  {rescuedCount} / {totalCount} Rescued
                </span>
                {rescuedCount >= 24 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-black text-[#b45309]">
                    <Crown className="h-3.5 w-3.5" /> Burrow Guardian
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenBrigade}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#db2777] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#be185d]"
              >
                <Users className="h-3.5 w-3.5" />
                Bunny Brigade ({brigadeStartingSquad} Squad)
              </button>
            </div>

            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#dfecda]">
              <div
                className="h-full rounded-full bg-[#ec4899] transition-all duration-300"
                style={{ width: `${Math.min(100, (rescuedCount / totalCount) * 100)}%` }}
              />
            </div>

            {/* 4 Milestones */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MILESTONES.map((m) => {
                const unlocked = rescuedCount >= m.count;
                return (
                  <div
                    key={m.count}
                    className={`rounded-xl border px-2.5 py-2 text-xs ${
                      unlocked
                        ? 'border-[#7ad492] bg-[#ecfdf3] text-[#14532d]'
                        : 'border-[#dfe8dc] bg-white text-[#5c7564]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-black">
                      <span>{m.count} Babies</span>
                      {unlocked ? (
                        <Check className="h-3.5 w-3.5 text-[#16a34a]" />
                      ) : (
                        <Lock className="h-3 w-3 opacity-60" />
                      )}
                    </div>
                    <div className="mt-0.5 font-extrabold leading-tight">{m.label}</div>
                    <div className="text-tiny font-semibold leading-tight opacity-80">{m.detail}</div>
                  </div>
                );
              })}
            </div>

            {/* Baby Rescue Quests strip */}
            <div className="mt-2.5 flex flex-wrap gap-2 text-small font-bold">
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                  find3Done
                    ? 'bg-[#dcfce7] text-[#166534]'
                    : 'bg-[#fff7ed] text-[#9a3412]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                Quest: Find 3 Lost Baby Bunnies ({Math.min(3, rescuedCount)}/3)
                {find3Done ? ' ✓' : ''}
              </span>
              {rescuedCount >= 18 && (
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                    cakeDone
                      ? 'bg-[#dcfce7] text-[#166534]'
                      : 'bg-[#fce7f3] text-[#9d174d]'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  Hazel's Celebration Cake {cakeDone ? 'Baked ✓' : '(Ready in Square!)'}
                </span>
              )}
            </div>
          </div>

          {/* Region Filter Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'village', 'meadows', 'woods', 'orchard', 'ridge'] as const).map((r) => {
              const active = regionFilter === r;
              const subset =
                r === 'all' ? BABY_BUNNIES : BABY_BUNNIES.filter((b) => b.region === r);
              const foundInSubset = subset.filter((b) => rescuedSet.has(b.id)).length;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegionFilter(r)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    active
                      ? 'border-[#26a65b] bg-[#26a65b] text-white'
                      : 'border-[#d8e7d3] bg-white text-[#295137] hover:bg-[#f2faf0]'
                  }`}
                >
                  {r === 'all' ? 'All' : REGION_LABELS[r].split(' ')[0]} ({foundInSubset}/
                  {subset.length})
                </button>
              );
            })}
          </div>

          {/* 24-Silhouette Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {filteredBabies.map((baby) => {
              const rescued = rescuedSet.has(baby.id);
              const diffColor =
                baby.difficulty === 'easy'
                  ? 'bg-[#e8f8ec] text-[#1d7a42]'
                  : baby.difficulty === 'medium'
                    ? 'bg-[#fef3c7] text-[#b45309]'
                    : 'bg-[#fce7f3] text-[#be185d]';

              return (
                <div
                  key={baby.id}
                  className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                    rescued
                      ? 'border-[#86d99a] bg-white shadow-sm'
                      : 'border-[#e2ebe0] bg-[#f5f8f4]'
                  }`}
                >
                  <BabyPortraitSvg baby={baby} rescued={rescued} />
                  <div className="mt-1 w-full truncate text-sm font-black text-[#183322]">
                    {rescued ? baby.name : 'Lost Bunny'}
                  </div>
                  <div className="w-full truncate text-tiny font-bold text-[#4a7757]">
                    {REGION_LABELS[baby.region]}
                  </div>
                  {rescued ? (
                    <p className="mt-1 line-clamp-2 text-small font-semibold leading-snug text-[#395b45]">
                      {baby.personality}
                    </p>
                  ) : (
                    <div className="mt-1.5 flex items-center justify-center gap-1">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-tiny font-extrabold capitalize ${diffColor}`}
                      >
                        {baby.difficulty}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
