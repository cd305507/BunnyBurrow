import React from 'react';
import { FishSpeciesDef } from '../game/fishingData';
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
  const ink = '#3d2817';

  if (rodId === 'twig_rod') {
    return (
      <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
        {/* Soft shadow */}
        <ellipse cx="48" cy="84" rx="28" ry="5" fill="#d9ccb4" opacity="0.5" />
        {/* Fishing line & classic cork bobber */}
        <path
          d="M74 16 C82 32, 74 44, 71 57"
          fill="none"
          stroke="#6b8e9b"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="71" cy="64" r="8" fill="#e04f3e" stroke={ink} strokeWidth="2.1" />
        <path d="M63 64 A8 8 0 0 0 79 64 Z" fill="#fbf6ec" stroke={ink} strokeWidth="1.9" />
        <line x1="71" y1="53" x2="71" y2="56.5" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="68.5" cy="61" r="1.8" fill="#ffffff" opacity="0.7" />
        {/* Natural willow branch shaft */}
        <path
          d="M15 78 C29 66, 48 44, 74 16"
          fill="none"
          stroke={ink}
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <path
          d="M15 78 C29 66, 48 44, 74 16"
          fill="none"
          stroke="#966136"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Twine wrapped handle grip */}
        <path
          d="M15 78 L28 66"
          fill="none"
          stroke="#d7b17c"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M17 72 L22 76 M21 68 L26 72 M25 64 L30 68"
          stroke="#6d4726"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Little sprouting willow leaf on the branch */}
        <path
          d="M49 42 C44 33, 52 24, 59 31 C56 38, 52 41, 49 42 Z"
          fill="#4ea854"
          stroke={ink}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M50 40 L56 32" stroke="#b9eab1" strokeWidth="1.2" strokeLinecap="round" />
        {/* Small twine eyelet + wooden reel */}
        <circle cx="35" cy="65" r="6.5" fill="#d9a14a" stroke={ink} strokeWidth="2" />
        <circle cx="35" cy="65" r="2.2" fill="#7c4e24" />
        <circle cx="74" cy="16" r="2.5" fill="#eab308" stroke={ink} strokeWidth="1.4" />
      </svg>
    );
  }

  if (rodId === 'bamboo_rod') {
    return (
      <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
        <ellipse cx="48" cy="84" rx="28" ry="5" fill="#d9ccb4" opacity="0.5" />
        {/* Curved line & jade-gold float */}
        <path
          d="M76 14 C84 31, 76 46, 72 58"
          fill="none"
          stroke="#5c8a99"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <ellipse cx="72" cy="66" rx="6.5" ry="9" fill="#2e9b5c" stroke={ink} strokeWidth="2.1" />
        <path d="M65.8 66 Q72 70 78.2 66" fill="none" stroke="#f7e8a4" strokeWidth="2.2" />
        <line x1="72" y1="54" x2="72" y2="57.5" stroke={ink} strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="70" cy="62" r="1.6" fill="#ffffff" opacity="0.65" />
        {/* Tapered golden bamboo shaft */}
        <path
          d="M14 79 L76 14"
          fill="none"
          stroke={ink}
          strokeWidth="8.6"
          strokeLinecap="round"
        />
        <path
          d="M14 79 L76 14"
          fill="none"
          stroke="#d7a646"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        {/* Bamboo joint rings */}
        <path
          d="M36 53 L41 58 M50 38 L55 43 M62 25 L67 30"
          stroke="#7c5218"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Cork handle & forest green wrap */}
        <path d="M14 79 L29 63" stroke="#e2b982" strokeWidth="7.4" strokeLinecap="round" />
        <path d="M26 66 L31 61" stroke="#22864b" strokeWidth="7.6" strokeLinecap="round" />
        {/* Polished brass reel + crank */}
        <circle cx="36" cy="64" r="7.5" fill="#e8b83d" stroke={ink} strokeWidth="2.1" />
        <circle cx="36" cy="64" r="3.2" fill="#f9e39d" stroke={ink} strokeWidth="1.4" />
        <path d="M39 67 L45 72" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="46" cy="73" r="2.2" fill="#7c4e24" stroke={ink} strokeWidth="1.2" />
        {/* Guides */}
        <circle cx="54" cy="40" r="2.1" fill="#f3d27a" stroke={ink} strokeWidth="1.3" />
        <circle cx="76" cy="14" r="2.6" fill="#f3d27a" stroke={ink} strokeWidth="1.4" />
      </svg>
    );
  }

  // starlight_rod
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <ellipse cx="48" cy="84" rx="28" ry="5" fill="#d9ccb4" opacity="0.5" />
      {/* Shimmering line & starlight bobber */}
      <path
        d="M76 14 C84 31, 77 45, 72 58"
        fill="none"
        stroke="#7b86d6"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="72" cy="66" r="8.2" fill="#5158c4" stroke={ink} strokeWidth="2.1" />
      <path d="M64 66 A8.2 8.2 0 0 0 80 66 Z" fill="#fde68a" stroke={ink} strokeWidth="1.8" />
      <polygon
        points="72,60.5 73.3,63.3 76.2,63.7 74.1,65.7 74.6,68.6 72,67.2 69.4,68.6 69.9,65.7 67.8,63.7 70.7,63.3"
        fill="#fff8dc"
      />
      {/* Deep twilight indigo tapered rod */}
      <path d="M14 79 L76 14" stroke={ink} strokeWidth="8.6" strokeLinecap="round" />
      <path d="M14 79 L76 14" stroke="#4f54b8" strokeWidth="5.2" strokeLinecap="round" />
      {/* Gold star bands along shaft */}
      <path
        d="M37 52 L42 57 M53 35 L58 40"
        stroke="#f5c84c"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Velvet navy grip with gold pommel */}
      <path d="M14 79 L29 63" stroke="#2d3373" strokeWidth="7.6" strokeLinecap="round" />
      <circle cx="14" cy="79" r="3.4" fill="#f5c84c" stroke={ink} strokeWidth="1.6" />
      {/* Silver-gold starlight reel */}
      <circle cx="36" cy="64" r="7.8" fill="#f5c84c" stroke={ink} strokeWidth="2.1" />
      <circle cx="36" cy="64" r="3.6" fill="#6366d8" stroke={ink} strokeWidth="1.4" />
      <path d="M40 67 L46 72" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="47" cy="73" r="2.2" fill="#f5c84c" stroke={ink} strokeWidth="1.3" />
      {/* Glowing star tip */}
      <polygon
        points="77,7 79.2,12 84.5,12.5 80.5,16 81.6,21.2 77,18.5 72.4,21.2 73.5,16 69.5,12.5 74.8,12"
        fill="#fde047"
        stroke={ink}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const BaitIllustrationSvg: React.FC<{ baitId: FishingBaitId; className?: string }> = ({
  baitId,
  className = 'w-11 h-11',
}) => {
  const ink = '#3d2817';

  if (baitId === 'none') {
    return (
      <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
        <ellipse cx="36" cy="62" rx="18" ry="4" fill="#d9ccb4" opacity="0.45" />
        {/* Feather tuft tied to hook shank */}
        <path
          d="M39 22 C49 17, 56 23, 50 32 C45 35, 41 33, 39 28 Z"
          fill="#f2e6cf"
          stroke={ink}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M39 25 C47 23, 52 29, 46 34 C43 36, 40 33, 39 29 Z"
          fill="#6ec4cf"
          stroke={ink}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Hand-tied steel hook */}
        <circle cx="38" cy="14" r="3.4" fill="none" stroke={ink} strokeWidth="2.4" />
        <path
          d="M38 17.5 L38 45 C38 55, 22 55, 22 44 C22 39.5, 26 37.5, 29 40.5"
          fill="none"
          stroke="#596d7a"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M38 17.5 L38 45 C38 55, 22 55, 22 44 C22 39.5, 26 37.5, 29 40.5"
          fill="none"
          stroke={ink}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.65"
        />
        {/* Copper thread wrap */}
        <rect x="35.5" y="21" width="5" height="7" rx="1.5" fill="#c97236" stroke={ink} strokeWidth="1.4" />
      </svg>
    );
  }

  if (baitId === 'clover_crumb') {
    return (
      <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
        <ellipse cx="36" cy="62" rx="21" ry="4.5" fill="#d9ccb4" opacity="0.5" />
        {/* Woven linen bait pouch */}
        <path
          d="M23 26 L49 26 L54 50 C55 56, 49 60, 36 60 C23 60, 17 56, 18 50 Z"
          fill="#e7d2a8"
          stroke={ink}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Soft fabric crease */}
        <path d="M26 35 Q36 38 46 35" fill="none" stroke="#bfa271" strokeWidth="1.8" strokeLinecap="round" />
        {/* Red-brown ribbon tie */}
        <rect x="23" y="24" width="26" height="5.5" rx="2.5" fill="#c46b38" stroke={ink} strokeWidth="1.8" />
        {/* Overflowing three-leaf clover & golden crumbs */}
        <circle cx="29" cy="19" r="7.5" fill="#46b562" stroke={ink} strokeWidth="2" />
        <circle cx="43" cy="19" r="7.5" fill="#2f9a4d" stroke={ink} strokeWidth="2" />
        <circle cx="36" cy="13.5" r="7" fill="#6fd182" stroke={ink} strokeWidth="2" />
        <circle cx="36" cy="20" r="2" fill="#e6f9e6" />
        {/* Toasted crumbs embossed on pouch */}
        <circle cx="30" cy="46" r="2.8" fill="#d98b34" stroke={ink} strokeWidth="1.3" />
        <circle cx="38" cy="50" r="3.1" fill="#e4a246" stroke={ink} strokeWidth="1.3" />
        <circle cx="44" cy="44" r="2.4" fill="#d98b34" stroke={ink} strokeWidth="1.3" />
      </svg>
    );
  }

  if (baitId === 'berry_lure') {
    return (
      <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
        <ellipse cx="36" cy="63" rx="19" ry="4" fill="#d9ccb4" opacity="0.5" />
        {/* Wire eye & curved treble hook underneath */}
        <circle cx="35" cy="12" r="3" fill="none" stroke={ink} strokeWidth="2.1" />
        <path
          d="M35 48 L35 58 C35 61, 29 61, 29 56 M35 58 C35 61, 41 61, 41 56"
          fill="none"
          stroke="#596d7a"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Brass spinner spoon on side */}
        <ellipse
          cx="54"
          cy="37"
          rx="5.5"
          ry="9.5"
          fill="#f2c44d"
          stroke={ink}
          strokeWidth="1.9"
          transform="rotate(20 54 37)"
        />
        <path d="M46 26 Q53 27 54 30" fill="none" stroke={ink} strokeWidth="1.5" />
        {/* Plump woodland berry body */}
        <path
          d="M21 33 C21 21, 49 21, 49 33 C49 46, 41 52, 35 52 C29 52, 21 46, 21 33 Z"
          fill="#d92b63"
          stroke={ink}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Berry seeds & glossy highlight */}
        <ellipse cx="29" cy="31" rx="3.4" ry="5.5" fill="#fb8eb0" opacity="0.65" transform="rotate(-14 29 31)" />
        <circle cx="38" cy="33" r="1.8" fill="#ffd2e0" />
        <circle cx="34" cy="42" r="1.8" fill="#ffd2e0" />
        <circle cx="42" cy="41" r="1.6" fill="#ffd2e0" />
        {/* Leafy green berry crown */}
        <path
          d="M25 23 C28 15, 34 17, 35 22 C37 16, 43 15, 45 23 C40 25, 30 25, 25 23 Z"
          fill="#3fa355"
          stroke={ink}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // starlight_spinner
  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
      <ellipse cx="36" cy="63" rx="20" ry="4" fill="#d9ccb4" opacity="0.5" />
      {/* Shimmering feather tail & hook */}
      <path
        d="M36 46 C28 53, 25 60, 31 62 C35 61, 36 55, 36 51 Z"
        fill="#57a8d9"
        stroke={ink}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M36 46 C44 53, 47 60, 41 62 C37 61, 36 55, 36 51 Z"
        fill="#fde68a"
        stroke={ink}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M36 48 L36 60 C36 63, 43 63, 43 58"
        fill="none"
        stroke="#596d7a"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Top wire eye & pearl bead */}
      <circle cx="36" cy="10" r="2.8" fill="none" stroke={ink} strokeWidth="2" />
      <circle cx="36" cy="18" r="3.4" fill="#e0f2fe" stroke={ink} strokeWidth="1.6" />
      {/* Golden star spinner body */}
      <polygon
        points="36,15 41.2,26.8 54,28 44.3,36.4 47.2,49 36,42.3 24.8,49 27.7,36.4 18,28 30.8,26.8"
        fill="#f5c542"
        stroke={ink}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="33" r="5.2" fill="#fff7d6" stroke={ink} strokeWidth="1.6" />
      <circle cx="36" cy="33" r="2.2" fill="#4f54b8" />
    </svg>
  );
};

