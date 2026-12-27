import { DecorSetId, DecorSlotType } from '../game/types';

interface DecorItemIconProps {
  slot: DecorSlotType;
  setId?: DecorSetId;
  accentHex?: string;
  secondaryHex?: string;
  locked?: boolean;
  className?: string;
}

export function DecorItemIcon({
  slot,
  accentHex = '#c96f4c',
  secondaryHex = '#f5dfb8',
  locked = false,
  className = 'h-10 w-10',
}: DecorItemIconProps) {
  const fill = locked ? 'none' : accentHex;
  const fill2 = locked ? 'none' : secondaryHex;
  const stroke = locked ? '#93a89a' : '#3a2c22';
  const strokeDash = locked ? '3 2.5' : undefined;
  const sw = locked ? 1.8 : 1.75;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {slot === 'bed' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18c0-3 2-5 5-5h20c3 0 5 2 5 5v9H9v-9z" fill={fill2} />
          <rect x="7" y="24" width="34" height="11" rx="4" fill={fill} />
          <rect x="11" y="20" width="11" height="6" rx="3" fill={locked ? 'none' : '#ffffff'} />
          <rect x="26" y="20" width="11" height="6" rx="3" fill={locked ? 'none' : '#ffffff'} />
          <path d="M10 35v4M38 35v4" />
        </g>
      )}
      {slot === 'seating' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 21c0-6 4.5-10 11-10s11 4 11 10v7H13v-7z" fill={fill} />
          <rect x="9" y="23" width="6" height="12" rx="3" fill={fill2} />
          <rect x="33" y="23" width="6" height="12" rx="3" fill={fill2} />
          <rect x="12" y="28" width="24" height="7" rx="3.5" fill={fill2} />
          <path d="M14 35v4M34 35v4" />
        </g>
      )}
      {slot === 'table' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="24" cy="19" rx="17" ry="6" fill={fill} />
          <path d="M21 25h6v10h-6z" fill={fill2} />
          <path d="M15 37c2-2.5 5-3.5 9-3.5s7 1 9 3.5" fill={fill2} />
          <path d="M13 22l-2 14M35 22l2 14" opacity={locked ? 0.5 : 0.7} />
        </g>
      )}
      {slot === 'rug' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="24" cy="25" rx="19" ry="11" fill={fill} />
          <ellipse cx="24" cy="25" rx="12" ry="6.5" fill={fill2} />
          <ellipse cx="24" cy="25" rx="5" ry="2.6" fill={fill} />
        </g>
      )}
      {slot === 'lamp' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 21c2-6 5-9 10-9s8 3 10 9c0 1.5-1 2-2.5 2h-15C15 23 14 22.5 14 21z" fill={fill} />
          <path d="M24 23v14" />
          <ellipse cx="24" cy="38" rx="8" ry="3" fill={fill2} />
          {!locked && <circle cx="24" cy="21" r="2.2" fill="#fff7c2" stroke="none" />}
        </g>
      )}
      {slot === 'wall_art' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="24" r="15" fill={fill2} />
          <circle cx="24" cy="24" r="10.5" fill={fill} />
          <path d="M18 27l4-5 3.5 3.5 4.5-6" />
          {!locked && <circle cx="19" cy="19" r="2" fill="#ffe68a" stroke="none" />}
        </g>
      )}
      {slot === 'shelf' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15c0-4 5-7 12-7s12 3 12 7v24H12V15z" fill={fill} />
          <line x1="12" y1="22" x2="36" y2="22" />
          <line x1="12" y1="30" x2="36" y2="30" />
          <rect x="16" y="16" width="5" height="6" rx="1.5" fill={fill2} />
          <circle cx="29" cy="19" r="2.8" fill={fill2} />
          <rect x="21" y="24" width="9" height="6" rx="1.5" fill={fill2} />
        </g>
      )}
      {slot === 'plant' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 28h16l-2.5 11h-11L16 28z" fill={fill} />
          <rect x="14" y="26" width="20" height="4" rx="2" fill={fill} />
          <path d="M24 26c-5-4-8-9-6-13 4 1 6 5 6 10 0-5 2-9 6-10 2 4-1 9-6 13z" fill={fill2} />
          {!locked && <circle cx="24" cy="13" r="3" fill="#fff099" stroke={stroke} strokeWidth={1.2} />}
        </g>
      )}
      {slot === 'window' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22c0-7 5-12 12-12s12 5 12 12v14H12V22z" fill={fill2} />
          <path d="M24 10v26M12 23h24" />
          <rect x="9" y="34" width="30" height="4.5" rx="2" fill={fill} />
        </g>
      )}
      {slot === 'hanging' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <line x1="24" y1="6" x2="24" y2="14" />
          <path d="M10 18c5 3 23 3 28 0" />
          <circle cx="13" cy="25" r="4" fill={fill} />
          <circle cx="24" cy="28" r="5" fill={fill2} />
          <circle cx="35" cy="25" r="4" fill={fill} />
          <line x1="13" y1="19" x2="13" y2="21" />
          <line x1="24" y1="20" x2="24" y2="23" />
          <line x1="35" y1="19" x2="35" y2="21" />
        </g>
      )}
      {slot === 'tabletop' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="27" r="9.5" fill={fill} />
          <path d="M21 15c1-2 5-2 6 0l1 3h-8l1-3z" fill={fill2} />
          <path d="M15 24c-4-1-5 3-2 6M33 24c4-2 5 2 2 5" />
          <ellipse cx="24" cy="36.5" rx="8" ry="2.2" fill={fill2} />
        </g>
      )}
      {slot === 'special' && (
        <g stroke={stroke} strokeWidth={sw} strokeDasharray={strokeDash} strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 8l4.5 9.2 10.1 1.5-7.3 7.1 1.7 10-9-4.7-9 4.7 1.7-10-7.3-7.1 10.1-1.5L24 8z" fill={fill2} />
          <circle cx="24" cy="24" r="5" fill={fill} />
        </g>
      )}
    </svg>
  );
}
