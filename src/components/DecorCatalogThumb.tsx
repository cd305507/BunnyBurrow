import React from 'react';
import { DecorCatalogThumbExtra } from './DecorCatalogThumbExtra';

interface DecorCatalogThumbProps {
  itemId: string;
  variant?: number;
  locked?: boolean;
  className?: string;
}

/**
 * Bold, playful inline SVG thumbnails for all 40 catalog items & Mystery Crate.
 * Locked (found-only) items render as crisp dashed outlines with a mystery spark.
 */
export const DecorCatalogThumb: React.FC<DecorCatalogThumbProps> = ({
  itemId,
  variant = 0,
  locked = false,
  className = 'h-14 w-14',
}) => {
  const strokeDash = locked ? '4 3' : undefined;
  const opacity = locked ? 0.55 : 1;

  if (itemId === 'mystery_crate') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="mcWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d89b5a" />
            <stop offset="100%" stopColor="#9c622e" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="54" rx="22" ry="6" fill="#000" opacity="0.14" />
        <rect x="11" y="18" width="42" height="34" rx="6" fill="url(#mcWood)" stroke="#6c3f1c" strokeWidth="2.5" />
        <path d="M11 28 H53 M24 18 V52 M40 18 V52" stroke="#6c3f1c" strokeWidth="2" opacity="0.45" />
        <rect x="9" y="13" width="46" height="9" rx="4" fill="#f0b672" stroke="#6c3f1c" strokeWidth="2.5" />
        <circle cx="32" cy="37" r="10.5" fill="#fff3c9" stroke="#6c3f1c" strokeWidth="2" />
        <text x="32" y="42" textAnchor="middle" fontSize="14" fontWeight="900" fill="#a84820">
          ?
        </text>
        <path d="M51 9 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#ffcf4d" stroke="#b57d18" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={{ opacity, filter: locked ? 'grayscale(0.9)' : undefined }}
      aria-hidden="true"
    >
      {itemId === 'plush_sofa' && variant === 0 && (
        <g stroke="#3d523e" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="51" rx="24" ry="5" fill="#000" opacity="0.12" stroke="none" />
          <rect x="14" y="45" width="5" height="6" rx="2" fill="#8f5d38" />
          <rect x="45" y="45" width="5" height="6" rx="2" fill="#8f5d38" />
          <rect x="11" y="21" width="42" height="19" rx="9" fill="#5c8a5e" />
          <rect x="13" y="33" width="38" height="13" rx="6" fill="#76a678" />
          <rect x="7" y="28" width="9" height="18" rx="4.5" fill="#5c8a5e" />
          <rect x="48" y="28" width="9" height="18" rx="4.5" fill="#5c8a5e" />
          <ellipse cx="20" cy="31" rx="6" ry="5" fill="#e89b79" transform="rotate(-14 20 31)" />
          <ellipse cx="44" cy="31" rx="5.5" ry="4.5" fill="#f8e7c9" transform="rotate(14 44 31)" />
          <circle cx="24" cy="28" r="1.7" fill="#f8e7c9" stroke="none" />
          <circle cx="32" cy="28" r="1.7" fill="#f8e7c9" stroke="none" />
          <circle cx="40" cy="28" r="1.7" fill="#f8e7c9" stroke="none" />
        </g>
      )}

      {itemId === 'plush_sofa' && variant === 1 && (
        <g stroke="#5c2432" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="22" ry="4.5" fill="#000" opacity="0.14" stroke="none" />
          <path d="M16 44 V22 Q32 8 48 22 V44 Z" fill="#9e2f4b" stroke="#e3b448" strokeWidth="3" />
          <path d="M22 14 L25 7 L32 13 L39 7 L42 14 Z" fill="#f0c14b" stroke="#996d18" strokeWidth="1.6" />
          <rect x="14" y="34" width="36" height="14" rx="5" fill="#721c33" />
          <rect x="10" y="30" width="9" height="17" rx="4" fill="#e3b448" />
          <rect x="45" y="30" width="9" height="17" rx="4" fill="#e3b448" />
          <circle cx="32" cy="9" r="2.2" fill="#ff4b6e" stroke="none" />
        </g>
      )}

      {itemId === 'plush_sofa' && variant === 2 && (
        <g stroke="#3b4450" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <path d="M8 22 L20 26 L18 35 L6 31 Z" fill="#f0be44" />
          <path d="M56 22 L44 26 L46 35 L58 31 Z" fill="#f0be44" />
          <path d="M16 44 L19 14 Q32 6 45 14 L48 44 Z" fill="#e34a3b" />
          <path d="M22 38 L24 18 Q32 12 40 18 L42 38 Z" fill="#fff3d4" />
          <rect x="17" y="33" width="30" height="11" rx="5" fill="#2e6f95" />
          <rect x="8" y="25" width="9" height="20" rx="4" fill="#7f8c9c" />
          <rect x="47" y="25" width="9" height="20" rx="4" fill="#7f8c9c" />
          <path d="M9 45 L12.5 57 L16 45 Z" fill="#ff9429" stroke="none" />
          <path d="M48 45 L51.5 57 L55 45 Z" fill="#ff9429" stroke="none" />
        </g>
      )}

      {itemId === 'tea_table' && (
        <g stroke="#6b4220" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="52" rx="18" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <path d="M32 25 V44 M32 42 L19 51 M32 42 L45 51 M32 42 V52" stroke="#8a562a" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="5" ry="4" fill="#bb7d46" />
          <ellipse cx="32" cy="23" rx="23" ry="8" fill="#bb7d46" />
          <ellipse cx="32" cy="21" rx="22" ry="6.5" fill="#d9a772" />
          <path d="M24 15.5 H40 L37 27 H27 Z" fill="#f7e7cb" stroke="none" />
        </g>
      )}

      {itemId === 'carrot_teapot' && (
        <g stroke="#7a3e21" strokeWidth="2" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="52" rx="15" ry="4" fill="#000" opacity="0.12" stroke="none" />
          <path d="M18 28 C8 27 8 42 18 42" fill="none" stroke="#d86b3a" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M44 33 L54 24 L56 27 L45 40 Z" fill="#d86b3a" />
          <ellipse cx="31" cy="35" rx="16" ry="14" fill="#f4c55b" />
          <path d="M15 35 Q31 40 47 35" fill="none" stroke="#d86b3a" strokeWidth="3.5" />
          <ellipse cx="31" cy="22" rx="9" ry="4.5" fill="#fff5de" />
          <path d="M31 19 C33 11 40 12 37 18 C32 19 26 11 26 18 Z" fill="#5ea157" stroke="#366232" strokeWidth="1.5" />
        </g>
      )}

      {itemId === 'canopy_bed' && (
        <g stroke="#4f2621" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="24" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <rect x="11" y="13" width="4" height="40" rx="1.5" fill="#6e3a32" />
          <rect x="49" y="13" width="4" height="40" rx="1.5" fill="#6e3a32" />
          <rect x="10" y="11" width="44" height="4.5" rx="2" fill="#e3b853" />
          <path d="M12 15 Q17 22 22 15 Q27 22 32 15 Q37 22 42 15 Q47 22 52 15" fill="#b84c63" />
          <rect x="15" y="16" width="5" height="26" rx="2" fill="#f8eed9" />
          <rect x="44" y="16" width="5" height="26" rx="2" fill="#f8eed9" />
          <rect x="15" y="34" width="34" height="15" rx="3" fill="#6e3a32" />
          <rect x="15" y="33" width="34" height="9" rx="3" fill="#f8eed9" />
          <rect x="15" y="39" width="34" height="9" rx="2.5" fill="#b84c63" />
          <circle cx="13" cy="9" r="2.6" fill="#e3b853" />
          <circle cx="51" cy="9" r="2.6" fill="#e3b853" />
        </g>
      )}

      {itemId === 'carrot_chandelier' && (
        <g stroke="#8a601b" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <rect x="25" y="6" width="14" height="4.5" rx="2" fill="#dba942" />
          <line x1="32" y1="10" x2="32" y2="27" stroke="#dba942" strokeWidth="3" />
          <path d="M13 27 Q32 34 51 27" fill="none" stroke="#dba942" strokeWidth="3.5" />
          <path d="M14 27 L11 40 L17 40 Z" fill="#ffa63d" stroke="none" transform="rotate(180 14 33.5)" />
          <path d="M32 31 L27 51 L37 51 Z" fill="#ffa63d" stroke="none" transform="rotate(180 32 41)" />
          <path d="M50 27 L47 40 L53 40 Z" fill="#ffa63d" stroke="none" transform="rotate(180 50 33.5)" />
          <rect x="12" y="18" width="4" height="9" rx="1" fill="#fff8e6" />
          <rect x="48" y="18" width="4" height="9" rx="1" fill="#fff8e6" />
          <ellipse cx="14" cy="14" rx="2.5" ry="4" fill="#fff099" stroke="none" />
          <ellipse cx="50" cy="14" rx="2.5" ry="4" fill="#fff099" stroke="none" />
        </g>
      )}

      {itemId === 'pancake_bed' && (
        <g stroke="#7d4a1e" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="50" rx="26" ry="7" fill="#faf6f0" stroke="#6ea3cf" strokeWidth="2.5" />
          <ellipse cx="32" cy="43" rx="21" ry="6.5" fill="#d99748" />
          <ellipse cx="32" cy="36" rx="20.5" ry="6.5" fill="#ebb467" />
          <ellipse cx="32" cy="29" rx="20" ry="6.5" fill="#dd9f50" />
          <ellipse cx="32" cy="22" rx="19.5" ry="6.5" fill="#f0c175" />
          <path d="M18 22 Q32 29 46 22 C49 27 44 35 42 35 C39 35 40 27 36 28 C33 28 33 41 29 41 C26 41 26 28 22 28 C18 28 18 33 16 33 Z" fill="#7b3a12" stroke="none" />
          <rect x="24" y="13" width="16" height="8" rx="2" fill="#ffe86e" transform="rotate(-6 32 17)" />
          <circle cx="44" cy="18" r="3" fill="#c63653" stroke="none" />
        </g>
      )}

      {itemId === 'soup_bathtub' && (
        <g stroke="#4f4236" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="53" rx="23" ry="4.5" fill="#000" opacity="0.12" stroke="none" />
          <circle cx="16" cy="50" r="3.5" fill="#dcae47" />
          <circle cx="48" cy="50" r="3.5" fill="#dcae47" />
          <path d="M9 28 H55 V38 Q55 50 32 50 Q9 50 9 38 Z" fill="#faf5ee" />
          <ellipse cx="32" cy="28" rx="23" ry="6.5" fill="#f0852b" />
          <circle cx="20" cy="28" r="2.2" fill="#5ea64e" stroke="none" />
          <circle cx="45" cy="29" r="2.4" fill="#e86122" stroke="none" />
          <ellipse cx="33" cy="25" rx="9" ry="6.5" fill="#ffe042" />
          <circle cx="36" cy="16" r="5.5" fill="#ffe042" />
          <ellipse cx="42" cy="17.5" rx="3.2" ry="1.8" fill="#f27024" stroke="none" />
          <rect x="30.5" y="9" width="11" height="4.2" rx="1.5" fill="#ffffff" />
          <rect x="30.5" y="12.5" width="11" height="2" fill="#1e3357" stroke="none" />
          <circle cx="38" cy="15.5" r="1" fill="#111" stroke="none" />
        </g>
      )}

      {itemId === 'volcano_fireplace' && (
        <g stroke="#3c302b" strokeWidth="1.9" strokeLinejoin="round" strokeDasharray={strokeDash}>
          <ellipse cx="32" cy="54" rx="24" ry="4.5" fill="#000" opacity="0.14" stroke="none" />
          <path d="M10 52 L22 18 H42 L54 52 Z" fill={locked ? '#d9d0cb' : '#675750'} />
          <path d="M23 52 Q32 34 41 52 Z" fill={locked ? '#a89f9a' : '#ff702b'} stroke="none" />
          <ellipse cx="32" cy="18" rx="10" ry="3.2" fill={locked ? '#b8b0ab' : '#ff9f2b'} />
          <rect x="19" y="8" width="7" height="8" rx="2.5" fill={locked ? '#eee' : '#fff8f0'} transform="rotate(-18 22 12)" />
          <rect x="29" y="4" width="7" height="8" rx="2.5" fill={locked ? '#eee' : '#f0be86'} transform="rotate(10 32 8)" />
          <rect x="40" y="9" width="7" height="8" rx="2.5" fill={locked ? '#eee' : '#fff8f0'} transform="rotate(24 43 13)" />
        </g>
      )}

      {![
        'plush_sofa',
        'tea_table',
        'carrot_teapot',
        'canopy_bed',
        'carrot_chandelier',
        'pancake_bed',
        'soup_bathtub',
        'volcano_fireplace',
      ].includes(itemId) && (
        <DecorCatalogThumbExtra itemId={itemId} strokeDash={strokeDash} locked={locked} />
      )}

      {locked && (
        <g>
          <circle cx="49" cy="15" r="10" fill="#5435b0" stroke="#fff" strokeWidth="2" />
          <text x="49" y="19.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff">
            ?
          </text>
        </g>
      )}
    </svg>
  );
};
