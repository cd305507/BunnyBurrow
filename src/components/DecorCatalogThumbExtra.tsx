import React from 'react';
import { DecorCatalogThumbCatalog100 } from './DecorCatalogThumbCatalog100';

interface DecorCatalogThumbExtraProps {
  itemId: string;
  strokeDash?: string;
  locked?: boolean;
}

/**
 * Bold, playful inline SVG thumbnails for catalog items 9–40.
 * Rendered inside the parent 64×64 <svg> of DecorCatalogThumb so locked outline
 * styles and the found-only "?" badge stay completely consistent.
 */
export const DecorCatalogThumbExtra: React.FC<DecorCatalogThumbExtraProps> = ({
  itemId,
  strokeDash,
  locked = false,
}) => {
  switch (itemId) {
    /* ========================= COZY (9) ========================= */
    case 'quilted_bed':
      return (
        <g stroke="#6b4220" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="23" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <rect x="10" y="18" width="44" height="22" rx="6" fill="#9c6438" />
          <rect x="14" y="25" width="16" height="10" rx="4" fill="#fff6e6" />
          <rect x="34" y="25" width="16" height="10" rx="4" fill="#fff6e6" />
          <rect x="11" y="32" width="42" height="18" rx="4" fill="#f3e1c2" />
          <rect x="11" y="38" width="14" height="12" rx="2" fill="#e07c5a" />
          <rect x="25" y="38" width="14" height="12" rx="2" fill="#7aa874" />
          <rect x="39" y="38" width="14" height="12" rx="2" fill="#f2be5c" />
          <rect x="10" y="47" width="5" height="6" rx="1.5" fill="#7a4c28" />
          <rect x="49" y="47" width="5" height="6" rx="1.5" fill="#7a4c28" />
        </g>
      );

    case 'woven_rug':
      return (
        <g stroke="#6d4c32" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="34" rx="26" ry="15" fill="#d9a46c" />
          <ellipse cx="32" cy="34" rx="20" ry="11" fill="#e6be8c" />
          <ellipse cx="32" cy="34" rx="13" ry="7" fill="#c97455" />
          <ellipse cx="32" cy="34" rx="6.5" ry="3.4" fill="#6f9c74" />
          <path d="M9 30 L5 29 M9 38 L5 39 M55 30 L59 29 M55 38 L59 39" stroke="#f5e6cb" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'acorn_lamp':
      return (
        <g stroke="#5c381c" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="13" ry="3.8" fill="#000" opacity="0.12" stroke="none" />
          <ellipse cx="32" cy="51" rx="11" ry="4" fill="#7b4e2b" />
          <path d="M32 32 V49" stroke="#7b4e2b" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="32" cy="27" rx="12" ry="11" fill="#ffcf70" />
          <path d="M18 23 Q32 10 46 23 Z" fill="#8f542c" />
          <path d="M22 21 L26 16 M32 14 V22 M42 21 L38 16" stroke="#5c381c" strokeWidth="1.4" opacity="0.55" />
          <path d="M32 12 C32 8 36 7 37 9" fill="none" stroke="#5c381c" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'potted_fern':
      return (
        <g stroke="#34562e" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="13" ry="3.6" fill="#000" opacity="0.12" stroke="none" />
          <path d="M32 36 C18 28 11 19 10 13 C20 14 27 22 32 34 Z" fill="#60a852" />
          <path d="M32 36 C46 28 53 19 54 13 C44 14 37 22 32 34 Z" fill="#60a852" />
          <path d="M32 35 C23 22 20 12 24 6 C30 13 32 23 32 34 Z" fill="#7ec166" />
          <path d="M32 35 C41 22 44 12 40 6 C34 13 32 23 32 34 Z" fill="#4f9444" />
          <path d="M20 36 H44 L40 53 H24 Z" fill="#c76d44" stroke="#6c3620" />
          <rect x="18" y="34" width="28" height="5" rx="2.5" fill="#d97d52" stroke="#6c3620" />
        </g>
      );

    case 'bunny_wreath':
      return (
        <g stroke="#365c32" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="36" r="17" fill="none" stroke="#4f8c46" strokeWidth="10" />
          <circle cx="32" cy="36" r="17" fill="none" stroke="#76b563" strokeWidth="4" strokeDasharray="5 5" />
          <path d="M24 22 L19 7 Q26 6 28 21 Z" fill="#fff8ea" stroke="#7a6452" />
          <path d="M40 22 L45 7 Q38 6 36 21 Z" fill="#fff8ea" stroke="#7a6452" />
          <path d="M23 19 L21 10 Q25 9 26 19 Z" fill="#f3a8a8" stroke="none" />
          <path d="M41 19 L43 10 Q39 9 38 19 Z" fill="#f3a8a8" stroke="none" />
          <circle cx="32" cy="52" r="4" fill="#d94e4e" stroke="#6e2323" />
          <circle cx="24" cy="49" r="2.2" fill="#f2bf49" stroke="none" />
          <circle cx="40" cy="49" r="2.2" fill="#f2bf49" stroke="none" />
        </g>
      );

    case 'round_stool':
      return (
        <g stroke="#643c1c" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="16" ry="4" fill="#000" opacity="0.12" stroke="none" />
          <path d="M21 28 L16 51 M43 28 L48 51 M32 29 V52" stroke="#8a562d" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="18" y1="42" x2="46" y2="42" stroke="#734522" strokeWidth="2.8" />
          <ellipse cx="32" cy="24" rx="17" ry="7.5" fill="#c98e55" />
          <ellipse cx="32" cy="21" rx="16" ry="6" fill="#e5b37c" />
        </g>
      );

    case 'herb_rack':
      return (
        <g stroke="#5b3b1e" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="8" y="14" width="48" height="6" rx="3" fill="#a8703f" />
          <circle cx="15" cy="17" r="2.5" fill="#6b4220" stroke="none" />
          <circle cx="49" cy="17" r="2.5" fill="#6b4220" stroke="none" />
          {[18, 32, 46].map((x, i) => (
            <g key={x}>
              <line x1={x} y1="20" x2={x} y2="29" stroke="#705136" strokeWidth="2" />
              <path
                d={`M${x} 27 Q${x - 7} 40 ${x - 4} 49 L${x + 4} 49 Q${x + 7} 40 ${x} 27 Z`}
                fill={i === 0 ? '#5c9c53' : i === 1 ? '#8c72b8' : '#78ad60'}
                stroke="#35562e"
              />
              <circle cx={x} cy="29" r="2.4" fill="#e6cfa4" stroke="none" />
            </g>
          ))}
        </g>
      );

    case 'cookie_jar':
      return (
        <g stroke="#6b4426" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="14" ry="3.8" fill="#000" opacity="0.12" stroke="none" />
          <path d="M18 26 Q14 52 32 52 Q50 52 46 26 Z" fill="#f7eedd" />
          <rect x="20" y="21" width="24" height="6" rx="2.5" fill="#f2d599" />
          <path d="M23 21 Q32 10 41 21 Z" fill="#e3a65b" />
          <circle cx="32" cy="13" r="4" fill="#c97d3c" />
          <circle cx="28" cy="39" r="6" fill="#d49354" />
          <circle cx="37" cy="40" r="5" fill="#bd7b42" />
          <circle cx="26" cy="37" r="1.2" fill="#4f2e17" stroke="none" />
          <circle cx="30" cy="41" r="1.2" fill="#4f2e17" stroke="none" />
          <circle cx="37" cy="38" r="1.1" fill="#4f2e17" stroke="none" />
        </g>
      );

    case 'reading_desk':
      return (
        <g stroke="#5c391c" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="23" ry="4" fill="#000" opacity="0.12" stroke="none" />
          <rect x="11" y="28" width="5" height="25" rx="1.5" fill="#7d4f2a" />
          <rect x="48" y="28" width="5" height="25" rx="1.5" fill="#7d4f2a" />
          <rect x="9" y="22" width="46" height="9" rx="2.5" fill="#ba824d" />
          <rect x="16" y="29" width="14" height="10" rx="2" fill="#9c6438" />
          <rect x="34" y="29" width="14" height="10" rx="2" fill="#9c6438" />
          <circle cx="23" cy="34" r="1.5" fill="#f0c869" stroke="none" />
          <circle cx="41" cy="34" r="1.5" fill="#f0c869" stroke="none" />
          <rect x="14" y="16" width="15" height="6" rx="1.5" fill="#5e8fb8" />
          <rect x="17" y="11" width="12" height="5" rx="1.5" fill="#d46354" />
          <rect x="41" y="13" width="6" height="9" rx="1.5" fill="#fff6e0" />
        </g>
      );

    /* ========================= FANCY (6) ========================= */
    case 'velvet_loveseat':
      return (
        <g stroke="#4f1e36" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="52" rx="23" ry="4.5" fill="#000" opacity="0.14" stroke="none" />
          <rect x="14" y="45" width="4.5" height="7" rx="1.5" fill="#d9b24c" />
          <rect x="45.5" y="45" width="4.5" height="7" rx="1.5" fill="#d9b24c" />
          <path d="M12 40 V25 Q12 13 32 13 Q52 13 52 25 V40 Z" fill="#9c305e" />
          <rect x="13" y="34" width="38" height="12" rx="5" fill="#b84274" />
          <path d="M8 29 Q16 26 16 44 H8 Z" fill="#82244c" />
          <path d="M56 29 Q48 26 48 44 H56 Z" fill="#82244c" />
          <circle cx="24" cy="24" r="1.8" fill="#f0ca69" stroke="none" />
          <circle cx="32" cy="22" r="1.8" fill="#f0ca69" stroke="none" />
          <circle cx="40" cy="24" r="1.8" fill="#f0ca69" stroke="none" />
        </g>
      );

    case 'marble_coffee_table':
      return (
        <g stroke="#7a5e22" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="51" rx="21" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <path d="M16 30 L19 49 M48 30 L45 49" stroke="#d9ae4b" strokeWidth="4" strokeLinecap="round" />
          <line x1="18" y1="45" x2="46" y2="45" stroke="#d9ae4b" strokeWidth="3.5" />
          <ellipse cx="32" cy="25" rx="23" ry="8.5" fill="#d9ae4b" />
          <ellipse cx="32" cy="23.5" rx="21" ry="6.8" fill="#f5f4f0" stroke="none" />
          <path d="M17 22 Q26 20 35 25 Q41 27 48 22" fill="none" stroke="#c8ccd1" strokeWidth="1.8" />
        </g>
      );

    case 'brass_floor_lamp':
      return (
        <g stroke="#6e4e18" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="12" ry="3.4" fill="#000" opacity="0.12" stroke="none" />
          <ellipse cx="32" cy="53" rx="10" ry="3.5" fill="#cfa03e" />
          <line x1="32" y1="26" x2="32" y2="52" stroke="#cfa03e" strokeWidth="4" />
          <circle cx="32" cy="40" r="3" fill="#f0c869" />
          <path d="M21 10 H43 L48 28 H16 Z" fill="#fff2cf" />
          <path d="M17 27 H47" stroke="#cfa03e" strokeWidth="3" />
          <circle cx="32" cy="21" r="4" fill="#ffdf7a" stroke="none" opacity="0.7" />
        </g>
      );

    case 'gilded_mirror':
      return (
        <g stroke="#7d5917" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="34" rx="17" ry="23" fill="#dfb047" />
          <ellipse cx="32" cy="34" rx="12" ry="18" fill="#a8d4e8" />
          <path d="M24 22 L38 40 M23 31 L31 42" stroke="#ffffff" strokeWidth="2.5" opacity="0.7" strokeLinecap="round" />
          <path d="M25 11 L32 5 L39 11" fill="#f2cb62" />
          <circle cx="32" cy="55" r="3" fill="#f2cb62" />
        </g>
      );

    case 'persian_rug':
      return (
        <g stroke="#5e1f26" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="8" y="16" width="48" height="32" rx="3" fill="#9c2c38" />
          <rect x="12" y="20" width="40" height="24" rx="2" fill="none" stroke="#e6ba55" strokeWidth="2.2" />
          <polygon points="32,22 44,32 32,42 20,32" fill="#2c4673" stroke="#e6ba55" />
          <polygon points="32,27 38,32 32,37 26,32" fill="#e6ba55" stroke="none" />
          <path d="M6 20 H8 M6 26 H8 M6 32 H8 M6 38 H8 M6 44 H8 M56 20 H58 M56 26 H58 M56 32 H58 M56 38 H58 M56 44 H58" stroke="#f2e2c2" strokeWidth="2" />
        </g>
      );

    case 'rose_topiary':
      return (
        <g stroke="#2f542d" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="11" ry="3.2" fill="#000" opacity="0.12" stroke="none" />
          <path d="M23 41 H41 L38 54 H26 Z" fill="#f5ede0" stroke="#7d6e5a" />
          <rect x="21" y="39" width="22" height="4" rx="2" fill="#e6ba55" stroke="#7d5917" />
          <line x1="32" y1="26" x2="32" y2="41" stroke="#6e4a2b" strokeWidth="4" />
          <circle cx="32" cy="21" r="14" fill="#4f8f46" />
          <circle cx="25" cy="17" r="3.4" fill="#e8587a" stroke="none" />
          <circle cx="39" cy="16" r="3.4" fill="#ff8aa3" stroke="none" />
          <circle cx="32" cy="25" r="3.6" fill="#e8587a" stroke="none" />
          <circle cx="32" cy="13" r="3" fill="#ff9eb3" stroke="none" />
          <circle cx="24" cy="27" r="2.8" fill="#ff8aa3" stroke="none" />
        </g>
      );

    /* ========================= SILLY (7) ========================= */
    case 'burping_chair':
      return (
        <g stroke="#6b341c" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="20" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <rect x="14" y="18" width="36" height="24" rx="12" fill="#d4673a" />
          <rect x="11" y="30" width="42" height="19" rx="9" fill="#e37b4b" />
          <circle cx="25" cy="27" r="3" fill="#fff" />
          <circle cx="39" cy="27" r="3" fill="#fff" />
          <circle cx="25" cy="27" r="1.4" fill="#1b2b14" stroke="none" />
          <circle cx="39" cy="27" r="1.4" fill="#1b2b14" stroke="none" />
          <ellipse cx="35" cy="37" rx="6" ry="3" fill="#f8d26a" stroke="#9e6d1c" strokeWidth="1.5" />
          <circle cx="49" cy="16" r="5" fill="#9be58a" opacity="0.88" stroke="#4d8f3c" />
          <circle cx="56" cy="10" r="3" fill="#c7ffba" opacity="0.9" stroke="#4d8f3c" />
        </g>
      );

    case 'shy_lamp':
      return (
        <g stroke="#6b4430" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="12" ry="3.5" fill="#000" opacity="0.12" stroke="none" />
          <ellipse cx="32" cy="52" rx="10" ry="3.5" fill="#c98e62" />
          <line x1="32" y1="30" x2="32" y2="51" stroke="#c98e62" strokeWidth="4" />
          <path d="M18 14 H46 L50 32 H14 Z" fill="#ffe6f0" />
          <circle cx="25" cy="24" r="3" fill="#ff9eb8" opacity="0.65" stroke="none" />
          <circle cx="39" cy="24" r="3" fill="#ff9eb8" opacity="0.65" stroke="none" />
          <path d="M23 20 Q26 18 29 20 M35 20 Q38 18 41 20" fill="none" stroke="#4f2d21" strokeWidth="2" strokeLinecap="round" />
          <path d="M14 29 Q19 22 25 25 M50 29 Q45 22 39 25" fill="none" stroke="#b5744a" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case 'cheese_table':
      return (
        <g stroke="#966810" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="52" rx="22" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <rect x="24" y="28" width="16" height="22" rx="3" fill="#e6a825" />
          <circle cx="30" cy="40" r="3.2" fill="#b87b12" stroke="none" />
          <polygon points="8,24 54,18 48,34 10,32" fill="#ffd94a" />
          <circle cx="22" cy="24" r="3.5" fill="#d99a1e" stroke="none" />
          <circle cx="38" cy="22" r="2.8" fill="#d99a1e" stroke="none" />
          <circle cx="31" cy="29" r="2.2" fill="#d99a1e" stroke="none" />
          <circle cx="46" cy="24" r="2.4" fill="#d99a1e" stroke="none" />
        </g>
      );

    case 'pickle_rug':
      return (
        <g stroke="#2a4f1f" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="34" rx="26" ry="13" fill="#4f9438" transform="rotate(-10 32 34)" />
          <ellipse cx="32" cy="34" rx="21" ry="9" fill="#6fb850" transform="rotate(-10 32 34)" stroke="none" />
          <circle cx="19" cy="33" r="2.8" fill="#3a7528" stroke="none" />
          <circle cx="31" cy="28" r="2.4" fill="#3a7528" stroke="none" />
          <circle cx="45" cy="32" r="3" fill="#3a7528" stroke="none" />
          <circle cx="36" cy="39" r="2.4" fill="#3a7528" stroke="none" />
          <circle cx="25" cy="38" r="2" fill="#92d46e" stroke="none" />
        </g>
      );

    case 'sneezy_plant':
      return (
        <g stroke="#2f542a" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="13" ry="3.6" fill="#000" opacity="0.12" stroke="none" />
          <path d="M21 38 H43 L39 53 H25 Z" fill="#cc6b42" stroke="#66341d" />
          <line x1="32" y1="22" x2="32" y2="39" stroke="#4b8a47" strokeWidth="4.5" />
          <path d="M32 34 Q18 32 18 26 Q28 25 32 32 Z" fill="#5ea856" />
          <path d="M32 34 Q46 32 46 26 Q36 25 32 32 Z" fill="#5ea856" />
          <ellipse cx="32" cy="19" rx="11.5" ry="9.5" fill="#5ea856" />
          <ellipse cx="32" cy="21" rx="8.5" ry="4.5" fill="#e35d73" stroke="#8c2538" strokeWidth="1.5" />
          <polygon points="27,19 29,23 31,19" fill="#fff" stroke="none" />
          <polygon points="33,19 35,23 37,19" fill="#fff" stroke="none" />
          <circle cx="27" cy="13" r="2.6" fill="#fff" />
          <circle cx="37" cy="13" r="2.6" fill="#fff" />
          <circle cx="27" cy="13" r="1.2" fill="#1a1a1a" stroke="none" />
          <circle cx="37" cy="13" r="1.2" fill="#1a1a1a" stroke="none" />
          <circle cx="48" cy="14" r="2.4" fill="#ffdf4f" stroke="none" />
          <circle cx="53" cy="19" r="1.8" fill="#ffdf4f" stroke="none" />
        </g>
      );

    case 'cuckoo_clock':
      return (
        <g stroke="#543218" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="24" y1="45" x2="24" y2="55" stroke="#543218" strokeWidth="2" />
          <line x1="40" y1="45" x2="40" y2="55" stroke="#543218" strokeWidth="2" />
          <ellipse cx="24" cy="56" rx="2.8" ry="4" fill="#c98e49" />
          <ellipse cx="40" cy="56" rx="2.8" ry="4" fill="#c98e49" />
          <rect x="16" y="20" width="32" height="26" rx="4" fill="#a86832" />
          <polygon points="12,23 32,7 52,23" fill="#7a441e" />
          <circle cx="32" cy="34" r="9" fill="#fff7e6" />
          <path d="M32 34 V28 M32 34 L37 36" stroke="#3b2312" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="17" r="3.6" fill="#ffcf4d" />
          <polygon points="35,17 40,18 35,20" fill="#f07829" stroke="none" />
        </g>
      );

    case 'toaster_crown':
      return (
        <g stroke="#4a5560" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="52" rx="20" ry="4.2" fill="#000" opacity="0.12" stroke="none" />
          <rect x="18" y="12" width="12" height="17" rx="4" fill="#d99d59" stroke="#7d5022" />
          <rect x="34" y="15" width="12" height="15" rx="4" fill="#e6b06c" stroke="#7d5022" />
          <path d="M23 11 L26 6 L29 10 L32 6 L35 11 Z" fill="#ffd24d" stroke="#9c7214" strokeWidth="1.5" />
          <rect x="11" y="25" width="42" height="25" rx="7" fill="#c7d0d9" />
          <rect x="16" y="29" width="32" height="6" rx="3" fill="#8896a6" stroke="none" />
          <rect x="52" y="34" width="6" height="5" rx="2" fill="#d9534f" />
        </g>
      );

    /* ========================= RIDICULOUS (6) ========================= */
    case 'snowman_fridge':
      return (
        <g stroke="#365c7a" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="56" rx="18" ry="3.8" fill="#000" opacity="0.12" stroke="none" />
          <rect x="14" y="9" width="26" height="46" rx="5" fill="#9cd3f5" />
          <rect x="17" y="13" width="20" height="38" rx="3" fill="#4f99cc" stroke="none" />
          <circle cx="27" cy="40" r="8" fill="#ffffff" stroke="#789eb8" />
          <circle cx="27" cy="27" r="6" fill="#ffffff" stroke="#789eb8" />
          <polygon points="27,27 35,28 27,30" fill="#f07e26" stroke="none" />
          <rect x="22" y="31" width="10" height="3.2" rx="1.5" fill="#d94545" stroke="none" />
          <rect x="39" y="10" width="14" height="44" rx="4" fill="#c8ecff" />
          <rect x="42" y="22" width="3" height="11" rx="1.5" fill="#5e7e94" stroke="none" />
        </g>
      );

    case 'wandering_sofa':
      return (
        <g stroke="#4f5f73" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="22" ry="3.8" fill="#000" opacity="0.14" stroke="none" />
          <path d="M16 42 L13 53 H22 L22 42 Z" fill="#f27d42" stroke="#8a3f1a" />
          <path d="M40 42 L43 53 H52 L48 42 Z" fill="#f27d42" stroke="#8a3f1a" />
          <rect x="11" y="18" width="42" height="18" rx="9" fill="#d8e7f5" />
          <rect x="12" y="29" width="40" height="13" rx="6" fill="#eef5fc" />
          <circle cx="24" cy="25" r="3.2" fill="#fff" />
          <circle cx="40" cy="25" r="3.2" fill="#fff" />
          <circle cx="25" cy="25" r="1.4" fill="#212e3d" stroke="none" />
          <circle cx="41" cy="25" r="1.4" fill="#212e3d" stroke="none" />
        </g>
      );

    case 'giant_donut_bed':
      return (
        <g stroke="#7d4720" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="50" rx="25" ry="7" fill="#000" opacity="0.12" stroke="none" />
          <ellipse cx="32" cy="34" rx="26" ry="16" fill="#e0a25a" />
          <ellipse cx="32" cy="30" rx="23" ry="13" fill="#ff82b8" stroke="#b03a6e" />
          <ellipse cx="32" cy="31" rx="9" ry="5.5" fill="#fff4d6" />
          <rect x="17" y="22" width="5" height="2.4" rx="1" fill="#ffe44d" stroke="none" transform="rotate(-25 19 23)" />
          <rect x="42" y="22" width="5" height="2.4" rx="1" fill="#4de0ff" stroke="none" transform="rotate(20 44 23)" />
          <rect x="15" y="34" width="5" height="2.4" rx="1" fill="#7aff69" stroke="none" transform="rotate(15 17 35)" />
          <rect x="43" y="35" width="5" height="2.4" rx="1" fill="#ffe44d" stroke="none" transform="rotate(-18 45 36)" />
          <rect x="29" y="19" width="5" height="2.4" rx="1" fill="#ffffff" stroke="none" transform="rotate(8 31 20)" />
        </g>
      );

    case 'cloud_swing':
      return (
        <g stroke="#6c8aa3" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="6" x2="32" y2="22" stroke="#dba942" strokeWidth="3" />
          <rect x="26" y="4" width="12" height="4" rx="2" fill="#dba942" stroke="#8a6216" strokeWidth="1.5" />
          <circle cx="19" cy="29" r="9" fill="#dbe8f5" />
          <circle cx="32" cy="26" r="11.5" fill="#e8f2fc" />
          <circle cx="45" cy="29" r="9" fill="#dbe8f5" />
          <ellipse cx="32" cy="31" rx="21" ry="6.5" fill="#dbe8f5" stroke="none" />
          <path d="M18 42 L15 51 M26 44 L23 53 M40 44 L37 53 M48 42 L45 51" stroke="#5ec7f5" strokeWidth="3" strokeLinecap="round" />
          <polygon points="34,35 28,45 33,45 30,55 39,42 33,42" fill="#ffe052" stroke="#b58318" strokeWidth="1.2" />
        </g>
      );

    case 'pizza_table':
      return (
        <g stroke="#8f4f1c" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="52" rx="21" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <rect x="29" y="29" width="6" height="22" rx="2" fill="#e69e29" />
          <ellipse cx="32" cy="50" rx="14" ry="4" fill="#d9553b" />
          <ellipse cx="32" cy="24" rx="25" ry="10" fill="#cf8a38" />
          <ellipse cx="32" cy="23.5" rx="20.5" ry="7.6" fill="#ffd95c" stroke="#c94332" strokeWidth="1.6" />
          <circle cx="23" cy="22" r="3.2" fill="#c9362b" stroke="none" />
          <circle cx="38" cy="21" r="3.2" fill="#c9362b" stroke="none" />
          <circle cx="31" cy="27" r="3.1" fill="#c9362b" stroke="none" />
          <circle cx="44" cy="25" r="2.2" fill="#4f9438" stroke="none" />
        </g>
      );

    case 'gnome_hot_tub':
      return (
        <g stroke="#5e574d" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="23" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <rect x="8" y="38" width="48" height="12" rx="5" fill="#d9d2c5" />
          <ellipse cx="32" cy="39" rx="22" ry="5" fill="#7fd6e8" stroke="#3d8fa1" />
          <path d="M25 38 L27 24 H37 L39 38 Z" fill="#c9c0b0" />
          <ellipse cx="32" cy="23" rx="7" ry="5" fill="#ffe04d" stroke="#a68112" />
          <circle cx="34" cy="17" r="4.5" fill="#ffe04d" stroke="#a68112" />
          <ellipse cx="39" cy="18" rx="2.8" ry="1.4" fill="#f27024" stroke="none" />
          <circle cx="32" cy="9" r="3.5" fill="#b8f0ff" stroke="#4f8da6" strokeWidth="1.4" />
        </g>
      );

    /* ========================= UNHINGED (4) ========================= */
    case 'ufo_bed':
      return (
        <g stroke="#284c5e" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="18,32 46,32 54,56 10,56" fill={locked ? '#d9d9e0' : '#7ef2d4'} opacity="0.55" stroke="none" />
          <path d="M18 26 Q32 7 46 26 Z" fill={locked ? '#dedede' : '#a8e6ff'} />
          <ellipse cx="32" cy="27" rx="25" ry="7.5" fill={locked ? '#c4c4cc' : '#8598a8'} />
          <ellipse cx="32" cy="29" rx="18" ry="3.5" fill={locked ? '#a8a8b0' : '#4a5a66'} stroke="none" />
          <circle cx="17" cy="28" r="2.2" fill={locked ? '#eee' : '#ffef59'} stroke="none" />
          <circle cx="27" cy="31" r="2.2" fill={locked ? '#eee' : '#ff66c4'} stroke="none" />
          <circle cx="37" cy="31" r="2.2" fill={locked ? '#eee' : '#59ff9e'} stroke="none" />
          <circle cx="47" cy="28" r="2.2" fill={locked ? '#eee' : '#ffef59'} stroke="none" />
        </g>
      );

    case 'dino_sweater':
      return (
        <g stroke={locked ? '#6b6375' : '#4d4136'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="21" ry="4" fill="#000" opacity="0.12" stroke="none" />
          <path d="M22 40 L18 53 M38 40 L42 53" stroke={locked ? '#b8b2bf' : '#ede4cf'} strokeWidth="4" strokeLinecap="round" />
          <path d="M11 39 Q18 35 23 31" fill="none" stroke={locked ? '#c9c4cf' : '#ede4cf'} strokeWidth="4" strokeLinecap="round" />
          <rect x="20" y="25" width="21" height="17" rx="6" fill={locked ? '#d4cfd9' : '#d6524b'} />
          <path d="M21 31 H40 M21 36 H40" stroke={locked ? '#aba5b2' : '#f7d868'} strokeWidth="2.5" />
          <path d="M35 26 Q42 15 47 14" fill="none" stroke={locked ? '#c9c4cf' : '#ede4cf'} strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="48" cy="14" rx="7" ry="4.5" fill={locked ? '#dad5e0' : '#f5edda'} />
          <circle cx="50" cy="13" r="1.2" fill="#332c25" stroke="none" />
        </g>
      );

    case 'moon_aquarium':
      return (
        <g stroke="#2a3d6e" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="6" x2="32" y2="14" stroke="#8598b5" strokeWidth="2.5" />
          <circle cx="32" cy="34" r="20" fill={locked ? '#d7dce6' : '#85d0ff'} />
          <path d="M18 36 Q32 48 46 36" fill="none" stroke={locked ? '#b0b6c2' : '#4a85c7'} strokeWidth="3" />
          <circle cx="25" cy="28" r="3.4" fill={locked ? '#eee' : '#ffcf4d'} stroke="none" />
          <polygon points="22,28 18,25 18,31" fill={locked ? '#ddd' : '#ff9929'} stroke="none" />
          <circle cx="39" cy="38" r="3" fill={locked ? '#eee' : '#ff70a6'} stroke="none" />
          <polygon points="42,38 46,35 46,41" fill={locked ? '#ddd' : '#ff478a'} stroke="none" />
          <path d="M23 20 Q28 16 34 18" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
        </g>
      );

    case 'cheese_throne':
      return (
        <g stroke={locked ? '#6b6375' : '#8c5f0f'} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="22" ry="4" fill="#000" opacity="0.14" stroke="none" />
          <circle cx="32" cy="26" r="19" fill="none" stroke={locked ? '#cfc9d6' : '#f2c249'} strokeWidth="4" />
          <line x1="32" y1="8" x2="32" y2="44" stroke={locked ? '#c4bed0' : '#e3a84f'} strokeWidth="2" />
          <line x1="14" y1="26" x2="50" y2="26" stroke={locked ? '#c4bed0' : '#e3a84f'} strokeWidth="2" />
          <line x1="19" y1="13" x2="45" y2="39" stroke={locked ? '#c4bed0' : '#e3a84f'} strokeWidth="2" />
          <line x1="45" y1="13" x2="19" y2="39" stroke={locked ? '#c4bed0' : '#e3a84f'} strokeWidth="2" />
          <circle cx="32" cy="26" r="4" fill={locked ? '#b0a8ba' : '#ff6f3d'} stroke="none" />
          <rect x="18" y="39" width="28" height="12" rx="4" fill={locked ? '#d8d4de' : '#e3a84f'} />
          <rect x="20" y="35" width="24" height="7" rx="3.5" fill={locked ? '#c9c4d1' : '#ff6f3d'} />
        </g>
      );

    case 'bath_duck_lamp':
      return (
        <g stroke={locked ? '#6b6375' : '#855814'} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="16" ry="4" fill="#000" opacity="0.14" stroke="none" />
          <ellipse cx="32" cy="50" rx="13" ry="4.5" fill={locked ? '#cfc9d6' : '#76d6cc'} />
          <circle cx="32" cy="30" r="17" fill={locked ? '#e3dfe8' : '#fff5c2'} opacity="0.55" stroke="none" />
          <ellipse cx="30" cy="39" rx="13" ry="9" fill={locked ? '#dfdbe4' : '#ffe04b'} />
          <circle cx="37" cy="25" r="8" fill={locked ? '#e6e2eb' : '#ffe55c'} />
          <ellipse cx="45" cy="26.5" rx="4.5" ry="2.2" fill={locked ? '#c9c4d1' : '#f58436'} />
          <circle cx="40" cy="23.5" r="1.4" fill="#2b241d" stroke="none" />
          <path d="M32 16 L35 12 L38 16 L41 13 L42 18 H31 Z" fill={locked ? '#d2cdd9' : '#f2c144'} />
        </g>
      );

    case 'bath_towel_warmer':
      return (
        <g stroke={locked ? '#6b6375' : '#7a5228'} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="18" ry="4" fill="#000" opacity="0.14" stroke="none" />
          <rect x="17" y="13" width="4" height="40" rx="2" fill={locked ? '#c9c4d1' : '#e6ba53'} />
          <rect x="43" y="13" width="4" height="40" rx="2" fill={locked ? '#c9c4d1' : '#e6ba53'} />
          <rect x="15" y="17" width="34" height="10" rx="4" fill={locked ? '#dfdbe4' : '#7ad8cf'} />
          <rect x="15" y="29" width="34" height="10" rx="4" fill={locked ? '#d5d0dc' : '#f7a992'} />
          <rect x="15" y="41" width="34" height="9" rx="4" fill={locked ? '#e5e1ea' : '#fff2cf'} />
          <path d="M24 10 Q27 6 24 4 M38 10 Q41 6 38 4" fill="none" stroke={locked ? '#bbb' : '#a8e9f0'} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'bath_bubble_fountain':
      return (
        <g stroke={locked ? '#6b6375' : '#2d6870'} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="20" ry="4.5" fill="#000" opacity="0.14" stroke="none" />
          <path d="M13 42 H51 Q50 53 32 53 Q14 53 13 42 Z" fill={locked ? '#d8d4de' : '#85ded6'} />
          <ellipse cx="32" cy="42" rx="19" ry="5" fill={locked ? '#e6e2eb' : '#d8fbff'} />
          <rect x="28" y="27" width="8" height="16" rx="3" fill={locked ? '#c9c4d1' : '#e6ba53'} />
          <ellipse cx="32" cy="24" rx="10" ry="6.5" fill={locked ? '#dfdbe4' : '#ffe04b'} />
          <circle cx="37" cy="17" r="5" fill={locked ? '#e6e2eb' : '#ffe55c'} />
          <ellipse cx="42" cy="18" rx="3" ry="1.6" fill={locked ? '#c9c4d1' : '#f58436'} stroke="none" />
          <circle cx="19" cy="18" r="4.5" fill={locked ? '#ece9f0' : '#d2f8ff'} />
          <circle cx="46" cy="26" r="4" fill={locked ? '#ece9f0' : '#d2f8ff'} />
          <circle cx="24" cy="10" r="3" fill={locked ? '#ece9f0' : '#e8fcff'} />
        </g>
      );

    case 'bath_royal_clawfoot_tub':
      return (
        <g stroke={locked ? '#6b6375' : '#574635'} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="23" ry="4.5" fill="#000" opacity="0.14" stroke="none" />
          <circle cx="16" cy="51" r="3.5" fill={locked ? '#c9c4d1' : '#e8bc52'} />
          <circle cx="48" cy="51" r="3.5" fill={locked ? '#c9c4d1' : '#e8bc52'} />
          <path d="M8 31 H56 V40 Q56 51 32 51 Q8 51 8 40 Z" fill={locked ? '#dfdbe4' : '#fbfaf6'} />
          <path d="M9 31 H55" stroke={locked ? '#bbb' : '#e8bc52'} strokeWidth="3" />
          <circle cx="18" cy="27" r="6" fill={locked ? '#e6e2eb' : '#ffffff'} stroke={locked ? '#b5b0bd' : '#a8e4ea'} strokeWidth="1.6" />
          <circle cx="28" cy="25" r="7" fill={locked ? '#e6e2eb' : '#ffffff'} stroke={locked ? '#b5b0bd' : '#a8e4ea'} strokeWidth="1.6" />
          <circle cx="40" cy="26" r="6.5" fill={locked ? '#e6e2eb' : '#ffffff'} stroke={locked ? '#b5b0bd' : '#a8e4ea'} strokeWidth="1.6" />
          <circle cx="49" cy="28" r="5" fill={locked ? '#e6e2eb' : '#ffffff'} stroke={locked ? '#b5b0bd' : '#a8e4ea'} strokeWidth="1.6" />
          <ellipse cx="33" cy="23" rx="6.5" ry="4.8" fill={locked ? '#dfdbe4' : '#ffe04b'} />
          <circle cx="36" cy="17" r="4" fill={locked ? '#e6e2eb' : '#ffe55c'} />
          <path d="M32 13 L34 9 L36 12 L38 9 L40 13 Z" fill={locked ? '#d2cdd9' : '#f2c144'} strokeWidth="1.4" />
          <path d="M51 31 V17 Q51 11 45 14" fill="none" stroke={locked ? '#c9c4d1' : '#e8bc52'} strokeWidth="3.2" strokeLinecap="round" />
        </g>
      );

    case 'obs_star_globe':
      return (
        <g stroke={locked ? '#6b6375' : '#3a4270'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="14" ry="3.8" fill="#000" opacity="0.14" stroke="none" />
          <path d="M22 52 H42 L38 45 H26 Z" fill={locked ? '#c9c4d1' : '#dfb255'} />
          <path d="M18 16 A19 19 0 0 1 18 42" fill="none" stroke={locked ? '#bbb' : '#e6ba53'} strokeWidth="3" />
          <circle cx="33" cy="29" r="15" fill={locked ? '#dfdbe4' : '#2d458a'} />
          <circle cx="28" cy="23" r="1.8" fill="#ffe478" stroke="none" />
          <circle cx="38" cy="21" r="1.6" fill="#ffe478" stroke="none" />
          <circle cx="35" cy="31" r="2.2" fill="#fff5b8" stroke="none" />
          <circle cx="26" cy="34" r="1.5" fill="#9be4ff" stroke="none" />
          <path d="M28 23 L38 21 L35 31 L26 34" fill="none" stroke="#ffd866" strokeWidth="1.1" opacity="0.7" />
        </g>
      );

    case 'obs_zodiac_rug':
      return (
        <g stroke={locked ? '#6b6375' : '#25336b'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="34" rx="25" ry="16" fill={locked ? '#dfdbe4' : '#283978'} />
          <ellipse cx="32" cy="34" rx="20" ry="12" fill="none" stroke={locked ? '#bbb' : '#f2c85b'} strokeWidth="2" strokeDasharray="4 3" />
          <path d="M32 25 L34.2 31 L40.5 31.2 L35.5 34.8 L37.3 41 L32 37.3 L26.7 41 L28.5 34.8 L23.5 31.2 L29.8 31 Z" fill={locked ? '#c9c4d1' : '#ffe066'} />
          <circle cx="17" cy="34" r="2.2" fill="#9be4ff" stroke="none" />
          <circle cx="47" cy="34" r="2.2" fill="#9be4ff" stroke="none" />
        </g>
      );

    case 'obs_shooting_star_lamp':
      return (
        <g stroke={locked ? '#6b6375' : '#4a4173'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="13" ry="3.5" fill="#000" opacity="0.14" stroke="none" />
          <ellipse cx="32" cy="53" rx="11" ry="3.6" fill={locked ? '#c9c4d1' : '#dfb255'} />
          <path d="M32 51 Q26 34 38 19" fill="none" stroke={locked ? '#c9c4d1' : '#e6ba53'} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M15 26 Q26 24 37 18" fill="none" stroke={locked ? '#ddd' : '#7ac8ff'} strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          <path d="M40 9 L42.5 15.5 L49.5 16 L44 20.3 L45.8 27 L40 23.2 L34.2 27 L36 20.3 L30.5 16 L37.5 15.5 Z" fill={locked ? '#dfdbe4' : '#ffe169'} />
        </g>
      );

    case 'obs_royal_orrery':
      return (
        <g stroke={locked ? '#6b6375' : '#5e4519'} strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="16" ry="4" fill="#000" opacity="0.14" stroke="none" />
          <path d="M22 52 H42 L37 42 H27 Z" fill={locked ? '#c9c4d1' : '#d9a438'} />
          <line x1="32" y1="28" x2="32" y2="43" stroke={locked ? '#c9c4d1' : '#d9a438'} strokeWidth="3.2" />
          <ellipse cx="32" cy="27" rx="22" ry="9" fill="none" stroke={locked ? '#bbb' : '#e8bc52'} strokeWidth="2" />
          <ellipse cx="32" cy="27" rx="13" ry="5" fill="none" stroke={locked ? '#bbb' : '#e8bc52'} strokeWidth="1.6" />
          <circle cx="32" cy="27" r="6.5" fill={locked ? '#dfdbe4' : '#ffcf4d'} />
          <circle cx="13" cy="29" r="4" fill={locked ? '#d2cdd9' : '#58b4e8'} />
          <circle cx="51" cy="24" r="4.5" fill={locked ? '#d2cdd9' : '#eb7b63'} />
          <circle cx="39" cy="18" r="3" fill={locked ? '#e6e2eb' : '#b78ef5'} />
        </g>
      );

    case 'attic_hat_stand':
      return (
        <g stroke={locked ? '#6b6375' : '#5c334a'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="13" ry="3.4" fill="#000" opacity="0.14" stroke="none" />
          <path d="M32 18 V53 M32 49 L21 54 M32 49 L43 54 M32 30 L18 24 M32 28 L46 22" stroke="#8a5430" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="32" cy="16" rx="11" ry="3.5" fill={locked ? '#dfdbe4' : '#d95b8c'} />
          <rect x="25" y="8" width="14" height="8" rx="2.5" fill={locked ? '#dfdbe4' : '#d95b8c'} />
          <path d="M39 10 Q46 5 45 14" fill="none" stroke="#ffd24c" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="16" cy="23" r="5" fill={locked ? '#d2cdd9' : '#63b8c9'} />
          <circle cx="48" cy="21" r="5" fill={locked ? '#d2cdd9' : '#f5c24c'} />
        </g>
      );

    case 'attic_steamer_trunk':
      return (
        <g stroke={locked ? '#6b6375' : '#4f284d'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="23" ry="4.5" fill="#000" opacity="0.14" stroke="none" />
          <rect x="10" y="23" width="44" height="28" rx="4" fill={locked ? '#dfdbe4' : '#7d3c7a'} />
          <path d="M10 25 Q32 13 54 25 Z" fill={locked ? '#d2cdd9' : '#944a91'} />
          <rect x="17" y="19" width="5" height="32" fill={locked ? '#c9c4d1' : '#e6ba53'} />
          <rect x="42" y="19" width="5" height="32" fill={locked ? '#c9c4d1' : '#e6ba53'} />
          <rect x="28" y="27" width="8" height="8" rx="2" fill={locked ? '#e6e2eb' : '#ffd866'} />
          <line x1="10" y1="29" x2="54" y2="29" stroke="#e6ba53" strokeWidth="2.2" />
        </g>
      );

    case 'attic_funhouse_mirror':
      return (
        <g stroke={locked ? '#6b6375' : '#6b4b16'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="15" ry="3.6" fill="#000" opacity="0.14" stroke="none" />
          <path d="M20 53 Q15 40 20 29 Q25 18 19 10 Q32 6 45 10 Q39 18 44 29 Q49 40 44 53 Z" fill={locked ? '#c9c4d1' : '#e8bc52'} />
          <path d="M24 49 Q20 39 24 29 Q28 20 23 14 Q32 11 41 14 Q36 20 40 29 Q44 39 40 49 Z" fill={locked ? '#e6e2eb' : '#a8e6f5'} />
          <path d="M27 21 Q33 28 29 38 M35 19 Q38 25 36 33" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        </g>
      );

    case 'attic_velvet_vanity':
      return (
        <g stroke={locked ? '#6b6375' : '#663451'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="22" ry="4" fill="#000" opacity="0.14" stroke="none" />
          <ellipse cx="32" cy="21" rx="13" ry="12" fill={locked ? '#e6e2eb' : '#bcebf7'} stroke={locked ? '#c9c4d1' : '#e8bc52'} strokeWidth="3.5" />
          <circle cx="22" cy="14" r="2.2" fill="#fff6b8" stroke="none" />
          <circle cx="32" cy="9" r="2.2" fill="#fff6b8" stroke="none" />
          <circle cx="42" cy="14" r="2.2" fill="#fff6b8" stroke="none" />
          <rect x="11" y="33" width="42" height="10" rx="3" fill={locked ? '#dfdbe4' : '#f5a6c6'} />
          <rect x="13" y="43" width="4.5" height="10" rx="1.5" fill={locked ? '#c9c4d1' : '#e8bc52'} />
          <rect x="46.5" y="43" width="4.5" height="10" rx="1.5" fill={locked ? '#c9c4d1' : '#e8bc52'} />
          <circle cx="23" cy="38" r="1.6" fill="#fff2b2" stroke="none" />
          <circle cx="41" cy="38" r="1.6" fill="#fff2b2" stroke="none" />
        </g>
      );

    case 'toy_rocking_bunny':
      return (
        <g stroke={locked ? '#6b6375' : '#6b3e1f'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M10 47 Q32 58 54 47" fill="none" stroke={locked ? '#c9c4d1' : '#d65249'} strokeWidth="4.2" strokeLinecap="round" />
          <line x1="22" y1="38" x2="20" y2="49" stroke="#8f552b" strokeWidth="3.2" />
          <line x1="42" y1="38" x2="44" y2="49" stroke="#8f552b" strokeWidth="3.2" />
          <ellipse cx="32" cy="35" rx="15" ry="9" fill={locked ? '#dfdbe4' : '#d9965b'} />
          <circle cx="43" cy="24" r="7.5" fill={locked ? '#e6e2eb' : '#e3a56d'} />
          <ellipse cx="40" cy="12" rx="2.6" ry="7.5" fill={locked ? '#e6e2eb' : '#e3a56d'} transform="rotate(-14 40 12)" />
          <ellipse cx="46" cy="12" rx="2.6" ry="7.5" fill={locked ? '#e6e2eb' : '#e3a56d'} transform="rotate(10 46 12)" />
          <circle cx="16" cy="33" r="4" fill="#fff6e6" />
          <rect x="25" y="25" width="12" height="6" rx="2" fill={locked ? '#c9c4d1' : '#e05a4f'} />
          <circle cx="46" cy="23" r="1.3" fill="#2b211a" stroke="none" />
        </g>
      );

    case 'toy_clockwork_shelf':
      return (
        <g stroke={locked ? '#6b6375' : '#2f4e6b'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="22" ry="4" fill="#000" opacity="0.14" stroke="none" />
          <rect x="12" y="12" width="40" height="40" rx="4" fill={locked ? '#dfdbe4' : '#5ba6db'} />
          <rect x="16" y="16" width="32" height="32" rx="2" fill={locked ? '#ece9f0' : '#fff7e6'} />
          <line x1="16" y1="32" x2="48" y2="32" stroke="#4f90c2" strokeWidth="2.8" />
          <rect x="20" y="22" width="8" height="9" rx="1.5" fill="#e85d52" />
          <circle cx="38" cy="26" r="5" fill="#f5c64c" />
          <polygon points="20,46 26,35 32,46" fill="#5cb870" />
          <rect x="35" y="38" width="9" height="8" rx="1.5" fill="#9c72d9" />
        </g>
      );

    case 'toy_jack_in_box':
      return (
        <g stroke={locked ? '#6b6375' : '#6b2824'} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="18" ry="3.8" fill="#000" opacity="0.14" stroke="none" />
          <rect x="16" y="32" width="32" height="22" rx="3" fill={locked ? '#dfdbe4' : '#e3554b'} />
          <path d="M26 32 L32 42 L38 32 M16 42 H48" stroke="#ffd24c" strokeWidth="2.2" fill="none" />
          <path d="M48 43 H55 V38" fill="none" stroke="#e6ba53" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 32 C27 28 37 25 32 21" fill="none" stroke="#9ea8b8" strokeWidth="2.8" />
          <circle cx="32" cy="17" r="7" fill={locked ? '#ece9f0' : '#fff7eb'} />
          <ellipse cx="28" cy="8" rx="2.3" ry="6" fill={locked ? '#ece9f0' : '#fff7eb'} transform="rotate(-14 28 8)" />
          <ellipse cx="36" cy="8" rx="2.3" ry="6" fill={locked ? '#ece9f0' : '#fff7eb'} transform="rotate(14 36 8)" />
          <circle cx="29.5" cy="16.5" r="1.2" fill="#2b211a" stroke="none" />
          <circle cx="34.5" cy="16.5" r="1.2" fill="#2b211a" stroke="none" />
        </g>
      );

    case 'toy_train_table':
      return (
        <g stroke={locked ? '#6b6375' : '#4a3a26'} strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="24" ry="4.5" fill="#000" opacity="0.14" stroke="none" />
          <rect x="12" y="38" width="4.5" height="14" rx="1.5" fill="#8f5a30" />
          <rect x="47.5" y="38" width="4.5" height="14" rx="1.5" fill="#8f5a30" />
          <ellipse cx="32" cy="35" rx="24" ry="11" fill={locked ? '#dfdbe4' : '#6bc27d'} />
          <ellipse cx="32" cy="35" rx="18" ry="7.5" fill="none" stroke="#8f5a30" strokeWidth="3.2" strokeDasharray="4 2" />
          {/* Tiny red locomotive & blue caboose */}
          <rect x="20" y="22" width="12" height="8" rx="2" fill={locked ? '#c9c4d1' : '#e04f46'} />
          <rect x="28" y="18" width="5" height="5" rx="1" fill="#f5c64c" />
          <rect x="21" y="17" width="3.5" height="5" rx="1" fill="#3a3d42" />
          <circle cx="22" cy="13" r="2.6" fill="#ffffff" stroke="none" />
          <rect x="35" y="24" width="10" height="7" rx="1.5" fill={locked ? '#d2cdd9' : '#4b9ae0'} />
        </g>
      );

    default:
      return (
        <DecorCatalogThumbCatalog100
          itemId={itemId}
          strokeDash={strokeDash}
          locked={locked}
        />
      );
  }
};
