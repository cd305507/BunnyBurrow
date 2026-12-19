import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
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
import { useViewportLayout } from '../hooks/useViewportLayout';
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

type ShopTab = 'fishing' | 'boats' | 'workshop' | 'trips';

type SelectedShopItem =
  | { kind: 'rod'; id: FishingRodId }
  | { kind: 'bait'; id: FishingBaitId }
  | { kind: 'boat'; id: BoatTypeId }
  | { kind: 'paint'; id: BoatPaintId }
  | { kind: 'flag'; id: BoatFlagId }
  | { kind: 'decor'; id: BoatDecorId };

const INK = '#3d2817';

/** Handcrafted storybook boat illustration matching Toad's riverside shop */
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
            : '#ee7324';

  const trimColor = useCustomPaint
    ? paint.trimHex
    : boatId === 'leaf'
      ? '#a8ee94'
      : boatId === 'walnut'
        ? '#e8c495'
        : boatId === 'lilypad'
          ? '#82e290'
          : boatId === 'canoe'
            ? '#8b4c24'
            : '#ffe37a';

  return (
    <svg viewBox="0 0 160 88" className={className} aria-hidden="true">
      {/* Gentle river water shimmer */}
      <ellipse cx="80" cy="70" rx="64" ry="11" fill="#bfe4eb" opacity="0.55" />
      <path
        d="M16 72 Q34 67 52 72 T88 72 T124 72 T148 72"
        fill="none"
        stroke="#2a8699"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M30 78 Q50 75 70 78 T110 78 T136 78"
        fill="none"
        stroke="#4ea6b8"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Stern flagpole & pennant */}
      {flagId !== 'none' && (
        <g>
          <line
            x1="34"
            y1="52"
            x2="34"
            y2="16"
            stroke="#5e3e22"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <polygon
            points="35,17 61,24 35,31"
            fill={flag.primaryHex}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="43" cy="24" r="2.8" fill={flag.accentHex} />
        </g>
      )}

      {boatId === 'leaf' && (
        <g>
          <path
            d="M18 52 C28 36 58 34 94 37 C118 39 134 45 144 40 C138 56 122 68 94 69 L44 69 C28 69 20 62 18 52 Z"
            fill={hullColor}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M26 55 Q80 57 136 48" fill="none" stroke={trimColor} strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M52 55 L46 43 M74 56 L70 42 M96 55 L95 43 M116 53 L118 45"
            stroke={trimColor}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.85"
          />
          <rect x="64" y="45" width="26" height="6" rx="2.5" fill="#b77943" stroke={INK} strokeWidth="1.3" />
        </g>
      )}

      {boatId === 'walnut' && (
        <g>
          <path
            d="M32 45 C32 39 128 39 128 45 C126 64 106 71 80 71 C54 71 34 64 32 45 Z"
            fill={hullColor}
            stroke={INK}
            strokeWidth="2.3"
          />
          <path
            d="M46 48 Q52 63 62 68 M66 47 Q70 64 76 70 M94 47 Q90 64 84 70 M114 48 Q108 63 98 68"
            fill="none"
            stroke={INK}
            strokeWidth="1.5"
            opacity="0.45"
          />
          <ellipse cx="80" cy="45" rx="48" ry="6.5" fill={trimColor} stroke={INK} strokeWidth="1.6" />
          <ellipse cx="80" cy="45" rx="24" ry="4.5" fill="#d64b65" />
          <line x1="94" y1="44" x2="112" y2="68" stroke="#7c4b21" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse
            cx="114"
            cy="70"
            rx="5.5"
            ry="3"
            fill="#d9a468"
            stroke={INK}
            strokeWidth="1.2"
            transform="rotate(35 114 70)"
          />
        </g>
      )}

      {boatId === 'lilypad' && (
        <g>
          <ellipse cx="80" cy="59" rx="58" ry="13" fill={hullColor} stroke={INK} strokeWidth="2.2" />
          <polygon points="122,56 141,51 138,62" fill="#d3eef3" />
          <path
            d="M80 59 L34 55 M80 59 L46 67 M80 59 L80 47 M80 59 L112 67 M80 59 L106 50"
            stroke={trimColor}
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.82"
          />
          <g transform="translate(106, 46)">
            <ellipse
              cx="-8"
              cy="4"
              rx="8"
              ry="4.2"
              fill="#f38ab0"
              stroke={INK}
              strokeWidth="1.2"
              transform="rotate(-20 -8 4)"
            />
            <ellipse
              cx="8"
              cy="4"
              rx="8"
              ry="4.2"
              fill="#f38ab0"
              stroke={INK}
              strokeWidth="1.2"
              transform="rotate(20 8 4)"
            />
            <ellipse cx="0" cy="0" rx="6" ry="9" fill="#faa8c6" stroke={INK} strokeWidth="1.2" />
            <circle cx="0" cy="2" r="3.2" fill="#f7cf48" />
          </g>
          <rect x="54" y="50" width="28" height="7" rx="3" fill="#f0d192" stroke={INK} strokeWidth="1.3" />
        </g>
      )}

      {boatId === 'canoe' && (
        <g>
          <path
            d="M14 36 C20 46 38 48 80 48 C122 48 140 46 146 36 C142 58 124 69 98 69 L62 69 C36 69 18 58 14 36 Z"
            fill={hullColor}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M18 41 Q80 52 142 41" fill="none" stroke={trimColor} strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M44 57 L52 57 M68 62 L78 62 M98 56 L108 56"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.45"
          />
          <rect x="48" y="47" width="16" height="4.5" rx="1.5" fill="#7c4b21" />
          <rect x="96" y="47" width="16" height="4.5" rx="1.5" fill="#7c4b21" />
          <line x1="76" y1="36" x2="94" y2="70" stroke="#6c3f1a" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse
            cx="96"
            cy="72"
            rx="6.5"
            ry="3.2"
            fill="#e5ba82"
            stroke={INK}
            strokeWidth="1.2"
            transform="rotate(42 96 72)"
          />
        </g>
      )}

      {boatId === 'carrot_speedboat' && (
        <g>
          <path d="M12 44 L28 50 L14 57 Z" fill="#2fb85d" stroke={INK} strokeWidth="1.5" />
          <path d="M8 50 L26 53 L12 63 Z" fill="#52d277" stroke={INK} strokeWidth="1.5" />
          <path
            d="M24 44 L112 42 L150 53 L120 67 L32 67 C24 67 22 57 24 44 Z"
            fill={hullColor}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M28 53 L138 53" stroke={trimColor} strokeWidth="3.4" strokeLinecap="round" />
          <line x1="56" y1="45" x2="56" y2="51" stroke={INK} strokeWidth="1.4" opacity="0.55" />
          <line x1="82" y1="44" x2="82" y2="50" stroke={INK} strokeWidth="1.4" opacity="0.55" />
          <path d="M86 43 L104 33 L114 43 Z" fill="#cbeefe" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      )}

      {boatId === 'carrot_cruiser' && (
        <g>
          <path d="M10 40 L30 50 L12 58 Z" fill="#2fb85d" stroke={INK} strokeWidth="1.5" />
          <path d="M6 49 L27 53 L10 66 Z" fill="#52d277" stroke={INK} strokeWidth="1.5" />
          <path
            d="M26 42 C56 39 102 41 148 53 C122 68 58 69 30 67 C22 66 21 52 26 42 Z"
            fill={hullColor}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="52" y1="44" x2="52" y2="52" stroke={INK} strokeWidth="1.5" opacity="0.45" />
          <line x1="78" y1="44" x2="78" y2="52" stroke={INK} strokeWidth="1.5" opacity="0.45" />
          <ellipse cx="110" cy="40" rx="6.5" ry="6.5" fill="#fff" stroke="#d4a024" strokeWidth="2.2" />
          <circle cx="112" cy="40" r="2.7" fill="#182026" />
          <ellipse cx="122" cy="42" rx="6" ry="6" fill="#fff" stroke="#d4a024" strokeWidth="2.2" />
          <circle cx="123" cy="42" r="2.5" fill="#182026" />
          <rect x="128" y="54" width="6" height="5" rx="1.5" fill="#fff" stroke={INK} strokeWidth="1.2" />
        </g>
      )}

      {decorId === 'lantern' && (
        <g>
          <circle cx="44" cy="40" r="4" fill="#ffe166" stroke={INK} strokeWidth="1.3" />
          <circle cx="114" cy="40" r="4" fill="#ffe166" stroke={INK} strokeWidth="1.3" />
        </g>
      )}
      {decorId === 'garland' && (
        <g>
          <circle cx="52" cy="44" r="3.4" fill="#f374a1" />
          <circle cx="68" cy="45" r="3.4" fill="#f6c945" />
          <circle cx="84" cy="45" r="3.4" fill="#77d662" />
          <circle cx="100" cy="44" r="3.4" fill="#f374a1" />
        </g>
      )}
      {decorId === 'umbrella' && (
        <g>
          <line x1="80" y1="46" x2="80" y2="17" stroke="#7c522d" strokeWidth="2.2" />
          <path d="M58 22 Q80 7 102 22 Z" fill="#f16f99" stroke={INK} strokeWidth="1.4" />
        </g>
      )}
      {decorId === 'pinwheel' && (
        <g>
          <line x1="108" y1="45" x2="108" y2="23" stroke="#7c522d" strokeWidth="2" />
          <circle cx="108" cy="22" r="5.2" fill="#f6c945" stroke={INK} strokeWidth="1.3" />
        </g>
      )}
      {decorId === 'bubbles' && (
        <g>
          <circle cx="24" cy="30" r="3.2" fill="#cdeefd" stroke="#2a8699" strokeWidth="1.1" opacity="0.9" />
          <circle cx="15" cy="22" r="4.2" fill="#e6f7fe" stroke="#2a8699" strokeWidth="1.1" opacity="0.9" />
          <circle cx="28" cy="17" r="2.6" fill="#cdeefd" stroke="#2a8699" strokeWidth="1.1" opacity="0.9" />
        </g>
      )}
    </svg>
  );
}

/** Handcrafted paint tin & dipped brush illustration */
function PaintPotSvg({
  hullHex,
  trimHex,
  className = 'h-14 w-14',
}: {
  hullHex: string;
  trimHex: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
      <ellipse cx="36" cy="61" rx="20" ry="4.5" fill="#d9ccb4" opacity="0.5" />
      {/* Wooden brush handle tucked behind tin */}
      <g transform="rotate(24 46 28)">
        <rect x="44" y="9" width="5.5" height="24" rx="2.5" fill="#b77a42" stroke={INK} strokeWidth="1.8" />
        <rect x="43" y="29" width="7.5" height="5" rx="1" fill="#d4c7b0" stroke={INK} strokeWidth="1.5" />
        <path d="M43 34 L50.5 34 L49.5 41 L44 41 Z" fill={hullHex} stroke={INK} strokeWidth="1.5" />
      </g>
      {/* Metal paint bucket */}
      <path
        d="M19 29 L51 29 L48 56 C48 59, 43 60, 35 60 C27 60, 22 59, 22 56 Z"
        fill="#e7dfd0"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Color stripe band */}
      <path d="M20.5 40 L49.5 40 L48.5 51 L21.5 51 Z" fill={hullHex} />
      <path d="M21 48 L49 48 L48.6 51.5 L21.4 51.5 Z" fill={trimHex} />
      {/* Rim & wet paint drips */}
      <ellipse cx="35" cy="29" rx="16.5" ry="4.5" fill={hullHex} stroke={INK} strokeWidth="2.1" />
      <path
        d="M23 31 C23 38, 28 38, 28 32 C28 35, 33 36, 33 32 C34 40, 39 39, 39 32"
        fill={hullHex}
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <ellipse cx="31" cy="28.5" rx="5.5" ry="1.6" fill={trimHex} opacity="0.7" />
    </svg>
  );
}

/** Handcrafted stern pennant flag illustration */
function SternFlagSvg({
  flagId,
  primaryHex,
  accentHex,
  className = 'h-14 w-14',
}: {
  flagId: BoatFlagId;
  primaryHex: string;
  accentHex: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
      <ellipse cx="34" cy="62" rx="16" ry="3.8" fill="#d9ccb4" opacity="0.5" />
      {/* Wooden stern mast */}
      <line x1="21" y1="14" x2="21" y2="60" stroke="#7c522d" strokeWidth="4" strokeLinecap="round" />
      <circle cx="21" cy="13" r="3.4" fill="#eab308" stroke={INK} strokeWidth="1.7" />
      {flagId === 'none' ? (
        <path
          d="M24 21 Q38 17 50 22"
          fill="none"
          stroke="#9c8971"
          strokeWidth="2"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
      ) : (
        <g>
          <path
            d="M23 17 C34 15, 45 20, 58 26 C45 31, 34 36, 23 35 Z"
            fill={primaryHex}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {flagId === 'checkered' ? (
            <g fill={accentHex}>
              <rect x="25" y="19" width="6" height="6" />
              <rect x="37" y="21" width="6" height="6" />
              <rect x="31" y="25" width="6" height="6" />
            </g>
          ) : flagId === 'rainbow' ? (
            <g>
              <path d="M24 22 C34 21, 44 24, 52 26" stroke="#fde047" strokeWidth="3.2" fill="none" />
              <path d="M24 27 C34 27, 43 28, 49 28" stroke="#38bdf8" strokeWidth="3" fill="none" />
            </g>
          ) : (
            <circle cx="35" cy="26" r="4.5" fill={accentHex} />
          )}
        </g>
      )}
    </svg>
  );
}

/** Handcrafted deck decoration illustration */
function DeckDecorSvg({
  decorId,
  className = 'h-14 w-14',
}: {
  decorId: BoatDecorId;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
      <ellipse cx="36" cy="61" rx="19" ry="4" fill="#d9ccb4" opacity="0.5" />
      {decorId === 'none' && (
        <g>
          <path
            d="M16 44 Q36 52 56 44"
            fill="none"
            stroke="#9a7b56"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M22 36 Q36 42 50 36"
            fill="none"
            stroke="#c9b497"
            strokeWidth="2.4"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
        </g>
      )}
      {decorId === 'garland' && (
        <g>
          <path d="M12 34 Q36 50 60 34" fill="none" stroke="#3f9451" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="38" r="6" fill="#f37aa6" stroke={INK} strokeWidth="1.8" />
          <circle cx="20" cy="38" r="2" fill="#fde047" />
          <circle cx="36" cy="43" r="6.5" fill="#f6c945" stroke={INK} strokeWidth="1.8" />
          <circle cx="36" cy="43" r="2.2" fill="#e67e22" />
          <circle cx="52" cy="38" r="6" fill="#f37aa6" stroke={INK} strokeWidth="1.8" />
          <circle cx="52" cy="38" r="2" fill="#fde047" />
        </g>
      )}
      {decorId === 'lantern' && (
        <g>
          <path d="M27 21 C27 12, 45 12, 45 21" fill="none" stroke={INK} strokeWidth="2.2" />
          <rect x="24" y="21" width="24" height="5" rx="2" fill="#b4792d" stroke={INK} strokeWidth="1.9" />
          <rect x="26" y="26" width="20" height="24" rx="3" fill="#ffe785" stroke={INK} strokeWidth="2.1" />
          <ellipse cx="36" cy="38" rx="4.5" ry="7" fill="#fff7d6" />
          <rect x="23" y="50" width="26" height="6" rx="2" fill="#b4792d" stroke={INK} strokeWidth="1.9" />
        </g>
      )}
      {decorId === 'umbrella' && (
        <g>
          <line x1="36" y1="22" x2="36" y2="59" stroke="#7c522d" strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M12 36 C16 18, 56 18, 60 36 Q48 31 36 36 Q24 31 12 36 Z"
            fill="#ec6a95"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M25 33 C27 23, 33 20, 36 20 C39 20, 45 23, 47 33" fill="#fff3e6" stroke={INK} strokeWidth="1.4" />
          <circle cx="36" cy="18.5" r="2.6" fill="#f5c84c" stroke={INK} strokeWidth="1.4" />
        </g>
      )}
      {decorId === 'pinwheel' && (
        <g>
          <line x1="36" y1="34" x2="36" y2="60" stroke="#7c522d" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M36 33 L36 14 C46 14, 48 24, 36 33 Z" fill="#f59e0b" stroke={INK} strokeWidth="1.8" />
          <path d="M36 33 L55 33 C55 43, 45 45, 36 33 Z" fill="#38bdf8" stroke={INK} strokeWidth="1.8" />
          <path d="M36 33 L36 52 C26 52, 24 42, 36 33 Z" fill="#4ade80" stroke={INK} strokeWidth="1.8" />
          <path d="M36 33 L17 33 C17 23, 27 21, 36 33 Z" fill="#f472b6" stroke={INK} strokeWidth="1.8" />
          <circle cx="36" cy="33" r="4" fill="#fff7d6" stroke={INK} strokeWidth="1.8" />
        </g>
      )}
      {decorId === 'bubbles' && (
        <g>
          <circle cx="30" cy="40" r="13" fill="#d8f3fc" stroke="#2c89a0" strokeWidth="2.1" />
          <path d="M23 34 A8 8 0 0 1 31 30" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="48" cy="28" r="8.5" fill="#e8f8fe" stroke="#2c89a0" strokeWidth="1.9" />
          <circle cx="45" cy="25" r="2" fill="#ffffff" />
          <circle cx="49" cy="47" r="6" fill="#e8f8fe" stroke="#2c89a0" strokeWidth="1.7" />
        </g>
      )}
    </svg>
  );
}

/** Calm horizontal stat meter for the detail counter */
function StatRow({
  label,
  valueLabel,
  pct,
  barColor,
}: {
  label: string;
  valueLabel: string;
  pct: number;
  barColor: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs font-semibold text-[#5b4632]">
        <span>{label}</span>
        <span className="font-mono text-xs font-bold text-[#2f2013] tabular-nums">{valueLabel}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#e6dac3]">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${Math.max(8, Math.min(100, pct))}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}

/** Clean visual shelf tile: ONLY illustration, name, and price/status */
function ShelfTile({
  name,
  priceNode,
  selected,
  equipped,
  unavailable,
  stockCount,
  compact = false,
  illustration,
  onSelect,
}: {
  name: string;
  priceNode: React.ReactNode;
  selected: boolean;
  equipped?: boolean;
  unavailable?: boolean;
  stockCount?: number | null;
  compact?: boolean;
  illustration: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group relative flex flex-col items-center rounded-2xl text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d7889] ${
        compact ? 'px-2 pb-2 pt-2' : 'px-2.5 pb-3 pt-3'
      } ${
        selected
          ? 'bg-[#fffdf8] ring-2 ring-[#1d7889] shadow-[0_6px_16px_rgba(61,40,23,0.12)]'
          : unavailable
            ? 'bg-[#efe6d5]/70 opacity-75 hover:bg-[#f6efe1] hover:opacity-95'
            : 'bg-[#fcf7ec] hover:bg-[#fffdf8] shadow-[0_2px_6px_rgba(61,40,23,0.06)]'
      }`}
    >
      {/* Quiet equipped check dot */}
      {equipped && (
        <span
          className={`absolute flex items-center justify-center rounded-full bg-[#2a8a52] text-white shadow-sm ${
            compact ? 'right-1.5 top-1.5 h-4 w-4' : 'right-2 top-2 h-5 w-5'
          }`}
          title="Equipped"
        >
          <Check className={compact ? 'h-2.5 w-2.5 stroke-[3]' : 'h-3 w-3 stroke-[3]'} />
        </span>
      )}

      {/* Quiet bag stock count for consumable baits */}
      {stockCount !== undefined && stockCount !== null && stockCount > 0 && (
        <span
          className={`absolute rounded-md bg-[#e8dcc4] px-1.5 py-0.5 font-mono font-bold text-[#4d3823] tabular-nums ${
            compact ? 'left-1.5 top-1.5 text-[10px]' : 'left-2 top-2 text-[11px]'
          }`}
        >
          ×{stockCount}
        </span>
      )}

      {/* Handcrafted item stage */}
      <div
        className={`flex w-full items-center justify-center transition-transform duration-150 group-hover:scale-[1.04] ${
          compact ? 'h-14' : 'h-20'
        }`}
      >
        {illustration}
      </div>

      {/* Item name */}
      <span
        className={`line-clamp-1 w-full font-bold leading-snug text-[#2f2013] ${
          compact ? 'mt-1 text-[12px]' : 'mt-1.5 text-[13px]'
        }`}
      >
        {name}
      </span>

      {/* Price / state */}
      <div
        className={`flex items-center justify-center font-semibold ${
          compact ? 'mt-0.5 min-h-[16px] text-[11px]' : 'mt-1 min-h-[20px] text-xs'
        }`}
      >
        {priceNode}
      </div>
    </button>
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
  const boating = hud.boating;
  const fishing = hud.fishing;
  const discoveredFishCount = Object.keys(fishing.records).length;

  const { isCompactLandscape, isPhonePortrait, isTablet } = useViewportLayout();
  // Desktop, Tablet, and Horizontal Phones get a docked side detail counter;
  // Portrait Phones use a full-width shelf + touch-friendly slide-up sheet.
  const showSideDetail = !isPhonePortrait;
  const detailStageClass = isCompactLandscape ? 'h-24' : 'h-36';
  const detailStackClass = isCompactLandscape ? 'space-y-2.5' : 'space-y-4';
  const detailWrapGap = isCompactLandscape ? 'gap-2.5' : 'gap-4';
  const detailBtnMinH = isCompactLandscape ? 'min-h-[40px]' : 'min-h-[46px]';

  const [tab, setTab] = useState<ShopTab>('fishing');
  const [selected, setSelected] = useState<SelectedShopItem>(() => ({
    kind: 'rod',
    id: fishing.hasRod ? fishing.equippedRod : 'twig_rod',
  }));
  // Portrait-phone slide-up detail sheet stays closed while browsing the shelf until an item is tapped
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const paintKeys = Object.keys(BOAT_PAINTS) as BoatPaintId[];
  const flagKeys = Object.keys(BOAT_FLAGS) as BoatFlagId[];
  const decorKeys = Object.keys(BOAT_DECORS) as BoatDecorId[];

  const totalQuestsDone = boating.completedRiverQuests.length + fishing.completedGoals.length;
  const totalQuests = RIVER_QUESTS.length + FISHING_GOALS.length;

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileSheetOpen) {
          setMobileSheetOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSheetOpen, onClose]);

  const handleTabChange = (nextTab: ShopTab) => {
    setTab(nextTab);
    setMobileSheetOpen(false);
    if (nextTab === 'fishing') {
      setSelected({ kind: 'rod', id: fishing.hasRod ? fishing.equippedRod : 'twig_rod' });
    } else if (nextTab === 'boats') {
      setSelected({ kind: 'boat', id: boating.favoriteBoat });
    } else if (nextTab === 'workshop') {
      setSelected({ kind: 'paint', id: boating.paintColor });
    }
  };

  const handleSelectItem = (item: SelectedShopItem) => {
    setSelected(item);
    if (isPhonePortrait) {
      setMobileSheetOpen(true);
    }
  };

  const getQuestHintForUnlock = (questId?: string): string | null => {
    if (!questId) return null;
    const q = RIVER_QUESTS.find((item) => item.id === questId);
    return q ? `Also unlocked by: ${q.title}` : null;
  };

  /** Shared detail panel contents for both desktop right counter & mobile slide-up sheet */
  const renderDetailContent = () => {
    if (selected.kind === 'rod') {
      const rod = FISHING_RODS[selected.id];
      const owned = fishing.hasRod && fishing.unlockedRods.includes(rod.id);
      const equipped = fishing.hasRod && fishing.equippedRod === rod.id;
      const canBuy = hud.carrots >= rod.costCarrots;
      const rangePct = Math.round((rod.castMaxRange / 22) * 100);
      const luckPct = Math.round(18 + rod.rareBonus * 220);
      const easePct = Math.round((rod.tensionEase / 1.5) * 100);

      const description =
        rod.id === 'twig_rod'
          ? 'Carved from river willow by Toad. Ready to cast along any Bunnyburrow shore.'
          : rod.id === 'bamboo_rod'
            ? 'Supple golden bamboo with farther reach, calmer line tension, and better luck for rare fish.'
            : 'Toad’s finest gleaming rod for distant deep-water casts, silky tension control, and trophy fish.';

      return (
        <div className={`flex h-full flex-col justify-between ${detailWrapGap}`}>
          <div className={detailStackClass}>
            <div className={`flex ${detailStageClass} items-center justify-center rounded-2xl bg-[#efe5d2]`}>
              <RodIllustrationSvg
                rodId={rod.id}
                className={isCompactLandscape ? 'h-20 w-20' : 'h-28 w-28'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display font-bold text-[#2f2013] ${isCompactLandscape ? 'text-base' : 'text-lg'}`}>
                  {rod.name}
                </h3>
                {equipped ? (
                  <span className="text-xs font-bold text-[#2a8a52]">Equipped</span>
                ) : owned ? (
                  <span className="text-xs font-semibold text-[#6b5640]">Owned</span>
                ) : rod.id === 'twig_rod' ? (
                  <span className="text-xs font-bold text-[#2a8a52]">Free gift</span>
                ) : null}
              </div>
              <p className={`mt-1 leading-relaxed text-[#5c4732] ${isCompactLandscape ? 'text-xs' : 'text-[13px]'}`}>
                {description}
              </p>
            </div>

            <div className={`rounded-2xl bg-[#f3ead8] ${isCompactLandscape ? 'space-y-1.5 p-2.5' : 'space-y-2.5 p-3.5'}`}>
              <StatRow label="Cast reach" valueLabel={`${rod.castMaxRange} m`} pct={rangePct} barColor="#1d7889" />
              <StatRow
                label="Rare fish luck"
                valueLabel={rod.rareBonus > 0 ? `+${Math.round(rod.rareBonus * 100)}%` : 'Standard'}
                pct={luckPct}
                barColor="#2a8a52"
              />
              <StatRow
                label="Line control"
                valueLabel={rod.tensionEase > 1.3 ? 'Silky' : rod.tensionEase > 1.1 ? 'Smooth' : 'Steady'}
                pct={easePct}
                barColor="#c47a2c"
              />
            </div>
          </div>

          <div className="space-y-2">
            {equipped ? (
              <div className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#e3f1e7] text-sm font-bold text-[#216c40]">
                <Check className="h-4 w-4" />
                <span>Equipped for fishing</span>
              </div>
            ) : owned ? (
              <button
                type="button"
                onClick={() => onEquipFishingRod(rod.id)}
                className="min-h-[46px] w-full rounded-xl bg-[#1d7889] px-4 text-sm font-bold text-white transition-colors hover:bg-[#16606e] cursor-pointer"
              >
                Equip rod
              </button>
            ) : rod.id === 'twig_rod' ? (
              <button
                type="button"
                onClick={() => onClaimFreeRod()}
                className="min-h-[46px] w-full rounded-xl bg-[#2a8a52] px-4 text-sm font-bold text-white transition-colors hover:bg-[#217042] cursor-pointer"
              >
                Claim free Twig Rod + 3 bait
              </button>
            ) : (
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => onBuyFishingRod(rod.id)}
                className={`flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-colors ${
                  canBuy
                    ? 'bg-[#d96b1f] text-white hover:bg-[#be5b17] cursor-pointer'
                    : 'cursor-not-allowed bg-[#dfd4c0] text-[#7c6a56]'
                }`}
              >
                <span>{canBuy ? 'Buy for' : 'Needs'}</span>
                <CarrotIcon className="h-4 w-4" />
                <span className="font-mono tabular-nums">{rod.costCarrots}</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    if (selected.kind === 'bait') {
      const bait = FISHING_BAITS[selected.id];
      const qty = bait.id === 'none' ? null : fishing.baitCounts[bait.id] ?? 0;
      const active = fishing.selectedBait === bait.id;
      const canBuy = hud.carrots >= bait.packCostCarrots;
      const bitePct = Math.round(((bait.biteSpeedMult - 0.8) / 0.8) * 100);
      const rarePct = Math.round(14 + bait.rareBonus * 125);
      const sizePct = Math.round(18 + bait.sizeBonus * 260);

      const description =
        bait.id === 'none'
          ? 'Always ready and free to use in every river, pond, and lake across the valley.'
          : bait.id === 'clover_crumb'
            ? 'Warm toasted crumbs with clover leaves. Brings quicker nibbles and steadier catches.'
            : bait.id === 'berry_lure'
              ? 'Plump meadow berry lure that tempts larger, livelier fish out of deeper water.'
              : 'Toad’s prized starlight lure — shimmers underwater to draw rare catches and Old Whiskers.';

      return (
        <div className={`flex h-full flex-col justify-between ${detailWrapGap}`}>
          <div className={detailStackClass}>
            <div className={`flex ${detailStageClass} items-center justify-center rounded-2xl bg-[#efe5d2]`}>
              <BaitIllustrationSvg
                baitId={bait.id}
                className={isCompactLandscape ? 'h-18 w-18' : 'h-24 w-24'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display font-bold text-[#2f2013] ${isCompactLandscape ? 'text-base' : 'text-lg'}`}>
                  {bait.name}
                </h3>
                {qty !== null ? (
                  <span className="font-mono text-xs font-bold text-[#5c4732] tabular-nums">
                    In bag: {qty}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[#6b5640]">Unlimited</span>
                )}
              </div>
              <p className={`mt-1 leading-relaxed text-[#5c4732] ${isCompactLandscape ? 'text-xs' : 'text-[13px]'}`}>
                {description}
              </p>
            </div>

            <div className={`rounded-2xl bg-[#f3ead8] ${isCompactLandscape ? 'space-y-1.5 p-2.5' : 'space-y-2.5 p-3.5'}`}>
              <StatRow
                label="Bite speed"
                valueLabel={
                  bait.biteSpeedMult > 1 ? `+${Math.round((bait.biteSpeedMult - 1) * 100)}%` : 'Normal'
                }
                pct={bitePct}
                barColor="#1d7889"
              />
              <StatRow
                label="Rare fish odds"
                valueLabel={bait.rareBonus > 0 ? `+${Math.round(bait.rareBonus * 100)}%` : 'Standard'}
                pct={rarePct}
                barColor="#2a8a52"
              />
              <StatRow
                label="Fish size"
                valueLabel={bait.sizeBonus > 0 ? `+${Math.round(bait.sizeBonus * 100)}%` : 'Standard'}
                pct={sizePct}
                barColor="#c47a2c"
              />
            </div>
          </div>

          <div className="space-y-2">
            {bait.id !== 'none' && (
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => onBuyFishingBait(bait.id)}
                className={`flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-colors ${
                  canBuy
                    ? 'bg-[#d96b1f] text-white hover:bg-[#be5b17] cursor-pointer'
                    : 'cursor-not-allowed bg-[#dfd4c0] text-[#7c6a56]'
                }`}
              >
                <span>Buy pack of {bait.packSize} for</span>
                <CarrotIcon className="h-4 w-4" />
                <span className="font-mono tabular-nums">{bait.packCostCarrots}</span>
              </button>
            )}

            {active ? (
              <div className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#e3f1e7] text-sm font-bold text-[#216c40]">
                <Check className="h-4 w-4" />
                <span>Currently on your hook</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={qty !== null && qty <= 0}
                onClick={() => onSelectFishingBait(bait.id)}
                className={`min-h-[44px] w-full rounded-xl px-4 text-sm font-bold transition-colors ${
                  qty !== null && qty <= 0
                    ? 'cursor-not-allowed bg-[#e7decb] text-[#867460]'
                    : 'bg-[#1d7889] text-white hover:bg-[#16606e] cursor-pointer'
                }`}
              >
                {qty !== null && qty <= 0 ? 'Buy a pack to use' : 'Put on hook'}
              </button>
            )}
          </div>
        </div>
      );
    }

    if (selected.kind === 'boat') {
      const spec = BOAT_CATALOG[selected.id];
      const unlocked = boating.unlockedBoats.includes(spec.id);
      const isFav = boating.favoriteBoat === spec.id;
      const levelEligible =
        spec.unlockLevel !== undefined && hud.levelInfo.level >= spec.unlockLevel;
      const canAfford = hud.carrots >= spec.unlockCostCarrots;
      const speedPct = Math.round((spec.boostSpeed / 29.2) * 100);
      const turnPct = Math.round((spec.turnRate / 3.9) * 100);
      const stablePct = Math.round(spec.rapidsStability * 100);

      return (
        <div className={`flex h-full flex-col justify-between ${detailWrapGap}`}>
          <div className={detailStackClass}>
            <div className={`flex ${detailStageClass} items-center justify-center rounded-2xl bg-[#e5f1f3]`}>
              <BoatIllustrationSvg
                boatId={spec.id}
                paintId={boating.paintColor}
                flagId={boating.flagStyle}
                decorId={boating.decorStyle}
                className={isCompactLandscape ? 'h-20 w-36' : 'h-28 w-48'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display font-bold text-[#2f2013] ${isCompactLandscape ? 'text-base' : 'text-lg'}`}>
                  {spec.name}
                </h3>
                <span className="text-xs font-semibold text-[#5c4732]">
                  {spec.passengerSeats === 0
                    ? 'Solo seat'
                    : spec.passengerSeats === 1
                      ? '1 friend seat'
                      : `${spec.passengerSeats} bunny seats`}
                </span>
              </div>
              <p className={`mt-1 leading-relaxed text-[#5c4732] ${isCompactLandscape ? 'text-xs' : 'text-[13px]'}`}>
                {spec.tagline}
              </p>
            </div>

            <div className={`rounded-2xl bg-[#f3ead8] ${isCompactLandscape ? 'space-y-1.5 p-2.5' : 'space-y-2.5 p-3.5'}`}>
              <StatRow
                label="Top speed"
                valueLabel={`${Math.round(spec.boostSpeed * 1.9)} km/h`}
                pct={speedPct}
                barColor="#d96b1f"
              />
              <StatRow
                label="Turning"
                valueLabel={spec.turnRate >= 3.7 ? 'Very nimble' : spec.turnRate >= 3.4 ? 'Nimble' : 'Steady'}
                pct={turnPct}
                barColor="#2a8a52"
              />
              <StatRow
                label="Rapids balance"
                valueLabel={`${Math.round(spec.rapidsStability * 100)}%`}
                pct={stablePct}
                barColor="#1d7889"
              />
            </div>
          </div>

          <div className="space-y-2">
            {unlocked ? (
              isFav ? (
                <div className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#e3f1e7] text-sm font-bold text-[#216c40]">
                  <Check className="h-4 w-4" />
                  <span>Docked at Cloverfield Pier</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectFavoriteBoat(spec.id)}
                  className="min-h-[46px] w-full rounded-xl bg-[#1d7889] px-4 text-sm font-bold text-white transition-colors hover:bg-[#16606e] cursor-pointer"
                >
                  Equip as favorite boat
                </button>
              )
            ) : levelEligible ? (
              <button
                type="button"
                onClick={() => onUnlockBoat(spec.id)}
                className="min-h-[46px] w-full rounded-xl bg-[#2a8a52] px-4 text-sm font-bold text-white transition-colors hover:bg-[#217042] cursor-pointer"
              >
                Claim free (Level {spec.unlockLevel} reward)
              </button>
            ) : (
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onUnlockBoat(spec.id)}
                className={`flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-colors ${
                  canAfford
                    ? 'bg-[#d96b1f] text-white hover:bg-[#be5b17] cursor-pointer'
                    : 'cursor-not-allowed bg-[#dfd4c0] text-[#7c6a56]'
                }`}
              >
                <span>{canAfford ? 'Unlock for' : 'Needs'}</span>
                <CarrotIcon className="h-4 w-4" />
                <span className="font-mono tabular-nums">{spec.unlockCostCarrots}</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    if (selected.kind === 'paint') {
      const paint = BOAT_PAINTS[selected.id];
      const owned = boating.unlockedPaints.includes(paint.id);
      const active = boating.paintColor === paint.id;
      const canBuy = hud.carrots >= paint.costCarrots;
      const questHint = !owned ? getQuestHintForUnlock(paint.questUnlockId) : null;

      return (
        <div className={`flex h-full flex-col justify-between ${detailWrapGap}`}>
          <div className={detailStackClass}>
            <div className={`flex ${detailStageClass} items-center justify-center rounded-2xl bg-[#e5f1f3]`}>
              <BoatIllustrationSvg
                boatId={boating.favoriteBoat}
                paintId={paint.id}
                flagId={boating.flagStyle}
                decorId={boating.decorStyle}
                className={isCompactLandscape ? 'h-20 w-36' : 'h-28 w-48'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display font-bold text-[#2f2013] ${isCompactLandscape ? 'text-base' : 'text-lg'}`}>
                  {paint.name}
                </h3>
                <span className="text-xs font-semibold text-[#6b5640]">Hull paint</span>
              </div>
              <p className={`mt-1 leading-relaxed text-[#5c4732] ${isCompactLandscape ? 'text-xs' : 'text-[13px]'}`}>
                {paint.id === 'natural'
                  ? 'Hand-rubbed natural woodland finish for every boat in your fleet.'
                  : 'Fresh coat of river-safe boat paint shown live on your favorite boat above.'}
              </p>
              {questHint && (
                <p className="mt-2 text-xs font-semibold text-[#1d7889]">{questHint}</p>
              )}
            </div>

            <div className="flex items-center gap-4 rounded-2xl bg-[#f3ead8] px-3.5 py-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-5 w-5 rounded-full border border-[#3d2817]/25"
                  style={{ backgroundColor: paint.hullHex }}
                />
                <span className="text-xs font-semibold text-[#5b4632]">Hull</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="h-5 w-5 rounded-full border border-[#3d2817]/25"
                  style={{ backgroundColor: paint.trimHex }}
                />
                <span className="text-xs font-semibold text-[#5b4632]">Trim</span>
              </div>
            </div>
          </div>

          <div>
            {active ? (
              <div className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#e3f1e7] text-sm font-bold text-[#216c40]">
                <Check className="h-4 w-4" />
                <span>Painted on your fleet</span>
              </div>
            ) : owned ? (
              <button
                type="button"
                onClick={() => onSetBoatPaint(paint.id)}
                className="min-h-[46px] w-full rounded-xl bg-[#1d7889] px-4 text-sm font-bold text-white transition-colors hover:bg-[#16606e] cursor-pointer"
              >
                Apply paint
              </button>
            ) : (
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => onSetBoatPaint(paint.id)}
                className={`flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-colors ${
                  canBuy
                    ? 'bg-[#d96b1f] text-white hover:bg-[#be5b17] cursor-pointer'
                    : 'cursor-not-allowed bg-[#dfd4c0] text-[#7c6a56]'
                }`}
              >
                <span>{canBuy ? 'Buy & paint for' : 'Needs'}</span>
                <CarrotIcon className="h-4 w-4" />
                <span className="font-mono tabular-nums">{paint.costCarrots}</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    if (selected.kind === 'flag') {
      const flag = BOAT_FLAGS[selected.id];
      const owned = boating.unlockedFlags.includes(flag.id);
      const active = boating.flagStyle === flag.id;
      const canBuy = hud.carrots >= flag.costCarrots;
      const questHint = !owned ? getQuestHintForUnlock(flag.questUnlockId) : null;

      return (
        <div className={`flex h-full flex-col justify-between ${detailWrapGap}`}>
          <div className={detailStackClass}>
            <div className={`flex ${detailStageClass} items-center justify-center rounded-2xl bg-[#e5f1f3]`}>
              <BoatIllustrationSvg
                boatId={boating.favoriteBoat}
                paintId={boating.paintColor}
                flagId={flag.id}
                decorId={boating.decorStyle}
                className={isCompactLandscape ? 'h-20 w-36' : 'h-28 w-48'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display font-bold text-[#2f2013] ${isCompactLandscape ? 'text-base' : 'text-lg'}`}>
                  {flag.name}
                </h3>
                <span className="text-xs font-semibold text-[#6b5640]">Stern flag</span>
              </div>
              <p className={`mt-1 leading-relaxed text-[#5c4732] ${isCompactLandscape ? 'text-xs' : 'text-[13px]'}`}>
                {flag.id === 'none'
                  ? 'Keep the stern pole bare for a tidy, classic silhouette.'
                  : 'Flutters brightly from the stern as you glide down Bramble River and across the lakes.'}
              </p>
              {questHint && (
                <p className="mt-2 text-xs font-semibold text-[#1d7889]">{questHint}</p>
              )}
            </div>
          </div>

          <div>
            {active ? (
              <div className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#e3f1e7] text-sm font-bold text-[#216c40]">
                <Check className="h-4 w-4" />
                <span>Flying on your stern</span>
              </div>
            ) : owned ? (
              <button
                type="button"
                onClick={() => onSetBoatFlag(flag.id)}
                className="min-h-[46px] w-full rounded-xl bg-[#1d7889] px-4 text-sm font-bold text-white transition-colors hover:bg-[#16606e] cursor-pointer"
              >
                Hoist flag
              </button>
            ) : (
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => onSetBoatFlag(flag.id)}
                className={`flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-colors ${
                  canBuy
                    ? 'bg-[#d96b1f] text-white hover:bg-[#be5b17] cursor-pointer'
                    : 'cursor-not-allowed bg-[#dfd4c0] text-[#7c6a56]'
                }`}
              >
                <span>{canBuy ? 'Buy & hoist for' : 'Needs'}</span>
                <CarrotIcon className="h-4 w-4" />
                <span className="font-mono tabular-nums">{flag.costCarrots}</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    // decor
    const decor = BOAT_DECORS[selected.id];
    const owned = boating.unlockedDecors.includes(decor.id);
    const active = boating.decorStyle === decor.id;
    const canBuy = hud.carrots >= decor.costCarrots;
    const questHint = !owned ? getQuestHintForUnlock(decor.questUnlockId) : null;

    return (
      <div className={`flex h-full flex-col justify-between ${detailWrapGap}`}>
        <div className={detailStackClass}>
          <div className={`flex ${detailStageClass} items-center justify-center rounded-2xl bg-[#e5f1f3]`}>
            <BoatIllustrationSvg
              boatId={boating.favoriteBoat}
              paintId={boating.paintColor}
              flagId={boating.flagStyle}
              decorId={decor.id}
              className={isCompactLandscape ? 'h-20 w-36' : 'h-28 w-48'}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`font-display font-bold text-[#2f2013] ${isCompactLandscape ? 'text-base' : 'text-lg'}`}>
                {decor.name}
              </h3>
              <span className="text-xs font-semibold text-[#6b5640]">Deck charm</span>
            </div>
            <p className={`mt-1 leading-relaxed text-[#5c4732] ${isCompactLandscape ? 'text-xs' : 'text-[13px]'}`}>
              {decor.description}
            </p>
            {questHint && <p className="mt-2 text-xs font-semibold text-[#1d7889]">{questHint}</p>}
          </div>
        </div>

        <div>
          {active ? (
            <div className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#e3f1e7] text-sm font-bold text-[#216c40]">
              <Check className="h-4 w-4" />
              <span>Mounted on your deck</span>
            </div>
          ) : owned ? (
            <button
              type="button"
              onClick={() => onSetBoatDecor(decor.id)}
              className="min-h-[46px] w-full rounded-xl bg-[#1d7889] px-4 text-sm font-bold text-white transition-colors hover:bg-[#16606e] cursor-pointer"
            >
              Equip charm
            </button>
          ) : (
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => onSetBoatDecor(decor.id)}
              className={`flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-colors ${
                canBuy
                  ? 'bg-[#d96b1f] text-white hover:bg-[#be5b17] cursor-pointer'
                  : 'cursor-not-allowed bg-[#dfd4c0] text-[#7c6a56]'
              }`}
            >
              <span>{canBuy ? 'Buy & equip for' : 'Needs'}</span>
              <CarrotIcon className="h-4 w-4" />
              <span className="font-mono tabular-nums">{decor.costCarrots}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const hasDetailPane = tab === 'fishing' || tab === 'boats' || tab === 'workshop';

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-[#231911]/55 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] ${
        isCompactLandscape ? 'py-1.5' : 'py-2.5 sm:p-5'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Toad's Tackle and Boat Shop"
        data-layout={
          isCompactLandscape
            ? 'phone-landscape'
            : isPhonePortrait
              ? 'phone-portrait'
              : isTablet
                ? 'tablet'
                : 'desktop'
        }
        className={`relative flex w-full flex-col overflow-hidden border-[3px] border-[#7c5634] bg-[#faf4e8] text-[#2f2013] shadow-[0_24px_60px_rgba(28,18,10,0.42)] ${
          isCompactLandscape
            ? 'h-[94dvh] max-w-full rounded-2xl'
            : 'h-[min(88dvh,680px)] max-w-4xl rounded-[26px]'
        }`}
      >
        {/* Warm riverside woodshop header */}
        <header
          className={`flex items-center justify-between gap-3 border-b border-[#dfd1b8] bg-[#f1e6d2] ${
            isCompactLandscape ? 'px-3.5 py-1.5' : 'px-4 py-3 sm:px-6'
          }`}
        >
          <div className="min-w-0">
            <h2
              className={`truncate font-display font-bold text-[#2f2013] ${
                isCompactLandscape ? 'text-base' : 'text-lg sm:text-xl'
              }`}
            >
              Toad&apos;s Tackle &amp; Boat Shop
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              className={`flex items-center gap-1.5 rounded-xl bg-[#faf4e8] shadow-inner ${
                isCompactLandscape ? 'px-2.5 py-1' : 'px-3 py-1.5'
              }`}
              title="Your Carrots"
            >
              <CarrotIcon className="h-4 w-4" />
              <span className="font-mono text-sm font-bold text-[#b85310] tabular-nums">
                {hud.carrots}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className={`flex items-center justify-center rounded-xl text-[#5e4731] transition-colors hover:bg-[#e5d6bc] hover:text-[#2f2013] cursor-pointer ${
                isCompactLandscape ? 'h-8 w-8' : 'h-10 w-10'
              }`}
              aria-label="Close Toad's shop"
            >
              <X className={isCompactLandscape ? 'h-4 w-4' : 'h-5 w-5'} />
            </button>
          </div>
        </header>

        {/* Clean wooden-counter navigation tabs */}
        <nav
          aria-label="Shop sections"
          className={`flex items-center gap-1.5 border-b border-[#dfd1b8] bg-[#f7efe0] ${
            isCompactLandscape ? 'px-3 py-1' : 'px-3 py-2 sm:px-6'
          }`}
        >
          {(
            [
              {
                id: 'fishing',
                label: !fishing.hasRod ? 'Fishing · Free rod' : 'Fishing',
              },
              { id: 'boats', label: 'Boats' },
              { id: 'workshop', label: 'Paint & Flags' },
              {
                id: 'trips',
                label: isPhonePortrait
                  ? `Trips (${totalQuestsDone}/${totalQuests})`
                  : `Trips & Goals (${totalQuestsDone}/${totalQuests})`,
              },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`flex-1 rounded-xl px-2 text-xs font-bold transition-colors sm:px-2.5 sm:text-[13px] cursor-pointer ${
                  isCompactLandscape ? 'min-h-[34px]' : 'min-h-[40px]'
                } ${
                  active
                    ? 'bg-[#7c5634] text-[#fffaf0] shadow-sm'
                    : 'text-[#5b4530] hover:bg-[#ebe0cb] hover:text-[#2f2013]'
                }`}
              >
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Workspace: Shelf + Docked Detail Counter (Desktop / Tablet / Horizontal Phone) */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Left / Primary Browsing Area */}
          <div
            className={`min-h-0 flex-1 overflow-y-auto ${
              isCompactLandscape ? 'px-3 py-2.5' : 'px-4 py-4 sm:px-6 sm:py-5'
            }`}
          >
            {tab === 'fishing' && (
              <div className={isCompactLandscape ? 'space-y-3' : 'space-y-5'}>
                {/* Quiet starter gift reminder when player hasn't claimed free rod yet */}
                {!fishing.hasRod && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-[#eaf5ec] ${
                      isCompactLandscape ? 'px-3 py-2' : 'px-4 py-3'
                    }`}
                  >
                    <p className="text-[13px] font-semibold text-[#235c39]">
                      Toad has a free Twig Rod &amp; 3 Clover Bait ready for your first cast.
                    </p>
                    <button
                      type="button"
                      onClick={() => onClaimFreeRod()}
                      className={`${detailBtnMinH} shrink-0 rounded-xl bg-[#2a8a52] px-4 text-xs font-bold text-white transition-colors hover:bg-[#217042] cursor-pointer`}
                    >
                      Claim free rod
                    </button>
                  </div>
                )}

                {/* Fishing Rods Wooden Shelf */}
                <section>
                  <div className="mb-2 flex items-baseline justify-between">
                    <h3 className="font-display text-sm font-bold text-[#5e452e]">Fishing Rods</h3>
                    {isPhonePortrait && (
                      <span className="text-xs font-medium text-[#7b654e]">
                        Tap any item for details
                      </span>
                    )}
                  </div>
                  <div className="rounded-2xl bg-[#efe5d2] p-2 shadow-inner sm:p-2.5">
                    <div
                      className={`grid gap-2 sm:gap-2.5 ${
                        isCompactLandscape ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
                      }`}
                    >
                      {FISHING_ROD_ORDER.map((rid) => {
                        const rod = FISHING_RODS[rid];
                        const owned = fishing.hasRod && fishing.unlockedRods.includes(rid);
                        const equipped = fishing.hasRod && fishing.equippedRod === rid;
                        const canBuy = hud.carrots >= rod.costCarrots;
                        const isSelected = selected.kind === 'rod' && selected.id === rid;

                        return (
                          <ShelfTile
                            key={rid}
                            name={rod.name}
                            selected={isSelected}
                            equipped={equipped}
                            compact={isCompactLandscape}
                            unavailable={!owned && rid !== 'twig_rod' && !canBuy}
                            illustration={
                              <RodIllustrationSvg
                                rodId={rid}
                                className={isCompactLandscape ? 'h-12 w-12' : 'h-[74px] w-[74px]'}
                              />
                            }
                            priceNode={
                              equipped ? (
                                <span className="text-[#2a8a52]">Equipped</span>
                              ) : owned ? (
                                <span className="text-[#6b5640]">Owned</span>
                              ) : rid === 'twig_rod' ? (
                                <span className="text-[#2a8a52]">Free gift</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-[#b85310] tabular-nums">
                                  <CarrotIcon className="h-3.5 w-3.5" />
                                  {rod.costCarrots}
                                </span>
                              )
                            }
                            onSelect={() => handleSelectItem({ kind: 'rod', id: rid })}
                          />
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Bait & Lures Wooden Shelf */}
                <section>
                  <h3 className="mb-2 font-display text-sm font-bold text-[#5e452e]">
                    Bait &amp; Lures
                  </h3>
                  <div className="rounded-2xl bg-[#efe5d2] p-2 shadow-inner sm:p-2.5">
                    <div
                      className={`grid gap-2 sm:gap-2.5 ${
                        isCompactLandscape
                          ? 'grid-cols-4'
                          : isPhonePortrait
                            ? 'grid-cols-2'
                            : isTablet
                              ? 'grid-cols-2'
                              : 'grid-cols-4'
                      }`}
                    >
                      {FISHING_BAIT_ORDER.map((bid) => {
                        const bait = FISHING_BAITS[bid];
                        const qty = bid === 'none' ? null : fishing.baitCounts[bid] ?? 0;
                        const active = fishing.selectedBait === bid;
                        const canBuy = hud.carrots >= bait.packCostCarrots;
                        const isSelected = selected.kind === 'bait' && selected.id === bid;

                        return (
                          <ShelfTile
                            key={bid}
                            name={bait.shortName}
                            selected={isSelected}
                            equipped={active}
                            compact={isCompactLandscape}
                            stockCount={qty}
                            unavailable={bid !== 'none' && (qty ?? 0) <= 0 && !canBuy}
                            illustration={
                              <BaitIllustrationSvg
                                baitId={bid}
                                className={isCompactLandscape ? 'h-12 w-12' : 'h-16 w-16'}
                              />
                            }
                            priceNode={
                              bid === 'none' ? (
                                <span className="text-[#6b5640]">Free</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-[#b85310] tabular-nums">
                                  <CarrotIcon className="h-3.5 w-3.5" />
                                  {bait.packCostCarrots}
                                </span>
                              )
                            }
                            onSelect={() => handleSelectItem({ kind: 'bait', id: bid })}
                          />
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Portrait-phone quick link to Fish Journal since docked counter isn't visible */}
                {isPhonePortrait && fishing.hasRod && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFishJournal();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-[#efe5d2] px-4 text-xs font-bold text-[#1d7889] transition-colors hover:bg-[#e7dac1] cursor-pointer"
                  >
                    <span>Open Fish Journal</span>
                    <span className="font-mono tabular-nums">
                      {discoveredFishCount}/{FISH_SPECIES.length} species
                    </span>
                  </button>
                )}
              </div>
            )}

            {tab === 'boats' && (
              <section>
                <div className="mb-2 flex items-baseline justify-between">
                  <h3 className="font-display text-sm font-bold text-[#5e452e]">River Fleet</h3>
                  {isPhonePortrait && (
                    <span className="text-xs font-medium text-[#7b654e]">
                      Tap any boat for details
                    </span>
                  )}
                </div>
                <div className="rounded-2xl bg-[#efe5d2] p-2 shadow-inner sm:p-2.5">
                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {BOAT_ORDER.map((id) => {
                      const spec = BOAT_CATALOG[id];
                      const unlocked = boating.unlockedBoats.includes(id);
                      const isFav = boating.favoriteBoat === id;
                      const levelEligible =
                        spec.unlockLevel !== undefined && hud.levelInfo.level >= spec.unlockLevel;
                      const canAfford = hud.carrots >= spec.unlockCostCarrots;
                      const isSelected = selected.kind === 'boat' && selected.id === id;

                      return (
                        <ShelfTile
                          key={id}
                          name={spec.name}
                          selected={isSelected}
                          equipped={isFav}
                          compact={isCompactLandscape}
                          unavailable={!unlocked && !levelEligible && !canAfford}
                          illustration={
                            <BoatIllustrationSvg
                              boatId={id}
                              paintId={boating.paintColor}
                              flagId={boating.flagStyle}
                              decorId={boating.decorStyle}
                              className={
                                isCompactLandscape ? 'h-12 w-[96px]' : 'h-[74px] w-[132px]'
                              }
                            />
                          }
                          priceNode={
                            isFav ? (
                              <span className="text-[#2a8a52]">Equipped</span>
                            ) : unlocked ? (
                              <span className="text-[#6b5640]">Owned</span>
                            ) : levelEligible ? (
                              <span className="text-[#2a8a52]">Lv {spec.unlockLevel} free</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-mono text-[#b85310] tabular-nums">
                                <CarrotIcon className="h-3.5 w-3.5" />
                                {spec.unlockCostCarrots}
                              </span>
                            )
                          }
                          onSelect={() => handleSelectItem({ kind: 'boat', id })}
                        />
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {tab === 'workshop' && (
              <div className={isCompactLandscape ? 'space-y-3' : 'space-y-5'}>
                {/* Hull Paints Shelf */}
                <section>
                  <div className="mb-2 flex items-baseline justify-between">
                    <h3 className="font-display text-sm font-bold text-[#5e452e]">Hull Paints</h3>
                    {isPhonePortrait && (
                      <span className="text-xs font-medium text-[#7b654e]">
                        Tap to preview on your boat
                      </span>
                    )}
                  </div>
                  <div className="rounded-2xl bg-[#efe5d2] p-2 shadow-inner sm:p-2.5">
                    <div
                      className={`grid gap-2 sm:gap-2.5 ${
                        isCompactLandscape ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
                      }`}
                    >
                      {paintKeys.map((pid) => {
                        const p = BOAT_PAINTS[pid];
                        const owned = boating.unlockedPaints.includes(pid);
                        const active = boating.paintColor === pid;
                        const canBuy = hud.carrots >= p.costCarrots;
                        const isSelected = selected.kind === 'paint' && selected.id === pid;

                        return (
                          <ShelfTile
                            key={pid}
                            name={p.name}
                            selected={isSelected}
                            equipped={active}
                            compact={isCompactLandscape}
                            unavailable={!owned && !canBuy}
                            illustration={
                              <PaintPotSvg
                                hullHex={p.hullHex}
                                trimHex={p.trimHex}
                                className={isCompactLandscape ? 'h-12 w-12' : 'h-16 w-16'}
                              />
                            }
                            priceNode={
                              active ? (
                                <span className="text-[#2a8a52]">Equipped</span>
                              ) : owned ? (
                                <span className="text-[#6b5640]">Owned</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-[#b85310] tabular-nums">
                                  <CarrotIcon className="h-3.5 w-3.5" />
                                  {p.costCarrots}
                                </span>
                              )
                            }
                            onSelect={() => handleSelectItem({ kind: 'paint', id: pid })}
                          />
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Stern Flags Shelf */}
                <section>
                  <h3 className="mb-2 font-display text-sm font-bold text-[#5e452e]">Stern Flags</h3>
                  <div className="rounded-2xl bg-[#efe5d2] p-2 shadow-inner sm:p-2.5">
                    <div
                      className={`grid gap-2 sm:gap-2.5 ${
                        isCompactLandscape ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
                      }`}
                    >
                      {flagKeys.map((fid) => {
                        const f = BOAT_FLAGS[fid];
                        const owned = boating.unlockedFlags.includes(fid);
                        const active = boating.flagStyle === fid;
                        const canBuy = hud.carrots >= f.costCarrots;
                        const isSelected = selected.kind === 'flag' && selected.id === fid;

                        return (
                          <ShelfTile
                            key={fid}
                            name={f.name}
                            selected={isSelected}
                            equipped={active}
                            compact={isCompactLandscape}
                            unavailable={!owned && !canBuy}
                            illustration={
                              <SternFlagSvg
                                flagId={fid}
                                primaryHex={f.primaryHex}
                                accentHex={f.accentHex}
                                className={isCompactLandscape ? 'h-12 w-12' : 'h-16 w-16'}
                              />
                            }
                            priceNode={
                              active ? (
                                <span className="text-[#2a8a52]">Equipped</span>
                              ) : owned ? (
                                <span className="text-[#6b5640]">Owned</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-[#b85310] tabular-nums">
                                  <CarrotIcon className="h-3.5 w-3.5" />
                                  {f.costCarrots}
                                </span>
                              )
                            }
                            onSelect={() => handleSelectItem({ kind: 'flag', id: fid })}
                          />
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Deck Charms Shelf */}
                <section>
                  <h3 className="mb-2 font-display text-sm font-bold text-[#5e452e]">Deck Charms</h3>
                  <div className="rounded-2xl bg-[#efe5d2] p-2 shadow-inner sm:p-2.5">
                    <div
                      className={`grid gap-2 sm:gap-2.5 ${
                        isCompactLandscape ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
                      }`}
                    >
                      {decorKeys.map((did) => {
                        const d = BOAT_DECORS[did];
                        const owned = boating.unlockedDecors.includes(did);
                        const active = boating.decorStyle === did;
                        const canBuy = hud.carrots >= d.costCarrots;
                        const isSelected = selected.kind === 'decor' && selected.id === did;

                        return (
                          <ShelfTile
                            key={did}
                            name={d.name}
                            selected={isSelected}
                            equipped={active}
                            compact={isCompactLandscape}
                            unavailable={!owned && !canBuy}
                            illustration={
                              <DeckDecorSvg
                                decorId={did}
                                className={isCompactLandscape ? 'h-12 w-12' : 'h-16 w-16'}
                              />
                            }
                            priceNode={
                              active ? (
                                <span className="text-[#2a8a52]">Equipped</span>
                              ) : owned ? (
                                <span className="text-[#6b5640]">Owned</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-[#b85310] tabular-nums">
                                  <CarrotIcon className="h-3.5 w-3.5" />
                                  {d.costCarrots}
                                </span>
                              )
                            }
                            onSelect={() => handleSelectItem({ kind: 'decor', id: did })}
                          />
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {tab === 'trips' && (
              <div className="space-y-6">
                {/* Dock Outings & Quick Services */}
                <section>
                  <h3 className="mb-2.5 font-display text-sm font-bold text-[#5e452e]">
                    Riverside Outings
                  </h3>
                  <div className="divide-y divide-[#e4d7be] overflow-hidden rounded-2xl bg-[#f3ead8]">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#2f2013]">Bramble River Race</p>
                        <p className="mt-0.5 text-xs text-[#614d38]">
                          {boating.bestRiverRaceTime !== null
                            ? `Personal best: ${boating.bestRiverRaceTime.toFixed(1)}s (${bestMedal})`
                            : `Beat ${RIVER_RACE_GOLD_SEC}s for Gold & Captain Hat`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onStartRiverRace();
                          onClose();
                        }}
                        className="min-h-[42px] shrink-0 rounded-xl bg-[#d96b1f] px-4 text-xs font-bold text-white transition-colors hover:bg-[#be5b17] cursor-pointer"
                      >
                        Start race
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#2f2013]">Hazel&apos;s Pie Ferry</p>
                        <p className="mt-0.5 text-xs text-[#614d38]">
                          Deliver warm pies downstream in 75s · +150 XP &amp; +15 Carrots
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onStartPieFerry();
                          onClose();
                        }}
                        className="min-h-[42px] shrink-0 rounded-xl bg-[#2a8a52] px-4 text-xs font-bold text-white transition-colors hover:bg-[#217042] cursor-pointer"
                      >
                        Start ferry
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#2f2013]">Dock Services</p>
                        <p className="mt-0.5 text-xs text-[#614d38]">
                          Call your boat nearby or review your {discoveredFishCount}/{FISH_SPECIES.length}{' '}
                          fish catches
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSummonBoat();
                            onClose();
                          }}
                          className="min-h-[42px] rounded-xl bg-[#e7dbc4] px-3.5 text-xs font-bold text-[#3f2c1b] transition-colors hover:bg-[#dccbb0] cursor-pointer"
                        >
                          Summon boat
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenFishJournal();
                          }}
                          className="min-h-[42px] rounded-xl bg-[#1d7889] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#16606e] cursor-pointer"
                        >
                          Fish Journal
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Quiet river progress summary */}
                <div className="flex flex-wrap gap-x-6 gap-y-1.5 px-1 text-xs font-semibold text-[#66503a]">
                  <span>
                    Fish discovered:{' '}
                    <strong className="font-mono text-[#2f2013] tabular-nums">
                      {discoveredFishCount}/{FISH_SPECIES.length}
                    </strong>
                  </span>
                  <span>
                    Ring trails:{' '}
                    <strong className="font-mono text-[#2f2013] tabular-nums">
                      {boating.completedRingTrails.length}/{RIVER_RING_TRAILS.length}
                    </strong>
                  </span>
                  <span>
                    Sunken chests:{' '}
                    <strong className="font-mono text-[#2f2013] tabular-nums">
                      {boating.openedChests.length}/{SUNKEN_CHESTS.length}
                    </strong>
                  </span>
                </div>

                {/* Angler Goals */}
                <section>
                  <h3 className="mb-2.5 font-display text-sm font-bold text-[#5e452e]">
                    Angler Goals
                  </h3>
                  <div className="divide-y divide-[#e4d7be] overflow-hidden rounded-2xl bg-[#f3ead8]">
                    {FISHING_GOALS.map((goal) => {
                      const done = fishing.completedGoals.includes(goal.id);
                      const prog = goal.getProgress(fishing);
                      return (
                        <div
                          key={goal.id}
                          className="flex items-start justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-[13px] font-bold ${
                                done ? 'text-[#216c40]' : 'text-[#2f2013]'
                              }`}
                            >
                              {goal.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#614d38]">{goal.description}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            {done ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2a8a52]">
                                <Check className="h-3.5 w-3.5" /> Done
                              </span>
                            ) : (
                              <span className="font-mono text-xs font-bold text-[#614d38] tabular-nums">
                                {prog}/{goal.targetCount}
                              </span>
                            )}
                            <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#b85310] tabular-nums">
                              +{goal.carrotReward} carrots
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* River Quests */}
                <section>
                  <h3 className="mb-2.5 font-display text-sm font-bold text-[#5e452e]">
                    River Quests
                  </h3>
                  <div className="divide-y divide-[#e4d7be] overflow-hidden rounded-2xl bg-[#f3ead8]">
                    {RIVER_QUESTS.map((quest) => {
                      const done = boating.completedRiverQuests.includes(quest.id);
                      return (
                        <div
                          key={quest.id}
                          className="flex items-start justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-[13px] font-bold ${
                                done ? 'text-[#216c40]' : 'text-[#2f2013]'
                              }`}
                            >
                              {quest.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#614d38]">{quest.description}</p>
                            {quest.unlockRewardLabel && (
                              <p className="mt-1 text-xs font-semibold text-[#1d7889]">
                                {quest.unlockRewardLabel}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            {done ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2a8a52]">
                                <Check className="h-3.5 w-3.5" /> Done
                              </span>
                            ) : (
                              <span className="font-mono text-xs font-semibold text-[#b85310] tabular-nums">
                                +{quest.carrotReward} carrots
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Docked Side Detail Counter (Desktop, Tablet, and Horizontal Phone) */}
          {hasDetailPane && showSideDetail && (
            <aside
              aria-label="Item details"
              className={`flex shrink-0 flex-col border-l border-[#dfd1b8] bg-[#f7efe0] ${
                isCompactLandscape
                  ? 'w-[258px] p-3'
                  : isTablet
                    ? 'w-[296px] p-4'
                    : 'w-[344px] p-5'
              }`}
            >
              <div className="min-h-0 flex-1 overflow-y-auto">{renderDetailContent()}</div>

              {/* Quiet secondary link to Fish Journal on the Fishing counter */}
              {tab === 'fishing' && fishing.hasRod && (
                <div className={isCompactLandscape ? 'mt-2 border-t border-[#e3d6be] pt-2' : 'mt-4 border-t border-[#e3d6be] pt-3'}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFishJournal();
                    }}
                    className="flex w-full items-center justify-between text-xs font-semibold text-[#1d7889] transition-colors hover:text-[#145562] cursor-pointer"
                  >
                    <span>Open Fish Journal</span>
                    <span className="font-mono tabular-nums">
                      {discoveredFishCount}/{FISH_SPECIES.length} species
                    </span>
                  </button>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* Portrait-Phone Touch-Friendly Slide-Up Detail Sheet */}
        {hasDetailPane && isPhonePortrait && mobileSheetOpen && (
          <div className="absolute inset-0 z-30 flex flex-col justify-end">
            <button
              type="button"
              aria-label="Close item details"
              onClick={() => setMobileSheetOpen(false)}
              className="flex-1 bg-[#231911]/40"
            />
            <div className="max-h-[82%] overflow-y-auto rounded-t-[26px] border-t-2 border-[#c8b28d] bg-[#faf4e8] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-14px_36px_rgba(28,18,10,0.28)]">
              <div className="mb-2 flex items-center justify-between">
                <div className="h-1 w-10 rounded-full bg-[#cbb99b]" />
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5e4731] hover:bg-[#ebe0cb]"
                  aria-label="Dismiss item details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderDetailContent()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
