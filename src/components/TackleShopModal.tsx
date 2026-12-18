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
  Users,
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
  FISH_SPECIES,
  FISHING_BAITS,
  FISHING_BAIT_ORDER,
  FISHING_GOALS,
  FISHING_RODS,
  FISHING_ROD_ORDER,
} from '../game/fishingData';
import {
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatTypeId,
  FishingBaitId,
  FishingRodId,
  HudSnapshot,
} from '../game/types';
import { CarrotIcon } from './CollectibleIcons';
import { BaitIllustrationSvg, RodIllustrationSvg } from './FishIllustrations';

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
  onClaimFreeRod: () => boolean;
  onBuyFishingRod: (rodId: FishingRodId) => boolean;
  onEquipFishingRod: (rodId: FishingRodId) => boolean;
  onBuyFishingBait: (baitId: FishingBaitId) => boolean;
  onSelectFishingBait: (baitId: FishingBaitId) => boolean;
  onOpenFishJournal: () => void;
  onClose: () => void;
}

type ShopTab = 'tackle' | 'boats' | 'customize' | 'quests';

/** Bespoke visual illustration for every boat model so players immediately see what each boat looks like */
function BoatIllustrationSvg({
  boatId,
  paintId,
  flagId,
  decorId,
  className = 'h-24 w-40',
}: {
  boatId: BoatTypeId;
  paintId: BoatPaintId;
  flagId: BoatFlagId;
  decorId: BoatDecorId;
  className?: string;
}) {
  const paint = BOAT_PAINTS[paintId] ?? BOAT_PAINTS.natural;
  const flag = BOAT_FLAGS[flagId] ?? BOAT_FLAGS.clover;
  const useCustomPaint = paintId !== 'natural';

  const hullColor = useCustomPaint
    ? paint.hullHex
    : boatId === 'leaf'
      ? '#44b85b'
      : boatId === 'walnut'
        ? '#9d6033'
        : boatId === 'lilypad'
          ? '#39a853'
          : boatId === 'canoe'
            ? '#d9ae77'
            : '#ff7a1f';

  const trimColor = useCustomPaint
    ? paint.trimHex
    : boatId === 'leaf'
      ? '#a8ee94'
      : boatId === 'walnut'
        ? '#e8c495'
        : boatId === 'lilypad'
          ? '#7ce08b'
          : boatId === 'canoe'
            ? '#8b4c24'
            : '#ffe37a';

  return (
    <svg viewBox="0 0 160 88" className={className} aria-hidden="true">
      {/* Sparkling river water backdrop */}
      <ellipse cx="80" cy="70" rx="68" ry="12" fill="#8adbf7" opacity="0.45" />
      <path
        d="M12 72 Q30 67 48 72 T84 72 T120 72 T150 72"
        fill="none"
        stroke="#0284c7"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M26 79 Q46 75 66 79 T106 79 T138 79"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Stern Flagpole & Pennant */}
      {flagId !== 'none' && (
        <g>
          <line
            x1="34"
            y1="52"
            x2="34"
            y2="16"
            stroke="#5e3e22"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <polygon
            points="35,17 61,24 35,31"
            fill={flag.primaryHex}
            stroke="#14333b"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="43" cy="24" r="2.8" fill={flag.accentHex} />
        </g>
      )}

      {/* Bespoke Boat Silhouette */}
      {boatId === 'leaf' && (
        <g>
          {/* Curled oak leaf hull with curled stem prow */}
          <path
            d="M18 52 C28 36 58 34 94 37 C118 39 134 45 144 40 C138 56 122 68 94 69 L44 69 C28 69 20 62 18 52 Z"
            fill={hullColor}
            stroke="#1b5e2d"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Leaf central rib & botanical veins */}
          <path d="M26 55 Q80 57 136 48" fill="none" stroke={trimColor} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M52 55 L46 43 M74 56 L70 42 M96 55 L95 43 M116 53 L118 45" stroke={trimColor} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          {/* Cozy wooden seat plank */}
          <rect x="64" y="45" width="26" height="6" rx="2.5" fill="#b77943" stroke="#5e3a1a" strokeWidth="1.2" />
        </g>
      )}

      {boatId === 'walnut' && (
        <g>
          {/* Ribbed half-walnut coracle bowl */}
          <path
            d="M32 45 C32 39 128 39 128 45 C126 64 106 71 80 71 C54 71 34 64 32 45 Z"
            fill={hullColor}
            stroke="#4e2b11"
            strokeWidth="2.3"
          />
          {/* Walnut shell ridges */}
          <path d="M46 48 Q52 63 62 68 M66 47 Q70 64 76 70 M94 47 Q90 64 84 70 M114 48 Q108 63 98 68" fill="none" stroke="#5c3416" strokeWidth="1.6" opacity="0.6" />
          {/* Rim + cozy red cushion */}
          <ellipse cx="80" cy="45" rx="48" ry="6.5" fill={trimColor} stroke="#5c3416" strokeWidth="1.6" />
          <ellipse cx="80" cy="45" rx="24" ry="4.5" fill="#e6496b" />
          {/* Side paddle */}
          <line x1="94" y1="44" x2="112" y2="68" stroke="#7c4b21" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="114" cy="70" rx="5.5" ry="3" fill="#d9a468" stroke="#5c3416" strokeWidth="1.1" transform="rotate(35 114 70)" />
        </g>
      )}

      {boatId === 'lilypad' && (
        <g>
          {/* Wide scalloped lilypad raft */}
          <ellipse cx="80" cy="59" rx="58" ry="13" fill={hullColor} stroke="#195c2b" strokeWidth="2.2" />
          {/* Characteristic V-notch */}
          <polygon points="122,56 141,51 138,62" fill="#b7ebfa" />
          {/* Radial leaf veins */}
          <path d="M80 59 L34 55 M80 59 L46 67 M80 59 L80 47 M80 59 L112 67 M80 59 L106 50" stroke={trimColor} strokeWidth="1.7" strokeLinecap="round" opacity="0.8" />
          {/* Blooming pink lotus blossom on bow */}
          <g transform="translate(106, 46)">
            <ellipse cx="-8" cy="4" rx="8" ry="4.2" fill="#f783ac" stroke="#9d174d" strokeWidth="1.1" transform="rotate(-20 -8 4)" />
            <ellipse cx="8" cy="4" rx="8" ry="4.2" fill="#f783ac" stroke="#9d174d" strokeWidth="1.1" transform="rotate(20 8 4)" />
            <ellipse cx="0" cy="0" rx="6" ry="9" fill="#faa2c1" stroke="#9d174d" strokeWidth="1.1" />
            <circle cx="0" cy="2" r="3.2" fill="#ffd43b" />
          </g>
          {/* Bamboo seat cushion */}
          <rect x="54" y="50" width="28" height="7" rx="3" fill="#f3d28f" stroke="#8b5a2b" strokeWidth="1.2" />
        </g>
      )}

      {boatId === 'canoe' && (
        <g>
          {/* Classic upturned birch-bark canoe */}
          <path
            d="M14 36 C20 46 38 48 80 48 C122 48 140 46 146 36 C142 58 124 69 98 69 L62 69 C36 69 18 58 14 36 Z"
            fill={hullColor}
            stroke="#3f2712"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Gunwale trim & birch markings */}
          <path d="M18 41 Q80 52 142 41" fill="none" stroke={trimColor} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M44 57 L52 57 M68 62 L78 62 M98 56 L108 56" stroke="#5e3a1a" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
          {/* Twin wooden thwarts & angled paddle */}
          <rect x="48" y="47" width="16" height="4.5" rx="1.5" fill="#7c4b21" />
          <rect x="96" y="47" width="16" height="4.5" rx="1.5" fill="#7c4b21" />
          <line x1="76" y1="36" x2="94" y2="70" stroke="#6c3f1a" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="96" cy="72" rx="6.5" ry="3.2" fill="#e5ba82" stroke="#5e3a1a" strokeWidth="1.1" transform="rotate(42 96 72)" />
        </g>
      )}

      {boatId === 'carrot_speedboat' && (
        <g>
          {/* Leafy green turbo tail spoiler */}
          <path d="M12 44 L28 50 L14 57 Z" fill="#2fb85d" stroke="#166534" strokeWidth="1.4" />
          <path d="M8 50 L26 53 L12 63 Z" fill="#4ade80" stroke="#166534" strokeWidth="1.4" />
          {/* Sleek aerodynamic carrot hydroplane hull */}
          <path
            d="M24 44 L112 42 L150 53 L120 67 L32 67 C24 67 22 57 24 44 Z"
            fill={hullColor}
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Racing stripe & carrot notch grooves */}
          <path d="M28 53 L138 53" stroke={trimColor} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="56" y1="45" x2="56" y2="51" stroke="#b4430c" strokeWidth="1.5" />
          <line x1="82" y1="44" x2="82" y2="50" stroke="#b4430c" strokeWidth="1.5" />
          {/* Tinted racing windshield */}
          <path d="M86 43 L104 33 L114 43 Z" fill="#bae6fd" stroke="#0369a1" strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      )}

      {/* Deck Decor Accents */}
      {decorId === 'lantern' && (
        <g>
          <circle cx="44" cy="40" r="4" fill="#ffe166" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="114" cy="40" r="4" fill="#ffe166" stroke="#b45309" strokeWidth="1.2" />
        </g>
      )}
      {decorId === 'garland' && (
        <g>
          <circle cx="52" cy="44" r="3.4" fill="#ff74a4" />
          <circle cx="68" cy="45" r="3.4" fill="#ffd23f" />
          <circle cx="84" cy="45" r="3.4" fill="#89e268" />
          <circle cx="100" cy="44" r="3.4" fill="#ff74a4" />
        </g>
      )}
      {decorId === 'umbrella' && (
        <g>
          <line x1="80" y1="46" x2="80" y2="17" stroke="#7c522d" strokeWidth="2.2" />
          <path d="M58 22 Q80 7 102 22 Z" fill="#ff6b9e" stroke="#9d174d" strokeWidth="1.3" />
        </g>
      )}
      {decorId === 'pinwheel' && (
        <g>
          <line x1="108" y1="45" x2="108" y2="23" stroke="#7c522d" strokeWidth="2" />
          <circle cx="108" cy="22" r="5.2" fill="#ffd23f" stroke="#d97706" strokeWidth="1.2" />
        </g>
      )}
      {decorId === 'bubbles' && (
        <g>
          <circle cx="24" cy="30" r="3.2" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" opacity="0.9" />
          <circle cx="15" cy="22" r="4.2" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" opacity="0.9" />
          <circle cx="28" cy="17" r="2.6" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" opacity="0.9" />
        </g>
      )}
    </svg>
  );
}

function BoatPreviewBanner({
  boatId,
  paintId,
  flagId,
  decorId,
}: {
  boatId: BoatTypeId;
  paintId: BoatPaintId;
  flagId: BoatFlagId;
  decorId: BoatDecorId;
}) {
  const paint = BOAT_PAINTS[paintId] ?? BOAT_PAINTS.natural;
  const flag = BOAT_FLAGS[flagId] ?? BOAT_FLAGS.clover;
  const spec = BOAT_CATALOG[boatId] ?? BOAT_CATALOG.leaf;

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-[#94d8e6] bg-gradient-to-b from-[#dcf6fc] via-[#eafaff] to-[#bcebf7] p-3.5 shadow-inner sm:flex-row sm:justify-between sm:px-5">
      <div className="flex items-center gap-3.5">
        <div className="flex h-22 w-40 shrink-0 items-center justify-center rounded-2xl border border-[#96d8e6] bg-white/85 shadow-sm">
          <BoatIllustrationSvg
            boatId={boatId}
            paintId={paintId}
            flagId={flagId}
            decorId={decorId}
            className="h-20 w-38"
          />
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-extrabold tracking-wider text-[#137c91] uppercase">
            Live Fleet Preview
          </p>
          <h3 className="font-display text-base font-extrabold text-[#14333b]">{spec.name}</h3>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[10.5px] font-bold text-[#335f69]">
            <span className="rounded-lg bg-white/85 px-2 py-0.5">{paint.name}</span>
            <span className="rounded-lg bg-white/85 px-2 py-0.5">{flag.name}</span>
            <span className="rounded-lg bg-white/85 px-2 py-0.5">
              {BOAT_DECORS[decorId]?.name ?? 'Clean Deck'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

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
  onClaimFreeRod,
  onBuyFishingRod,
  onEquipFishingRod,
  onBuyFishingBait,
  onSelectFishingBait,
  onOpenFishJournal,
  onClose,
}: TackleShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('tackle');
  const boating = hud.boating;
  const fishing = hud.fishing;
  const discoveredFishCount = Object.keys(fishing.records).length;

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
        <div className="flex items-center justify-between gap-2 border-b border-[#d2eef3] bg-gradient-to-r from-[#e5f8fc] via-[#f1fcfe] to-[#fff8eb] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#1995ad] text-white shadow-sm">
              <Anchor className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#14333b] sm:text-xl">
                Toad&apos;s Tackle &amp; Boat Shop
              </h2>
              <p className="text-[11px] font-semibold text-[#3c6b75]">
                Rods · Bait · Boats · Custom Paints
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
        <div className="flex items-center gap-1.5 border-b border-[#dcf0f4] bg-white px-3 py-2 sm:px-6">
          {(
            [
              { id: 'tackle', label: !fishing.hasRod ? 'Fishing (Free!)' : 'Fishing', icon: Fish },
              { id: 'boats', label: 'Boats', icon: Waves },
              { id: 'customize', label: 'Paint & Flags', icon: Paintbrush },
              {
                id: 'quests',
                label: `Quests (${boating.completedRiverQuests.length + fishing.completedGoals.length}/${RIVER_QUESTS.length + FISHING_GOALS.length})`,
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
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold transition-colors ${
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
          {tab === 'tackle' && (
            <div className="space-y-4">
              {/* Starter Twig Rod Gift Banner OR Compact Angler Strip */}
              {!fishing.hasRod ? (
                <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#f5be42] bg-gradient-to-r from-[#fff8e1] via-[#fffdf4] to-[#e9f9ef] p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#f5be42] bg-white shadow-sm">
                      <RodIllustrationSvg rodId="twig_rod" className="h-12 w-12" />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#22a055] px-2 py-0.5 text-[10px] font-black text-white">
                        <Sparkles className="h-3 w-3" /> FREE STARTER GIFT
                      </span>
                      <h3 className="mt-1 font-display text-base font-extrabold text-[#14333b]">
                        Twig Rod + 3 Clover Bait
                      </h3>
                      <p className="text-[11px] font-semibold text-[#446756]">
                        Cast from any river, pond, or Sunbeam Mirror Lake shore!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onClaimFreeRod()}
                    className="shrink-0 rounded-2xl bg-[#22a055] px-5 py-2.5 text-sm font-black text-white shadow-md transition hover:bg-[#1a8746] cursor-pointer"
                  >
                    Claim Free Rod!
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#9fd9b0] bg-[#effbf3] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#bde6ca] bg-white">
                      <RodIllustrationSvg rodId={fishing.equippedRod} className="h-9 w-9" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-[#185d34]">
                        {FISHING_RODS[fishing.equippedRod]?.name ?? 'Twig Rod'} · {discoveredFishCount}/{FISH_SPECIES.length} Species
                      </div>
                      <p className="text-[11px] font-semibold text-[#3f6950]">
                        Press <strong>G</strong> near any shore to cast!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFishJournal();
                    }}
                    className="rounded-xl bg-[#1995ad] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#137c91] cursor-pointer"
                  >
                    Fish Journal ({discoveredFishCount}/{FISH_SPECIES.length})
                  </button>
                </div>
              )}

              {/* Visual Fishing Rods Showcase */}
              <div>
                <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-[#3c6b75]">
                  Fishing Rods
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {FISHING_ROD_ORDER.map((rid) => {
                    const rod = FISHING_RODS[rid];
                    const owned = fishing.hasRod && fishing.unlockedRods.includes(rid);
                    const equipped = fishing.hasRod && fishing.equippedRod === rid;
                    const canBuy = hud.carrots >= rod.costCarrots;
                    const rangePct = Math.min(100, Math.round((rod.castMaxRange / 22) * 100));
                    const luckPct = Math.min(100, Math.round(25 + rod.rareBonus * 140));
                    return (
                      <div
                        key={rid}
                        className={`flex flex-col justify-between rounded-2xl border-2 p-3 ${
                          equipped
                            ? 'border-[#1995ad] bg-[#eefafd]'
                            : owned
                              ? 'border-[#cfe9ef] bg-white'
                              : 'border-[#e2ecef] bg-[#f8fbfc]'
                        }`}
                      >
                        <div>
                          <div className="flex h-20 w-full items-center justify-center rounded-xl border border-[#d6ecf1] bg-gradient-to-b from-[#f4fcfe] to-[#e4f6fb]">
                            <RodIllustrationSvg rodId={rid} className="h-18 w-18" />
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-black text-[#14333b]">
                              {rod.name}
                            </span>
                            <span className="font-mono text-[10px] font-extrabold text-[#1995ad]">
                              {rod.castMaxRange}m
                            </span>
                          </div>
                          {/* Compact visual stat bars */}
                          <div className="mt-2 space-y-1.5 text-[10px] font-bold text-[#466c75]">
                            <div>
                              <div className="flex justify-between">
                                <span>Cast Range</span>
                                <span>{rod.castMaxRange}m</span>
                              </div>
                              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                                <div className="h-full rounded-full bg-[#1995ad]" style={{ width: `${rangePct}%` }} />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between">
                                <span>Rare Luck</span>
                                <span>+{Math.round(rod.rareBonus * 100)}%</span>
                              </div>
                              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                                <div className="h-full rounded-full bg-[#22a055]" style={{ width: `${luckPct}%` }} />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3">
                          {equipped ? (
                            <div className="flex items-center justify-center gap-1 rounded-xl bg-[#daf4f9] py-1.5 text-xs font-extrabold text-[#126e80]">
                              <Check className="h-3.5 w-3.5" /> Equipped
                            </div>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => onEquipFishingRod(rid)}
                              className="w-full rounded-xl bg-[#1995ad] py-1.5 text-xs font-extrabold text-white hover:bg-[#137c91] cursor-pointer"
                            >
                              Equip
                            </button>
                          ) : rid === 'twig_rod' ? (
                            <button
                              type="button"
                              onClick={() => onClaimFreeRod()}
                              className="w-full rounded-xl bg-[#22a055] py-1.5 text-xs font-extrabold text-white hover:bg-[#1a8746] cursor-pointer"
                            >
                              Claim FREE!
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onBuyFishingRod(rid)}
                              className={`flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-extrabold ${
                                canBuy
                                  ? 'bg-[#ff8c24] text-white hover:bg-[#e57816] cursor-pointer'
                                  : 'cursor-not-allowed bg-[#dce6e8] text-[#70888f]'
                              }`}
                            >
                              <CarrotIcon className="h-3.5 w-3.5" />
                              <span>{rod.costCarrots}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bait & Lures Visual Grid */}
              <div>
                <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-[#3c6b75]">
                  Bait &amp; Pro Lures
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {FISHING_BAIT_ORDER.map((bid) => {
                    const bait = FISHING_BAITS[bid];
                    const qty = bid === 'none' ? null : fishing.baitCounts[bid] ?? 0;
                    const active = fishing.selectedBait === bid;
                    const canBuy = hud.carrots >= bait.packCostCarrots;
                    return (
                      <div
                        key={bid}
                        className={`flex flex-col justify-between rounded-2xl border-2 p-2.5 text-center ${
                          active
                            ? 'border-[#22a055] bg-[#eefcf3]'
                            : 'border-[#d6edf2] bg-white'
                        }`}
                      >
                        <div>
                          <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#dfeff3] bg-[#f4fcfe]">
                            <BaitIllustrationSvg baitId={bid} className="h-11 w-11" />
                            {qty !== null && (
                              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[#0c6b96] px-1.5 py-0.5 font-mono text-[9.5px] font-black text-white shadow">
                                ×{qty}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 truncate text-xs font-black text-[#14333b]">
                            {bait.name}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold text-[#1995ad]">
                            {bid === 'none'
                              ? 'Always ready'
                              : `+${Math.round(bait.rareBonus * 100)}% Rare`}
                          </p>
                        </div>

                        <div className="mt-2 flex flex-col gap-1">
                          {bid !== 'none' && (
                            <button
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onBuyFishingBait(bid)}
                              className={`inline-flex items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10.5px] font-extrabold ${
                                canBuy
                                  ? 'bg-[#ff8c24] text-white hover:bg-[#e57816] cursor-pointer'
                                  : 'cursor-not-allowed bg-[#dce6e8] text-[#70888f]'
                              }`}
                            >
                              <CarrotIcon className="h-3 w-3" />
                              <span>
                                +{bait.packSize} ({bait.packCostCarrots})
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={active || (qty !== null && qty <= 0)}
                            onClick={() => onSelectFishingBait(bid)}
                            className={`rounded-xl px-2 py-1 text-[10.5px] font-extrabold ${
                              active
                                ? 'bg-[#dcfce7] text-[#15803d]'
                                : qty !== null && qty <= 0
                                  ? 'cursor-not-allowed bg-[#eef3f4] text-[#8fa4aa]'
                                  : 'bg-[#1995ad] text-white hover:bg-[#137c91] cursor-pointer'
                            }`}
                          >
                            {active ? 'Equipped' : 'Use'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'boats' && (
            <>
              {/* Compact River Activities Strip */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#ffd47a] bg-[#fffaf0] p-3 shadow-sm">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Trophy className="h-4 w-4 shrink-0 text-[#d97706]" />
                      <h3 className="truncate text-xs font-extrabold text-[#14333b]">
                        Bramble River Race
                      </h3>
                    </div>
                    <p className="mt-0.5 font-mono text-[10.5px] font-extrabold text-[#b45309]">
                      {boating.bestRiverRaceTime !== null
                        ? `Best ${boating.bestRiverRaceTime.toFixed(1)}s (${bestMedal})`
                        : `Gold ≤ ${RIVER_RACE_GOLD_SEC}s → Captain Hat`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartRiverRace();
                      onClose();
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#f59e0b] px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#d97706] cursor-pointer"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>Race</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#a8e2c4] bg-[#f2fdf7] p-3 shadow-sm">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Timer className="h-4 w-4 shrink-0 text-[#1f9d55]" />
                      <h3 className="truncate text-xs font-extrabold text-[#14333b]">
                        Hazel&apos;s Pie Ferry
                      </h3>
                    </div>
                    <p className="mt-0.5 font-mono text-[10.5px] font-extrabold text-[#167d42]">
                      75s · +150 XP · +15 Carrots
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onStartPieFerry();
                        onClose();
                      }}
                      className="rounded-xl bg-[#22a055] px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#1a8746] cursor-pointer"
                    >
                      Play
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSummonBoat();
                        onClose();
                      }}
                      className="rounded-xl border border-[#8bd4ae] bg-white px-2.5 py-2 text-xs font-extrabold text-[#1a7a42] hover:bg-[#e7faef] cursor-pointer"
                    >
                      Summon
                    </button>
                  </div>
                </div>
              </div>

              {/* Visual 2-Column Boat Showroom — Every boat shows bespoke artwork + visual gauges! */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      className={`flex flex-col justify-between overflow-hidden rounded-2xl border-2 transition-colors ${
                        isFav
                          ? 'border-[#1995ad] bg-[#eefafd] shadow-md'
                          : unlocked
                            ? 'border-[#d2eef3] bg-white shadow-sm'
                            : 'border-[#e4ecee] bg-[#f7fafb]'
                      }`}
                    >
                      {/* Illustrated Boat Showcase Stage */}
                      <div className="relative flex h-28 items-center justify-center bg-gradient-to-b from-[#d8f5fc] via-[#eafaff] to-[#c4effa] px-3">
                        <BoatIllustrationSvg
                          boatId={id}
                          paintId={boating.paintColor}
                          flagId={boating.flagStyle}
                          decorId={boating.decorStyle}
                          className="h-24 w-44"
                        />
                        {isFav && (
                          <span className="absolute left-2.5 top-2 inline-flex items-center gap-1 rounded-full bg-[#1995ad] px-2 py-0.5 text-[10px] font-extrabold text-white shadow">
                            <Star className="h-2.5 w-2.5 fill-current" /> Active
                          </span>
                        )}
                        <span className="absolute right-2.5 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#167d42] shadow-sm">
                          <Users className="h-3 w-3" /> {spec.passengerSeats}
                        </span>
                      </div>

                      {/* Card Body: Name + Visual Stat Gauges + Action */}
                      <div className="flex flex-1 flex-col justify-between p-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-sm font-extrabold text-[#14333b]">
                              {spec.name}
                            </h3>
                            <span className="font-mono text-[10.5px] font-extrabold text-[#c95308]">
                              {Math.round(spec.boostSpeed * 1.9)} km/h
                            </span>
                          </div>

                          {/* Compact Visual Bars */}
                          <div className="mt-2.5 grid grid-cols-3 gap-2 text-[9.5px] font-bold text-[#466c75]">
                            <div>
                              <span>Speed</span>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                                <div className="h-full rounded-full bg-[#ff8c24]" style={{ width: `${speedPct}%` }} />
                              </div>
                            </div>
                            <div>
                              <span>Turning</span>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                                <div className="h-full rounded-full bg-[#22a055]" style={{ width: `${turnPct}%` }} />
                              </div>
                            </div>
                            <div>
                              <span>Stability</span>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#dfeef2]">
                                <div className="h-full rounded-full bg-[#1995ad]" style={{ width: `${rapidsPct}%` }} />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3">
                          {unlocked ? (
                            isFav ? (
                              <div className="flex items-center justify-center gap-1 rounded-xl bg-[#daf4f9] py-1.5 text-xs font-extrabold text-[#126e80]">
                                <Check className="h-3.5 w-3.5" />
                                Equipped at Home Dock
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSelectFavoriteBoat(id)}
                                className="w-full rounded-xl bg-[#1995ad] py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#137c91] cursor-pointer"
                              >
                                Equip Boat
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              disabled={!levelEligible && !canAfford}
                              onClick={() => onUnlockBoat(id)}
                              className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-extrabold shadow-sm ${
                                levelEligible
                                  ? 'bg-[#22a055] text-white hover:bg-[#1a8746] cursor-pointer'
                                  : canAfford
                                    ? 'bg-[#ff8c24] text-white hover:bg-[#e57816] cursor-pointer'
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
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'customize' && (
            <div className="space-y-4">
              <BoatPreviewBanner
                boatId={boating.favoriteBoat}
                paintId={boating.paintColor}
                flagId={boating.flagStyle}
                decorId={boating.decorStyle}
              />

              {/* Boat Hull Paint */}
              <div>
                <h3 className="text-xs font-extrabold text-[#3c6b75]">
                  Hull Paint ({paintKeys.length})
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 overflow-hidden rounded-full border border-black/15">
                            <span className="w-1/2" style={{ backgroundColor: p.hullHex }} />
                            <span className="w-1/2" style={{ backgroundColor: p.trimHex }} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-[#14333b]">
                              {p.name}
                            </p>
                            <p className="text-[10px] font-bold text-[#4c717a]">
                              {active ? 'Active' : owned ? 'Owned' : `${p.costCarrots} 🥕`}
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
                <h3 className="text-xs font-extrabold text-[#3c6b75]">Stern Flags</h3>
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
                        <div className="flex min-w-0 items-center gap-2">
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
                              {active ? 'Active' : owned ? 'Owned' : `${f.costCarrots} 🥕`}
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
                <h3 className="text-xs font-extrabold text-[#3c6b75]">Deck Decor</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                        <p className="truncate text-xs font-extrabold text-[#14333b]">{d.name}</p>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#1995ad]">
                          {active ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : owned ? (
                            'Use'
                          ) : (
                            <>
                              <CarrotIcon className="h-3 w-3" />
                              {d.costCarrots}
                            </>
                          )}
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
              {/* Counters */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-[#d2eef3] bg-white p-2.5 text-center">
                  <p className="font-mono text-base font-extrabold text-[#1995ad] tabular-nums">
                    {boating.completedRingTrails.length}/{RIVER_RING_TRAILS.length}
                  </p>
                  <p className="text-[10.5px] font-bold text-[#4c717a]">Ring Trails</p>
                </div>
                <div className="rounded-2xl border border-[#f5d29c] bg-[#fffaf0] p-2.5 text-center">
                  <p className="font-mono text-base font-extrabold text-[#c96a08] tabular-nums">
                    {boating.openedChests.length}/{SUNKEN_CHESTS.length}
                  </p>
                  <p className="text-[10.5px] font-bold text-[#6e5628]">Sunken Chests</p>
                </div>
                <div className="rounded-2xl border border-[#a8e2c4] bg-[#f2fdf7] p-2.5 text-center">
                  <p className="font-mono text-base font-extrabold text-[#1f9d55] tabular-nums">
                    {fishing.completedGoals.length}/{FISHING_GOALS.length}
                  </p>
                  <p className="text-[10.5px] font-bold text-[#3b614d]">Angler Goals</p>
                </div>
              </div>

              {/* Angler Goals */}
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wide text-[#3c6b75]">
                  Angler Goals
                </h3>
                {FISHING_GOALS.map((g) => {
                  const done = fishing.completedGoals.includes(g.id);
                  const prog = g.getProgress(fishing);
                  return (
                    <div
                      key={g.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 ${
                        done ? 'border-[#86dba4] bg-[#eefcf3]' : 'border-[#d8eef2] bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-[#14333b]">{g.title}</span>
                          <span className="rounded-md bg-[#f1f9fb] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#0c6b96]">
                            {prog}/{g.targetCount}
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 font-mono text-[10.5px] font-extrabold text-[#1995ad]">
                        {done ? (
                          <span className="inline-flex items-center gap-1 text-[#16a34a]">
                            <CheckCircle2 className="h-4 w-4" /> Done
                          </span>
                        ) : (
                          <span>+{g.xpReward} XP · +{g.carrotReward} 🥕</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* River Quests */}
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wide text-[#3c6b75]">
                  River Quests
                </h3>
                {RIVER_QUESTS.map((q) => {
                  const done = boating.completedRiverQuests.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className={`flex items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 ${
                        done ? 'border-[#86dba4] bg-[#eefcf3]' : 'border-[#d8eef2] bg-white'
                      }`}
                    >
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          done ? 'bg-[#22a055] text-white' : 'bg-[#e5f4f7] text-[#1995ad]'
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : <Waves className="h-3.5 w-3.5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#14333b]">{q.title}</p>
                        <p className="text-[10.5px] font-medium text-[#4c717a]">{q.unlockRewardLabel}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] font-extrabold text-[#1995ad]">
                        +{q.xpReward} XP · +{q.carrotReward} 🥕
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#d2eef3] bg-white px-4 py-2.5 sm:px-6">
          <p className="text-[11px] font-semibold text-[#4c717a]">
            G to Fish · WASD to Boat · E to Board
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl bg-[#1995ad] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#137c91] cursor-pointer"
          >
            Back to Valley
          </button>
        </div>
      </div>
    </div>
  );
}
