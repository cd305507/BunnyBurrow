import React from 'react';
import { resolveCatalogItem } from '../game/decorCatalog';

interface Props {
  itemId: string;
  strokeDash?: string;
  locked?: boolean;
}

/**
 * Crisp storybook inline SVG thumbnails for all 100 new catalog items (Items 41–140).
 * Every item renders a distinct, immediately readable miniature matching its 3D silhouette.
 */
export const DecorCatalogThumbCatalog100: React.FC<Props> = ({
  itemId,
  strokeDash,
  locked = false,
}) => {
  const item = resolveCatalogItem(itemId);
  const c1 = locked ? '#d3d0cc' : (item?.accentHex ?? '#8fb88f');
  const c2 = locked ? '#e8e5e0' : (item?.secondaryHex ?? '#f5dfb8');
  const ink = locked ? '#6e6a65' : '#4a3a2a';

  switch (itemId) {
    // ------------------------------------------------------------------------
    // SEATING
    // ------------------------------------------------------------------------
    case 'rocking_chair':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M12 52 Q32 58 52 52" fill="none" strokeWidth="3" strokeLinecap="round" />
          <line x1="20" y1="38" x2="20" y2="52" />
          <line x1="44" y1="38" x2="44" y2="52" />
          <rect x="18" y="14" width="28" height="22" rx="5" fill={c1} />
          <line x1="25" y1="16" x2="25" y2="34" strokeWidth="1.4" />
          <line x1="32" y1="16" x2="32" y2="34" strokeWidth="1.4" />
          <line x1="39" y1="16" x2="39" y2="34" strokeWidth="1.4" />
          <rect x="15" y="34" width="34" height="8" rx="4" fill={c2} />
        </g>
      );
    case 'window_bench':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="34" width="44" height="18" rx="4" fill={c1} />
          <rect x="10" y="25" width="44" height="10" rx="5" fill={c2} />
          <circle cx="15" cy="24" r="5.5" fill="#fff5e2" />
          <circle cx="49" cy="24" r="5.5" fill="#fff5e2" />
          <ellipse cx="32" cy="23" rx="8" ry="5" fill="#e89b79" />
        </g>
      );
    case 'toadstool_ottoman':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="23" y="34" width="18" height="18" rx="5" fill={c2} />
          <path d="M10 36 Q10 14 32 14 Q54 14 54 36 Z" fill={c1} />
          <circle cx="23" cy="25" r="3.5" fill={c2} stroke="none" />
          <circle cx="38" cy="22" r="3" fill={c2} stroke="none" />
          <circle cx="44" cy="30" r="2.8" fill={c2} stroke="none" />
          <circle cx="30" cy="31" r="2.5" fill={c2} stroke="none" />
        </g>
      );
    case 'lodge_chaise':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="23" ry="4" fill="#000" opacity="0.12" stroke="none" />
          <path d="M14 45 L12 53 M50 45 L52 53 M32 45 V52" stroke="#6b4222" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M9 44 V23 Q9 14 18 14 Q26 14 29 24 L37 31 H53 Q56 31 56 37 V44 Z" fill={c1} />
          <path d="M12 37 H54 V44 H12 Z" fill={c2} opacity="0.35" stroke="none" />
          <rect x="11" y="42" width="44" height="4.5" rx="2" fill="#8b552a" />
          <ellipse cx="16" cy="27" rx="5" ry="6.5" fill="#f7e7c8" transform="rotate(-14 16 27)" />
          <path d="M35 32 Q43 29 51 33 L49 41 H34 Z" fill="#c94a42" />
          <path d="M37 36 H49" stroke="#f5d278" strokeWidth="1.8" />
        </g>
      );
    case 'peacock_chair':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="26" r="18" fill={c1} />
          <circle cx="32" cy="26" r="12" fill="none" stroke={ink} strokeWidth="1.2" opacity="0.5" />
          <path d="M20 40 L17 54 H47 L44 40 Z" fill={c1} />
          <ellipse cx="32" cy="38" rx="14" ry="6" fill={c2} />
        </g>
      );
    case 'bistro_stool':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="26" x2="32" y2="52" stroke={c2} strokeWidth="3.5" />
          <ellipse cx="32" cy="52" rx="12" ry="3.5" fill={c2} />
          <ellipse cx="32" cy="40" rx="10" ry="3" fill="none" stroke={c2} strokeWidth="2.2" />
          <rect x="17" y="18" width="30" height="10" rx="5" fill={c1} />
        </g>
      );
    case 'pumpkin_pouf':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M32 12 C34 16 34 20 32 22" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="21" cy="37" rx="11" ry="15" fill={c1} />
          <ellipse cx="43" cy="37" rx="11" ry="15" fill={c1} />
          <ellipse cx="32" cy="38" rx="12" ry="16" fill={c1} />
        </g>
      );
    case 'spring_carrot_chair':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="15" ry="3.5" fill="#708090" />
          <path d="M24 51 L40 46 L24 41 L40 36 L24 31" fill="none" stroke="#b0bcc7" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="32" cy="24" rx="16" ry="9" fill={c1} />
          <path d="M28 15 L24 8 M32 14 L32 7 M36 15 L40 8" stroke={c2} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'royal_litter_sofa':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M32 8 C52 8 54 48 32 54" fill="none" stroke={c1} strokeWidth="3.5" />
          <ellipse cx="32" cy="54" rx="14" ry="3" fill={c1} />
          <circle cx="32" cy="31" r="15" fill="none" stroke={c1} strokeWidth="3" />
          <ellipse cx="32" cy="36" rx="12" ry="7" fill={c2} />
          <circle cx="25" cy="34" r="5" fill={c2} stroke="none" />
          <circle cx="39" cy="34" r="5" fill={c2} stroke="none" />
        </g>
      );
    case 'giant_teacup_chair':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="51" rx="22" ry="5" fill="#faf6ef" />
          <path d="M14 23 H48 L44 47 Q32 51 20 47 Z" fill={c1} />
          <path d="M47 28 C57 28 57 42 45 42" fill="none" stroke={c2} strokeWidth="3.5" />
          <ellipse cx="31" cy="23" rx="17" ry="4.5" fill={c2} />
        </g>
      );

    // ------------------------------------------------------------------------
    // BEDS
    // ------------------------------------------------------------------------
    case 'bunk_bed':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="12" y1="10" x2="12" y2="54" strokeWidth="3.5" />
          <line x1="52" y1="10" x2="52" y2="54" strokeWidth="3.5" />
          <rect x="12" y="18" width="40" height="8" rx="2" fill={c1} />
          <rect x="16" y="14" width="32" height="5" rx="2" fill="#d96b59" />
          <rect x="12" y="40" width="40" height="8" rx="2" fill={c1} />
          <rect x="16" y="36" width="32" height="5" rx="2" fill={c2} />
          <line x1="44" y1="18" x2="44" y2="52" strokeWidth="2" />
          <line x1="44" y1="28" x2="52" y2="28" strokeWidth="1.5" />
          <line x1="44" y1="36" x2="52" y2="36" strokeWidth="1.5" />
        </g>
      );
    case 'daybed_trundle':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M10 38 V22 Q16 14 22 22 Q28 14 34 22 Q40 14 46 22 Q50 16 54 22 V38 Z" fill={c1} />
          <rect x="10" y="34" width="44" height="16" rx="4" fill={c2} />
          <circle cx="22" cy="31" r="5" fill="#a8d5ba" />
          <circle cx="32" cy="30" r="5" fill="#f7d88b" />
          <circle cx="42" cy="31" r="5" fill="#c9b8e8" />
        </g>
      );
    case 'chalet_sleigh_bed':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="24" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <path d="M8 22 C8 14 14 13 17 20 L18 35 H47 L49 27 C51 22 56 23 56 30 V48 H8 Z" fill={c1} />
          <path d="M11 16 L8 9 M11 16 L15 10" stroke="#e6d2b5" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="16" y="33" width="32" height="12" rx="3" fill="#fff6e6" />
          <rect x="26" y="34" width="22" height="11" rx="2.5" fill={c2} />
          <path d="M26 39 H48 M34 34 V45 M42 34 V45" stroke="#f4d482" strokeWidth="1.4" opacity="0.7" />
          <ellipse cx="22" cy="31" rx="6.5" ry="4" fill="#fffaf0" />
        </g>
      );
    case 'treehouse_hammock':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M8 22 L18 50 H46 L56 22" fill="none" stroke={c1} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M10 26 Q32 46 54 26 Q32 34 10 26 Z" fill={c2} />
          <ellipse cx="22" cy="31" rx="6" ry="3.5" fill="#ffe484" />
        </g>
      );
    case 'lilypad_waterbed':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="39" rx="23" ry="12" fill={c1} />
          <polygon points="32,39 54,43 49,49" fill="#fffef9" stroke="none" />
          <circle cx="25" cy="31" r="7" fill={c2} />
          <circle cx="25" cy="31" r="3" fill="#ffe066" stroke="none" />
        </g>
      );
    case 'loaf_bread_bed':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M10 46 V30 Q10 18 32 18 Q54 18 54 30 V46 Z" fill={c1} />
          <rect x="20" y="22" width="24" height="14" rx="3" fill={c2} transform="rotate(-6 32 29)" />
          <line x1="18" y1="22" x2="18" y2="44" opacity="0.35" />
          <line x1="46" y1="22" x2="46" y2="44" opacity="0.35" />
        </g>
      );
    case 'floral_gazebo_bed':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M12 50 V22 Q32 8 52 22 V50" fill="none" stroke={c1} strokeWidth="3.5" />
          <rect x="14" y="34" width="36" height="16" rx="4" fill={c2} />
          <circle cx="22" cy="17" r="4" fill={c2} />
          <circle cx="32" cy="14" r="4.5" fill="#ffb8cf" />
          <circle cx="42" cy="17" r="4" fill={c2} />
        </g>
      );
    case 'pirate_boat_bed':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M8 32 H56 L48 48 H16 Z" fill={c1} />
          <rect x="16" y="27" width="32" height="7" rx="3" fill={c2} />
          <ellipse cx="22" cy="26" rx="6" ry="3.5" fill="#ffe49e" />
        </g>
      );
    case 'nest_egg_bed':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="40" rx="23" ry="12" fill={c1} />
          <ellipse cx="25" cy="34" rx="7" ry="5" fill={c2} />
          <ellipse cx="39" cy="34" rx="7" ry="5" fill="#ffe39e" />
          <ellipse cx="32" cy="38" rx="7" ry="5" fill="#f5b8c8" />
        </g>
      );
    case 'moon_cradle_bed':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M22 10 A20 20 0 1 0 50 38 A14 14 0 1 1 22 10 Z" fill={c1} />
          <ellipse cx="34" cy="42" rx="16" ry="8" fill={c2} />
          <circle cx="44" cy="18" r="3.5" fill="#ffe882" stroke="none" />
        </g>
      );

    // ------------------------------------------------------------------------
    // TABLES
    // ------------------------------------------------------------------------
    case 'butcher_block':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="14" y="26" width="36" height="24" rx="2" fill={c2} />
          <rect x="10" y="18" width="44" height="10" rx="3" fill={c1} />
          <line x1="22" y1="19" x2="22" y2="27" opacity="0.4" />
          <line x1="32" y1="19" x2="32" y2="27" opacity="0.4" />
          <line x1="42" y1="19" x2="42" y2="27" opacity="0.4" />
        </g>
      );
    case 'writing_desk':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="12" y="14" width="40" height="12" rx="2" fill={c1} />
          <rect x="10" y="26" width="44" height="6" rx="2" fill={c2} />
          <rect x="12" y="32" width="12" height="20" rx="2" fill={c1} />
          <rect x="40" y="32" width="12" height="20" rx="2" fill={c1} />
        </g>
      );
    case 'cellar_barrel_table':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="38" rx="14" ry="15" fill={c1} />
          <line x1="19" y1="33" x2="45" y2="33" stroke={c2} strokeWidth="3" />
          <line x1="19" y1="43" x2="45" y2="43" stroke={c2} strokeWidth="3" />
          <ellipse cx="32" cy="21" rx="22" ry="6" fill="#b57b47" />
        </g>
      );
    case 'potting_bench':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="12" y="14" width="40" height="5" rx="2" fill={c1} />
          <circle cx="24" cy="11" r="4" fill={c2} />
          <circle cx="40" cy="11" r="4" fill={c2} />
          <rect x="10" y="30" width="44" height="6" rx="2" fill={c1} />
          <line x1="14" y1="14" x2="14" y2="52" strokeWidth="3" />
          <line x1="50" y1="14" x2="50" y2="52" strokeWidth="3" />
          <line x1="14" y1="44" x2="50" y2="44" strokeWidth="2.5" />
        </g>
      );
    case 'bakery_counter':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="24" width="44" height="26" rx="3" fill={c1} />
          <rect x="8" y="20" width="48" height="6" rx="2" fill="#ffffff" />
          <rect x="14" y="29" width="36" height="16" rx="2" fill="none" stroke={c2} strokeWidth="2.2" />
        </g>
      );
    case 'koi_coffee_table':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="16" y1="36" x2="16" y2="50" strokeWidth="3" />
          <line x1="48" y1="36" x2="48" y2="50" strokeWidth="3" />
          <ellipse cx="32" cy="30" rx="23" ry="11" fill={c1} />
          <ellipse cx="26" cy="29" rx="6" ry="2.6" fill={c2} stroke="none" />
          <ellipse cx="39" cy="32" rx="5" ry="2.2" fill="#fff5e4" stroke="none" />
        </g>
      );
    case 'craft_drafting_table':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="16" y1="52" x2="22" y2="28" strokeWidth="3" />
          <line x1="48" y1="52" x2="42" y2="28" strokeWidth="3" />
          <rect x="10" y="20" width="44" height="10" rx="2" fill={c1} />
          <line x1="10" y1="30" x2="54" y2="30" stroke={c2} strokeWidth="3" />
          <rect x="44" y="13" width="6" height="7" rx="1.5" fill="#e85d75" />
        </g>
      );
    case 'checkered_bistro':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="26" x2="32" y2="52" strokeWidth="3" />
          <ellipse cx="32" cy="52" rx="12" ry="3" fill="#3b424a" />
          <ellipse cx="32" cy="24" rx="21" ry="8" fill={c2} />
          <rect x="20" y="20" width="8" height="7" fill={c1} stroke="none" />
          <rect x="36" y="20" width="8" height="7" fill={c1} stroke="none" />
        </g>
      );
    case 'waffle_breakfast_table':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="16" y1="34" x2="16" y2="52" strokeWidth="3" />
          <line x1="48" y1="34" x2="48" y2="52" strokeWidth="3" />
          <rect x="10" y="20" width="44" height="14" rx="4" fill={c1} />
          <path d="M21 20 V34 M32 20 V34 M43 20 V34 M10 27 H54" stroke="#b57220" strokeWidth="1.5" />
          <circle cx="32" cy="18" r="5" fill={c2} />
        </g>
      );
    case 'floating_magic_table':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="32,34 24,54 40,54" fill={c1} />
          <ellipse cx="32" cy="24" rx="22" ry="7" fill="#5c3e6b" stroke={c2} strokeWidth="2.5" />
        </g>
      );

    // ------------------------------------------------------------------------
    // LIGHTS
    // ------------------------------------------------------------------------
    case 'stained_glass_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="52" rx="12" ry="3.5" fill="#735838" />
          <line x1="32" y1="32" x2="32" y2="51" stroke="#735838" strokeWidth="3.5" />
          <path d="M14 34 Q14 14 32 14 Q50 14 50 34 Z" fill={c1} />
          <rect x="14" y="30" width="36" height="5" rx="2" fill={c2} />
        </g>
      );
    case 'driftwood_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M32 52 C26 42 38 34 32 24" fill="none" stroke={c1} strokeWidth="4.5" strokeLinecap="round" />
          <polygon points="20,10 44,10 48,26 16,26" fill={c2} />
        </g>
      );
    case 'snowglobe_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          {/* Turned walnut base with brass nameplate */}
          <path d="M18 52 L22 43 H42 L46 52 Q32 55 18 52 Z" fill={c2} />
          <rect x="26" y="46" width="12" height="4" rx="1.5" fill="#f0c869" strokeWidth="1.2" />
          {/* Glass globe */}
          <circle cx="32" cy="27" r="17" fill="#d9f3ff" />
          <path d="M18 35 Q32 31 46 35 A17 17 0 0 1 18 35 Z" fill="#ffffff" stroke="none" />
          {/* Tiny alpine cabin + pine tree inside */}
          <polygon points="22,35 25,25 28,35" fill="#4f8f59" strokeWidth="1.3" />
          <rect x="29" y="28" width="10" height="7" fill="#8b552c" strokeWidth="1.4" />
          <polygon points="27,29 34,21 41,29" fill="#ffffff" strokeWidth="1.4" />
          <rect x="33" y="30" width="3" height="3" fill="#ffe066" stroke="none" />
          {/* Swirling snowflakes + glass highlight */}
          <circle cx="24" cy="19" r="1.4" fill="#ffffff" stroke="none" />
          <circle cx="38" cy="17" r="1.6" fill="#ffffff" stroke="none" />
          <circle cx="42" cy="24" r="1.3" fill="#ffffff" stroke="none" />
          <circle cx="29" cy="16" r="1.2" fill="#ffffff" stroke="none" />
          <path d="M20 22 A13 13 0 0 1 28 14" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
          <circle cx="32" cy="27" r="17" fill="none" stroke={ink} strokeWidth="2" />
        </g>
      );
    case 'watering_can_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="20" y1="54" x2="20" y2="12" strokeWidth="2.5" />
          <rect x="22" y="14" width="16" height="12" rx="3" fill={c1} transform="rotate(20 30 20)" />
          <circle cx="44" cy="30" r="2.5" fill={c2} stroke="none" />
          <circle cx="48" cy="38" r="2.5" fill={c2} stroke="none" />
          <circle cx="42" cy="44" r="2.5" fill={c2} stroke="none" />
          <circle cx="47" cy="49" r="2.5" fill={c2} stroke="none" />
        </g>
      );
    case 'mossy_lantern_post':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          {/* Cobblestone & moss mound base */}
          <ellipse cx="22" cy="53" rx="11" ry="3.5" fill="#5ca35d" />
          {/* Wrought-iron curved lamppost with scroll bracket */}
          <path d="M22 52 V15 Q22 9 33 9 Q42 9 42 17" fill="none" stroke={c1} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M22 20 Q28 20 30 14" fill="none" stroke={c1} strokeWidth="1.8" />
          {/* Hanging glass lantern with warm glowing core */}
          <polygon points="36,20 48,20 42,15" fill={c1} />
          <polygon points="36,20 48,20 46,35 38,35" fill={c2} />
          <ellipse cx="42" cy="28" rx="3.2" ry="4.5" fill="#fff6bd" stroke="none" />
          <line x1="42" y1="20" x2="42" y2="35" stroke={c1} strokeWidth="1.4" />
          <line x1="38" y1="35" x2="46" y2="35" stroke={c1} strokeWidth="2.2" />
          {/* Climbing moss & tiny blossoms */}
          <circle cx="22" cy="38" r="3.6" fill="#5ca35d" strokeWidth="1.3" />
          <circle cx="25" cy="42" r="2.6" fill="#7ac278" strokeWidth="1.2" />
          <circle cx="19" cy="34" r="2.2" fill="#7ac278" strokeWidth="1.2" />
          <circle cx="22" cy="37" r="1.2" fill="#ffe066" stroke="none" />
        </g>
      );
    case 'bakery_neon_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="16" y="46" width="32" height="6" rx="2" fill={c2} />
          <circle cx="32" cy="29" r="14" fill="none" stroke={c1} strokeWidth="4.5" />
          <line x1="24" y1="20" x2="40" y2="38" stroke={c1} strokeWidth="3.5" />
          <line x1="40" y1="20" x2="24" y2="38" stroke={c1} strokeWidth="3.5" />
        </g>
      );
    case 'salt_crystal_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="50" rx="13" ry="4" fill={c2} />
          <polygon points="32,12 18,48 46,48" fill={c1} />
          <polygon points="40,22 30,48 50,48" fill="#ffb5a7" />
        </g>
      );
    case 'lava_bubble_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="22,52 42,52 38,40 26,40" fill="#9aa4b0" />
          <polygon points="26,40 38,40 35,16 29,16" fill={c2} />
          <circle cx="32" cy="32" r="4.5" fill={c1} stroke="none" />
          <circle cx="31" cy="23" r="3" fill="#ffb347" stroke="none" />
          <polygon points="29,16 35,16 32,9" fill="#9aa4b0" />
        </g>
      );
    case 'paper_star_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="24" y1="44" x2="18" y2="54" stroke={c2} strokeWidth="3" />
          <line x1="40" y1="44" x2="46" y2="54" stroke={c2} strokeWidth="3" />
          <ellipse cx="32" cy="28" rx="14" ry="18" fill={c1} />
          <line x1="20" y1="22" x2="44" y2="22" opacity="0.35" />
          <line x1="19" y1="30" x2="45" y2="30" opacity="0.35" />
          <line x1="21" y1="38" x2="43" y2="38" opacity="0.35" />
        </g>
      );
    case 'mini_lighthouse_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="20,52 44,52 38,22 26,22" fill="#fff" />
          <rect x="22" y="42" width="20" height="6" fill={c1} stroke="none" />
          <rect x="25" y="28" width="14" height="6" fill={c1} stroke="none" />
          <rect x="26" y="14" width="12" height="8" fill={c2} />
          <polygon points="24,14 32,7 40,14" fill={c1} />
        </g>
      );

    // ------------------------------------------------------------------------
    // PLANTS
    // ------------------------------------------------------------------------
    case 'fiddle_leaf_tree':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="22,38 42,38 39,54 25,54" fill={c2} />
          <line x1="32" y1="22" x2="32" y2="38" stroke="#7a502f" strokeWidth="3.5" />
          <ellipse cx="22" cy="24" rx="9" ry="6" fill={c1} transform="rotate(-20 22 24)" />
          <ellipse cx="42" cy="24" rx="9" ry="6" fill={c1} transform="rotate(20 42 24)" />
          <ellipse cx="32" cy="15" rx="9" ry="7" fill={c1} />
        </g>
      );
    case 'bonsai_cherry':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="16" y="44" width="32" height="9" rx="3" fill={c2} />
          <path d="M32 44 C26 36 38 30 32 24" fill="none" stroke="#5e3c26" strokeWidth="4" />
          <circle cx="22" cy="26" r="8" fill={c1} />
          <circle cx="40" cy="24" r="9" fill={c1} />
          <circle cx="31" cy="18" r="8" fill={c1} />
        </g>
      );
    case 'glass_terrarium':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="16" y="46" width="32" height="6" rx="2" fill={c2} />
          <path d="M18 46 V28 Q18 12 32 12 Q46 12 46 28 V46 Z" fill="#e8f7f2" stroke={c2} strokeWidth="2.5" />
          <circle cx="30" cy="36" r="8" fill={c1} stroke="none" />
          <circle cx="38" cy="39" r="5" fill="#8ef5a8" stroke="none" />
        </g>
      );
    case 'citrus_lemon_tree':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="22,40 42,40 39,54 25,54" fill={c2} />
          <line x1="32" y1="28" x2="32" y2="40" stroke="#784e2c" strokeWidth="3.5" />
          <circle cx="32" cy="22" r="14" fill="#458c4d" />
          <circle cx="26" cy="20" r="3.5" fill={c1} stroke="none" />
          <circle cx="38" cy="24" r="3.5" fill={c1} stroke="none" />
          <circle cx="32" cy="14" r="3" fill={c1} stroke="none" />
        </g>
      );
    case 'alpine_spruce_tub':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="22" y="42" width="20" height="12" rx="2" fill="#7d4d2a" />
          <polygon points="14,42 32,24 50,42" fill={c1} />
          <polygon points="18,30 32,12 46,30" fill={c1} />
          <polygon points="25,20 32,12 39,20" fill={c2} stroke="none" />
        </g>
      );
    case 'lotus_bowl_pond':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M12 32 H52 L46 50 H18 Z" fill={c1} />
          <ellipse cx="32" cy="32" rx="20" ry="5" fill="#7cd4e6" />
          <circle cx="32" cy="27" r="7" fill={c2} />
          <circle cx="32" cy="27" r="3" fill="#ffe066" stroke="none" />
        </g>
      );
    case 'hanging_herb_rack':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="16" y1="12" x2="16" y2="54" stroke={c2} strokeWidth="3" />
          <line x1="48" y1="12" x2="48" y2="54" stroke={c2} strokeWidth="3" />
          {[22, 34, 46].map((y) => (
            <g key={y}>
              <rect x="16" y={y} width="32" height="5" fill={c2} />
              <circle cx="24" cy={y - 3} r="4.5" fill={c1} stroke="none" />
              <circle cx="32" cy={y - 4} r="5" fill={c1} stroke="none" />
              <circle cx="40" cy={y - 3} r="4.5" fill={c1} stroke="none" />
            </g>
          ))}
        </g>
      );
    case 'cactus_band':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="13" y="28" width="9" height="18" rx="4.5" fill={c1} />
          <rect x="27" y="20" width="10" height="26" rx="5" fill={c1} />
          <rect x="42" y="30" width="9" height="16" rx="4.5" fill={c1} />
          <ellipse cx="32" cy="20" rx="10" ry="3" fill={c2} />
          <polygon points="28,19 32,12 36,19" fill={c2} />
          <rect x="12" y="45" width="40" height="8" rx="2" fill="#c97249" />
        </g>
      );
    case 'singing_sunflower':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="22,42 42,42 39,54 25,54" fill="#c97249" />
          <line x1="32" y1="30" x2="32" y2="42" stroke={c2} strokeWidth="3.5" />
          <circle cx="32" cy="22" r="13" fill={c1} />
          <circle cx="32" cy="22" r="7.5" fill="#5c361a" />
          <rect x="25" y="19" width="6" height="4" rx="1" fill="#1a1e24" />
          <rect x="33" y="19" width="6" height="4" rx="1" fill="#1a1e24" />
        </g>
      );
    case 'crystal_moon_tree':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="22" y="44" width="20" height="9" rx="3" fill="#3b446e" />
          <path d="M32 44 V26 M32 32 L20 24 M32 30 L44 22" stroke="#c9d4e3" strokeWidth="3.5" />
          <polygon points="20,12 14,26 26,26" fill={c1} />
          <polygon points="32,8 26,24 38,24" fill={c2} />
          <polygon points="44,12 38,26 50,26" fill={c1} />
        </g>
      );

    // ------------------------------------------------------------------------
    // WALL
    // ------------------------------------------------------------------------
    case 'oval_gold_mirror':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="35" rx="16" ry="20" fill={c2} stroke={c1} strokeWidth="4.5" />
          <circle cx="27" cy="13" r="4" fill={c1} />
          <circle cx="37" cy="13" r="4" fill={c1} />
        </g>
      );
    case 'ski_wall_rack':
      return (
        <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          {/* Carved alpine pine mounting board with wood grain & brass pegs */}
          <rect x="10" y="25" width="44" height="15" rx="4" fill="#c78d52" />
          <path d="M13 30 H51 M15 35 H49" stroke="#9e6632" strokeWidth="1.3" opacity="0.55" />
          <circle cx="15" cy="32.5" r="2" fill="#e6ba53" />
          <circle cx="49" cy="32.5" r="2" fill="#e6ba53" />
          {/* Left-leaning vintage carved wooden ski with upturned curved tip & stripe */}
          <g transform="rotate(-32 32 32)">
            <path d="M28.5 55 V14 Q28.5 7 32 7 Q35.5 7 35.5 14 V55 Z" fill="#b84437" />
            <rect x="29" y="14" width="6" height="4" fill="#f7e4b4" stroke="none" />
            <rect x="29" y="45" width="6" height="3.5" fill="#f7e4b4" stroke="none" />
            <rect x="28" y="29" width="8" height="8" rx="1.5" fill="#40332b" />
          </g>
          {/* Right-leaning vintage carved wooden ski with upturned curved tip & stripe */}
          <g transform="rotate(32 32 32)">
            <path d="M28.5 55 V14 Q28.5 7 32 7 Q35.5 7 35.5 14 V55 Z" fill="#d96743" />
            <rect x="29" y="14" width="6" height="4" fill="#fff0c9" stroke="none" />
            <rect x="29" y="45" width="6" height="3.5" fill="#fff0c9" stroke="none" />
            <rect x="28" y="29" width="8" height="8" rx="1.5" fill="#40332b" />
          </g>
          {/* Cozy knit mittens hanging neatly below the board */}
          <path d="M24 41 C20 41 19 49 23 51 C27 51 28 45 27 41 Z" fill="#4f9468" />
          <rect x="21" y="39" width="6.5" height="3.2" rx="1.2" fill="#fff2d6" />
          <path d="M40 41 C44 41 45 49 41 51 C37 51 36 45 37 41 Z" fill="#4f9468" />
          <rect x="36.5" y="39" width="6.5" height="3.2" rx="1.2" fill="#fff2d6" />
        </g>
      );
    case 'spice_shelf':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="14" width="44" height="36" rx="4" fill={c1} />
          <line x1="10" y1="32" x2="54" y2="32" strokeWidth="2.5" />
          {[18, 28, 38, 46].map((x, idx) => (
            <g key={x}>
              <rect x={x - 3} y="20" width="6" height="10" rx="1.5" fill={idx % 2 === 0 ? c2 : '#f5c445'} />
              <rect x={x - 3} y="37" width="6" height="10" rx="1.5" fill={idx % 2 === 0 ? '#63a867' : '#a874c9'} />
            </g>
          ))}
        </g>
      );
    case 'botanical_frame':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          {[10, 26, 42].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="16" width="13" height="32" rx="2" fill={c2} />
              <circle cx={x + 6.5} cy="28" r="3.5" fill={idx === 0 ? c1 : idx === 1 ? '#f5c842' : '#e88ca8'} stroke="none" />
              <line x1={x + 6.5} y1="31" x2={x + 6.5} y2="42" stroke={c1} strokeWidth="1.6" />
            </g>
          ))}
        </g>
      );
    case 'shell_wreath':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="32" r="19" fill={c2} stroke={c1} strokeWidth="5" />
          <circle cx="32" cy="13" r="4" fill="#fff0df" />
          <circle cx="51" cy="32" r="4" fill="#fff0df" />
          <circle cx="32" cy="51" r="4" fill="#fff0df" />
          <circle cx="13" cy="32" r="4" fill="#fff0df" />
        </g>
      );
    case 'horseshoe_plaque':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="14" y="10" width="36" height="44" rx="5" fill={c2} />
          <path d="M22 22 V34 A10 10 0 0 0 42 34 V22" fill="none" stroke={c1} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'woodland_tapestry':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="12" y1="12" x2="52" y2="12" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="15" y="12" width="34" height="38" rx="2" fill={c1} />
          <circle cx="32" cy="23" r="5.5" fill={c2} stroke="none" />
          <polygon points="20,44 28,28 36,44" fill="#2e5e3d" stroke="none" />
          <polygon points="30,44 38,26 46,44" fill="#244f32" stroke="none" />
        </g>
      );
    case 'pegs_coat_rack':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="18" width="44" height="8" rx="3" fill={c1} />
          <ellipse cx="20" cy="30" rx="9" ry="5" fill="#f0cf7a" />
          <rect x="40" y="24" width="8" height="24" rx="3" fill={c2} />
        </g>
      );
    case 'porthole_aquarium':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="32" r="20" fill={c2} stroke={c1} strokeWidth="5" />
          <ellipse cx="34" cy="32" rx="7" ry="4.5" fill="#ff823a" />
          <polygon points="27,32 21,28 21,36" fill="#ff823a" />
        </g>
      );
    case 'portal_painting':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="14" y="10" width="36" height="44" rx="3" fill="#45302a" stroke={c1} strokeWidth="4" />
          <circle cx="32" cy="32" r="9" fill="#ead6bd" />
          <ellipse cx="28" cy="19" rx="2.5" ry="6" fill="#ead6bd" />
          <ellipse cx="36" cy="19" rx="2.5" ry="6" fill="#ead6bd" />
          <path d="M22 36 Q32 32 42 36" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    // ------------------------------------------------------------------------
    // CEILING
    // ------------------------------------------------------------------------
    case 'antler_chandelier':
      return (
        <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="5" x2="32" y2="29" stroke="#705232" strokeWidth="2.8" />
          <rect x="26" y="5" width="12" height="4" rx="2" fill="#d9a844" />
          {/* Curved sculpted antlers */}
          <path d="M32 34 C22 36 13 31 9 20 M16 29 L13 21 M22 33 L20 24" fill="none" stroke={c1} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M32 34 C42 36 51 31 55 20 M48 29 L51 21 M42 33 L44 24" fill="none" stroke={c1} strokeWidth="3.6" strokeLinecap="round" />
          <ellipse cx="32" cy="35" rx="18" ry="6" fill="none" stroke="#855a30" strokeWidth="3.2" />
          {[16, 32, 48].map((x, idx) => (
            <g key={x}>
              <rect x={x - 2.2} y={idx === 1 ? 22 : 20} width="4.4" height="9" rx="1.2" fill="#fff7e2" />
              <ellipse cx={x} cy={idx === 1 ? 18 : 16} rx="2.8" ry="4.2" fill="#ffcf4d" stroke="none" />
              <ellipse cx={x} cy={idx === 1 ? 18.8 : 16.8} rx="1.3" ry="2.2" fill="#fff9d6" stroke="none" />
            </g>
          ))}
        </g>
      );
    case 'copper_pot_rack':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="18" y1="8" x2="18" y2="26" strokeWidth="2" />
          <line x1="46" y1="8" x2="46" y2="26" strokeWidth="2" />
          <ellipse cx="32" cy="26" rx="20" ry="5" fill="none" stroke={c2} strokeWidth="3.5" />
          <circle cx="20" cy="40" r="6" fill={c1} />
          <circle cx="33" cy="42" r="7" fill={c1} />
          <circle cx="46" cy="39" r="5.5" fill={c1} />
        </g>
      );
    case 'hanging_fern_basket':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M32 6 L18 32 M32 6 L46 32" stroke={c2} strokeWidth="2" />
          <polygon points="18,32 46,32 40,44 24,44" fill="#c9764f" />
          <circle cx="22" cy="34" r="6" fill={c1} stroke="none" />
          <circle cx="32" cy="36" r="7" fill={c1} stroke="none" />
          <circle cx="42" cy="34" r="6" fill={c1} stroke="none" />
        </g>
      );
    case 'paper_lantern_cluster':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="20" y1="6" x2="20" y2="26" />
          <line x1="34" y1="6" x2="34" y2="36" />
          <line x1="46" y1="6" x2="46" y2="24" />
          <circle cx="20" cy="32" r="9" fill={c2} />
          <circle cx="46" cy="29" r="8" fill="#ffe488" />
          <circle cx="33" cy="41" r="10" fill={c1} />
        </g>
      );
    case 'acorn_wind_chime':
      return (
        <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="5" x2="32" y2="15" stroke="#7d5530" strokeWidth="2.4" />
          <circle cx="32" cy="6" r="2.5" fill="#e6ba53" />
          <path d="M16 19 Q32 10 48 19 Z" fill="#8f542c" />
          <ellipse cx="32" cy="20" rx="16" ry="4.2" fill={c1} />
          {[20, 28, 36, 44].map((x, idx) => {
            const bot = 37 + (idx % 2) * 7;
            return (
              <g key={x}>
                <line x1={x} y1="23" x2={x} y2={bot} stroke="#9a7248" strokeWidth="1.6" />
                <ellipse cx={x} cy={bot + 4.5} rx="3.5" ry="4.2" fill={c2} />
                <path d={`M${x - 4} ${bot + 2.5} Q${x} ${bot - 1} ${x + 4} ${bot + 2.5} Z`} fill="#7a4622" />
              </g>
            );
          })}
        </g>
      );
    case 'origami_crane_mobile':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="6" x2="32" y2="20" stroke="#e3b549" strokeWidth="2" />
          <line x1="14" y1="20" x2="50" y2="20" stroke="#e3b549" strokeWidth="2.5" />
          <polygon points="10,36 22,30 18,42" fill={c1} />
          <polygon points="44,34 56,28 50,40" fill={c2} />
          <polygon points="27,48 39,42 33,54" fill="#f7d263" />
        </g>
      );
    case 'disco_carrot_ball':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="6" x2="32" y2="18" strokeWidth="2.5" />
          <circle cx="32" cy="36" r="17" fill={c1} />
          <line x1="16" y1="36" x2="48" y2="36" stroke={c2} strokeWidth="3" />
          <line x1="19" y1="27" x2="45" y2="27" stroke="#70e4ff" strokeWidth="2.5" />
          <line x1="19" y1="45" x2="45" y2="45" stroke="#ffe478" strokeWidth="2.5" />
        </g>
      );
    case 'solar_system_mobile':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="6" x2="32" y2="26" />
          <ellipse cx="32" cy="34" rx="22" ry="9" fill="none" stroke={c1} strokeWidth="2" />
          <circle cx="32" cy="34" r="7" fill={c1} />
          <circle cx="15" cy="36" r="4.5" fill={c2} />
          <circle cx="50" cy="31" r="5" fill="#e87b4f" />
        </g>
      );
    case 'cloud_rain_mobile':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="22" cy="24" r="9" fill={c1} />
          <circle cx="34" cy="20" r="11" fill={c1} />
          <circle cx="44" cy="25" r="8" fill={c1} />
          <circle cx="20" cy="42" r="3" fill="#ff9ec4" stroke="none" />
          <circle cx="30" cy="48" r="3" fill="#ffe478" stroke="none" />
          <circle cx="40" cy="43" r="3" fill={c2} stroke="none" />
        </g>
      );
    case 'hot_air_balloon_lamp':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="25" r="16" fill={c1} />
          <path d="M16 25 H48" stroke={c2} strokeWidth="5" />
          <rect x="26" y="46" width="12" height="9" rx="2" fill="#a86f38" />
          <line x1="25" y1="40" x2="27" y2="46" />
          <line x1="39" y1="40" x2="37" y2="46" />
        </g>
      );

    // ------------------------------------------------------------------------
    // RUGS
    // ------------------------------------------------------------------------
    case 'sunflower_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="34" r="22" fill={c1} />
          <circle cx="32" cy="34" r="11" fill={c2} />
        </g>
      );
    case 'lilypad_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="36" rx="23" ry="15" fill={c1} />
          <polygon points="32,36 55,39 51,46" fill="#fffef9" stroke="none" />
          <circle cx="42" cy="30" r="6" fill={c2} />
        </g>
      );
    case 'plaid_chalet_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="20" width="44" height="28" rx="4" fill={c1} />
          <rect x="24" y="20" width="16" height="28" fill={c2} stroke="none" opacity="0.8" />
          <rect x="10" y="30" width="44" height="8" fill={c2} stroke="none" opacity="0.8" />
          <line x1="10" y1="34" x2="54" y2="34" stroke="#f5d98a" strokeWidth="2" />
        </g>
      );
    case 'starry_moon_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="34" r="21" fill={c1} stroke={c2} strokeWidth="3" />
          <path d="M30 22 A11 11 0 1 0 42 42 A8 8 0 1 1 30 22 Z" fill={c2} stroke="none" />
        </g>
      );
    case 'honeycomb_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill={c1} />
          <polygon points="32,20 42,26 42,38 32,44 22,38 22,26" fill={c2} />
        </g>
      );
    case 'rainbow_arch_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M12 44 A20 20 0 0 1 52 44" fill="none" stroke={c1} strokeWidth="6" />
          <path d="M18 44 A14 14 0 0 1 46 44" fill="none" stroke="#ffe485" strokeWidth="6" />
          <path d="M24 44 A8 8 0 0 1 40 44" fill="none" stroke={c2} strokeWidth="6" />
          <circle cx="14" cy="46" r="5" fill="#fff" />
          <circle cx="50" cy="46" r="5" fill="#fff" />
        </g>
      );
    case 'checkered_race_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="20" width="44" height="28" rx="3" fill="#fff" stroke={c2} strokeWidth="3" />
          <rect x="13" y="23" width="10" height="11" fill={c1} stroke="none" />
          <rect x="33" y="23" width="10" height="11" fill={c1} stroke="none" />
          <rect x="23" y="34" width="10" height="11" fill={c1} stroke="none" />
          <rect x="43" y="34" width="8" height="11" fill={c1} stroke="none" />
        </g>
      );
    case 'moss_stepping_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="36" rx="23" ry="15" fill={c1} />
          <ellipse cx="23" cy="34" rx="7" ry="4.5" fill={c2} />
          <ellipse cx="39" cy="38" rx="8" ry="5" fill={c2} />
          <ellipse cx="34" cy="27" rx="5" ry="3.5" fill={c2} />
        </g>
      );
    case 'giant_pizza_rug':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="12,18 52,18 32,54" fill={c1} />
          <rect x="10" y="13" width="44" height="8" rx="4" fill="#d48d44" />
          <circle cx="26" cy="28" r="4" fill={c2} stroke="none" />
          <circle cx="38" cy="27" r="4" fill={c2} stroke="none" />
          <circle cx="32" cy="39" r="4" fill={c2} stroke="none" />
        </g>
      );
    case 'magic_flying_carpet':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="18" ry="3.5" fill="#000" opacity="0.14" stroke="none" />
          <polygon points="10,36 22,22 54,22 42,36" fill={c1} stroke={c2} strokeWidth="2.5" />
          <polygon points="18,33 26,25 46,25 38,33" fill={c2} stroke="none" />
        </g>
      );

    // ------------------------------------------------------------------------
    // CLUTTER
    // ------------------------------------------------------------------------
    case 'tiered_pie_stand':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="32" y1="14" x2="32" y2="52" stroke="#d9a843" strokeWidth="3" />
          <rect x="12" y="42" width="40" height="6" rx="3" fill={c1} />
          <rect x="17" y="29" width="30" height="6" rx="3" fill={c2} />
          <rect x="22" y="17" width="20" height="6" rx="3" fill={c1} />
        </g>
      );
    case 'ship_in_bottle':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="24" width="34" height="20" rx="9" fill={c1} />
          <rect x="43" y="29" width="9" height="10" rx="2" fill={c1} />
          <rect x="51" y="30" width="5" height="8" rx="1.5" fill={c2} />
          <polygon points="20,38 36,38 33,42 23,42" fill={c2} stroke="none" />
          <polygon points="26,28 26,38 33,36" fill="#fff" stroke="none" />
        </g>
      );
    case 'brass_telescope':
      return (
        <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="55" rx="17" ry="3.8" fill="#000" opacity="0.13" stroke="none" />
          <line x1="32" y1="30" x2="17" y2="54" stroke="#7d4f28" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="32" y1="30" x2="47" y2="54" stroke="#7d4f28" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="32" y1="30" x2="32" y2="54" stroke="#69401f" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="30" r="3.6" fill="#d9a844" />
          <g transform="rotate(-26 32 23)">
            <rect x="12" y="18" width="22" height="10" rx="3" fill={c1} />
            <rect x="33" y="16.5" width="17" height="13" rx="3" fill="#f0c85e" />
            <ellipse cx="50" cy="23" rx="2.6" ry="6.2" fill="#8ce4ff" />
            <rect x="9" y="20.5" width="5" height="5" rx="1.5" fill="#7d5320" />
            <line x1="25" y1="18" x2="25" y2="28" stroke="#8a5f1a" strokeWidth="1.6" />
          </g>
          <path d="M51 9 l1.4 3 3 1.4 -3 1.4 -1.4 3 -1.4 -3 -3 -1.4 3 -1.4z" fill="#ffe169" stroke="none" />
        </g>
      );
    case 'cocoa_mug_tray':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="10" y="44" width="44" height="7" rx="3" fill={c1} />
          <rect x="16" y="26" width="13" height="18" rx="3" fill={c2} />
          <rect x="35" y="26" width="13" height="18" rx="3" fill="#63a38c" />
          <circle cx="22" cy="24" r="3" fill="#fff" />
          <circle cx="41" cy="24" r="3" fill="#fff" />
        </g>
      );
    case 'yarn_basket':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M14 30 H50 L45 50 H19 Z" fill={c1} />
          <circle cx="24" cy="26" r="8" fill={c2} />
          <circle cx="39" cy="26" r="7.5" fill="#89c9e8" />
          <circle cx="32" cy="20" r="7" fill="#ffe078" />
        </g>
      );
    case 'grand_book_stack':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="12" y="40" width="40" height="10" rx="2" fill={c1} />
          <rect x="15" y="30" width="36" height="10" rx="2" fill={c2} />
          <rect x="18" y="20" width="30" height="10" rx="2" fill="#4f9459" />
          <circle cx="28" cy="15" r="4" fill="none" stroke="#e3b549" strokeWidth="2" />
          <circle cx="38" cy="15" r="4" fill="none" stroke="#e3b549" strokeWidth="2" />
        </g>
      );
    case 'paint_easel_mini':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <line x1="20" y1="54" x2="32" y2="10" stroke={c1} strokeWidth="3" />
          <line x1="44" y1="54" x2="32" y2="10" stroke={c1} strokeWidth="3" />
          <rect x="16" y="18" width="32" height="24" rx="2" fill="#8cd2f2" />
          <rect x="16" y="32" width="32" height="10" fill={c2} stroke="none" />
        </g>
      );
    case 'vinyl_record_player':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="14" y="36" width="36" height="16" rx="3" fill={c1} />
          <path d="M22 36 V24 L46 12 V32 L26 26" fill={c2} />
        </g>
      );
    case 'ceramic_cookie_jar':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="26" cy="16" rx="4" ry="9" fill={c1} />
          <ellipse cx="38" cy="16" rx="4" ry="9" fill={c1} />
          <circle cx="32" cy="26" r="10" fill={c1} />
          <circle cx="32" cy="42" r="13" fill={c1} />
          <circle cx="32" cy="27" r="2.2" fill={c2} stroke="none" />
        </g>
      );
    case 'golden_trophy_cup':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="20" y="46" width="24" height="8" rx="2" fill={c2} />
          <line x1="32" y1="36" x2="32" y2="46" stroke={c1} strokeWidth="4" />
          <path d="M18 14 H46 L42 36 H22 Z" fill={c1} />
          <path d="M18 18 C10 18 10 30 20 30" fill="none" stroke={c1} strokeWidth="3" />
          <path d="M46 18 C54 18 54 30 44 30" fill="none" stroke={c1} strokeWidth="3" />
        </g>
      );

    // ------------------------------------------------------------------------
    // WEIRD STUFF / STATEMENT PIECES
    // ------------------------------------------------------------------------
    case 'spiral_bookcase':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="18" y="10" width="28" height="44" rx="4" fill={c1} />
          {[18, 28, 38, 48].map((y) => (
            <g key={y}>
              <line x1="18" y1={y} x2="46" y2={y} strokeWidth="2" />
              <rect x="21" y={y - 7} width="5" height="6" fill={c2} stroke="none" />
              <rect x="28" y={y - 7} width="5" height="6" fill="#d95b52" stroke="none" />
              <rect x="35" y={y - 7} width="6" height="6" fill="#f2be44" stroke="none" />
            </g>
          ))}
        </g>
      );
    case 'mini_arcade_cabinet':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="16" y="10" width="32" height="44" rx="4" fill={c1} />
          <rect x="16" y="10" width="32" height="8" rx="3" fill={c2} />
          <rect x="21" y="21" width="22" height="14" rx="2" fill="#70f0b5" />
          <circle cx="26" cy="40" r="3" fill="#ff4b5c" />
          <circle cx="38" cy="41" r="2.2" fill="#ffe042" stroke="none" />
        </g>
      );
    case 'hollow_log_bookshelf':
      return (
        <g stroke={ink} strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="18" ry="4" fill="#000" opacity="0.13" stroke="none" />
          <path d="M16 52 Q13 34 17 15 H47 Q51 34 48 52 Z" fill={c1} />
          <ellipse cx="32" cy="15" rx="16" ry="5.5" fill="#c79563" />
          <ellipse cx="32" cy="15" rx="10" ry="3" fill="none" stroke="#8a5a30" strokeWidth="1.4" />
          <path d="M17 16 Q21 21 26 17 Q32 21 38 17 Q44 21 47 16" fill={c2} stroke="#366232" strokeWidth="1.4" />
          <rect x="21" y="22" width="22" height="27" rx="5" fill="#4d311c" />
          <line x1="21" y1="35" x2="43" y2="35" stroke="#9e6632" strokeWidth="2.4" />
          <rect x="24" y="26" width="4" height="8" rx="1" fill="#d95b52" stroke="none" />
          <rect x="29" y="27" width="4" height="7" rx="1" fill="#f2be44" stroke="none" />
          <rect x="34" y="25" width="4.5" height="9" rx="1" fill="#5e9cd4" stroke="none" />
          <circle cx="28" cy="43" r="3.4" fill="#ffe382" stroke="none" />
          <rect x="34" y="40" width="6" height="8" rx="1" fill="#7ec166" stroke="none" />
        </g>
      );
    case 'hearth_screen':
      return (
        <g stroke="#6b4b16" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="24" ry="4" fill="#000" opacity="0.13" stroke="none" />
          {/* Scrolled brass feet */}
          <path d="M10 50 Q8 54 13 54 M54 50 Q56 54 51 54 M25 50 V54 M39 50 V54" stroke="#c7922c" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          {/* Left arched stained-glass wing */}
          <path d="M8 50 V22 Q14.5 16 21 20 V50 Z" fill="#f6a744" stroke="#d9a438" strokeWidth="2.4" />
          <path d="M9.5 34 H19.5 M9.5 42 H19.5" stroke="#9c6a1c" strokeWidth="1.1" opacity="0.65" />
          <polygon points="10,48 15,34 20,48" fill="#3a6e4c" stroke="none" />
          {/* Right arched stained-glass wing */}
          <path d="M43 50 V20 Q49.5 16 56 22 V50 Z" fill="#f6a744" stroke="#d9a438" strokeWidth="2.4" />
          <path d="M44.5 34 H54.5 M44.5 42 H54.5" stroke="#9c6a1c" strokeWidth="1.1" opacity="0.65" />
          <polygon points="44,48 49,34 54,48" fill="#3a6e4c" stroke="none" />
          {/* Tall cathedral-arched center panel with alpine peaks, golden sun & pine */}
          <path d="M22 50 V20 Q32 10 42 20 V50 Z" fill="#ffcb66" stroke="#d9a438" strokeWidth="2.6" />
          <path d="M23.5 35 Q32 32 40.5 35 V48.5 H23.5 Z" fill="#f08a38" stroke="none" />
          <circle cx="32" cy="23" r="4.8" fill="#fff5b8" stroke="#d99a28" strokeWidth="1.1" />
          <polygon points="23.5,48.5 30,31 36.5,48.5" fill="#486382" stroke="#6b4b16" strokeWidth="1" />
          <polygon points="28,36 30,31 32,36" fill="#ffffff" stroke="none" />
          <polygon points="30,48.5 36,34 40.5,48.5" fill="#35526e" stroke="#6b4b16" strokeWidth="1" />
          <polygon points="29,48.5 32.5,38 36,48.5" fill="#2e6b44" stroke="none" />
          {/* Brass crest finial */}
          <circle cx="32" cy="11.5" r="2.2" fill="#f5ce5b" />
        </g>
      );
    case 'gumball_machine':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="22,54 42,54 37,36 27,36" fill={c1} />
          <circle cx="32" cy="24" r="14" fill="#eef6ff" />
          <circle cx="27" cy="24" r="3.5" fill={c2} stroke="none" />
          <circle cx="36" cy="22" r="3.5" fill="#ff6b9d" stroke="none" />
          <circle cx="32" cy="29" r="3.5" fill="#66e0a3" stroke="none" />
          <circle cx="28" cy="18" r="3" fill="#66c2ff" stroke="none" />
        </g>
      );
    case 'carrot_jukebox':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M16 52 V26 A16 16 0 0 1 48 26 V52 Z" fill={c1} stroke={c2} strokeWidth="3.5" />
          <rect x="22" y="24" width="20" height="12" rx="3" fill="#ffd166" />
          <rect x="22" y="40" width="20" height="8" rx="2" fill="#dce4ed" />
        </g>
      );
    case 'chocolate_fountain':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="48" rx="18" ry="6" fill="#dce4ed" />
          <polygon points="18,44 46,44 38,32 26,32" fill={c1} />
          <polygon points="22,32 42,32 36,22 28,22" fill={c1} />
          <polygon points="26,22 38,22 32,12" fill={c1} />
          <circle cx="20" cy="45" r="3" fill={c2} stroke="none" />
          <circle cx="44" cy="45" r="3" fill={c2} stroke="none" />
        </g>
      );
    case 'wizard_cauldron':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <circle cx="32" cy="39" r="16" fill={c1} />
          <ellipse cx="32" cy="27" rx="14" ry="4.5" fill={c2} />
          <circle cx="27" cy="19" r="4" fill={c2} />
          <circle cx="37" cy="15" r="3" fill="#99fff0" stroke="none" />
        </g>
      );
    case 'indoor_treehouse_fort':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <polygon points="10,50 32,12 54,50" fill={c1} />
          <polygon points="24,50 32,28 40,50" fill="#6b4f3b" />
          <circle cx="29" cy="46" r="4" fill={c2} stroke="none" />
          <circle cx="35" cy="46" r="4" fill="#f29eb8" stroke="none" />
        </g>
      );
    case 'giant_golden_carrot_statue':
      return (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="18" y="44" width="28" height="10" rx="2" fill={c2} />
          <polygon points="24,18 40,18 32,44" fill={c1} />
          <path d="M32 18 L26 9 M32 18 L32 8 M32 18 L38 9" stroke={c2} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    default:
      return null;
  }
};
