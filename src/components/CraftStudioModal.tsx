import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Hammer, Palette, Sparkles, Star, Wand2, X } from 'lucide-react';

export interface CraftStudioRewardPayload {
  recipeId: string;
  recipeName: string;
  unlockDecorId: string;
  stars: number;
  carrots: number;
  goldenCarrots: number;
  xp: number;
}

interface CraftStudioModalProps {
  ownedDecorIds: string[];
  onCraftComplete: (payload: CraftStudioRewardPayload) => void;
  onClose: () => void;
}

interface CraftRecipe {
  id: string;
  name: string;
  subtitle: string;
  unlockDecorId: string;
  shape: 'teapot' | 'lantern' | 'wreath' | 'planter' | 'jar' | 'clock' | 'rug' | 'jukebox';
  baseCarrots: number;
  defaultColors: [string, string, string];
  zoneLabels: [string, string, string];
}

const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'craft_teapot',
    name: 'Buttered Carrot Teapot',
    subtitle: 'Hand-thrown ceramic pot with curved spout',
    unlockDecorId: 'carrot_teapot',
    shape: 'teapot',
    baseCarrots: 14,
    defaultColors: ['#ee8742', '#5ea658', '#f6c85e'],
    zoneLabels: ['Body', 'Leaf Lid', 'Trim'],
  },
  {
    id: 'craft_lantern',
    name: 'Glowing Acorn Lamp',
    subtitle: 'Carved oak cap & warm amber shade',
    unlockDecorId: 'acorn_lamp',
    shape: 'lantern',
    baseCarrots: 16,
    defaultColors: ['#ffe29a', '#8c5633', '#d9a441'],
    zoneLabels: ['Glow Glass', 'Acorn Cap', 'Stand'],
  },
  {
    id: 'craft_wreath',
    name: 'Wildflower Bunny Wreath',
    subtitle: 'Braided meadow vines with blossoms',
    unlockDecorId: 'bunny_wreath',
    shape: 'wreath',
    baseCarrots: 16,
    defaultColors: ['#5ca35d', '#f27874', '#f8d262'],
    zoneLabels: ['Vines', 'Ribbon', 'Flowers'],
  },
  {
    id: 'craft_planter',
    name: 'Sunlit Potted Fern',
    subtitle: 'Glazed terracotta pot & lush fronds',
    unlockDecorId: 'potted_fern',
    shape: 'planter',
    baseCarrots: 14,
    defaultColors: ['#d1724c', '#4f9c54', '#f6d57a'],
    zoneLabels: ['Clay Pot', 'Fern Leaves', 'Rim Band'],
  },
  {
    id: 'craft_jar',
    name: 'Carrot Cookie Jar',
    subtitle: 'Painted ceramic cookie canister',
    unlockDecorId: 'cookie_jar',
    shape: 'jar',
    baseCarrots: 12,
    defaultColors: ['#f9efe0', '#e88246', '#67a961'],
    zoneLabels: ['Jar Body', 'Lid Knob', 'Badge'],
  },
  {
    id: 'craft_clock',
    name: 'Woodland Cuckoo Clock',
    subtitle: 'Carved chalet clock with brass chime',
    unlockDecorId: 'cuckoo_clock',
    shape: 'clock',
    baseCarrots: 22,
    defaultColors: ['#8c5432', '#f7ecd6', '#e6b84c'],
    zoneLabels: ['Timber', 'Dial', 'Roof & Trim'],
  },
  {
    id: 'craft_pickle_rug',
    name: 'Smiling Pickle Rug',
    subtitle: 'Tufted woven woodland accent rug',
    unlockDecorId: 'pickle_rug',
    shape: 'rug',
    baseCarrots: 20,
    defaultColors: ['#63ad44', '#3f7c2b', '#f2e4bd'],
    zoneLabels: ['Tufted Pickle', 'Border', 'Stitching'],
  },
  {
    id: 'craft_jukebox',
    name: 'Retro Carrot Jukebox',
    subtitle: 'Glowing neon arch & spinning vinyl',
    unlockDecorId: 'carrot_jukebox',
    shape: 'jukebox',
    baseCarrots: 26,
    defaultColors: ['#803c2a', '#ff7b3b', '#f7cf54'],
    zoneLabels: ['Cabinet', 'Neon Arch', 'Chrome Trim'],
  },
];

const PAINT_SWATCHES = [
  { id: 'carrot', name: 'Carrot Sunset', hex: '#ee803c' },
  { id: 'meadow', name: 'Meadow Sage', hex: '#5da65b' },
  { id: 'sky', name: 'Robin Sky', hex: '#5baae0' },
  { id: 'berry', name: 'Berry Coral', hex: '#e66e7d' },
  { id: 'butter', name: 'Buttercup Gold', hex: '#f2c752' },
  { id: 'plum', name: 'Twilight Plum', hex: '#9b6bb5' },
  { id: 'cream', name: 'Oat Cream', hex: '#f7eee0' },
  { id: 'walnut', name: 'Warm Walnut', hex: '#865232' },
];

type StampId = 'none' | 'star' | 'heart' | 'flower' | 'carrot';
const STAMPS: Array<{ id: StampId; label: string }> = [
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'flower', label: 'Daisy' },
  { id: 'carrot', label: 'Carrot' },
];

const CRAFT_COUNT_KEY = 'bunnyburrow_crafted_total_v1';

function readCraftedCount(): number {
  try {
    const raw = window.localStorage.getItem(CRAFT_COUNT_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveCraftedCount(count: number) {
  try {
    window.localStorage.setItem(CRAFT_COUNT_KEY, String(count));
  } catch {
    // Ignore storage errors
  }
}

function CraftPiecePreview({
  shape,
  colors,
  stamp,
  polishPct,
  activeZone,
  onSelectZone,
  interactive,
}: {
  shape: CraftRecipe['shape'];
  colors: [string, string, string];
  stamp: StampId;
  polishPct: number;
  activeZone: number;
  onSelectZone?: (zone: 0 | 1 | 2) => void;
  interactive?: boolean;
}) {
  const [c0, c1, c2] = colors;
  const zoneCls = (idx: 0 | 1 | 2) =>
    interactive
      ? `cursor-pointer transition-opacity hover:opacity-90 ${activeZone === idx ? 'drop-shadow-[0_0_6px_rgba(245,180,50,0.95)]' : ''}`
      : '';

  const renderStamp = () => {
    if (stamp === 'none') return null;
    if (stamp === 'star') {
      return (
        <polygon
          points="100,88 104,97 114,98 106,104 109,114 100,108 91,114 94,104 86,98 96,97"
          fill="#fff5bd"
          stroke="#8a5a18"
          strokeWidth="2.2"
        />
      );
    }
    if (stamp === 'heart') {
      return (
        <path
          d="M100 112 C86 102 82 91 90 86 C95 83 99 87 100 90 C101 87 105 83 110 86 C118 91 114 102 100 112 Z"
          fill="#ff8da1"
          stroke="#7d2538"
          strokeWidth="2.2"
        />
      );
    }
    if (stamp === 'flower') {
      return (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={100 + Math.cos((deg * Math.PI) / 180) * 10}
              cy={100 + Math.sin((deg * Math.PI) / 180) * 10}
              r="5.5"
              fill="#fffdf5"
              stroke="#6c4d2d"
              strokeWidth="1.6"
            />
          ))}
          <circle cx="100" cy="100" r="6" fill="#ffd24d" stroke="#855a14" strokeWidth="1.8" />
        </g>
      );
    }
    return (
      <g>
        <path d="M94 94 L106 94 L100 114 Z" fill="#ff8433" stroke="#7d3b10" strokeWidth="2" />
        <path d="M96 93 Q100 84 104 93" fill="#59a84f" stroke="#2c5e27" strokeWidth="1.8" />
      </g>
    );
  };

  return (
    <svg viewBox="0 0 200 185" className="h-44 w-48 sm:h-52 sm:w-56 select-none">
      {/* Warm studio pedestal shadow */}
      <ellipse cx="100" cy="164" rx="64" ry="12" fill="#e6d6bc" />
      <ellipse cx="100" cy="160" rx="54" ry="8" fill="#d4be9b" />

      {shape === 'teapot' && (
        <g>
          <path
            d="M142 96 Q168 94 166 116 Q164 132 140 132"
            fill="none"
            stroke={c2}
            strokeWidth="10"
            strokeLinecap="round"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
          <path
            d="M58 112 Q34 100 36 82 L48 86 Q48 98 62 104 Z"
            fill={c2}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
          <ellipse
            cx="100"
            cy="114"
            rx="46"
            ry="38"
            fill={c0}
            stroke="#4d321c"
            strokeWidth="3.5"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <path
            d="M68 82 Q100 66 132 82 Z"
            fill={c1}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <circle
            cx="100"
            cy="68"
            r="9"
            fill={c1}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
        </g>
      )}

      {shape === 'lantern' && (
        <g>
          <rect
            x="88"
            y="134"
            width="24"
            height="24"
            rx="6"
            fill={c2}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
          <ellipse
            cx="100"
            cy="156"
            rx="34"
            ry="9"
            fill={c2}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
          <ellipse
            cx="100"
            cy="104"
            rx="36"
            ry="38"
            fill={c0}
            stroke="#4d321c"
            strokeWidth="3.5"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <path
            d="M58 84 Q100 42 142 84 Q100 94 58 84 Z"
            fill={c1}
            stroke="#4d321c"
            strokeWidth="3.5"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <rect
            x="95"
            y="44"
            width="10"
            height="18"
            rx="4"
            fill={c1}
            stroke="#4d321c"
            strokeWidth="2.8"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
        </g>
      )}

      {shape === 'wreath' && (
        <g>
          <circle
            cx="100"
            cy="96"
            r="46"
            fill="none"
            stroke={c0}
            strokeWidth="24"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <circle cx="100" cy="96" r="58" fill="none" stroke="#3c5e35" strokeWidth="3" />
          <circle cx="100" cy="96" r="34" fill="none" stroke="#3c5e35" strokeWidth="3" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={100 + Math.cos((deg * Math.PI) / 180) * 46}
              cy={96 + Math.sin((deg * Math.PI) / 180) * 46}
              r="8.5"
              fill={c2}
              stroke="#5c3d1e"
              strokeWidth="2.4"
              className={zoneCls(2)}
              onClick={() => onSelectZone?.(2)}
            />
          ))}
          <path
            d="M80 142 L100 132 L120 142 L114 158 L100 148 L86 158 Z"
            fill={c1}
            stroke="#5e2a2c"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
        </g>
      )}

      {shape === 'planter' && (
        <g>
          <ellipse
            cx="76"
            cy="72"
            rx="24"
            ry="14"
            transform="rotate(-24 76 72)"
            fill={c1}
            stroke="#2c582b"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <ellipse
            cx="124"
            cy="72"
            rx="24"
            ry="14"
            transform="rotate(24 124 72)"
            fill={c1}
            stroke="#2c582b"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <ellipse
            cx="100"
            cy="58"
            rx="16"
            ry="26"
            fill={c1}
            stroke="#2c582b"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <path
            d="M64 92 L136 92 L124 156 L76 156 Z"
            fill={c0}
            stroke="#4d321c"
            strokeWidth="3.5"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <rect
            x="58"
            y="84"
            width="84"
            height="16"
            rx="6"
            fill={c2}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
        </g>
      )}

      {shape === 'jar' && (
        <g>
          <rect
            x="60"
            y="74"
            width="80"
            height="82"
            rx="22"
            fill={c0}
            stroke="#4d321c"
            strokeWidth="3.5"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <rect
            x="66"
            y="60"
            width="68"
            height="18"
            rx="8"
            fill={c1}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <circle
            cx="100"
            cy="52"
            r="10"
            fill={c1}
            stroke="#4d321c"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <circle
            cx="100"
            cy="115"
            r="22"
            fill={c2}
            stroke="#4d321c"
            strokeWidth="2.8"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
        </g>
      )}

      {shape === 'clock' && (
        <g>
          <rect
            x="62"
            y="68"
            width="76"
            height="84"
            rx="8"
            fill={c0}
            stroke="#422614"
            strokeWidth="3.5"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <path
            d="M46 74 L100 32 L154 74 Z"
            fill={c2}
            stroke="#422614"
            strokeWidth="3.5"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
          <circle
            cx="100"
            cy="108"
            r="24"
            fill={c1}
            stroke="#422614"
            strokeWidth="3"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <line x1="100" y1="108" x2="100" y2="92" stroke="#422614" strokeWidth="3" strokeLinecap="round" />
          <line x1="100" y1="108" x2="112" y2="112" stroke="#422614" strokeWidth="3" strokeLinecap="round" />
          <circle cx="88" cy="158" r="7" fill={c2} stroke="#422614" strokeWidth="2.5" />
          <circle cx="112" cy="158" r="7" fill={c2} stroke="#422614" strokeWidth="2.5" />
        </g>
      )}

      {shape === 'rug' && (
        <g>
          <ellipse
            cx="100"
            cy="104"
            rx="68"
            ry="44"
            fill={c1}
            stroke="#305620"
            strokeWidth="3.5"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <ellipse
            cx="100"
            cy="104"
            rx="58"
            ry="34"
            fill={c0}
            stroke={c2}
            strokeWidth="4"
            strokeDasharray="7 5"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <circle cx="84" cy="94" r="5" fill="#1e2b18" />
          <circle cx="116" cy="94" r="5" fill="#1e2b18" />
          <circle cx="85.5" cy="92.5" r="1.8" fill="#ffffff" />
          <circle cx="117.5" cy="92.5" r="1.8" fill="#ffffff" />
          <path d="M88 110 Q100 122 112 110" fill="none" stroke="#1e2b18" strokeWidth="3.2" strokeLinecap="round" />
          <circle
            cx="72"
            cy="104"
            r="5"
            fill={c2}
            opacity="0.7"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
          <circle
            cx="128"
            cy="104"
            r="5"
            fill={c2}
            opacity="0.7"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
        </g>
      )}

      {shape === 'jukebox' && (
        <g>
          <path
            d="M54 156 L54 88 A46 46 0 0 1 146 88 L146 156 Z"
            fill={c1}
            stroke="#422214"
            strokeWidth="3.5"
            className={zoneCls(1)}
            onClick={() => onSelectZone?.(1)}
          />
          <path
            d="M66 152 L66 90 A34 34 0 0 1 134 90 L134 152 Z"
            fill={c0}
            stroke="#422214"
            strokeWidth="3"
            className={zoneCls(0)}
            onClick={() => onSelectZone?.(0)}
          />
          <circle cx="100" cy="88" r="18" fill="#1e2228" stroke={c2} strokeWidth="3" />
          <circle cx="100" cy="88" r="6" fill="#ff7436" />
          <rect
            x="74"
            y="116"
            width="52"
            height="28"
            rx="6"
            fill={c2}
            stroke="#422214"
            strokeWidth="2.6"
            className={zoneCls(2)}
            onClick={() => onSelectZone?.(2)}
          />
          <line x1="80" y1="125" x2="120" y2="125" stroke="#422214" strokeWidth="2.2" />
          <line x1="80" y1="134" x2="120" y2="134" stroke="#422214" strokeWidth="2.2" />
        </g>
      )}

      {renderStamp()}

      {/* Polished studio luster sparkles */}
      {polishPct >= 35 && (
        <g fill="#fff8c9" stroke="#e0a422" strokeWidth="1.2">
          <path d="M52 52 L56 62 L66 66 L56 70 L52 80 L48 70 L38 66 L48 62 Z" opacity={Math.min(1, polishPct / 80)} />
          {polishPct >= 70 && (
            <path d="M148 44 L151 52 L159 55 L151 58 L148 66 L145 58 L137 55 L145 52 Z" />
          )}
        </g>
      )}
    </svg>
  );
}

export function CraftStudioModal({ ownedDecorIds, onCraftComplete, onClose }: CraftStudioModalProps) {
  const ownedSet = useMemo(() => new Set(ownedDecorIds), [ownedDecorIds]);
  const [craftedCount, setCraftedCount] = useState<number>(() => readCraftedCount());
  const [selectedRecipe, setSelectedRecipe] = useState<CraftRecipe | null>(null);
  const [stage, setStage] = useState<'pick' | 'carve' | 'paint' | 'polish' | 'done'>('pick');

  // Stage 1: Shape & Carve moving needle
  const [needlePos, setNeedlePos] = useState(15);
  const needlePosRef = useRef(15);
  const needleDirRef = useRef(1);
  const [carveHits, setCarveHits] = useState<Array<'perfect' | 'good' | 'ok'>>([]);

  // Stage 2: Paint & Stamp
  const [zoneColors, setZoneColors] = useState<[string, string, string]>(['#ee8742', '#5ea658', '#f6c85e']);
  const [activeZone, setActiveZone] = useState<0 | 1 | 2>(0);
  const [selectedStamp, setSelectedStamp] = useState<StampId>('star');
  const [paintChanges, setPaintChanges] = useState(0);

  // Stage 3: Glaze & Polish
  const [polishPct, setPolishPct] = useState(0);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  // Animate carving needle while on 'carve' stage
  useEffect(() => {
    if (stage !== 'carve') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = 92 + carveHits.length * 24;
      let next = needlePosRef.current + needleDirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        needleDirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        needleDirRef.current = 1;
      }
      needlePosRef.current = next;
      setNeedlePos(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, carveHits.length]);

  const startProject = (recipe: CraftRecipe) => {
    setSelectedRecipe(recipe);
    setZoneColors([...recipe.defaultColors]);
    setActiveZone(0);
    setSelectedStamp('star');
    setPaintChanges(0);
    setCarveHits([]);
    needlePosRef.current = 18;
    needleDirRef.current = 1;
    setNeedlePos(18);
    setPolishPct(0);
    setRewardClaimed(false);
    setStage('carve');
  };

  const handleCarveStrike = () => {
    const dist = Math.abs(needlePosRef.current - 50);
    const grade: 'perfect' | 'good' | 'ok' = dist <= 12 ? 'perfect' : dist <= 24 ? 'good' : 'ok';
    const next = [...carveHits, grade];
    setCarveHits(next);
    if (next.length >= 3) {
      setTimeout(() => setStage('paint'), 320);
    }
  };

  const handleApplyPaint = (hex: string) => {
    setZoneColors((prev) => {
      const copy: [string, string, string] = [prev[0], prev[1], prev[2]];
      copy[activeZone] = hex;
      return copy;
    });
    setPaintChanges((c) => c + 1);
  };

  const handlePolishTap = () => {
    setPolishPct((prev) => {
      const next = Math.min(100, prev + 17);
      if (next >= 100 && prev < 100) {
        setTimeout(() => {
          setStage('done');
          setCraftedCount((cur) => {
            const updated = cur + 1;
            saveCraftedCount(updated);
            return updated;
          });
        }, 280);
      }
      return next;
    });
  };

  const computeReward = (): CraftStudioRewardPayload | null => {
    if (!selectedRecipe) return null;
    const scorePts =
      carveHits.reduce((acc, h) => acc + (h === 'perfect' ? 2 : h === 'good' ? 1 : 0), 0) +
      (paintChanges >= 1 ? 1 : 0);
    const stars = scorePts >= 5 ? 3 : scorePts >= 3 ? 2 : 1;
    const carrots = selectedRecipe.baseCarrots + stars * 6;
    const goldenCarrots = stars === 3 ? 1 : 0;
    const xp = 35 + stars * 20;
    return {
      recipeId: selectedRecipe.id,
      recipeName: selectedRecipe.name,
      unlockDecorId: selectedRecipe.unlockDecorId,
      stars,
      carrots,
      goldenCarrots,
      xp,
    };
  };

  const finalReward = stage === 'done' ? computeReward() : null;
  const isNewUnlock = selectedRecipe ? !ownedSet.has(selectedRecipe.unlockDecorId) : false;

  const handleClaim = () => {
    if (!finalReward || rewardClaimed) return;
    setRewardClaimed(true);
    onCraftComplete(finalReward);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-[3px] border-[#b78550] bg-[#fffaf0] text-[#24402b] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#e8d5b7] bg-[#f7ead1] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e37d41] text-white shadow-sm">
              <Hammer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl leading-tight text-[#3d2614] sm:text-2xl">
                Craft Studio Workshop
              </h2>
              <p className="text-xs font-bold text-[#6e5135]">
                Carve, paint &amp; glaze handmade Burrow furniture · {craftedCount} crafted
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Craft Studio"
            className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#d4b892] bg-[#fffdf7] text-[#5e3d21] hover:bg-[#f2e2c7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Bar when crafting */}
        {stage !== 'pick' && selectedRecipe && (
          <div className="flex items-center justify-center gap-2 border-b border-[#ecdcc3] bg-[#fdf5e6] px-4 py-2 text-xs font-extrabold">
            {(['carve', 'paint', 'polish', 'done'] as const).map((s, idx) => {
              const labels = ['1. Shape & Carve', '2. Paint & Stamp', '3. Glaze & Polish', '4. Reveal'];
              const order = ['carve', 'paint', 'polish', 'done'];
              const activeIdx = order.indexOf(stage);
              const isDone = idx < activeIdx;
              const isCur = idx === activeIdx;
              return (
                <div
                  key={s}
                  className={`rounded-xl px-2.5 py-1 ${
                    isCur
                      ? 'bg-[#e37d41] text-white shadow-xs'
                      : isDone
                        ? 'bg-[#d9efd3] text-[#285e2c]'
                        : 'bg-[#efe4d0] text-[#7c654d]'
                  }`}
                >
                  {labels[idx]}
                </div>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {stage === 'pick' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#5a422b]">
                  Pick a project to craft by hand! Unowned projects unlock straight into your Burrow Decor Collection.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CRAFT_RECIPES.map((r) => {
                  const owned = ownedSet.has(r.unlockDecorId);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => startProject(r)}
                      className="group flex items-center gap-3 rounded-2xl border-2 border-[#e0caa6] bg-[#fffdf8] p-3 text-left transition hover:border-[#d97a41] hover:bg-[#fff7e8] hover:shadow-md"
                    >
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#ebdabf] bg-[#faf0dc]">
                        <svg viewBox="0 0 200 185" className="h-14 w-14">
                          <circle cx="100" cy="95" r="68" fill={r.defaultColors[0]} opacity="0.22" />
                          <circle cx="100" cy="95" r="42" fill={r.defaultColors[0]} stroke="#4d321c" strokeWidth="6" />
                          <circle cx="118" cy="75" r="18" fill={r.defaultColors[1]} stroke="#4d321c" strokeWidth="5" />
                          <circle cx="82" cy="116" r="14" fill={r.defaultColors[2]} stroke="#4d321c" strokeWidth="5" />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-extrabold text-[#2f1f10]">{r.name}</span>
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-[#70563c]">{r.subtitle}</p>
                        <div className="mt-1.5 flex items-center gap-2 text-[11px] font-extrabold">
                          {!owned ? (
                            <span className="rounded-lg bg-[#dff4d8] px-2 py-0.5 text-[#22642a]">
                              Unlocks New Decor!
                            </span>
                          ) : (
                            <span className="rounded-lg bg-[#f3e6cf] px-2 py-0.5 text-[#75532c]">
                              Owned · +{r.baseCarrots + 12} Carrots
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {stage === 'carve' && selectedRecipe && (
            <div className="flex flex-col items-center gap-4">
              <div className="text-center">
                <h3 className="font-display text-xl text-[#3d2614]">
                  Shape Your {selectedRecipe.name}
                </h3>
                <p className="text-xs font-bold text-[#6e5135]">
                  Tap Carve when the chisel hits the golden sweet spot! ({carveHits.length}/3 strikes)
                </p>
              </div>

              <div className="flex items-center justify-center rounded-3xl border-2 border-[#e8d5b7] bg-[#fdf5e5] px-8 py-3">
                <CraftPiecePreview
                  shape={selectedRecipe.shape}
                  colors={zoneColors}
                  stamp="none"
                  polishPct={0}
                  activeZone={-1}
                />
              </div>

              {/* Timing bar */}
              <div className="w-full max-w-md">
                <div className="relative h-10 overflow-hidden rounded-2xl border-2 border-[#b78550] bg-[#efe1c6]">
                  {/* Good zone */}
                  <div className="absolute inset-y-0 left-[26%] w-[48%] bg-[#c6e8b8]" />
                  {/* Perfect center sweet spot */}
                  <div className="absolute inset-y-0 left-[38%] w-[24%] bg-[#f5c84c]" />
                  <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-[#9c6412]" />
                  {/* Moving chisel indicator */}
                  <div
                    className="absolute top-1 bottom-1 w-3.5 -translate-x-1/2 rounded-full border-2 border-[#3d2614] bg-[#fffdf7] shadow"
                    style={{ left: `${needlePos}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-center gap-2">
                  {[0, 1, 2].map((i) => {
                    const hit = carveHits[i];
                    return (
                      <div
                        key={i}
                        className={`flex h-8 w-24 items-center justify-center rounded-xl border text-xs font-extrabold ${
                          hit === 'perfect'
                            ? 'border-[#d4961a] bg-[#fff0b3] text-[#8a5508]'
                            : hit === 'good'
                              ? 'border-[#5ea658] bg-[#ddf3d6] text-[#286327]'
                              : hit === 'ok'
                                ? 'border-[#c4a684] bg-[#f3e6d0] text-[#6d4f32]'
                                : 'border-[#e0cdb1] bg-[#faf3e6] text-[#9b8267]'
                        }`}
                      >
                        {hit === 'perfect' ? 'Perfect!' : hit === 'good' ? 'Great!' : hit === 'ok' ? 'Nice' : `Strike ${i + 1}`}
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCarveStrike}
                disabled={carveHits.length >= 3}
                className="flex items-center gap-2 rounded-2xl border-b-4 border-[#a64f1d] bg-[#e67838] px-8 py-3 font-display text-lg text-white shadow-md transition active:translate-y-0.5 disabled:opacity-60"
              >
                <Hammer className="h-5 w-5" />
                Carve Now!
              </button>
            </div>
          )}

          {stage === 'paint' && selectedRecipe && (
            <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-2">
              <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-[#e8d5b7] bg-[#fdf5e5] p-4">
                <CraftPiecePreview
                  shape={selectedRecipe.shape}
                  colors={zoneColors}
                  stamp={selectedStamp}
                  polishPct={10}
                  activeZone={activeZone}
                  onSelectZone={(z) => setActiveZone(z)}
                  interactive
                />
                <div className="flex flex-wrap justify-center gap-1.5">
                  {selectedRecipe.zoneLabels.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setActiveZone(idx as 0 | 1 | 2)}
                      className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-extrabold ${
                        activeZone === idx
                          ? 'border-[#d97a41] bg-[#fff0d8] text-[#592b0e]'
                          : 'border-[#dfd0b8] bg-[#fffdf8] text-[#6d5239]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/25"
                        style={{ backgroundColor: zoneColors[idx] }}
                      />
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-[#3d2614]">
                    <Palette className="h-4 w-4 text-[#d97a41]" />
                    Paint Color ({selectedRecipe.zoneLabels[activeZone]})
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {PAINT_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => handleApplyPaint(sw.hex)}
                        title={sw.name}
                        className={`flex h-11 items-center justify-center rounded-xl border-2 transition hover:scale-105 ${
                          zoneColors[activeZone] === sw.hex
                            ? 'border-[#2f1f10] ring-2 ring-[#f4c04e]'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      >
                        {zoneColors[activeZone] === sw.hex && (
                          <Check className="h-4 w-4 text-white drop-shadow" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-[#3d2614]">
                    <Wand2 className="h-4 w-4 text-[#d97a41]" />
                    Decorative Stamp
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {STAMPS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSelectedStamp(st.id)}
                        className={`rounded-xl border-2 px-2 py-2 text-xs font-extrabold transition ${
                          selectedStamp === st.id
                            ? 'border-[#d97a41] bg-[#ffeed6] text-[#592b0e]'
                            : 'border-[#e0cdb1] bg-[#fffdf8] text-[#6d5239] hover:bg-[#faf0df]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStage('polish')}
                  className="mt-1 flex items-center justify-center gap-2 rounded-2xl border-b-4 border-[#2f7539] bg-[#4ea358] px-6 py-3 font-display text-lg text-white shadow-md transition active:translate-y-0.5"
                >
                  <Sparkles className="h-5 w-5" />
                  Next: Glaze &amp; Polish
                </button>
              </div>
            </div>
          )}

          {stage === 'polish' && selectedRecipe && (
            <div className="flex flex-col items-center gap-4">
              <div className="text-center">
                <h3 className="font-display text-xl text-[#3d2614]">
                  Glaze &amp; Polish to a Shine!
                </h3>
                <p className="text-xs font-bold text-[#6e5135]">
                  Tap the button (or your craft piece) rapidly to buff out a studio finish!
                </p>
              </div>

              <button
                type="button"
                onClick={handlePolishTap}
                className="flex items-center justify-center rounded-3xl border-2 border-[#e8d5b7] bg-[#fdf5e5] px-8 py-3 transition active:scale-95"
              >
                <CraftPiecePreview
                  shape={selectedRecipe.shape}
                  colors={zoneColors}
                  stamp={selectedStamp}
                  polishPct={polishPct}
                  activeZone={-1}
                />
              </button>

              <div className="w-full max-w-md">
                <div className="mb-1 flex justify-between text-xs font-extrabold text-[#5d4229]">
                  <span>Studio Glaze Luster</span>
                  <span>{polishPct}%</span>
                </div>
                <div className="h-5 overflow-hidden rounded-full border-2 border-[#c7995e] bg-[#f2e5ce]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#f0a23a] via-[#f7cf54] to-[#5ec468] transition-all duration-150"
                    style={{ width: `${polishPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handlePolishTap}
                className="flex items-center gap-2 rounded-2xl border-b-4 border-[#b57a17] bg-[#f0b438] px-8 py-3 font-display text-lg text-[#3b2307] shadow-md transition active:translate-y-0.5"
              >
                <Sparkles className="h-5 w-5" />
                Buff &amp; Shine!
              </button>
            </div>
          )}

          {stage === 'done' && selectedRecipe && finalReward && (
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-8 w-8 ${
                      n <= finalReward.stars
                        ? 'fill-[#f5be35] text-[#b3780e]'
                        : 'fill-[#e6dbc8] text-[#c7b89f]'
                    }`}
                  />
                ))}
              </div>
              <div>
                <h3 className="font-display text-2xl text-[#3d2614]">
                  {finalReward.stars === 3
                    ? 'Masterpiece Crafted!'
                    : finalReward.stars === 2
                      ? 'Fine Handmade Craft!'
                      : 'Cozy Handmade Craft!'}
                </h3>
                <p className="mt-0.5 text-sm font-bold text-[#6e5135]">
                  {selectedRecipe.name}
                </p>
              </div>

              <div className="rounded-3xl border-2 border-[#e5c47c] bg-[#fff5db] px-8 py-3 shadow-inner">
                <CraftPiecePreview
                  shape={selectedRecipe.shape}
                  colors={zoneColors}
                  stamp={selectedStamp}
                  polishPct={100}
                  activeZone={-1}
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
                <span className="rounded-xl border border-[#e0b87a] bg-[#fff1d6] px-3 py-1.5 text-[#8c4712]">
                  +{finalReward.carrots} Carrots
                </span>
                {finalReward.goldenCarrots > 0 && (
                  <span className="rounded-xl border border-[#deb13c] bg-[#fff4c2] px-3 py-1.5 text-[#8c5c05]">
                    +{finalReward.goldenCarrots} Golden Carrot
                  </span>
                )}
                <span className="rounded-xl border border-[#a8d6a0] bg-[#e2f5de] px-3 py-1.5 text-[#22642a]">
                  +{finalReward.xp} XP
                </span>
                {isNewUnlock && (
                  <span className="rounded-xl border border-[#8cc5e8] bg-[#e0f3ff] px-3 py-1.5 text-[#175982]">
                    New Burrow Decor Unlocked!
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {!rewardClaimed ? (
                  <button
                    type="button"
                    onClick={handleClaim}
                    className="rounded-2xl border-b-4 border-[#2b6f36] bg-[#49a355] px-8 py-3 font-display text-lg text-white shadow-md transition active:translate-y-0.5"
                  >
                    Claim Creation &amp; Rewards!
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setStage('pick')}
                      className="rounded-2xl border-b-4 border-[#a64f1d] bg-[#e67838] px-6 py-2.5 font-display text-base text-white shadow-md"
                    >
                      Craft Another Piece
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-2xl border-2 border-[#cbb28d] bg-[#fffdf8] px-6 py-2.5 text-sm font-extrabold text-[#5a3d20] hover:bg-[#f5ead6]"
                    >
                      Back to Studio
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
