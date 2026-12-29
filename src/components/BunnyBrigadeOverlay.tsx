import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Carrot,
  Crown,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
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
  accent: string;
}> = [
  {
    key: 'volley',
    label: 'Rapid Volley',
    shortDesc: 'Faster carrot shots',
    currency: 'carrots',
    accent: 'text-[#fbbf24]',
  },
  {
    key: 'power',
    label: 'Golden Power',
    shortDesc: '+20% damage / lv',
    currency: 'carrots',
    accent: 'text-[#fb923c]',
  },
  {
    key: 'recruits',
    label: 'Extra Recruits',
    shortDesc: '+2 start bunnies / lv',
    currency: 'golden',
    accent: 'text-[#34d399]',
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
    spreadActive: false,
    shieldCharges: paused?.shieldCharges ?? 0,
    combo: paused?.combo ?? 0,
    comboMult: 1,
    feverCharge: paused?.feverCharge ?? 0,
    feverActive: (paused?.feverTimer ?? 0) > 0,
    feverTimeRatio: 0,
    bannerText: null,
    endReason: 'victory',
    finalStats: {
      score: 0,
      xp: 0,
      bonusCarrots: 0,
      stagesCleared: 0,
      peakSquad: startingSquad,
      defeatedCount: 0,
      bestCombo: 0,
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

  const handleTriggerFever = () => {
    engineRef.current?.triggerFever();
  };

  const renderUpgradeIcon = (key: keyof BrigadeUpgrades) => {
    if (key === 'volley') return <Zap className="h-4 w-4 text-[#fbbf24]" />;
    if (key === 'power') return <Flame className="h-4 w-4 text-[#fb923c]" />;
    return <Users className="h-4 w-4 text-[#34d399]" />;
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
        className={`flex items-center justify-between gap-2.5 rounded-xl border border-white/12 bg-[#16271d]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div
            className={`flex shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0d1812] ${
              compact ? 'h-7 w-7' : 'h-9 w-9'
            }`}
          >
            {renderUpgradeIcon(meta.key)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`truncate font-extrabold text-[#fff8e8] ${
                  compact ? 'text-xs' : 'text-sm'
                }`}
              >
                {meta.label}
              </span>
              <span className="text-[11px] font-bold text-[#a3c2ae] tabular-nums">
                Lv.{level}/{costs.length}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1">
              {costs.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    idx < level
                      ? meta.currency === 'golden'
                        ? 'bg-[#fbbf24]'
                        : 'bg-[#34d399]'
                      : 'bg-white/12'
                  }`}
                />
              ))}
            </div>
            {!compact && (
              <div className="mt-0.5 text-[11px] font-semibold text-[#9bb8a4]">
                {meta.shortDesc}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!affordable}
          onClick={() => onBuyUpgrade(meta.key)}
          className={`shrink-0 rounded-lg font-black tabular-nums transition active:scale-95 ${
            compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
          } ${
            isMax
              ? 'border border-white/10 bg-white/8 text-[#8ea897] cursor-default'
              : affordable
                ? meta.currency === 'golden'
                  ? 'bg-gradient-to-b from-[#fcd34d] to-[#d97706] text-[#2a1402] shadow-[0_3px_12px_rgba(245,158,11,0.35)] hover:brightness-105 cursor-pointer'
                  : 'bg-gradient-to-b from-[#fb923c] to-[#ea580c] text-white shadow-[0_3px_12px_rgba(234,88,12,0.35)] hover:brightness-105 cursor-pointer'
                : 'border border-white/8 bg-white/6 text-[#6f8778] cursor-not-allowed'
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

  const renderActiveBuffs = (compact: boolean) => {
    const hasCombo = hud.combo >= 2;
    const hasBuffs =
      hud.shieldCharges > 0 || hud.spreadActive || hud.fireBoostActive || hasCombo;
    if (!hasBuffs) return null;

    const comboColor =
      hud.comboMult >= 3
        ? 'border-[#fcd34d]/70 bg-[#5c1e0c]/88 text-[#fde047]'
        : hud.comboMult >= 2
          ? 'border-[#fb923c]/60 bg-[#47210c]/85 text-[#fdba74]'
          : 'border-[#34d399]/50 bg-[#0f291c]/84 text-[#6ee7b7]';

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {hasCombo && (
          <div
            className={`flex items-center gap-1 rounded-lg border backdrop-blur-md font-black tabular-nums shadow-md ${comboColor} ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            <Flame className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>{hud.combo} HIT</span>
            <span className="opacity-70">·</span>
            <span>x{hud.comboMult.toFixed(hud.comboMult % 1 === 0 ? 0 : 1)}</span>
          </div>
        )}
        {hud.shieldCharges > 0 && (
          <div
            className={`flex items-center gap-1 rounded-lg border border-[#38bdf8]/55 bg-[#0b2738]/85 backdrop-blur-md font-extrabold text-[#7dd3fc] shadow-md ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            <Shield className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>Shield {hud.shieldCharges > 1 ? `x${hud.shieldCharges}` : ''}</span>
          </div>
        )}
        {hud.spreadActive && (
          <div
            className={`flex items-center gap-1 rounded-lg border border-[#fbbf24]/55 bg-[#332208]/85 backdrop-blur-md font-extrabold text-[#fde047] shadow-md ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            <Sparkles className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>3x Fan</span>
          </div>
        )}
        {hud.fireBoostActive && (
          <div
            className={`flex items-center gap-1 rounded-lg border border-[#fb923c]/55 bg-[#381b09]/85 backdrop-blur-md font-extrabold text-[#fdba74] shadow-md ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            <Zap className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>2x Fire</span>
          </div>
        )}
      </div>
    );
  };

  const renderFeverDock = (compact: boolean) => {
    const ready = !hud.feverActive && hud.feverCharge >= 100;
    const fillPct = hud.feverActive
      ? Math.max(0, Math.min(100, Math.round(hud.feverTimeRatio * 100)))
      : Math.max(0, Math.min(100, Math.round(hud.feverCharge)));
    const isDesktop = !viewport.isPhonePortrait && !viewport.isCompactLandscape;

    return (
      <div
        className="pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleTriggerFever}
          disabled={!ready}
          aria-label={
            hud.feverActive
              ? 'Fever Surge active'
              : ready
                ? 'Activate Carrot Fever Surge'
                : `Fever gauge ${fillPct}%`
          }
          className={`relative overflow-hidden rounded-xl border text-left transition-all ${
            compact ? 'min-w-[144px] px-3 py-2' : 'min-w-[176px] px-3.5 py-2.5'
          } ${
            hud.feverActive
              ? 'border-[#fde047] bg-[#3b1c06]/90 shadow-[0_0_24px_rgba(250,204,21,0.55)] cursor-default'
              : ready
                ? 'border-[#fde047] bg-gradient-to-b from-[#f59e0b] to-[#d97706] shadow-[0_0_26px_rgba(251,191,36,0.65)] animate-pulse hover:brightness-110 active:scale-95 cursor-pointer'
                : 'border-white/18 bg-[#0d1a13]/82 backdrop-blur-md shadow-lg cursor-default'
          }`}
        >
          {/* Progress background fill */}
          {!ready && (
            <div
              className={`pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-150 ${
                hud.feverActive
                  ? 'bg-gradient-to-r from-[#f59e0b]/75 via-[#facc15]/80 to-[#fef08a]/70'
                  : 'bg-gradient-to-r from-[#d97706]/55 to-[#fbbf24]/65'
              }`}
              style={{ width: `${fillPct}%` }}
            />
          )}

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Flame
                className={`h-4 w-4 shrink-0 ${
                  ready
                    ? 'text-[#fffbeb]'
                    : hud.feverActive
                      ? 'text-[#fef08a]'
                      : 'text-[#fbbf24]'
                }`}
              />
              <span
                className={`font-black uppercase tracking-wide ${
                  compact ? 'text-[11px]' : 'text-xs'
                } ${ready ? 'text-[#1c0c02]' : 'text-white'}`}
              >
                {hud.feverActive
                  ? 'Overdrive · 2x'
                  : ready
                    ? isDesktop
                      ? 'Fever Surge! [Space]'
                      : 'Tap Fever Surge!'
                    : 'Fever Surge'}
              </span>
            </div>
            {!ready && (
              <span className="text-[11px] font-black tabular-nums text-[#fde68a]">
                {fillPct}%
              </span>
            )}
          </div>
        </button>
      </div>
    );
  };

  const renderActiveHud = () => {
    // 1. iPhone Landscape (ultra-slim single top strip + bottom-right Fever dock)
    if (viewport.isCompactLandscape) {
      return (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-1"
            style={{
              paddingTop: 'max(6px, env(safe-area-inset-top))',
              paddingLeft: 'max(10px, env(safe-area-inset-left))',
              paddingRight: 'max(10px, env(safe-area-inset-right))',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0d1a13]/82 backdrop-blur-md px-2.5 py-1 text-white shadow-lg">
                <span className="text-xs font-black tracking-tight text-[#fde047] tabular-nums">
                  S{hud.stageNum}
                </span>
                <span className="h-3 w-px bg-white/20" />
                <span className="flex items-center gap-1 text-xs font-black tabular-nums">
                  <Users className="h-3.5 w-3.5 text-[#38bdf8]" />
                  {hud.squadCount}
                </span>
                <span className="h-3 w-px bg-white/20" />
                <span className="flex items-center gap-1 text-xs font-black text-[#fdba74] tabular-nums">
                  <Carrot className="h-3.5 w-3.5 text-[#fb923c]" />
                  {hud.carrotsEarned}
                </span>
              </div>

              <div className="flex max-w-[230px] flex-1 items-center gap-2 rounded-xl border border-white/15 bg-[#0d1a13]/80 backdrop-blur-md px-2.5 py-1 shadow-lg">
                <span className="shrink-0 truncate text-[11px] font-black uppercase tracking-wide text-white/95">
                  {hud.bossActive ? hud.bossName : hud.chapterName}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/55">
                  <div
                    className={`h-full transition-[width] duration-100 ${
                      hud.bossActive
                        ? hud.bossShelled
                          ? 'bg-[#94a3b8]'
                          : 'bg-gradient-to-r from-[#dc2626] to-[#f97316]'
                        : 'bg-gradient-to-r from-[#22c55e] to-[#86efac]'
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
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/18 bg-[#0d1a13]/84 text-white active:scale-95"
                  >
                    {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePause}
                  aria-label="Pause Brigade"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/18 bg-[#0d1a13]/84 text-white active:scale-95"
                >
                  <Pause className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  aria-label="Exit Brigade"
                  className="flex h-8 items-center gap-1 rounded-lg border border-[#fbbf24]/25 bg-[#361f12]/90 px-2.5 text-xs font-extrabold text-[#fff4de] active:scale-95"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Exit
                </button>
              </div>
            </div>

            {renderActiveBuffs(true)}
          </div>

          <div
            className="pointer-events-none absolute right-0 bottom-0 z-20 flex items-end"
            style={{
              paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
              paddingRight: 'max(10px, env(safe-area-inset-right))',
            }}
          >
            {renderFeverDock(true)}
          </div>
        </>
      );
    }

    // 2. iPhone Portrait (safe-area compact top row + progress bar + bottom-right Fever dock)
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
              <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#0d1a13]/84 backdrop-blur-md px-3 py-1.5 text-white shadow-lg">
                <div className="flex flex-col leading-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#86efac]">
                    Stage {hud.stageNum}
                  </span>
                  <span className="text-xs font-black text-[#fde047]">
                    {hud.difficultyLabel}
                  </span>
                </div>
                <span className="h-5 w-px bg-white/15" />
                <div className="flex items-center gap-1 text-sm font-black tabular-nums">
                  <Users className="h-4 w-4 text-[#38bdf8]" />
                  {hud.squadCount}
                </div>
                <span className="h-5 w-px bg-white/15" />
                <div className="flex items-center gap-1 text-sm font-black text-[#fdba74] tabular-nums">
                  <Carrot className="h-4 w-4 text-[#fb923c]" />
                  {hud.carrotsEarned}
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                {onToggleMute && (
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/18 bg-[#0d1a13]/84 text-white active:scale-95"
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
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/18 bg-[#0d1a13]/84 text-white active:scale-95"
                >
                  <Pause className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  aria-label="Save and exit Brigade"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#fbbf24]/25 bg-[#361f12]/90 text-[#fff4de] active:scale-95"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0d1a13]/80 backdrop-blur-md px-3 py-1.5 shadow-md">
              {hud.bossActive && <Crown className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />}
              <span className="truncate text-xs font-extrabold text-white/95">
                {hud.bossActive
                  ? hud.bossShelled
                    ? `${hud.bossName} · Shelled`
                    : hud.bossName
                  : hud.chapterName}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/55">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    hud.bossActive
                      ? hud.bossShelled
                        ? 'bg-[#94a3b8]'
                        : 'bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#f97316]'
                      : 'bg-gradient-to-r from-[#22c55e] to-[#86efac]'
                  }`}
                  style={{
                    width: `${Math.round(
                      (hud.bossActive ? hud.bossHpRatio : hud.stageProgress) * 100,
                    )}%`,
                  }}
                />
              </div>
              <span className="text-[11px] font-black tabular-nums text-[#fde68a]">
                {Math.round(
                  (hud.bossActive ? hud.bossHpRatio : hud.stageProgress) * 100,
                )}
                %
              </span>
            </div>

            {renderActiveBuffs(true)}
          </div>

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-3"
            style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
          >
            <span className="rounded-lg border border-white/10 bg-[#0d1a13]/72 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-white/85">
              Drag to steer · Shoot gates!
            </span>
            {renderFeverDock(true)}
          </div>
        </>
      );
    }

    // 3. Desktop & Tablet (crisp edge-hugging botanical glass HUD + interactive Fever Surge dock)
    return (
      <>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 px-5 pt-4">
          <div className="flex items-start justify-between gap-4">
            {/* Left stats cluster */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/16 bg-[#0d1a13]/82 backdrop-blur-md px-4 py-2 text-white shadow-[0_10px_28px_rgba(4,12,8,0.42)]">
              <div className="flex flex-col leading-tight">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#86efac]">
                  Stage {hud.stageNum} · {hud.difficultyLabel}
                </span>
                <span className="text-xs font-extrabold text-[#fef08a]">
                  {hud.chapterName}
                </span>
              </div>
              <span className="h-7 w-px bg-white/15" />
              <div className="flex items-center gap-1.5 text-base font-black tabular-nums">
                <Users className="h-4 w-4 text-[#38bdf8]" />
                <span>{hud.squadCount}</span>
              </div>
              <span className="h-7 w-px bg-white/15" />
              <div className="flex items-center gap-1.5 text-base font-black text-[#fdba74] tabular-nums">
                <Carrot className="h-4 w-4 text-[#fb923c]" />
                <span>{hud.carrotsEarned}</span>
              </div>
              <span className="h-7 w-px bg-white/15" />
              <div className="flex items-center gap-1 text-sm font-extrabold text-[#a7f3d0] tabular-nums">
                <Sparkles className="h-3.5 w-3.5 text-[#34d399]" />
                <span>{hud.xpEarned} XP</span>
              </div>
            </div>

            {/* Center stage / boss progress */}
            <div className="flex w-full max-w-[320px] flex-col gap-1.5 rounded-2xl border border-white/16 bg-[#0d1a13]/82 backdrop-blur-md px-4 py-2.5 shadow-[0_10px_28px_rgba(4,12,8,0.42)]">
              <div className="flex items-center justify-between text-xs font-extrabold text-white">
                <span className="flex items-center gap-1.5">
                  {hud.bossActive && <Crown className="h-3.5 w-3.5 text-[#fbbf24]" />}
                  {hud.bossActive
                    ? hud.bossShelled
                      ? `${hud.bossName} (Shelled)`
                      : hud.bossName
                    : 'Bridge Progress'}
                </span>
                <span className="tabular-nums text-[#fde68a]">
                  {hud.bossActive
                    ? `${Math.round(hud.bossHpRatio * 100)}% HP`
                    : `${Math.round(hud.stageProgress * 100)}%`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/55">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    hud.bossActive
                      ? hud.bossShelled
                        ? 'bg-[#94a3b8]'
                        : 'bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#f97316]'
                      : 'bg-gradient-to-r from-[#22c55e] to-[#86efac]'
                  }`}
                  style={{
                    width: `${Math.round(
                      (hud.bossActive ? hud.bossHpRatio : hud.stageProgress) * 100,
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Right action buttons */}
            <div className="pointer-events-auto flex items-center gap-2">
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/16 bg-[#0d1a13]/82 backdrop-blur-md text-white hover:bg-[#193023] active:scale-95 cursor-pointer"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handlePause}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-white/16 bg-[#0d1a13]/82 backdrop-blur-md px-3.5 text-sm font-extrabold text-white hover:bg-[#193023] active:scale-95 cursor-pointer"
              >
                <Pause className="h-4 w-4" />
                Pause
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-[#fbbf24]/25 bg-[#361f12]/90 backdrop-blur-md px-3.5 text-sm font-extrabold text-[#fff4de] hover:bg-[#4b2b18] active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Exit
              </button>
            </div>
          </div>

          {/* Live combo & active buff strip */}
          {renderActiveBuffs(false)}
        </div>

        {/* Bottom controls hint + interactive Fever Surge dock */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex items-end justify-between px-5">
          <span className="rounded-xl border border-white/12 bg-[#0d1a13]/72 backdrop-blur-md px-3.5 py-1.5 text-xs font-bold text-white/90">
            Steer with mouse, drag, or A / D · Shift to dash · Space for Fever · P to pause
          </span>
          {renderFeverDock(false)}
        </div>
      </>
    );
  };

  const renderReadyOverlay = () => {
    const hasPaused = Boolean(hud.pausedSnapshot);
    const hasSavedStage = !hasPaused && hud.savedLastStage > 1;

    // 1. iPhone Landscape Ready: compact 2-column side-by-side layout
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
            <div className="flex items-center gap-2.5 rounded-xl border border-white/16 bg-[#0d1a13]/84 backdrop-blur-md px-3 py-1.5 text-white shadow-lg">
              <Swords className="h-4 w-4 text-[#fde047]" />
              <span className="font-black text-sm tracking-tight">Bunny Brigade</span>
              <span className="h-3.5 w-px bg-white/20" />
              <span className="text-xs font-bold text-[#fdba74] tabular-nums">
                {bagCarrots} Carrots · {bagGoldenCarrots} Gold
              </span>
              <span className="h-3.5 w-px bg-white/20" />
              <span className="text-xs font-bold text-[#86efac] tabular-nums">
                Best {bestScore}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/18 bg-[#0d1a13]/84 text-white"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handleExit}
                className="flex h-8 items-center gap-1 rounded-lg border border-[#fbbf24]/25 bg-[#361f12]/90 px-2.5 text-xs font-extrabold text-[#fff4de]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                World
              </button>
            </div>
          </div>

          <div className="pointer-events-auto mx-auto grid w-full max-w-[760px] grid-cols-[1.05fr_1fr] gap-2.5 rounded-2xl border border-[#f5d08a]/25 bg-[#0e1b14]/90 backdrop-blur-xl p-3 text-[#faf6ec] shadow-2xl">
            <div className="flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9bb8a4]">
                    Starting Squad
                  </span>
                  <span className="text-sm font-black text-[#4ade80] tabular-nums">
                    {startingSquad} Bunnies
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-semibold leading-snug text-[#c8dbce]">
                  2 base + {rescuedBabies.length} rescued + {upgrades.recruits * 2} recruits
                  {sunflowerBonus ? ' + 1 sunflower' : ''}. Shoot gates to boost or flip red
                  hazards, and unleash Fever Surge!
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                {hasPaused && hud.pausedSnapshot ? (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleResumeSaved}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#6ef094]/40 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-2 text-xs font-black text-white shadow-md active:scale-95"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Resume S{hud.pausedSnapshot.stage} ({hud.pausedSnapshot.squad})
                    </button>
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-extrabold text-[#f5efe0] active:scale-95"
                    >
                      New Run
                    </button>
                  </div>
                ) : hasSavedStage ? (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleContinueStage}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#6ef094]/40 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-2 text-xs font-black text-white shadow-md active:scale-95"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Continue Stage {hud.savedLastStage}
                    </button>
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-extrabold text-[#f5efe0] active:scale-95"
                    >
                      Stage 1
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#6ef094]/40 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-2 text-sm font-black text-white shadow-md active:scale-95"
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

    // 2. iPhone Portrait Ready: clear upper bridge window + dark-glass armory dock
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
            <div className="rounded-xl border border-white/16 bg-[#0d1a13]/84 backdrop-blur-md px-3 py-1.5 text-white shadow-lg">
              <div className="flex items-center gap-1.5">
                <Swords className="h-4 w-4 text-[#fde047]" />
                <span className="text-sm font-black">Bunny Brigade</span>
              </div>
              <div className="mt-0.5 text-[11px] font-bold text-[#fde68a] tabular-nums">
                {bagCarrots} Carrots · {bagGoldenCarrots} Gold · Best {bestScore}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/18 bg-[#0d1a13]/84 text-white"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handleExit}
                className="flex h-10 items-center gap-1 rounded-xl border border-[#fbbf24]/25 bg-[#361f12]/90 px-3 text-xs font-extrabold text-[#fff4de]"
              >
                <ArrowLeft className="h-4 w-4" />
                Exit
              </button>
            </div>
          </div>

          <div className="pointer-events-auto max-h-[60dvh] overflow-y-auto rounded-2xl border border-[#f5d08a]/25 bg-[#0e1b14]/92 backdrop-blur-xl p-3.5 text-[#faf6ec] shadow-2xl">
            <div className="mb-2.5 flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-[#86efac]">
                  Starting Squad · {startingSquad} Bunnies
                </div>
                <div className="text-[11px] font-semibold text-[#b4ccb9]">
                  2 base + {rescuedBabies.length} rescued + {upgrades.recruits * 2} recruits
                  {sunflowerBonus ? ' + 1 sunflower' : ''}
                </div>
              </div>
            </div>

            <div className="mb-3 rounded-xl border border-[#fbbf24]/20 bg-[#1a2b1f]/80 px-3 py-2 text-[11px] font-semibold text-[#fde68a]">
              Shoot gates to boost or flip red hazards · Fill Fever Surge for 2x overdrive!
            </div>

            <div className="mb-3 flex flex-col gap-2">
              {hasPaused && hud.pausedSnapshot ? (
                <>
                  <button
                    type="button"
                    onClick={handleResumeSaved}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-3 text-sm font-black text-white shadow-[0_6px_18px_rgba(25,143,64,0.45)] active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Resume Stage {hud.pausedSnapshot.stage} ({hud.pausedSnapshot.squad} Bunnies)
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-white/15 bg-white/8 py-2 text-xs font-extrabold text-[#f0eadc] active:scale-[0.98]"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : hasSavedStage ? (
                <>
                  <button
                    type="button"
                    onClick={handleContinueStage}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-3 text-sm font-black text-white shadow-[0_6px_18px_rgba(25,143,64,0.45)] active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Continue from Stage {hud.savedLastStage}
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-white/15 bg-white/8 py-2 text-xs font-extrabold text-[#f0eadc] active:scale-[0.98]"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartFresh}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-3 text-base font-black text-white shadow-[0_6px_18px_rgba(25,143,64,0.45)] active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Charge the Bridge!
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9bb8a4]">
                Brigade Armory Upgrades
              </div>
              {UPGRADE_META.map((m) => renderUpgradeRow(m, false))}
            </div>
          </div>
        </div>
      );
    }

    // 3. Desktop & Tablet Ready: unobstructed 3D bridge showcase above sleek dark-botanical armory dock
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="rounded-2xl border border-white/16 bg-[#0d1a13]/84 backdrop-blur-md px-4 py-2.5 text-white shadow-[0_12px_30px_rgba(4,12,8,0.45)]">
            <div className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-[#fde047]" />
              <h1 className="font-display text-xl tracking-tight">Bunny Brigade</h1>
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs font-bold text-[#d7ecd9] tabular-nums">
              <span className="flex items-center gap-1 text-[#fdba74]">
                <Carrot className="h-3.5 w-3.5 text-[#fb923c]" />
                {bagCarrots} Carrots
              </span>
              <span className="opacity-35">·</span>
              <span className="text-[#fde047]">{bagGoldenCarrots} Golden</span>
              <span className="opacity-35">·</span>
              <span className="flex items-center gap-1 text-[#86efac]">
                <Trophy className="h-3.5 w-3.5 text-[#fbbf24]" />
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
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/16 bg-[#0d1a13]/84 backdrop-blur-md text-white hover:bg-[#193023] cursor-pointer"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleExit}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-[#fbbf24]/25 bg-[#361f12]/90 backdrop-blur-md px-4 text-sm font-extrabold text-[#fff4de] hover:bg-[#4b2b18] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to World
            </button>
          </div>
        </div>

        <div className="pointer-events-auto mx-auto grid w-full max-w-[860px] grid-cols-[1.05fr_1fr] gap-5 rounded-2xl border border-[#f5d08a]/25 bg-[#0e1b14]/90 backdrop-blur-xl p-5 text-[#faf6ec] shadow-[0_22px_54px_rgba(4,12,8,0.62)]">
          <div className="flex flex-col justify-between gap-3.5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#9bb8a4]">
                  Starting Brigade
                </span>
                <span className="text-base font-black text-[#4ade80] tabular-nums">
                  {startingSquad} Bunnies
                </span>
              </div>
              <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#c6dacb]">
                2 base + {rescuedBabies.length} rescued babies + {upgrades.recruits * 2} recruits
                {sunflowerBonus ? ' + 1 sunflower charm' : ''}. Steer with mouse or A / D to guide
                your squad and topple the bridge bosses!
              </p>
              <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#fbbf24]/20 bg-[#192b1f]/85 px-3 py-2 text-xs font-semibold text-[#fde68a]">
                <Flame className="h-4 w-4 shrink-0 text-[#fbbf24]" />
                <span>
                  Shoot gates to upgrade or flip red hazards · Press Space when Fever hits 100%!
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {hasPaused && hud.pausedSnapshot ? (
                <>
                  <button
                    type="button"
                    onClick={handleResumeSaved}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-3 text-sm font-black text-white shadow-[0_6px_20px_rgba(25,143,64,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-105 active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Resume Stage {hud.pausedSnapshot.stage} ({hud.pausedSnapshot.squad} Bunnies ·{' '}
                    {hud.pausedSnapshot.carrots} Carrots)
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-white/15 bg-white/8 py-2 text-xs font-extrabold text-[#f2ecde] hover:bg-white/14 cursor-pointer"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : hasSavedStage ? (
                <>
                  <button
                    type="button"
                    onClick={handleContinueStage}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-3 text-base font-black text-white shadow-[0_6px_20px_rgba(25,143,64,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-105 active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Continue from Stage {hud.savedLastStage}
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="w-full rounded-xl border border-white/15 bg-white/8 py-2 text-xs font-extrabold text-[#f2ecde] hover:bg-white/14 cursor-pointer"
                  >
                    Start Fresh from Stage 1
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartFresh}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] py-3.5 text-base font-black text-white shadow-[0_6px_20px_rgba(25,143,64,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-105 active:scale-[0.98] cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Charge the Bridge!
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#9bb8a4]">
              Brigade Armory Upgrades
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
        className="absolute inset-0 z-30 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        <div
          className={`w-full rounded-2xl border border-[#f5d08a]/28 bg-[#0e1b14]/94 backdrop-blur-xl text-[#faf6ec] shadow-2xl ${
            isLandscape ? 'max-w-[560px] p-4' : 'max-w-[390px] p-5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg text-[#fff7e2]">Brigade Paused</h2>
            <span className="text-xs font-extrabold text-[#fde68a] tabular-nums">
              Stage {hud.stageNum} · {hud.squadCount} Bunnies · {hud.carrotsEarned} Carrots
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#b4ccb9]">
            Your bridge progress is safely tucked away. Resume right here or come back anytime.
          </p>

          <div
            className={`mt-4 grid gap-2 ${
              isLandscape ? 'grid-cols-3' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={handleResumeSaved}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] px-3 py-2.5 text-sm font-black text-white shadow-md hover:brightness-105 active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs font-extrabold text-[#faf6ec] hover:bg-white/16 active:scale-[0.98] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Save & Exit
            </button>
            <button
              type="button"
              onClick={handleCashOut}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#fbbf24]/35 bg-[#3d250d]/85 px-3 py-2.5 text-xs font-extrabold text-[#fde68a] hover:bg-[#523212] active:scale-[0.98] cursor-pointer"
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
        className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        <div
          className={`w-full rounded-2xl border border-[#f5d08a]/28 bg-[#0e1b14]/94 backdrop-blur-xl text-[#faf6ec] shadow-2xl ${
            isLandscape ? 'max-w-[680px] p-4' : 'max-w-[440px] p-5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown
                className={`h-5 w-5 ${victory ? 'text-[#fde047]' : 'text-[#fb923c]'}`}
              />
              <h2 className="font-display text-xl text-[#fff7e2]">
                {victory ? 'Brigade Cash-Out!' : 'Brigade Overrun!'}
              </h2>
            </div>
            <span className="text-xs font-extrabold text-[#fde68a] tabular-nums">
              Best {Math.max(bestScore, s.score)}
            </span>
          </div>

          <div
            className={`mt-3.5 grid gap-2 ${
              isLandscape ? 'grid-cols-7' : 'grid-cols-3'
            }`}
          >
            <div className="rounded-xl border border-white/12 bg-[#16271d]/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8a4]">
                Score
              </div>
              <div className="text-base font-black text-white tabular-nums">{s.score}</div>
            </div>
            <div className="rounded-xl border border-white/12 bg-[#16271d]/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8a4]">
                Carrots
              </div>
              <div className="text-base font-black text-[#fdba74] tabular-nums">
                +{s.bonusCarrots}
              </div>
            </div>
            <div className="rounded-xl border border-white/12 bg-[#16271d]/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8a4]">
                XP
              </div>
              <div className="text-base font-black text-[#4ade80] tabular-nums">+{s.xp}</div>
            </div>
            <div className="rounded-xl border border-white/12 bg-[#16271d]/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8a4]">
                Stages
              </div>
              <div className="text-base font-black text-[#fde68a] tabular-nums">
                {s.stagesCleared}
              </div>
            </div>
            <div className="rounded-xl border border-white/12 bg-[#16271d]/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8a4]">
                Peak Squad
              </div>
              <div className="text-base font-black text-[#38bdf8] tabular-nums">
                {s.peakSquad}
              </div>
            </div>
            <div className="rounded-xl border border-white/12 bg-[#16271d]/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8a4]">
                Best Combo
              </div>
              <div className="text-base font-black text-[#fbbf24] tabular-nums">
                {s.bestCombo ?? 0}
              </div>
            </div>
            {isLandscape && (
              <div className="rounded-xl border border-white/12 bg-[#16271d]/90 px-2.5 py-2 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8a4]">
                  Foes
                </div>
                <div className="text-base font-black text-[#fca5a5] tabular-nums">
                  {s.defeatedCount}
                </div>
              </div>
            )}
          </div>

          <div
            className={`mt-4 grid gap-2 ${
              isLandscape ? 'grid-cols-3' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={handleStartFresh}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#6ef094]/45 bg-gradient-to-b from-[#2ec75f] to-[#198f40] px-4 py-2.5 text-sm font-black text-white shadow-md hover:brightness-105 active:scale-[0.98] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={handleBackToUpgrades}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#fbbf24]/30 bg-[#3d250d]/85 px-4 py-2.5 text-sm font-extrabold text-[#fde68a] hover:bg-[#523212] active:scale-[0.98] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Armory
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-extrabold text-[#faf6ec] hover:bg-white/16 active:scale-[0.98] cursor-pointer"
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
    <div className="fixed inset-0 z-50 h-dvh w-dvw overflow-hidden bg-[#1a5aa6] select-none touch-none">
      {/* Dedicated isolated Three.js WebGL mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle golden screen-edge aura during Carrot Fever Overdrive */}
      {hud.phase === 'playing' && hud.feverActive && (
        <div
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          style={{
            boxShadow:
              'inset 0 0 70px rgba(251, 191, 36, 0.45), inset 0 0 18px rgba(253, 224, 71, 0.5)',
          }}
        />
      )}

      {/* Projected 3D floating callouts (+Bunnies, FLIPPED!, SHIELD SAVED!, FEVER SURGE!) */}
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
                  (viewport.isPhonePortrait ? 16 : 19) * c.scale,
                )}px`,
                transform: 'translate(-50%, -50%)',
                textShadow:
                  '0 2px 0 rgba(10, 18, 12, 0.92), 0 4px 10px rgba(10, 18, 12, 0.78)',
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
              ? 'max(48px, calc(env(safe-area-inset-top) + 44px))'
              : viewport.isPhonePortrait
                ? 'max(116px, calc(env(safe-area-inset-top) + 106px))'
                : '88px',
          }}
        >
          {hud.bannerText && (
            <div className="rounded-xl border border-[#fde047]/65 bg-[#122117]/90 backdrop-blur-md px-4 py-1.5 text-center text-sm font-black tracking-wide text-[#fef08a] shadow-xl">
              {hud.bannerText}
            </div>
          )}
          {hud.bossWarningText && (
            <div className="rounded-xl border border-[#fde047]/75 bg-[#7f1d1d]/92 backdrop-blur-md px-4 py-1.5 text-center text-xs font-black tracking-wide text-[#fff7d6] shadow-xl sm:text-sm">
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
