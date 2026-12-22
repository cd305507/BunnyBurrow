import {
  HopRunBestRecord,
  HopRunJudgeCard,
  HopRunJudgeDef,
  HopRunJudgeReaction,
  HopRunMode,
  HopRunRewardPayload,
  HopRunStats,
  JudgeMood,
  MedalTier,
} from './types';

export const HOP_RUN_BEST_STORAGE_KEY = 'bunnyburrow_hoprun_best_v1';

export const HOP_RUN_JUDGES: HopRunJudgeDef[] = [
  {
    id: 'willow',
    name: 'Judge Willow',
    role: 'Technique',
    accentHex: '#258a54',
    badgeBgHex: '#e6f7ed',
    appearance: {
      furColor: 'cream',
      earStyle: 'upright',
      scarfColor: 'clover',
      hatStyle: 'straw',
      earAccessory: 'none',
      packStyle: 'none',
      glasses: 'round_specs',
      outfit: 'denim_overalls',
      eyeColor: 'emerald',
    },
  },
  {
    id: 'barnaby',
    name: 'Judge Barnaby',
    role: 'Flow & Speed',
    accentHex: '#d47c12',
    badgeBgHex: '#fff4de',
    appearance: {
      furColor: 'cinnamon',
      earStyle: 'lop',
      scarfColor: 'sunflower',
      hatStyle: 'acorn_cap',
      earAccessory: 'none',
      packStyle: 'none',
      glasses: 'none',
      outfit: 'cozy_cardigan',
      eyeColor: 'espresso',
    },
  },
  {
    id: 'poppy',
    name: 'Judge Poppy',
    role: 'Showmanship',
    accentHex: '#cc455c',
    badgeBgHex: '#fdecef',
    appearance: {
      furColor: 'peach',
      earStyle: 'perky',
      scarfColor: 'berry',
      hatStyle: 'beret',
      earAccessory: 'ribbon_bows',
      packStyle: 'none',
      glasses: 'none',
      outfit: 'starlight_cloak',
      eyeColor: 'sky',
    },
  },
];

function clampScore(v: number): number {
  return Math.round(Math.max(0.5, Math.min(10, v)) * 10) / 10;
}

export function getMedalForJudgeScore(avg: number): MedalTier {
  if (avg >= 9.0) return 'champion';
  if (avg >= 7.7) return 'gold';
  if (avg >= 6.0) return 'silver';
  return 'bronze';
}

export function getMedalMeta(tier: MedalTier): {
  label: string;
  bgHex: string;
  textHex: string;
  borderHex: string;
} {
  switch (tier) {
    case 'champion':
      return {
        label: 'Ribbon Champion',
        bgHex: '#fff5d6',
        textHex: '#8a4c00',
        borderHex: '#e8a922',
      };
    case 'gold':
      return {
        label: 'Gold Medal',
        bgHex: '#fef8dc',
        textHex: '#946200',
        borderHex: '#eab308',
      };
    case 'silver':
      return {
        label: 'Silver Medal',
        bgHex: '#f1f5f9',
        textHex: '#334155',
        borderHex: '#94a3b8',
      };
    default:
      return {
        label: 'Bronze Medal',
        bgHex: '#fdf0e6',
        textHex: '#7c3a14',
        borderHex: '#d9844c',
      };
  }
}

export function evaluateJudges(stats: HopRunStats): {
  cards: HopRunJudgeCard[];
  average: number;
  medalTier: MedalTier;
} {
  const completionRatio =
    stats.targetDistanceM > 0 ? Math.min(1, stats.distanceM / stats.targetDistanceM) : 0.65;

  // Judge 1 — Technique (clean jumps, minimal stumbles, finish precision)
  const techRaw =
    5.2 +
    Math.min(2.8, stats.cleanJumpCount * 0.28) +
    (stats.finishedCourse ? 1.7 : completionRatio * 1.1) -
    stats.stumbles * 0.95 -
    stats.mudHits * 0.35;
  const techScore = clampScore(techRaw);

  // Judge 2 — Flow & Speed (combo streaks, uptime, pace)
  const uptimeRatio = stats.elapsedSec > 0 ? Math.min(1, stats.comboUptimeSec / stats.elapsedSec) : 0;
  const flowRaw =
    4.9 +
    Math.min(2.4, stats.maxCombo * 0.17) +
    uptimeRatio * 2.0 +
    (stats.finishedCourse ? 0.8 : completionRatio * 0.6) -
    stats.mudHits * 0.45 -
    stats.stumbles * 0.3;
  const flowScore = clampScore(flowRaw);

  // Judge 3 — Showmanship (close-call dodges, golden carrots, ribbons, flair)
  const showRaw =
    5.0 +
    Math.min(2.6, stats.closeCallCount * 0.42) +
    Math.min(2.2, stats.goldenCarrotsCollected * 0.12 + stats.ribbonsCollected * 0.36) +
    (stats.maxCombo >= 10 ? 0.5 : 0) -
    stats.stumbles * 0.25;
  const showScore = clampScore(showRaw);

  const techQuip =
    stats.stumbles === 0 && stats.finishedCourse
      ? 'Flawless hoofwork—not a single clipped hurdle!'
      : techScore >= 8.5
        ? 'Crisp takeoff angles and velvet-soft landings!'
        : techScore >= 6.5
          ? 'Solid form over the hay bales—tighten those edges!'
          : 'A few bumpy hops, but plenty of heart out there!';

  const flowQuip =
    stats.maxCombo >= 14
      ? 'Blistering x5 rhythm—you practically flew past the stands!'
      : flowScore >= 8.5
        ? 'Smooth lane transitions and championship cadence!'
        : flowScore >= 6.5
          ? 'Steady stride down the straightaway—keep chaining streaks!'
          : 'Catching mud slowed your groove—dodge wide next heat!';

  const showQuip =
    stats.closeCallCount >= 4 && stats.ribbonsCollected >= 3
      ? 'The whole grandstand gasped—pure arena magic!'
      : showScore >= 8.5
        ? 'Dazzling close calls and ribbons gleaming in the sun!'
        : showScore >= 6.5
          ? 'Great crowd energy! Chase those high-arc ribbons!'
          : 'Try skimming close to carts for extra crowd cheers!';

  const cards: HopRunJudgeCard[] = [
    { judge: HOP_RUN_JUDGES[0], score: techScore, quip: techQuip, revealed: false },
    { judge: HOP_RUN_JUDGES[1], score: flowScore, quip: flowQuip, revealed: false },
    { judge: HOP_RUN_JUDGES[2], score: showScore, quip: showQuip, revealed: false },
  ];

  const average = Math.round(((techScore + flowScore + showScore) / 3) * 10) / 10;
  return {
    cards,
    average,
    medalTier: getMedalForJudgeScore(average),
  };
}

export function buildRewardPayload(
  stats: HopRunStats,
  judgeAverage: number,
  medalTier: MedalTier,
  mode: HopRunMode,
  isNewBest: boolean,
): HopRunRewardPayload {
  const medalBonus =
    medalTier === 'champion' ? 280 : medalTier === 'gold' ? 180 : medalTier === 'silver' ? 110 : 60;
  const scoreEarned = Math.max(80, Math.round(stats.score * 0.22 + medalBonus));
  const xpEarned = Math.max(
    25,
    Math.round(
      (stats.finishedCourse ? 65 : 25) +
        judgeAverage * 7.5 +
        stats.cleanJumpCount * 2 +
        stats.closeCallCount * 3,
    ),
  );
  const carrotsEarned = Math.max(
    4,
    Math.round(6 + stats.goldenCarrotsCollected * 0.6 + (medalTier === 'champion' ? 10 : medalTier === 'gold' ? 6 : 3)),
  );
  const goldenCarrotsEarned =
    medalTier === 'champion' ? 2 : medalTier === 'gold' ? 1 : stats.ribbonsCollected >= 6 ? 1 : 0;

  return {
    scoreEarned,
    xpEarned,
    carrotsEarned,
    goldenCarrotsEarned,
    judgeAverage,
    medalTier,
    isNewBest,
    mode,
    finishedCourse: stats.finishedCourse,
    rawRunScore: stats.score,
  };
}

export function pickLiveJudgeReaction(
  event: 'clean' | 'close_call' | 'combo_up' | 'ribbon' | 'stumble' | 'mud' | 'finish',
  value = 0,
): HopRunJudgeReaction {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  let judgeId: HopRunJudgeDef['id'] = 'willow';
  let mood: JudgeMood = 'happy';
  let text = 'Nice!';

  if (event === 'clean') {
    judgeId = 'willow';
    mood = value >= 4 ? 'impressed' : 'happy';
    text = pick(['Clean form!', 'Crisp hop!', 'Spot-on landing!']);
  } else if (event === 'close_call') {
    judgeId = 'poppy';
    mood = 'cheering';
    text = pick(['Whoa—close call!', 'Daring dodge!', 'Crowd went wild!']);
  } else if (event === 'combo_up') {
    judgeId = 'barnaby';
    mood = 'cheering';
    text = value >= 5 ? 'MAX x5 FLOW!' : `Streak x${value}!`;
  } else if (event === 'ribbon') {
    judgeId = 'poppy';
    mood = 'impressed';
    text = pick(['Shiny ribbon!', 'High-arc flair!', 'Pure showmanship!']);
  } else if (event === 'stumble') {
    judgeId = 'willow';
    mood = 'wince';
    text = pick(['Careful paws!', 'Oof—reset rhythm!', 'Shake it off!']);
  } else if (event === 'mud') {
    judgeId = 'barnaby';
    mood = 'wince';
    text = pick(['Splishy mud!', 'Slick patch!', 'Keep pushing!']);
  } else {
    judgeId = 'poppy';
    mood = 'cheering';
    text = pick(['Grand finish!', 'Take a bow!', 'Scores incoming!']);
  }

  return { judgeId, mood, text, createdAt: Date.now() };
}

export function loadHopRunBest(): HopRunBestRecord {
  try {
    const raw = localStorage.getItem(HOP_RUN_BEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HopRunBestRecord>;
      const lastMode: HopRunMode = parsed.lastMode === 'endless' ? 'endless' : 'championship';
      const rawStage = Math.round(Number(parsed.lastStage) || 1);
      const lastStage: 1 | 2 | 3 = rawStage >= 3 ? 3 : rawStage === 2 ? 2 : 1;
      return {
        bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.round(parsed.bestScore)) : 0,
        bestAverageJudge: typeof parsed.bestAverageJudge === 'number' && Number.isFinite(parsed.bestAverageJudge) ? Math.max(0, Math.min(10, parsed.bestAverageJudge)) : 0,
        bestChampionshipSec: typeof parsed.bestChampionshipSec === 'number' && Number.isFinite(parsed.bestChampionshipSec) ? parsed.bestChampionshipSec : null,
        bestEndlessDistanceM: typeof parsed.bestEndlessDistanceM === 'number' && Number.isFinite(parsed.bestEndlessDistanceM) ? Math.max(0, Math.round(parsed.bestEndlessDistanceM)) : 0,
        runsCompleted: typeof parsed.runsCompleted === 'number' && Number.isFinite(parsed.runsCompleted) ? Math.max(0, Math.round(parsed.runsCompleted)) : 0,
        lastMode,
        lastStage,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    bestScore: 0,
    bestAverageJudge: 0,
    bestChampionshipSec: null,
    bestEndlessDistanceM: 0,
    runsCompleted: 0,
    lastMode: 'championship',
    lastStage: 1,
  };
}

export function saveHopRunProgress(mode: HopRunMode, stage: 1 | 2 | 3): HopRunBestRecord {
  const prev = loadHopRunBest();
  const next: HopRunBestRecord = {
    ...prev,
    lastMode: mode,
    lastStage: stage,
  };
  try {
    localStorage.setItem(HOP_RUN_BEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}

export function saveHopRunBest(
  stats: HopRunStats,
  judgeAverage: number,
  mode: HopRunMode,
): { next: HopRunBestRecord; isNewBest: boolean } {
  const prev = loadHopRunBest();
  const isNewBest = stats.score > prev.bestScore;
  const reachedStage: 1 | 2 | 3 =
    mode === 'championship'
      ? stats.finishedCourse
        ? 1
        : stats.distanceM >= 600
          ? 3
          : stats.distanceM >= 300
            ? 2
            : 1
      : prev.lastStage ?? 1;
  const next: HopRunBestRecord = {
    bestScore: Math.max(prev.bestScore, stats.score),
    bestAverageJudge: Math.max(prev.bestAverageJudge, judgeAverage),
    bestChampionshipSec:
      mode === 'championship' && stats.finishedCourse
        ? prev.bestChampionshipSec === null
          ? Number(stats.elapsedSec.toFixed(1))
          : Math.min(prev.bestChampionshipSec, Number(stats.elapsedSec.toFixed(1)))
        : prev.bestChampionshipSec,
    bestEndlessDistanceM:
      mode === 'endless'
        ? Math.max(prev.bestEndlessDistanceM, Math.round(stats.distanceM))
        : prev.bestEndlessDistanceM,
    runsCompleted: prev.runsCompleted + 1,
    lastMode: mode,
    lastStage: reachedStage,
  };
  try {
    localStorage.setItem(HOP_RUN_BEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return { next, isNewBest };
}
