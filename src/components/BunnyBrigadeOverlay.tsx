import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Carrot,
  Crown,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { BrigadeEngine } from '../game/brigade/engine';
import { loadLastBrigadeStage, loadPausedBrigadeRun } from '../game/brigade/simulation';
import {
  BRIGADE_UPGRADE_COSTS,
  BrigadeHudSnapshot,
  STAGE_CHAPTERS,
  getStageDifficultyLabel,
} from '../game/brigade/types';
import { BrigadeUpgrades, BunnyAppearance, GameSettings } from '../game/types';
import { useViewportLayout } from '../hooks/useViewportLayout';

export interface BunnyBrigadeOverlayProps {
  rescuedBabies: string[];
  playerAppearance: BunnyAppearance;
  bestScore: number;
  bagCarrots: number;
  bagGoldenCarrots: number;
  upgrades: BrigadeUpgrades;
  sunflowerBonus: boolean;
  settings: GameSettings;
  onBuyUpgrade: (key: keyof BrigadeUpgrades) => boolean;
  onFinishRun: (scoreEarned: number, xpEarned: number, bonusCarrots: number) => void;
  onExit: () => void;
  onToggleMute?: () => void;
}

const UPGRADE_META: ReadonlyArray<{
  key: keyof BrigadeUpgrades;
  label: string;
  shortDesc: string;
  currency: 'carrots' | 'golden';
}> = [
  {
    key: 'volley',
    label: 'Rapid Volley',
    shortDesc: 'Faster carrot shots',
    currency: 'carrots',
  },
  {
    key: 'power',
    label: 'Golden Power',
    shortDesc: '+20% damage / lv',
    currency: 'carrots',
  },
  {
    key: 'recruits',
    label: 'Extra Recruits',
    shortDesc: '+2 start bunnies / lv',
    currency: 'golden',
  },
];

function createInitialHud(
  startingSquad: number,
  muted: boolean,
): BrigadeHudSnapshot {
  const paused = loadPausedBrigadeRun();
  const savedLastStage = loadLastBrigadeStage();
  const stageNum = paused?.stage ?? 1;
  const chapter = STAGE_CHAPTERS[(stageNum - 1) % STAGE_CHAPTERS.length];
  return {
    phase: 'ready',
    stageNum,
    difficultyLabel: getStageDifficultyLabel(stageNum),
    chapterName: chapter.name,
    squadCount: paused?.squad ?? startingSquad,
    carrotsEarned: paused?.carrots ?? 0,
    xpEarned: paused?.xp ?? 0,
    stageProgress: paused ? Math.min(1, paused.stageDist / 100) : 0,
    bossActive: false,
    bossHpRatio: 0,
    bossName: 'Boss Badger',
    bossKind: null,
    bossWarningText: null,
    bossShelled: false,
    fireBoostActive: false,
    bannerText: null,
    endReason: 'victory',
    finalStats: {
      score: 0,
      xp: 0,
      bonusCarrots: 0,
      stagesCleared: 0,
      peakSquad: startingSquad,
      defeatedCount: 0,
    },
    pausedSnapshot: paused,
    savedLastStage,
    muted,
    floatCallouts: [],
  };
}

export function BunnyBrigadeOverlay({
  rescuedBabies,
  playerAppearance,
  bestScore,
  bagCarrots,
  bagGoldenCarrots,
  upgrades,
  sunflowerBonus,
  settings,
  onBuyUpgrade,
  onFinishRun,
  onExit,
  onToggleMute,
}: BunnyBrigadeOverlayProps) {
  const viewport = useViewportLayout();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BrigadeEngine | null>(null);

  const onFinishRunRef = useRef(onFinishRun);
  onFinishRunRef.current = onFinishRun;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  const startingSquad =
    2 + rescuedBabies.length + upgrades.recruits * 2 + (sunflowerBonus ? 1 : 0);

  const [hud, setHud] = useState<BrigadeHudSnapshot>(() =>
    createInitialHud(startingSquad, !settings.soundEnabled),
  );

  // Mount & dispose the dedicated 3D Brigade Three.js engine cleanly
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new BrigadeEngine({
      container,
      rescuedBabies,
      playerAppearance,
      upgrades,
      sunflowerBonus,
      muted: !settings.soundEnabled,
      onFinishRun: (score, xp, bonus) => onFinishRunRef.current(score, xp, bonus),
      onHudUpdate: (snapshot) => setHud(snapshot),
      onRequestExit: () => {
        engine.saveIfPlaying();
        onExitRef.current();
      },
    });
    engineRef.current = engine;

    return () => {
      engine.saveIfPlaying();
      engine.dispose();
      engineRef.current = null;
    };
    // Player appearance is constant while Brigade is open; dynamic upgrades/babies sync below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerAppearance]);

  // Sync upgrade & baby count updates without rebuilding the 3D scene
  useEffect(() => {
    engineRef.current?.updateProps(upgrades, rescuedBabies, sunflowerBonus);
  }, [upgrades, rescuedBabies, sunflowerBonus]);

  // Sync audio mute setting
  useEffect(() => {
    engineRef.current?.setMuted(!settings.soundEnabled);
  }, [settings.soundEnabled]);

  const handleExit = () => {
    engineRef.current?.saveIfPlaying();
    onExit();
  };

  const handleStartFresh = () => {
    engineRef.current?.startRunAt(1);
  };

  const handleContinueStage = () => {
    engineRef.current?.startRunAt(hud.savedLastStage);
  };

  const handleResumeSaved = () => {
    engineRef.current?.resumeSavedRun();
  };

  const handlePause = () => {
    engineRef.current?.pauseRun();
  };

  const handleCashOut = () => {
    engineRef.current?.cashOutPausedRun();
  };

  const handleBackToUpgrades = () => {
    engineRef.current?.returnToReady();
  };

  const renderUpgradeRow = (
    meta: (typeof UPGRADE_META)[number],
    compact: boolean,
  ) => {
    const level = upgrades[meta.key];
    const costs = BRIGADE_UPGRADE_COSTS[meta.key];
    const isMax = level >= costs.length;
    const cost = isMax ? 0 : costs[level];
    const affordable =
      !isMax &&
      (meta.currency === 'golden' ? bagGoldenCarrots >= cost : bagCarrots >= cost);

    return (
      <div
        key={meta.key}
        className={`flex items-center justify-between gap-2 rounded-xl border border-[#dfd2b8] bg-[#fffaf0] ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-extrabold text-[#4a321c] truncate ${
                compact ? 'text-xs' : 'text-[13px]'
              }`}
            >
              {meta.label}
            </span>
            <span className="text-[11px] font-bold text-[#8c673c] tabular-nums">
              Lv.{level}/{costs.length}
            </span>
          </div>
          {!compact && (
            <div className="text-[11px] font-semibold text-[#7b5d3e]">
              {meta.shortDesc}
            </div>
          )}
        </div>
        <button
          type="button"
          disabled={!affordable}
          onClick={() => onBuyUpgrade(meta.key)}
          className={`shrink-0 rounded-lg font-extrabold tabular-nums transition active:scale-95 ${
            compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
          } ${
            isMax
              ? 'bg-[#e7decb] text-[#7c6548] cursor-default'
              : affordable
                ? meta.currency === 'golden'
                  ? 'bg-[#eab308] text-[#422006] hover:bg-[#facc15] shadow-sm cursor-pointer'
                  : 'bg-[#f97316] text-white hover:bg-[#ea580c] shadow-sm cursor-pointer'
                : 'bg-[#ece3d2] text-[#a38b6d] cursor-not-allowed'
          }`}
        >
          {isMax
            ? 'MAX'
            : meta.currency === 'golden'
              ? `${cost} Gold`
              : `${cost} Carrots`}
        </button>
      </div>
    );
  };

  const renderActiveHud = () => {
    // 1. iPhone Landscape (ultra-slim single top strip with safe-area horizontal margins)
    if (viewport.isCompactLandscape) {
      return (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2"
          style={{
            paddingTop: 'max(6px, env(safe-area-inset-top))',
            paddingLeft: 'max(10px, env(safe-area-inset-left))',
            paddingRight: 'max(10px, env(safe-area-inset-right))',
          }}
        >
          <div className="flex items-center gap-2 rounded-xl border border-white/30 bg-[#1e2e20]/82 px-2.5 py-1 text-white shadow-sm">
            <span className="text-xs font-extrabold tracking-tight text-[#ffe38f] tabular-nums">
              S{hud.stageNum}
            </span>
            <span className="h-3 w-px bg-white/25" />
            <span className="flex items-center gap-1 text-xs font-extrabold tabular-nums">
              <Users className="h-3.5 w-3.5 text-[#7ef0ff]" />
              {hud.squadCount}
            </span>
            <span className="h-3 w-px bg-white/25" />
            <span className="flex items-center gap-1 text-xs font-extrabold text-[#ffbe6b] tabular-nums">
              <Carrot className="h-3.5 w-3.5 text-[#ff9138]" />
              {hud.carrotsEarned}
            </span>
            {hud.fireBoostActive && (
              <span className="flex items-center gap-0.5 text-[11px] font-black text-[#ffe46b]">
                <Zap className="h-3 w-3" />
                2x
              </span>
            )}
          </div>

          <div className="flex max-w-[230px] flex-1 items-center gap-2 rounded-xl border border-white/25 bg-[#1e2e20]/80 px-2.5 py-1">
            <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wide text-white/90">
              {hud.bossActive ? hud.bossName : hud.chapterName}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/45">
              <div
                className={`h-full transition-[width] duration-100 ${
                  hud.bossActive
                    ? hud.bossShelled
                      ? 'bg-[#94a3b8]'
                      : 'bg-[#ef4444]'
                    : 'bg-[#4ade80]'
                }`}
                style={{
                  width: `${Math.round(
                    (hud.bossActive ? hud.bossHpRatio : hud.stageProgress) * 100,
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 bg-[#1e2e20]/82 text-white active:scale-95"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={handlePause}
              aria-label="Pause Brigade"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 bg-[#1e2e20]/82 text-white active:scale-95"
            >
              <Pause className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleExit}
              aria-label="Exit Brigade"
              className="flex h-8 items-center gap-1 rounded-lg border border-white/30 bg-[#4b2d1b]/88 px-2.5 text-xs font-extrabold text-[#fff4de] active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      );
    }

    // 2. iPhone Portrait (safe-area compact top row + slim progress bar beneath; lower 75% completely clear for thumb drag)
    if (viewport.isPhonePortrait) {
      return (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-1.5 px-3"
            style={{
              paddingTop: 'max(10px, env(safe-area-inset-top))',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 rounded-xl border border-white/30 bg-[#1e2e20]/84 px-3 py-1.5 text-white shadow-sm">
                <div className="flex flex-col leading-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#d9f3be]">
                    Stage {hud.stageNum}
                  </span>
                  <span className="text-[11px] font-extrabold text-[#ffe38f]">
                    {hud.difficultyLabel}
                  </span>
                </div>
                <span className="h-5 w-px bg-white/20" />
                <div className="flex items-center gap-1 text-sm font-black tabular-nums">
                  <Users className="h-4 w-4 text-[#7ef0ff]" />
                  {hud.squadCount}
                </div>
                <span className="h-5 w-px bg-white/20" />
                <div className="flex items-center gap-1 text-sm font-black text-[#ffc470] tabular-nums">
                  <Carrot className="h-4 w-4 text-[#ff9138]" />
                  {hud.carrotsEarned}
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                {onToggleMute && (
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-[#1e2e20]/84 text-white active:scale-95"
                  >
                    {hud.muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePause}
                  aria-label="Pause Brigade"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-[#1e2e20]/84 text-white active:scale-95"
                >
                  <Pause className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  aria-label="Save and exit Brigade"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-[#4b2d1b]/90 text-[#fff4de] active:scale-95"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-white/25 bg-[#1e2e20]/78 px-2.5 py-1">
              <span className="text-[11px] font-extrabold text-white/95">
                {hud.bossActive ? hud.bossName : hud.chapterName}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/45">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    hud.bossActive
                      ? hud.bossShelled
                        ? 'bg-[#94a3b8]'
                        : 'bg-[#ef4444]'
                      : 'bg-[#4ade80]'
                  }`}
                  style={{
                    width: `${Math.round(
                      (hud.bossActive ? hud.bossHpRatio : hud.stageProgress) * 100,
                    )}%`,
                  }}
                />
              </div>
              {hud.fireBoostActive && (
                <span className="text-[10px] font-black uppercase text-[#ffe46b]">
                  2x Fire
                </span>
              )}
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center"
            style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
          >
            <span className="rounded-lg bg-[#1c281c]/65 px-3 py-1 text-[11px] font-bold text-white/90">
              Drag left or right to steer your squad
            </span>
          </div>
        </>
      );
    }

    // 3. Desktop & Tablet (clean edge-hugging HUD, unobstructed sunlit 3D bridge)
    return (
      <>
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-5 pt-4"
        >
          {/* Left stats cluster */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-white/30 bg-[#1c2c1e]/84 px-4 py-2 text-white shadow-md">
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#d5f5b8]">
                Stage {hud.stageNum} · {hud.difficultyLabel}
              </span>
              <span className="text-xs font-extrabold text-[#fff2c2]">
                {hud.chapterName}
              </span>
            </div>
            <span className="h-7 w-px bg-white/20" />
            <div className="flex items-center gap-1.5 text-base font-black tabular-nums">
              <Users className="h-4 w-4 text-[#7ef0ff]" />
              <span>{hud.squadCount}</span>
            </div>
            <span className="h-7 w-px bg-white/20" />
            <div className="flex items-center gap-1.5 text-base font-black text-[#ffc470] tabular-nums">
              <Carrot className="h-4 w-4 text-[#ff9138]" />
              <span>{hud.carrotsEarned}</span>
            </div>
            <span className="h-7 w-px bg-white/20" />
            <div className="flex items-center gap-1 text-sm font-extrabold text-[#c8f59a] tabular-nums">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{hud.xpEarned} XP</span>
            </div>
          </div>

          {/* Center stage / boss progress */}
          <div className="flex w-full max-w-[300px] flex-col gap-1 rounded-2xl border border-white/25 bg-[#1c2c1e]/82 px-3.5 py-2 shadow-md">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-white">
              <span>
                {hud.bossActive
                  ? hud.bossShelled
                    ? `${hud.bossName} (Shelled)`
                    : hud.bossName
                  : 'Bridge Progress'}
              </span>
              <span className="tabular-nums text-[#ffe699]">
                {hud.bossActive
                  ? `${Math.round(hud.bossHpRatio * 100)}% HP`
                  : `${Math.round(hud.stageProgress * 100)}%`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/45">
              <div
                className={`h-full transition-[width] duration-100 ${
                  hud.bossActive
                    ? hud.bossShelled
                      ? 'bg-[#94a3b8]'
                      : 'bg-[#ef4444]'
                    : 'bg-[#4ade80]'
                }`}
                style={{
                  width: `${Math.round(
                    (hud.bossActive ? hud.bossHpRatio : hud.stageProgress) * 100,
                  )}%`,
                }}
              />
            </div>
            {hud.fireBoostActive && (
              <div className="flex items-center justify-center gap-1 text-[11px] font-black text-[#ffe46b]">
                <Zap className="h-3.5 w-3.5" />
                Golden Carrot Volley Active
              </div>
            )}
          </div>

          {/* Right action buttons */}
          <div className="pointer-events-auto flex items-center gap-2">
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-[#1c2c1e]/84 text-white hover:bg-[#273c2a] active:scale-95 cursor-pointer"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={handlePause}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/30 bg-[#1c2c1e]/84 px-3.5 text-sm font-extrabold text-white hover:bg-[#273c2a] active:scale-95 cursor-pointer"
            >
              <Pause className="h-4 w-4" />
              Pause
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/30 bg-[#4b2d1b]/90 px-3.5 text-sm font-extrabold text-[#fff4de] hover:bg-[#5e3822] active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Exit
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
          <span className="rounded-xl bg-[#1b291c]/68 px-3.5 py-1 text-xs font-bold text-white/92">
            Move mouse, drag, or press A / D to steer · Shift to dash · P to pause
          </span>
        </div>
      </>
    );
  };

  const renderReadyOverlay = () => {
    const hasPaused = Boolean(hud.pausedSnapshot);
    const hasSavedStage = !hasPaused && hud.savedLastStage > 1;

    // 1. iPhone Landscape Ready: compact 2-column side-by-side layout so everything fits on 844x390 with zero clipping
    if (viewport.isCompactLandscape) {
      return (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between"
          style={{
            paddingTop: 'max(8px, env(safe-area-inset-top))',
            paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(12px, env(safe-area-inset-left))',
            paddingRight: 'max(12px, env(safe-area-inset-right))',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/35 bg-[#1f2f21]/84 px-3 py-1.5 text-white">
              <Shield className="h-4 w-4 text-[#ffe382]" />
              <span className="font-black text-sm tracking-tight">Bunny Brigade</span>
              <span className="h-3.5 w-px bg-white/25" />
              <span className="text-xs font-bold text-[#ffcb7d] tabular-nums">
                {bagCarrots} Carrots · {bagGoldenCarrots} Gold
              </span>
              <span className="h-3.5 w-px bg-white/25" />
              <span className="text-xs font-bold text-[#d5f5b8] tabular-nums">
                Best {bestScore}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 bg-[#1f2f21]/84 text-white"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handleExit}
                className="flex h-8 items-center gap-1 rounded-lg border border-white/30 bg-[#4b2d1b]/90 px-2.5 text-xs font-extrabold text-[#fff4de]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                World
              </button>
            </div>
          </div>

          <div className="pointer-events-auto mx-auto grid w-full max-w-[740px] grid-cols-[1.05fr_1fr] gap-2.5 rounded-2xl border-2 border-[#e3d2b0] bg-[#fff7e8]/95 p-3 shadow-xl">
            <div className="flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[#7b5832]">
                    Starting Squad
                  </span>
                  <span className="text-sm font-black text-[#267a3f] tabular-nums">
                    {startingSquad} Bunnies
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#6e5235]">
                  2 base + {rescuedBabies.length} rescued + {upgrades.recruits * 2} recruits
                  {sunflowerBonus ? ' + 1 sunflower' : ''}. Drag to steer through blue gates and
                  blast Badger waves!
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                {hasPaused && hud.pausedSnapshot ? (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleResumeSaved}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#27a44a] py-2 text-xs font-black text-white shadow-sm active:scale-95"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Resume S{hud.pausedSnapshot.stage} ({hud.pausedSnapshot.squad})
                    </button>
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="rounded-xl border border-[#d6c29d] bg-[#f7ebd2] px-3 py-2 text-xs font-extrabold text-[#5a3d20] active:scale-95"
                    >
                      New Run
                    </button>
                  </div>
                ) : hasSavedStage ? (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleContinueStage}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#27a44a] py-2 text-xs font-black text-white shadow-sm active:scale-95"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Continue Stage {hud.savedLastStage}
                    </button>
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="rounded-xl border border-[#d6c29d] bg-[#f7ebd2] px-3 py-2 text-xs font-extrabold text-[#5a3d20] active:scale-95"
                    >
                      Stage 1
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#27a44a] py-2 text-sm font-black text-white shadow-sm active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Charge the Bridge!
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {UPGRADE_META.map((m) => renderUpgradeRow(m, true))}
            </div>
          </div>
        </div>
      );
    }

    // 2. iPhone Portrait Ready: clear upper bridge window + bottom docked sheet respecting safe areas
    if (viewport.isPhonePortrait) {
      return (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-3"
          style={{
            paddingTop: 'max(10px, env(safe-area-inset-top))',
            paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="rounded-xl border border-white/35 bg-[#1f2f21]/84 px-3 py-1.5 text-white">
              <div className="flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-[#ffe382]" />
                <span className="text-sm font-black">Bunny Brigade</span>
              </div>
              <div className="mt-0.5 text-[11px] font-bold text-[#ffe29a] tabular-nums">
                {bagCarrots} Carrots · {bagGoldenCarrots} Gold · Best {bestScore}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-[#1f2f21]/84 text-white"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handleExit}
                className="flex h-10 items-center gap-1 rounded-xl border border-white/30 bg-[#4b2d1b]/90 px-3 text-xs font-extrabold text-[#fff4de]"
              >
                <ArrowLeft className="h-4 w-4" />
                Exit
              </button>
            </div>
          </div>

          <div className="pointer-events-auto max-h-[58dvh] overflow-y-auto rounded-2xl border-2 border-[#e3d2b0] bg-[#fff7e8]/96 p-3.5 shadow-xl">
            <div className="mb-2.5 flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-[#825c34]">
                  Starting Squad: {startingSquad} Bunnies
                </div>
                <div className="text-[11px] font-semibold text-[#6e5235]">
                  2 base + {rescuedBabies.length} rescued + {upgrades.recruits * 2} recruits
                  {sunflowerBonus ? ' + 1 sunflower' : ''}
                </div>
              </div>
            </div>

            <div className="mb-3 flex flex-col gap-2">
              {hasPaused && hud.pausedSnapshot ? (
                <>
                  <button
                    type="button"
                    onClick={handleResumeSaved}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#27a44a] py-3 text-sm font-black text-white shadow-sm active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Resume Stage {hud.pausedSnapshot.stage} ({hud.pausedSnapshot.squad} Bunnies)
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-[#d6c29d] bg-[#f7ebd2] py-2 text-xs font-extrabold text-[#5a3d20] active:scale-[0.98]"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : hasSavedStage ? (
                <>
                  <button
                    type="button"
                    onClick={handleContinueStage}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#27a44a] py-3 text-sm font-black text-white shadow-sm active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Continue from Stage {hud.savedLastStage}
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-[#d6c29d] bg-[#f7ebd2] py-2 text-xs font-extrabold text-[#5a3d20] active:scale-[0.98]"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartFresh}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#27a44a] py-3 text-base font-black text-white shadow-sm active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Charge the Bridge!
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#825c34]">
                Permanent Brigade Upgrades
              </div>
              {UPGRADE_META.map((m) => renderUpgradeRow(m, false))}
            </div>
          </div>
        </div>
      );
    }

    // 3. Desktop & Tablet Ready: showcase the sunlit 3D bridge & bunny squad above a crisp bottom armory dock
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="rounded-2xl border border-white/35 bg-[#1c2c1e]/84 px-4 py-2.5 text-white shadow-md">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#ffe382]" />
              <h1 className="text-xl font-black tracking-tight">Bunny Brigade</h1>
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs font-bold text-[#e6f5d6] tabular-nums">
              <span className="text-[#ffc672]">{bagCarrots} Carrots</span>
              <span>·</span>
              <span className="text-[#ffe46b]">{bagGoldenCarrots} Golden</span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-[#ffe382]" />
                Best {bestScore}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-[#1c2c1e]/84 text-white hover:bg-[#273c2a] cursor-pointer"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleExit}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/30 bg-[#4b2d1b]/90 px-4 text-sm font-extrabold text-[#fff4de] hover:bg-[#5e3822] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to World
            </button>
          </div>
        </div>

        <div className="pointer-events-auto mx-auto grid w-full max-w-[820px] grid-cols-[1.05fr_1fr] gap-4 rounded-2xl border-2 border-[#e3d2b0] bg-[#fff7e8]/96 p-4 shadow-2xl">
          <div className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#825c34]">
                  Starting Brigade
                </span>
                <span className="text-base font-black text-[#267a3f] tabular-nums">
                  {startingSquad} Bunnies
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#6a4e32]">
                2 base + {rescuedBabies.length} rescued babies + {upgrades.recruits * 2} recruits
                {sunflowerBonus ? ' + 1 sunflower charm' : ''}. Move your mouse or press A / D to
                guide your squad through multiplier gates and defeat Boss Badger!
              </p>
            </div>

            <div className="flex flex-col gap-2">
              {hasPaused && hud.pausedSnapshot ? (
                <>
                  <button
                    type="button"
                    onClick={handleResumeSaved}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#27a44a] py-3 text-sm font-black text-white shadow-sm hover:bg-[#229240] active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Resume Stage {hud.pausedSnapshot.stage} ({hud.pausedSnapshot.squad} Bunnies ·{' '}
                    {hud.pausedSnapshot.carrots} Carrots)
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-[#d6c29d] bg-[#f7ebd2] py-2 text-xs font-extrabold text-[#5a3d20] hover:bg-[#efe0bf] cursor-pointer"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : hasSavedStage ? (
                <>
                  <button
                    type="button"
                    onClick={handleContinueStage}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#27a44a] py-3 text-base font-black text-white shadow-sm hover:bg-[#229240] active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Continue from Stage {hud.savedLastStage}
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-[#d6c29d] bg-[#f7ebd2] py-2 text-xs font-extrabold text-[#5a3d20] hover:bg-[#efe0bf] cursor-pointer"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartFresh}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#27a44a] py-3.5 text-base font-black text-white shadow-sm hover:bg-[#229240] active:scale-[0.98] cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Charge the Bridge!
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#825c34]">
              Permanent Brigade Upgrades
            </div>
            {UPGRADE_META.map((m) => renderUpgradeRow(m, false))}
          </div>
        </div>
      </div>
    );
  };

  const renderPausedOverlay = () => {
    const isLandscape = viewport.isCompactLandscape;
    return (
      <div
        className="absolute inset-0 z-30 flex items-center justify-center p-4"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        <div
          className={`w-full rounded-2xl border-2 border-[#e3d2b0] bg-[#fff7e8]/97 shadow-2xl ${
            isLandscape ? 'max-w-[560px] p-4' : 'max-w-[380px] p-5'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#442d17]">Brigade Paused</h2>
            <span className="text-xs font-extrabold text-[#7d5a34] tabular-nums">
              Stage {hud.stageNum} · {hud.squadCount} Bunnies · {hud.carrotsEarned} Carrots
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#6e5235]">
            Your bridge progress is safely tucked away. Resume right here or come back anytime.
          </p>

          <div
            className={`mt-3.5 grid gap-2 ${
              isLandscape ? 'grid-cols-3' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={handleResumeSaved}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#27a44a] px-3 py-2.5 text-sm font-black text-white shadow-sm hover:bg-[#229240] active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d6c29d] bg-[#f7ebd2] px-3 py-2.5 text-xs font-extrabold text-[#4f341a] hover:bg-[#efe0bf] active:scale-[0.98] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Save & Exit
            </button>
            <button
              type="button"
              onClick={handleCashOut}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#e6be8a] bg-[#ffefd4] px-3 py-2.5 text-xs font-extrabold text-[#8a4510] hover:bg-[#ffe3b5] active:scale-[0.98] cursor-pointer"
            >
              <Trophy className="h-4 w-4" />
              End & Collect
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderEndedOverlay = () => {
    const s = hud.finalStats;
    const isLandscape = viewport.isCompactLandscape;
    const victory = hud.endReason === 'victory';

    return (
      <div
        className="absolute inset-0 z-30 flex items-center justify-center p-4"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        <div
          className={`w-full rounded-2xl border-2 border-[#e3d2b0] bg-[#fff7e8]/97 shadow-2xl ${
            isLandscape ? 'max-w-[640px] p-4' : 'max-w-[420px] p-5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown
                className={`h-5 w-5 ${victory ? 'text-[#eab308]' : 'text-[#d97706]'}`}
              />
              <h2 className="text-xl font-black text-[#442d17]">
                {victory ? 'Brigade Cash-Out!' : 'Brigade Overrun!'}
              </h2>
            </div>
            <span className="text-xs font-extrabold text-[#7d5a34] tabular-nums">
              Best {Math.max(bestScore, s.score)}
            </span>
          </div>

          <div
            className={`mt-3 grid gap-2 ${
              isLandscape ? 'grid-cols-6' : 'grid-cols-3'
            }`}
          >
            <div className="rounded-xl border border-[#e5d8bd] bg-[#fffdf7] px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#88663e]">Score</div>
              <div className="text-base font-black text-[#442d17] tabular-nums">{s.score}</div>
            </div>
            <div className="rounded-xl border border-[#e5d8bd] bg-[#fffdf7] px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#88663e]">Carrots</div>
              <div className="text-base font-black text-[#d96218] tabular-nums">
                +{s.bonusCarrots}
              </div>
            </div>
            <div className="rounded-xl border border-[#e5d8bd] bg-[#fffdf7] px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#88663e]">XP</div>
              <div className="text-base font-black text-[#267a3f] tabular-nums">+{s.xp}</div>
            </div>
            <div className="rounded-xl border border-[#e5d8bd] bg-[#fffdf7] px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#88663e]">Stages</div>
              <div className="text-base font-black text-[#442d17] tabular-nums">
                {s.stagesCleared}
              </div>
            </div>
            <div className="rounded-xl border border-[#e5d8bd] bg-[#fffdf7] px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#88663e]">Peak Squad</div>
              <div className="text-base font-black text-[#1d7a8a] tabular-nums">
                {s.peakSquad}
              </div>
            </div>
            <div className="rounded-xl border border-[#e5d8bd] bg-[#fffdf7] px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#88663e]">Foes</div>
              <div className="text-base font-black text-[#7c3e26] tabular-nums">
                {s.defeatedCount}
              </div>
            </div>
          </div>

          <div
            className={`mt-4 grid gap-2 ${
              isLandscape ? 'grid-cols-3' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={handleStartFresh}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#27a44a] px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-[#229240] active:scale-[0.98] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={handleBackToUpgrades}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d6c29d] bg-[#f7ebd2] px-4 py-2.5 text-sm font-extrabold text-[#4f341a] hover:bg-[#efe0bf] active:scale-[0.98] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Upgrades
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d6c29d] bg-white px-4 py-2.5 text-sm font-extrabold text-[#4f341a] hover:bg-[#faf4e8] active:scale-[0.98] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to World
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 h-dvh w-dvw overflow-hidden bg-[#6ec4f2] select-none touch-none">
      {/* Dedicated isolated Three.js WebGL mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Projected 3D floating callouts (+Bunnies, x2 Squad, +Carrots) */}
      {hud.phase === 'playing' && hud.floatCallouts.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {hud.floatCallouts.map((c) => (
            <div
              key={c.id}
              className="absolute font-black tracking-tight whitespace-nowrap"
              style={{
                left: `${c.screenX * 100}%`,
                top: `${c.screenY * 100}%`,
                color: c.color,
                opacity: c.alpha,
                fontSize: `${Math.round(
                  (viewport.isPhonePortrait ? 15 : 18) * c.scale,
                )}px`,
                transform: 'translate(-50%, -50%)',
                textShadow: '0 2px 6px rgba(18, 28, 18, 0.85)',
              }}
            >
              {c.text}
            </div>
          ))}
        </div>
      )}

      {/* Stage / Boss announcement banner or active Boss special-move warning */}
      {hud.phase === 'playing' && (hud.bannerText || hud.bossWarningText) && (
        <div
          className="pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center gap-1.5 px-4"
          style={{
            top: viewport.isCompactLandscape
              ? 'max(46px, calc(env(safe-area-inset-top) + 42px))'
              : viewport.isPhonePortrait
                ? 'max(106px, calc(env(safe-area-inset-top) + 96px))'
                : '82px',
          }}
        >
          {hud.bannerText && (
            <div className="rounded-xl border-2 border-[#ffe592] bg-[#36220e]/88 px-4 py-1.5 text-center text-sm font-black tracking-wide text-[#fff3c4] shadow-lg">
              {hud.bannerText}
            </div>
          )}
          {hud.bossWarningText && (
            <div className="rounded-xl border-2 border-[#ffd166] bg-[#7a1d1d]/92 px-3.5 py-1 text-center text-xs font-black tracking-wide text-[#fff6d6] shadow-lg sm:text-sm">
              {hud.bossWarningText}
            </div>
          )}
        </div>
      )}

      {/* Phase-specific responsive UI */}
      {hud.phase === 'playing' && renderActiveHud()}
      {hud.phase === 'ready' && renderReadyOverlay()}
      {hud.phase === 'paused' && renderPausedOverlay()}
      {hud.phase === 'ended' && renderEndedOverlay()}
    </div>
  );
}
