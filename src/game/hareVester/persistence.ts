import {
  DEFAULT_HARE_VESTER_CONFIG,
  FIELD_PATTERN_ORDER,
  FieldPatternId,
  HareVesterBestRecord,
  HareVesterRewardPayload,
  HareVesterStats,
  RibbonTier,
  WeighInRibbon,
} from './types';

export const HARE_VESTER_BEST_KEY = 'bunnyburrow_harevester_best_v1';

const EMPTY_BEST: HareVesterBestRecord = {
  bestWeightLb: 0,
  bestCleanlinessPct: 0,
  bestSingleBankLb: 0,
  runsCompleted: 0,
  courseBestLb: {},
  lastPattern: 'meadow_oval',
};

export function loadHareVesterBest(): HareVesterBestRecord {
  try {
    const raw = window.localStorage.getItem(HARE_VESTER_BEST_KEY);
    if (!raw) return { ...EMPTY_BEST, courseBestLb: {} };
    const parsed = JSON.parse(raw) as Partial<HareVesterBestRecord>;
    const lastPattern =
      typeof parsed.lastPattern === 'string' &&
      (FIELD_PATTERN_ORDER as string[]).includes(parsed.lastPattern)
        ? (parsed.lastPattern as FieldPatternId)
        : 'meadow_oval';
    return {
      bestWeightLb: typeof parsed.bestWeightLb === 'number' ? Math.max(0, parsed.bestWeightLb) : 0,
      bestCleanlinessPct:
        typeof parsed.bestCleanlinessPct === 'number' ? Math.max(0, parsed.bestCleanlinessPct) : 0,
      bestSingleBankLb:
        typeof parsed.bestSingleBankLb === 'number' ? Math.max(0, parsed.bestSingleBankLb) : 0,
      runsCompleted: typeof parsed.runsCompleted === 'number' ? Math.max(0, parsed.runsCompleted) : 0,
      courseBestLb:
        parsed.courseBestLb && typeof parsed.courseBestLb === 'object'
          ? { ...parsed.courseBestLb }
          : {},
      lastPattern,
    };
  } catch {
    return { ...EMPTY_BEST, courseBestLb: {} };
  }
}

export function saveHareVesterLastPattern(pattern: FieldPatternId): HareVesterBestRecord {
  const prev = loadHareVesterBest();
  const next: HareVesterBestRecord = {
    ...prev,
    lastPattern: pattern,
  };
  try {
    window.localStorage.setItem(HARE_VESTER_BEST_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function saveHareVesterBest(stats: HareVesterStats): {
  record: HareVesterBestRecord;
  isNewBest: boolean;
} {
  const prev = loadHareVesterBest();
  const prevCourseBest = prev.courseBestLb?.[stats.pattern] ?? 0;
  const isNewBest = stats.finalWeightLb > prev.bestWeightLb || stats.finalWeightLb > prevCourseBest;
  const next: HareVesterBestRecord = {
    bestWeightLb: Math.max(prev.bestWeightLb, stats.finalWeightLb),
    bestCleanlinessPct: Math.max(prev.bestCleanlinessPct, stats.cleanlinessPct),
    bestSingleBankLb: Math.max(prev.bestSingleBankLb, stats.biggestSingleBankLb),
    runsCompleted: prev.runsCompleted + 1,
    courseBestLb: {
      ...(prev.courseBestLb ?? {}),
      [stats.pattern]: Math.max(prevCourseBest, Math.round(stats.finalWeightLb)),
    },
    lastPattern: stats.pattern,
  };
  try {
    window.localStorage.setItem(HARE_VESTER_BEST_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return { record: next, isNewBest };
}

export function getRibbonPalette(tier: RibbonTier): {
  bg: string;
  accent: string;
  text: string;
  label: string;
} {
  switch (tier) {
    case 'blue':
      return { bg: '#e3f1ff', accent: '#1e6fd9', text: '#0f3d7a', label: 'BLUE' };
    case 'gold':
      return { bg: '#fff4cf', accent: '#e09a0b', text: '#754c00', label: 'GOLD' };
    case 'silver':
      return { bg: '#f1f5f9', accent: '#7c8b9e', text: '#334155', label: 'SILVER' };
    case 'bronze':
      return { bg: '#fbeee4', accent: '#c9743a', text: '#6e3712', label: 'BRONZE' };
    default:
      return { bg: '#f2ece1', accent: '#afa392', text: '#6c6255', label: '—' };
  }
}

export function evaluateWeighInRibbons(stats: Omit<HareVesterStats, 'ribbonBonusLb' | 'finalWeightLb' | 'beatRival'>): {
  ribbons: WeighInRibbon[];
  ribbonBonusLb: number;
} {
  const cleanTier: RibbonTier =
    stats.cleanlinessPct >= 88
      ? 'blue'
      : stats.cleanlinessPct >= 68
        ? 'gold'
        : stats.cleanlinessPct >= 45
          ? 'silver'
          : stats.cleanlinessPct >= 25
            ? 'bronze'
            : 'none';
  const cleanBonus =
    cleanTier === 'blue' ? 220 : cleanTier === 'gold' ? 140 : cleanTier === 'silver' ? 80 : cleanTier === 'bronze' ? 35 : 0;

  const bankTier: RibbonTier =
    stats.biggestSingleBankLb >= 200
      ? 'blue'
      : stats.biggestSingleBankLb >= 175
        ? 'gold'
        : stats.biggestSingleBankLb >= 125
          ? 'silver'
          : stats.biggestSingleBankLb >= 75
            ? 'bronze'
            : 'none';
  const bankBonus =
    bankTier === 'blue' ? 180 : bankTier === 'gold' ? 120 : bankTier === 'silver' ? 70 : bankTier === 'bronze' ? 30 : 0;

  const crowTier: RibbonTier =
    stats.crowsScattered >= 12
      ? 'blue'
      : stats.crowsScattered >= 8
        ? 'gold'
        : stats.crowsScattered >= 4
          ? 'silver'
          : stats.crowsScattered >= 1
            ? 'bronze'
            : 'none';
  const crowBonus =
    crowTier === 'blue' ? 150 : crowTier === 'gold' ? 100 : crowTier === 'silver' ? 60 : crowTier === 'bronze' ? 25 : 0;

  const cleanDrive = stats.rockHits === 0 && stats.stalksCut >= 40;
  const driveTier: RibbonTier = cleanDrive ? 'blue' : stats.rockHits === 1 && stats.stalksCut >= 40 ? 'silver' : 'none';
  const driveBonus = driveTier === 'blue' ? 150 : driveTier === 'silver' ? 50 : 0;

  const ribbons: WeighInRibbon[] = [
    {
      id: 'cleanliness',
      title: 'Field Cleanliness',
      valueText: `${Math.round(stats.cleanlinessPct)}%`,
      tier: cleanTier,
      bonusLb: cleanBonus,
      unlocked: cleanTier !== 'none',
    },
    {
      id: 'biggest_bank',
      title: 'Biggest Single Bank',
      valueText: `${Math.round(stats.biggestSingleBankLb)} lb`,
      tier: bankTier,
      bonusLb: bankBonus,
      unlocked: bankTier !== 'none',
    },
    {
      id: 'crow_control',
      title: 'Crow Control',
      valueText: `${stats.crowsScattered} scared`,
      tier: crowTier,
      bonusLb: crowBonus,
      unlocked: crowTier !== 'none',
    },
    {
      id: 'clean_drive',
      title: 'Clean Drive',
      valueText: stats.rockHits === 0 ? '0 bumps!' : `${stats.rockHits} bump${stats.rockHits === 1 ? '' : 's'}`,
      tier: driveTier,
      bonusLb: driveBonus,
      unlocked: driveTier !== 'none',
    },
  ];

  const ribbonBonusLb = cleanBonus + bankBonus + crowBonus + driveBonus;
  return { ribbons, ribbonBonusLb };
}

export function buildHareVesterReward(
  stats: HareVesterStats,
  ribbons: WeighInRibbon[],
  isNewBest: boolean,
  rivalBenchmarkLb = DEFAULT_HARE_VESTER_CONFIG.rivalBenchmarkLb,
): HareVesterRewardPayload {
  const ribbonCount = ribbons.filter((r) => r.unlocked).length;
  const blueCount = ribbons.filter((r) => r.tier === 'blue').length;
  const beatRival = stats.finalWeightLb >= rivalBenchmarkLb;

  const scoreEarned = Math.max(
    90,
    Math.round(stats.finalWeightLb * 0.28 + ribbonCount * 45 + (beatRival ? 180 : 0)),
  );
  const xpEarned = Math.max(
    30,
    Math.round(35 + stats.finalWeightLb * 0.045 + ribbonCount * 14 + (beatRival ? 35 : 0)),
  );
  const carrotsEarned = Math.max(
    5,
    Math.round(5 + stats.finalWeightLb / 160 + ribbonCount * 2 + (beatRival ? 5 : 0)),
  );
  const goldenCarrotsEarned =
    (beatRival ? 1 : 0) + (blueCount >= 2 ? 1 : 0) + (stats.cleanlinessPct >= 85 ? 1 : 0);

  return {
    scoreEarned,
    xpEarned,
    carrotsEarned,
    goldenCarrotsEarned,
    finalWeightLb: Math.round(stats.finalWeightLb),
    cleanlinessPct: Math.round(stats.cleanlinessPct),
    ribbonCount,
    isNewBest,
    beatRival,
  };
}
