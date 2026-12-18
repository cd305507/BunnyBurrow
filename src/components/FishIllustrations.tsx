import React from 'react';
import {
  FISHING_BAITS,
  FISHING_RODS,
  FishSpeciesDef,
} from '../game/fishingData';
import { FishingBaitId, FishingRodId } from '../game/types';

interface FishIllustrationProps {
  species: FishSpeciesDef;
  discovered?: boolean;
  className?: string;
}

export const FishIllustrationSvg: React.FC<FishIllustrationProps> = ({
  species,
  discovered = true,
  className = 'w-full h-full',
}) => {
  const { shape, primaryHex, secondaryHex, accentHex, finHex, pattern } = species.visual;
  const bodyFill = discovered ? primaryHex : '#647f79';
  const bellyFill = discovered ? secondaryHex : '#57706a';
  const accentFill = discovered ? accentHex : '#48605b';
  const finFill = discovered ? finHex : '#566f69';
  const strokeCol = discovered ? '#1c3329' : '#354a45';

  // Special Charming Surprises
  if (shape === 'duck') {
    return (
      <svg viewBox="0 0 140 100" className={className} aria-label={discovered ? species.name : 'Undiscovered catch'}>
        {/* Water ripple shadow */}
        <ellipse cx="70" cy="84" rx="44" ry="8" fill={discovered ? '#bae6fd' : '#cbd5e1'} opacity="0.65" />
        {/* Tail & body */}
        <path
          d="M28 60 C24 48, 36 46, 44 50 C52 44, 72 44, 86 52 C100 58, 102 74, 86 80 C66 85, 38 82, 28 60 Z"
          fill={bodyFill}
          stroke={strokeCol}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Wing */}
        <path
          d="M46 60 C56 54, 72 56, 76 66 C70 74, 52 74, 46 64 Z"
          fill={finFill}
          stroke={strokeCol}
          strokeWidth="2.5"
        />
        {/* Round duck head */}
        <circle cx="88" cy="38" r="19" fill={bodyFill} stroke={strokeCol} strokeWidth="3" />
        {discovered && <circle cx="84" cy="30" r="5" fill={bellyFill} opacity="0.7" />}
        {/* Orange beak */}
        <path
          d="M104 35 C116 34, 121 40, 117 45 C112 49, 103 47, 101 43 Z"
          fill={accentFill}
          stroke={strokeCol}
          strokeWidth="2.5"
        />
        {discovered && (
          <>
            <circle cx="94" cy="34" r="3.4" fill="#1e293b" />
            <circle cx="95.2" cy="32.8" r="1.2" fill="#ffffff" />
            {/* Cheek blush */}
            <ellipse cx="89" cy="43" rx="4" ry="2.4" fill="#fb7185" opacity="0.55" />
          </>
        )}
      </svg>
    );
  }

  if (shape === 'boot') {
    return (
      <svg viewBox="0 0 140 100" className={className} aria-label={discovered ? species.name : 'Undiscovered catch'}>
        <ellipse cx="70" cy="88" rx="42" ry="7" fill={discovered ? '#bae6fd' : '#cbd5e1'} opacity="0.6" />
        {/* Sprouting clover leaves from boot top */}
        <path d="M62 28 C54 14, 40 16, 46 28" fill={discovered ? '#22c55e' : '#58706a'} stroke={strokeCol} strokeWidth="2.2" />
        <path d="M68 26 C68 10, 82 10, 78 26" fill={discovered ? '#4ade80' : '#58706a'} stroke={strokeCol} strokeWidth="2.2" />
        <path d="M74 28 C84 16, 94 22, 82 32" fill={discovered ? '#22c55e' : '#58706a'} stroke={strokeCol} strokeWidth="2.2" />
        {/* Garden Wellie Boot */}
        <path
          d="M48 28 L84 28 L82 64 C96 64, 108 69, 108 79 L108 84 L46 84 L46 64 Z"
          fill={bodyFill}
          stroke={strokeCol}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Cuff & Sole */}
        <rect x="45" y="25" width="42" height="9" rx="4" fill={bellyFill} stroke={strokeCol} strokeWidth="2.5" />
        <rect x="44" y="78" width="66" height="8" rx="3" fill={accentFill} stroke={strokeCol} strokeWidth="2.5" />
        {discovered && (
          <>
            <circle cx="64" cy="54" r="4" fill={finFill} />
            <circle cx="76" cy="46" r="3" fill={bellyFill} opacity="0.85" />
          </>
        )}
      </svg>
    );
  }

  if (shape === 'bottle') {
    return (
      <svg viewBox="0 0 140 100" className={className} aria-label={discovered ? species.name : 'Undiscovered catch'}>
        <ellipse cx="70" cy="84" rx="44" ry="7" fill={discovered ? '#bae6fd' : '#cbd5e1'} opacity="0.6" />
        <g transform="rotate(-14 70 52)">
          {/* Cork */}
          <rect x="96" y="42" width="14" height="16" rx="3" fill={accentFill} stroke={strokeCol} strokeWidth="2.5" />
          {/* Bottle neck & glass body */}
          <path
            d="M32 34 L76 34 C82 34, 84 42, 92 42 L98 42 L98 58 L92 58 C84 58, 82 66, 76 66 L32 66 C24 66, 22 58, 22 50 C22 42, 24 34, 32 34 Z"
            fill={bodyFill}
            fillOpacity={discovered ? '0.68' : '1'}
            stroke={strokeCol}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Rolled parchment note inside */}
          {discovered && (
            <>
              <rect x="34" y="42" width="38" height="16" rx="4" fill={bellyFill} stroke="#b45309" strokeWidth="1.8" />
              <line x1="42" y1="47" x2="64" y2="47" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="42" y1="53" x2="58" y2="53" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
              {/* Ribbon tie */}
              <rect x="50" y="41" width="5" height="18" rx="1.5" fill={finFill} />
              {/* Glass highlight */}
              <path d="M32 39 L70 39" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
            </>
          )}
        </g>
      </svg>
    );
  }

  // Fish Shapes
  const isLong = shape === 'pike' || shape === 'sturgeon';
  const isRound = shape === 'perch' || shape === 'carp';
  const isCatfish = shape === 'catfish';

  const bodyPath = isCatfish
    ? 'M34 50 C42 28, 84 22, 112 38 C122 45, 122 57, 112 64 C84 78, 42 74, 34 50 Z'
    : isLong
      ? 'M30 50 C44 34, 88 33, 116 47 C122 50, 122 53, 116 56 C88 68, 44 67, 30 50 Z'
      : isRound
        ? 'M34 50 C44 22, 86 20, 110 46 C115 50, 115 53, 110 57 C86 80, 44 78, 34 50 Z'
        : 'M32 50 C44 28, 86 27, 113 47 C118 50, 118 53, 113 56 C86 74, 44 72, 32 50 Z';

  const tailPath = isLong
    ? 'M34 50 L14 34 L22 50 L14 66 Z'
    : 'M36 50 L15 30 C19 42, 20 58, 15 70 Z';

  const dorsalPath = isCatfish
    ? 'M52 30 C64 16, 78 18, 82 28 Z'
    : isLong
      ? 'M42 40 C52 28, 66 28, 72 38 Z'
      : 'M52 29 C64 13, 84 15, 88 30 Z';

  const bellyPath = isLong
    ? 'M44 57 C66 64, 92 62, 110 55 C94 60, 66 60, 44 57 Z'
    : 'M46 61 C66 74, 90 71, 107 58 C90 66, 66 66, 46 61 Z';

  return (
    <svg viewBox="0 0 140 100" className={className} aria-label={discovered ? species.name : 'Undiscovered fish'}>
      {/* Soft water glow */}
      <ellipse cx="70" cy="85" rx="44" ry="7" fill={discovered ? '#bae6fd' : '#cbd5e1'} opacity="0.55" />

      {/* Dorsal & pelvic fins */}
      <path d={dorsalPath} fill={finFill} stroke={strokeCol} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M58 68 C64 81, 76 81, 80 68 Z" fill={finFill} stroke={strokeCol} strokeWidth="2.4" strokeLinejoin="round" />

      {/* Tail */}
      <path d={tailPath} fill={finFill} stroke={strokeCol} strokeWidth="2.8" strokeLinejoin="round" />

      {/* Main body */}
      <path d={bodyPath} fill={bodyFill} stroke={strokeCol} strokeWidth="3" strokeLinejoin="round" />

      {/* Belly highlight */}
      {discovered && <path d={bellyPath} fill={bellyFill} opacity="0.92" />}

      {/* Patterns (stripes, spots, koi calico, shimmer, catfish legend aura) */}
      {discovered && pattern === 'stripes' && (
        <g stroke={accentFill} strokeWidth="3.5" strokeLinecap="round" opacity="0.65">
          <path d="M56 34 C58 44, 58 52, 56 62" fill="none" />
          <path d="M70 31 C72 44, 72 54, 70 65" fill="none" />
          <path d="M84 33 C86 44, 86 52, 84 62" fill="none" />
        </g>
      )}

      {discovered && pattern === 'spots' && (
        <g fill={accentFill} opacity="0.72">
          <circle cx="56" cy="44" r="3" />
          <circle cx="68" cy="40" r="3.4" />
          <circle cx="79" cy="46" r="2.8" />
          <circle cx="63" cy="53" r="2.6" />
          <circle cx="88" cy="42" r="2.5" />
        </g>
      )}

      {discovered && pattern === 'koi' && (
        <g>
          <ellipse cx="64" cy="41" rx="11" ry="8" fill={secondaryHex} opacity="0.95" />
          <ellipse cx="86" cy="47" rx="8" ry="6" fill={secondaryHex} opacity="0.95" />
          <circle cx="52" cy="52" r="4.5" fill={accentFill} opacity="0.85" />
          <circle cx="76" cy="56" r="4" fill={accentFill} opacity="0.85" />
        </g>
      )}

      {discovered && pattern === 'shimmer' && (
        <g>
          <path d="M48 42 C66 35, 86 36, 102 44" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
          <path d="M56 50 C72 46, 86 47, 98 51" stroke={accentFill} strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.65" />
        </g>
      )}

      {/* Side fin */}
      <path d="M76 54 C69 62, 74 68, 84 63 Z" fill={finFill} stroke={strokeCol} strokeWidth="2.2" strokeLinejoin="round" />

      {/* Gill arc & eye */}
      {discovered && (
        <>
          <path d="M94 40 C90 47, 90 54, 94 60" stroke={strokeCol} strokeWidth="2" fill="none" opacity="0.55" strokeLinecap="round" />
          <circle cx="102" cy="45" r="4.2" fill="#ffffff" stroke={strokeCol} strokeWidth="1.8" />
          <circle cx="103.2" cy="44.8" r="2.1" fill="#0f172a" />
          <circle cx="104" cy="43.8" r="0.8" fill="#ffffff" />
          {/* Friendly smile */}
          <path d="M112 53 C109 55, 106 55, 104 54" stroke={strokeCol} strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* Legendary Old Whiskers golden barbels & crown gleam! */}
      {isCatfish && (
        <g fill="none" stroke={discovered ? accentHex : '#48605b'} strokeWidth="2.6" strokeLinecap="round">
          <path d="M114 50 C124 44, 130 46, 134 52" />
          <path d="M113 55 C124 56, 131 62, 134 69" />
          <path d="M108 58 C116 64, 121 71, 122 78" />
          {discovered && (
            <path
              d="M96 29 L99 22 L103 27 L107 21 L110 29 Z"
              fill="#facc15"
              stroke="#92400e"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          )}
        </g>
      )}
    </svg>
  );
};

export const RodIllustrationSvg: React.FC<{ rodId: FishingRodId; className?: string }> = ({
  rodId,
  className = 'w-14 h-14',
}) => {
  const rod = FISHING_RODS[rodId];
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      {/* Diagonal rod shaft */}
      <line x1="14" y1="68" x2="64" y2="14" stroke={rod.rodColorHex} strokeWidth="5.5" strokeLinecap="round" />
      <line x1="14" y1="68" x2="25" y2="56" stroke="#c99662" strokeWidth="7.5" strokeLinecap="round" />
      {/* Brass reel */}
      <circle cx="30" cy="57" r="6" fill="#eab308" stroke="#713f12" strokeWidth="2" />
      {/* Line & bobber */}
      <path d="M64 14 Q70 34, 62 52" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="2 2" />
      <circle cx="62" cy="56" r="6.5" fill={rod.accentHex} stroke="#1c3329" strokeWidth="2" />
      <path d="M55.5 56 A6.5 6.5 0 0 0 68.5 56 Z" fill="#ffffff" stroke="#1c3329" strokeWidth="1.6" />
    </svg>
  );
};

export const BaitIllustrationSvg: React.FC<{ baitId: FishingBaitId; className?: string }> = ({
  baitId,
  className = 'w-11 h-11',
}) => {
  const bait = FISHING_BAITS[baitId];
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {baitId === 'none' && (
        <path
          d="M34 12 L34 42 C34 50, 22 50, 22 42 C22 39, 25 38, 27 40"
          fill="none"
          stroke="#475569"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      {baitId === 'clover_crumb' && (
        <g>
          <circle cx="24" cy="36" r="10" fill="#4ade80" stroke="#166534" strokeWidth="2.5" />
          <circle cx="38" cy="28" r="10" fill="#22c55e" stroke="#166534" strokeWidth="2.5" />
          <circle cx="38" cy="42" r="9" fill="#86efac" stroke="#166534" strokeWidth="2.5" />
        </g>
      )}
      {baitId === 'berry_lure' && (
        <g>
          <circle cx="32" cy="34" r="15" fill={bait.accentHex} stroke="#881337" strokeWidth="2.8" />
          <circle cx="27" cy="29" r="3" fill="#fda4af" />
          <circle cx="36" cy="36" r="2.5" fill="#fda4af" />
          <path d="M26 19 C30 12, 36 12, 38 19" fill="#22c55e" stroke="#166534" strokeWidth="2" />
        </g>
      )}
      {baitId === 'starlight_spinner' && (
        <g>
          <polygon
            points="32,8 38,24 55,24 41,34 46,50 32,40 18,50 23,34 9,24 26,24"
            fill="#facc15"
            stroke="#92400e"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="30" r="5" fill="#ffffff" />
        </g>
      )}
    </svg>
  );
};
