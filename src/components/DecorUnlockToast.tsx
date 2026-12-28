import { Home, LayoutGrid, Sparkles, X } from 'lucide-react';
import { DecorUnlockEvent } from '../game/types';
import { DecorCatalogThumb } from './DecorCatalogThumb';

interface DecorUnlockToastProps {
  event: DecorUnlockEvent | null;
  inBurrowMansion: boolean;
  isCompactLandscape?: boolean;
  onPlaceNow: (itemId: string) => void;
  onOpenCollection: () => void;
  onDismiss: () => void;
}

const TIER_THEME: Record<
  DecorUnlockEvent['tier'],
  {
    border: string;
    previewBorder: string;
    previewBg: string;
    kickerColor: string;
    primaryBg: string;
    primaryHover: string;
    confetti: string[];
  }
> = {
  cozy: {
    border: '#f0bf54',
    previewBorder: '#f2d99b',
    previewBg: 'linear-gradient(180deg, #fffaf0 0%, #f1faef 100%)',
    kickerColor: '#b56e12',
    primaryBg: '#e28822',
    primaryHover: '#c97415',
    confetti: ['#f7b83c', '#56d882', '#ff8c66', '#5cc4ff', '#ffd23f', '#9be27a'],
  },
  fancy: {
    border: '#df8cb6',
    previewBorder: '#f2c8dd',
    previewBg: 'linear-gradient(180deg, #fff5fa 0%, #f6f2ff 100%)',
    kickerColor: '#b3346f',
    primaryBg: '#d94886',
    primaryHover: '#bf3470',
    confetti: ['#ec5f99', '#ffd23f', '#b082ff', '#5cc4ff', '#ff9642', '#64d99b'],
  },
  silly: {
    border: '#ff9654',
    previewBorder: '#ffd0b0',
    previewBg: 'linear-gradient(180deg, #fff6ee 0%, #eefbff 100%)',
    kickerColor: '#c94c14',
    primaryBg: '#f06728',
    primaryHover: '#d8551a',
    confetti: ['#ff7a3d', '#ffd23f', '#3ec8e8', '#ff6b9d', '#56d882', '#b082ff'],
  },
  ridiculous: {
    border: '#a977f5',
    previewBorder: '#d7c2ff',
    previewBg: 'linear-gradient(180deg, #f8f2ff 0%, #fff8eb 100%)',
    kickerColor: '#6d35cc',
    primaryBg: '#7f49db',
    primaryHover: '#6a36c4',
    confetti: ['#a870ff', '#ffd23f', '#ff6b9d', '#4fd4e8', '#56d882', '#ff9642'],
  },
  unhinged: {
    border: '#ec4899',
    previewBorder: '#fbcfe8',
    previewBg: 'linear-gradient(180deg, #fff0f7 0%, #eef4ff 100%)',
    kickerColor: '#be185d',
    primaryBg: '#db2777',
    primaryHover: '#be185d',
    confetti: ['#ec4899', '#facc15', '#38bdf8', '#a855f7', '#4ade80', '#fb923c'],
  },
};

const CONFETTI_LAYOUT = [
  { left: '6%', top: '12%', rot: '-22deg', w: 9, h: 5 },
  { left: '16%', top: '84%', rot: '24deg', w: 8, h: 7 },
  { left: '34%', top: '9%', rot: '16deg', w: 10, h: 4 },
  { left: '58%', top: '88%', rot: '-28deg', w: 8, h: 5 },
  { left: '76%', top: '10%', rot: '30deg', w: 8, h: 7 },
  { left: '91%', top: '24%', rot: '-18deg', w: 9, h: 5 },
  { left: '93%', top: '76%', rot: '34deg', w: 8, h: 5 },
];

export function DecorUnlockToast({
  event,
  inBurrowMansion,
  isCompactLandscape = false,
  onPlaceNow,
  onOpenCollection,
  onDismiss,
}: DecorUnlockToastProps) {
  if (!event) return null;

  const theme = TIER_THEME[event.tier] ?? TIER_THEME.cozy;
  const kickerText = event.wasPityGuaranteed
    ? 'Jackpot Decor Unlocked!'
    : event.isFirstTime
      ? 'New Furniture Unlocked!'
      : 'Furniture Collected!';

  return (
    <div className="pointer-events-none flex w-full justify-center">
      <div
        className={`pointer-events-auto animate-banner-in relative flex w-full items-center overflow-hidden rounded-2xl border-2 bg-[#fffdf9] shadow-2xl ${
          isCompactLandscape
            ? 'max-w-[332px] gap-2.5 p-2'
            : 'max-w-[336px] gap-3 p-3 sm:max-w-[448px] sm:gap-4 sm:rounded-3xl sm:p-4'
        }`}
        style={{ borderColor: theme.border }}
        role="status"
        aria-live="polite"
      >
        {/* Festive static confetti accents */}
        {CONFETTI_LAYOUT.map((c, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-sm opacity-75"
            style={{
              left: c.left,
              top: c.top,
              width: `${c.w}px`,
              height: `${c.h}px`,
              backgroundColor: theme.confetti[idx % theme.confetti.length],
              transform: `rotate(${c.rot})`,
            }}
          />
        ))}

        {/* Illustrated Furniture Showcase Tile (larger on desktop, compact on phone) */}
        <div
          className={`relative z-10 flex shrink-0 items-center justify-center rounded-xl border shadow-inner ${
            isCompactLandscape
              ? 'h-13 w-13'
              : 'h-17 w-17 sm:h-24 sm:w-24 sm:rounded-2xl'
          }`}
          style={{
            borderColor: theme.previewBorder,
            background: theme.previewBg,
          }}
        >
          <DecorCatalogThumb
            itemId={event.itemId}
            className={
              isCompactLandscape
                ? 'h-11 w-11'
                : 'h-14 w-14 sm:h-20 sm:w-20'
            }
          />
        </div>

        {/* Details & Actions */}
        <div className="relative z-10 min-w-0 flex-1 pr-5">
          <div
            className={`flex items-center gap-1 font-extrabold tracking-wide ${
              isCompactLandscape ? 'text-[10px]' : 'text-[11px] sm:text-xs'
            }`}
            style={{ color: theme.kickerColor }}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{kickerText}</span>
          </div>

          <p
            className={`font-display mt-0.5 font-extrabold leading-tight text-[#1d3526] break-words ${
              isCompactLandscape ? 'text-xs' : 'text-sm sm:text-lg'
            }`}
          >
            {event.itemName}
          </p>

          <p
            className={`mt-0.5 font-semibold text-[#476855] ${
              isCompactLandscape ? 'text-[10px]' : 'text-[11px] sm:text-xs'
            }`}
          >
            <span>{event.tierLabel}</span>
            <span aria-hidden="true"> · </span>
            <span>{event.sourceLabel}</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">
              {event.totalOwned}/{event.totalCatalog} Decor
            </span>
          </p>

          {!isCompactLandscape && event.hint && (
            <p className="mt-1 hidden text-xs leading-snug text-[#5a7565] sm:line-clamp-2 sm:block">
              {event.hint}
            </p>
          )}

          <div className={`flex flex-wrap items-center gap-1.5 ${isCompactLandscape ? 'mt-1.5' : 'mt-2 sm:mt-2.5 sm:gap-2'}`}>
            {inBurrowMansion ? (
              <button
                type="button"
                onClick={() => onPlaceNow(event.itemId)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap text-white shadow-sm transition-colors sm:min-h-[38px] sm:px-4 sm:text-sm"
                style={{ backgroundColor: theme.primaryBg }}
              >
                <Home className="h-3.5 w-3.5 shrink-0" />
                <span>Place Now</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCollection}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap text-white shadow-sm transition-colors sm:min-h-[38px] sm:px-4 sm:text-sm"
                style={{ backgroundColor: theme.primaryBg }}
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                <span>Collection</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[34px] rounded-xl border border-[#dceae1] bg-white px-3 py-1.5 text-xs font-bold whitespace-nowrap text-[#3f5e4b] transition-colors hover:bg-[#f4fbf7] sm:min-h-[38px] sm:px-3.5 sm:text-sm"
            >
              Keep
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss furniture unlock popup"
          className="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full text-[#5c7a67] transition-colors hover:bg-[#f4f7f5] hover:text-[#1d3526] sm:top-2.5 sm:right-2.5 sm:h-8 sm:w-8"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
