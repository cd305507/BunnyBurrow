import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  Carrot,
  Crown,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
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
  stat: string;
  currency: 'carrots' | 'golden';
}> = [
  {
    key: 'volley',
    label: 'Rapid Volley',
    stat: 'Fire Rate',
    currency: 'carrots',
  },
  {
    key: 'power',
    label: 'Golden Power',
    stat: '+20% Damage',
    currency: 'carrots',
  },
  {
    key: 'recruits',
    label: 'Extra Recruits',
    stat: '+2 Squad',
    currency: 'golden',
  },
];

function createInitialHud(
  startingSquad: number,
  muted: boolean,
): BrigadeHudSnapshot {
  const paused = loadPausedBrigadeRun();
  const savedLastStage = loadLastBrigadeStage();
  const stageNum = paused?.stage ?? savedLastStage ?? 1;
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
  const [showUpgrades, setShowUpgrades] = useState(false);

  // Count how many upgrades the player can currently afford for a clean badge indicator
  const affordableUpgradeCount = UPGRADE_META.reduce((count, meta) => {
    const lv = upgrades[meta.key];
    const costs = BRIGADE_UPGRADE_COSTS[meta.key];
    if (lv >= costs.length) return count;
    const cost = costs[lv];
    const canBuy =
      meta.currency === 'golden' ? bagGoldenCarrots >= cost : bagCarrots >= cost;
    return canBuy ? count + 1 : count;
  }, 0);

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
    setShowUpgrades(false);
    engineRef.current?.startRunAt(1);
  };

  const handleContinueStage = () => {
    setShowUpgrades(false);
    engineRef.current?.startRunAt(hud.savedLastStage);
  };

  const handleResumeSaved = () => {
    setShowUpgrades(false);
    engineRef.current?.resumeSavedRun();
  };

  const handlePause = () => {
    engineRef.current?.pauseRun();
  };

  const handleCashOut = () => {
    engineRef.current?.cashOutPausedRun();
  };

  const handleOpenUpgradesAfterRun = () => {
    engineRef.current?.returnToReady();
    setShowUpgrades(true);
  };

  const handleTriggerFever = () => {
    engineRef.current?.triggerFever();
  };

  const renderUpgradeIcon = (key: keyof BrigadeUpgrades) => {
    if (key === 'volley') return <Zap className="h-5 w-5 text-[#4ade80]" />;
    if (key === 'power') return <Flame className="h-5 w-5 text-[#fb923c]" />;
    return <Users className="h-5 w-5 text-[#38bdf8]" />;
  };

  const renderActiveBuffs = (compact: boolean) => {
    const hasCombo = hud.combo >= 2;
    const hasBuffs =
      hud.shieldCharges > 0 || hud.spreadActive || hud.fireBoostActive || hasCombo;
    if (!hasBuffs) return null;

    const comboColor =
      hud.comboMult >= 3
        ? 'bg-[#6b200a]/88 text-[#fde047] border-[#fde047]/60'
        : hud.comboMult >= 2
          ? 'bg-[#4d230a]/85 text-[#fdba74] border-[#fb923c]/55'
          : 'bg-[#0e2a1a]/82 text-[#86efac] border-[#4ade80]/45';

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {hasCombo && (
          <div
            className={`flex items-center gap-1 rounded-lg border backdrop-blur-sm font-black tabular-nums shadow-md ${comboColor} ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            <Flame className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>{hud.combo}x</span>
            <span className="opacity-70">·</span>
            <span>x{hud.comboMult.toFixed(hud.comboMult % 1 === 0 ? 0 : 1)}</span>
          </div>
        )}
        {hud.shieldCharges > 0 && (
          <div
            className={`flex items-center gap-1 rounded-lg border border-[#4ade80]/55 bg-[#0c2919]/85 backdrop-blur-sm font-extrabold text-[#86efac] shadow-md ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            <Shield className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>Shield{hud.shieldCharges > 1 ? ` x${hud.shieldCharges}` : ''}</span>
          </div>
        )}
        {hud.spreadActive && (
          <div
            className={`flex items-center gap-1 rounded-lg border border-[#4ade80]/55 bg-[#0c2919]/85 backdrop-blur-sm font-extrabold text-[#86efac] shadow-md ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            <Sparkles className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>3x Fan</span>
          </div>
        )}
        {hud.fireBoostActive && (
          <div
            className={`flex items-center gap-1 rounded-lg border border-[#4ade80]/55 bg-[#0c2919]/85 backdrop-blur-sm font-extrabold text-[#86efac] shadow-md ${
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
          className={`relative overflow-hidden rounded-xl border text-left transition-transform ${
            compact ? 'min-w-[138px] px-3 py-2' : 'min-w-[172px] px-3.5 py-2.5'
          } ${
            hud.feverActive
              ? 'border-[#fde047] bg-[#361c05]/90 shadow-[0_0_22px_rgba(250,204,21,0.5)] cursor-default'
              : ready
                ? 'border-[#fef08a] border-b-[4px] border-b-[#92400e] bg-gradient-to-b from-[#facc15] to-[#d97706] shadow-[0_6px_22px_rgba(245,158,11,0.6)] hover:brightness-105 active:translate-y-0.5 cursor-pointer'
                : 'border-white/18 bg-[#0b1811]/78 backdrop-blur-md shadow-lg cursor-default'
          }`}
        >
          {!ready && (
            <div
              className={`pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-150 ${
                hud.feverActive
                  ? 'bg-gradient-to-r from-[#f59e0b]/80 to-[#fde047]/80'
                  : 'bg-gradient-to-r from-[#16a34a]/70 to-[#4ade80]/70'
              }`}
              style={{ width: `${fillPct}%` }}
            />
          )}

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Flame
                className={`h-4 w-4 shrink-0 ${
                  ready
                    ? 'text-[#2b1202]'
                    : hud.feverActive
                      ? 'text-[#fef08a]'
                      : 'text-[#86efac]'
                }`}
              />
              <span
                className={`font-black uppercase tracking-wide whitespace-nowrap ${
                  compact ? 'text-[11px]' : 'text-xs'
                } ${ready ? 'text-[#241002]' : 'text-white'}`}
              >
                {hud.feverActive
                  ? 'Overdrive 2x'
                  : ready
                    ? isDesktop
                      ? 'Fever! [Space]'
                      : 'Tap Fever!'
                    : 'Fever'}
              </span>
            </div>
            {!ready && (
              <span className="text-[11px] font-black tabular-nums text-white/95">
                {fillPct}%
              </span>
            )}
          </div>
        </button>
      </div>
    );
  };

  const renderActiveHud = () => {
    const compact = viewport.isCompactLandscape || viewport.isPhonePortrait;

    return (
      <>
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-1.5"
          style={{
            paddingTop: viewport.isCompactLandscape
              ? 'max(6px, env(safe-area-inset-top))'
              : 'max(10px, env(safe-area-inset-top))',
            paddingLeft: compact
              ? 'max(10px, env(safe-area-inset-left))'
              : '20px',
            paddingRight: compact
              ? 'max(10px, env(safe-area-inset-right))'
              : '20px',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            {/* Left: Squad & Carrots */}
            <div
              className={`flex items-center rounded-xl border border-white/15 bg-[#0b1811]/76 backdrop-blur-md text-white shadow-lg ${
                compact ? 'gap-2 px-2.5 py-1.5' : 'gap-3.5 px-4 py-2'
              }`}
            >
              <span
                className={`font-black text-[#86efac] tabular-nums ${
                  compact ? 'text-xs' : 'text-sm'
                }`}
              >
                S{hud.stageNum}
              </span>
              <span className="h-3.5 w-px bg-white/18" />
              <div
                className={`flex items-center gap-1 font-black tabular-nums ${
                  compact ? 'text-xs' : 'text-base'
                }`}
              >
                <Users className={compact ? 'h-3.5 w-3.5 text-[#38bdf8]' : 'h-4 w-4 text-[#38bdf8]'} />
                <span>{hud.squadCount}</span>
              </div>
              <span className="h-3.5 w-px bg-white/18" />
              <div
                className={`flex items-center gap-1 font-black text-[#fdba74] tabular-nums ${
                  compact ? 'text-xs' : 'text-base'
                }`}
              >
                <Carrot className={compact ? 'h-3.5 w-3.5 text-[#fb923c]' : 'h-4 w-4 text-[#fb923c]'} />
                <span>{hud.carrotsEarned}</span>
              </div>
            </div>

            {/* Center: Clean Stage / Boss Bar (inline on landscape & desktop) */}
            {!viewport.isPhonePortrait && (
              <div className="flex w-full max-w-[300px] items-center gap-2.5 rounded-xl border border-white/15 bg-[#0b1811]/76 backdrop-blur-md px-3.5 py-2 shadow-lg">
                {hud.bossActive && <Crown className="h-4 w-4 shrink-0 text-[#fde047]" />}
                <span className="shrink-0 truncate text-xs font-extrabold text-white">
                  {hud.bossActive
                    ? hud.bossShelled
                      ? `${hud.bossName} · Shielded`
                      : hud.bossName
                    : hud.chapterName}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/50">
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
            )}

            {/* Right: Crisp Action Buttons */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className={`flex items-center justify-center rounded-xl border border-white/18 bg-[#0b1811]/80 backdrop-blur-md text-white hover:bg-[#162d20] active:scale-95 cursor-pointer ${
                    viewport.isCompactLandscape ? 'h-8 w-8' : 'h-10 w-10'
                  }`}
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handlePause}
                aria-label="Pause"
                className={`flex items-center justify-center rounded-xl border border-white/18 bg-[#0b1811]/80 backdrop-blur-md text-white hover:bg-[#162d20] active:scale-95 cursor-pointer ${
                  viewport.isCompactLandscape ? 'h-8 w-8' : 'h-10 w-10'
                }`}
              >
                <Pause className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleExit}
                aria-label="Exit"
                className={`flex items-center justify-center gap-1 rounded-xl border border-white/18 bg-[#381f12]/88 backdrop-blur-md font-extrabold text-[#fff4de] hover:bg-[#4e2c1a] active:scale-95 cursor-pointer ${
                  viewport.isCompactLandscape
                    ? 'h-8 px-2.5 text-xs'
                    : viewport.isPhonePortrait
                      ? 'h-10 w-10'
                      : 'h-10 px-3.5 text-xs'
                }`}
              >
                <ArrowLeft className="h-4 w-4" />
                {!viewport.isPhonePortrait && <span>Exit</span>}
              </button>
            </div>
          </div>

          {/* Slim Stage / Boss Bar on Portrait Phone */}
          {viewport.isPhonePortrait && (
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0b1811]/74 backdrop-blur-md px-3 py-1.5 shadow-md">
              {hud.bossActive && <Crown className="h-3.5 w-3.5 shrink-0 text-[#fde047]" />}
              <span className="truncate text-xs font-extrabold text-white">
                {hud.bossActive
                  ? hud.bossShelled
                    ? `${hud.bossName} · Shielded`
                    : hud.bossName
                  : hud.chapterName}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/50">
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
              <span className="text-[11px] font-black tabular-nums text-[#dcfce7]">
                {Math.round(
                  (hud.bossActive ? hud.bossHpRatio : hud.stageProgress) * 100,
                )}
                %
              </span>
            </div>
          )}

          {renderActiveBuffs(compact)}
        </div>

        {/* Bottom-right Fever Surge trigger only — bottom edge stays completely open! */}
        <div
          className="pointer-events-none absolute right-0 bottom-0 z-20 flex items-end"
          style={{
            paddingBottom: compact ? 'max(10px, env(safe-area-inset-bottom))' : '18px',
            paddingRight: compact ? 'max(10px, env(safe-area-inset-right))' : '20px',
          }}
        >
          {renderFeverDock(compact)}
        </div>
      </>
    );
  };

  const renderUpgradesModal = () => {
    const compact = viewport.isCompactLandscape;
    return (
      <div
        className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
        onClick={() => setShowUpgrades(false)}
      >
        <div
          className={`w-full rounded-2xl border border-white/18 bg-[#0c1a12]/94 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] ${
            compact ? 'max-w-[600px] p-4' : 'max-w-[460px] p-5'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl tracking-tight text-white">Upgrades</h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 text-xs font-extrabold tabular-nums text-white/90">
                <span className="flex items-center gap-1 text-[#fdba74]">
                  <Carrot className="h-3.5 w-3.5 text-[#fb923c]" />
                  {bagCarrots}
                </span>
                <span className="opacity-30">·</span>
                <span className="text-[#fde047]">{bagGoldenCarrots} Gold</span>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgrades(false)}
                aria-label="Close upgrades"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            className={`mt-4 grid gap-2.5 ${
              compact ? 'grid-cols-3' : 'grid-cols-1'
            }`}
          >
            {UPGRADE_META.map((meta) => {
              const level = upgrades[meta.key];
              const costs = BRIGADE_UPGRADE_COSTS[meta.key];
              const isMax = level >= costs.length;
              const cost = isMax ? 0 : costs[level];
              const affordable =
                !isMax &&
                (meta.currency === 'golden'
                  ? bagGoldenCarrots >= cost
                  : bagCarrots >= cost);

              return (
                <div
                  key={meta.key}
                  className={`flex items-center justify-between gap-3 rounded-xl bg-white/[0.06] ${
                    compact ? 'flex-col items-stretch p-3' : 'px-3.5 py-3'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/35">
                      {renderUpgradeIcon(meta.key)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-black text-white">
                          {meta.label}
                        </span>
                        <span className="text-xs font-bold text-[#86efac] tabular-nums">
                          Lv.{level}/{costs.length}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1">
                        {costs.map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-1.5 flex-1 rounded-full ${
                              idx < level
                                ? meta.currency === 'golden'
                                  ? 'bg-[#fde047]'
                                  : 'bg-[#4ade80]'
                                : 'bg-white/14'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="mt-1 text-[11px] font-semibold text-white/65">
                        {meta.stat}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => onBuyUpgrade(meta.key)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-black tabular-nums transition active:scale-95 ${
                      isMax
                        ? 'bg-white/8 text-white/45 cursor-default'
                        : affordable
                          ? meta.currency === 'golden'
                            ? 'border-b-[3px] border-b-[#92400e] bg-gradient-to-b from-[#fde047] to-[#eab308] text-[#291302] hover:brightness-105 cursor-pointer'
                            : 'border-b-[3px] border-b-[#116932] bg-gradient-to-b from-[#3ae06d] to-[#1ca849] text-white hover:brightness-105 cursor-pointer'
                          : 'bg-white/8 text-white/40 cursor-not-allowed'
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
            })}
          </div>
        </div>
      </div>
    );
  };

  /**
   * True Video-Game Title Screen:
   * Unobstructed live 3D bridge + sculpted floating logo + tactile arcade PLAY & UPGRADES buttons.
   * Zero giant AI-looking boxed modal or walls of text!
   */
  const renderReadyOverlay = () => {
    const hasPaused = Boolean(hud.pausedSnapshot);
    const hasSavedStage = !hasPaused && hud.savedLastStage > 1;
    const isLandscape = viewport.isCompactLandscape;
    const displayStage = hasPaused
      ? hud.pausedSnapshot!.stage
      : hasSavedStage
        ? hud.savedLastStage
        : 1;
    const displayChapter =
      STAGE_CHAPTERS[(displayStage - 1) % STAGE_CHAPTERS.length];

    return (
      <div
        className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between"
        style={{
          paddingTop: isLandscape
            ? 'max(10px, env(safe-area-inset-top))'
            : 'max(16px, env(safe-area-inset-top))',
          paddingBottom: isLandscape
            ? 'max(12px, env(safe-area-inset-bottom))'
            : 'max(22px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        {/* Top bar: unboxed currency & best score on left, crisp Audio & Back on right */}
        <div className="flex items-center justify-between gap-3">
          <div
            className="flex items-center gap-3 text-xs font-black text-white tabular-nums sm:text-sm"
            style={{ textShadow: '0 2px 8px rgba(8, 22, 12, 0.78)' }}
          >
            <span className="flex items-center gap-1 text-[#ffe0b2]">
              <Carrot className="h-4 w-4 text-[#ff993b] drop-shadow" />
              {bagCarrots}
            </span>
            <span className="opacity-50">·</span>
            <span className="text-[#fef08a]">{bagGoldenCarrots} Gold</span>
            <span className="opacity-50">·</span>
            <span className="flex items-center gap-1 text-white">
              <Trophy className="h-3.5 w-3.5 text-[#fde047] drop-shadow" />
              {bestScore}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-[#0b1811]/65 backdrop-blur-md text-white hover:bg-[#142a1d] active:scale-95 cursor-pointer"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleExit}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-[#0b1811]/65 backdrop-blur-md px-3.5 text-xs font-extrabold text-white hover:bg-[#142a1d] active:scale-95 cursor-pointer sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>World</span>
            </button>
          </div>
        </div>

        {/* Sculpted Game Title floating cleanly in the upper sky */}
        <div className="flex flex-col items-center text-center">
          <h1
            className={`font-display tracking-tight text-white ${
              isLandscape
                ? 'text-3xl'
                : viewport.isPhonePortrait
                  ? 'text-4xl'
                  : 'text-5xl sm:text-6xl'
            }`}
            style={{
              textShadow:
                '0 4px 0 #164e26, 0 8px 24px rgba(6, 22, 12, 0.58)',
            }}
          >
            Bunny Brigade
          </h1>
          <div
            className="mt-1 flex items-center gap-2 text-xs font-extrabold tracking-wide text-white/95 sm:text-sm"
            style={{ textShadow: '0 2px 10px rgba(6, 20, 10, 0.85)' }}
          >
            <span>Stage {displayStage}</span>
            <span className="opacity-65">·</span>
            <span>{displayChapter.name}</span>
            <span className="opacity-65">·</span>
            <span className="text-[#bbf7d0] tabular-nums">
              {hasPaused ? hud.pausedSnapshot!.squad : startingSquad} Bunnies
            </span>
          </div>
        </div>

        {/* Bottom Floating Arcade Action Bar (NO giant box, NO wall of text!) */}
        <div className="pointer-events-auto flex flex-col items-center gap-2.5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasPaused && hud.pausedSnapshot ? (
              <button
                type="button"
                onClick={handleResumeSaved}
                className="flex h-13 min-w-[200px] items-center justify-center gap-2.5 rounded-2xl border border-[#86efac]/65 border-b-[5px] border-b-[#116932] bg-gradient-to-b from-[#3ae06d] to-[#1ca849] px-7 text-base font-black tracking-wide text-white shadow-[0_12px_28px_rgba(10,36,18,0.5)] transition hover:brightness-105 active:translate-y-0.5 active:border-b-2 cursor-pointer sm:h-14 sm:text-lg"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Resume Stage {hud.pausedSnapshot.stage}</span>
              </button>
            ) : hasSavedStage ? (
              <button
                type="button"
                onClick={handleContinueStage}
                className="flex h-13 min-w-[200px] items-center justify-center gap-2.5 rounded-2xl border border-[#86efac]/65 border-b-[5px] border-b-[#116932] bg-gradient-to-b from-[#3ae06d] to-[#1ca849] px-7 text-base font-black tracking-wide text-white shadow-[0_12px_28px_rgba(10,36,18,0.5)] transition hover:brightness-105 active:translate-y-0.5 active:border-b-2 cursor-pointer sm:h-14 sm:text-lg"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Play Stage {hud.savedLastStage}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartFresh}
                className="flex h-13 min-w-[200px] items-center justify-center gap-2.5 rounded-2xl border border-[#86efac]/65 border-b-[5px] border-b-[#116932] bg-gradient-to-b from-[#3ae06d] to-[#1ca849] px-8 text-lg font-black tracking-wide text-white shadow-[0_12px_28px_rgba(10,36,18,0.5)] transition hover:brightness-105 active:translate-y-0.5 active:border-b-2 cursor-pointer sm:h-14 sm:text-xl"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>PLAY</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowUpgrades(true)}
              className="relative flex h-13 items-center justify-center gap-2 rounded-2xl border border-white/25 border-b-[5px] border-b-[#07120c] bg-[#0e2016]/88 backdrop-blur-md px-5 text-sm font-black tracking-wide text-white shadow-[0_10px_24px_rgba(6,20,10,0.45)] transition hover:bg-[#163022] active:translate-y-0.5 active:border-b-2 cursor-pointer sm:h-14 sm:text-base"
            >
              <ArrowUpCircle className="h-5 w-5 text-[#4ade80]" />
              <span>Upgrades</span>
              {affordableUpgradeCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-[#0e2016] bg-[#fb923c] px-1 text-[11px] font-black text-white shadow">
                  {affordableUpgradeCount}
                </span>
              )}
            </button>
          </div>

          {(hasPaused || hasSavedStage) && (
            <button
              type="button"
              onClick={handleStartFresh}
              className="text-xs font-extrabold text-white/90 underline-offset-4 hover:text-white hover:underline cursor-pointer"
              style={{ textShadow: '0 2px 8px rgba(6, 20, 10, 0.85)' }}
            >
              Start from Stage 1
            </button>
          )}
        </div>

        {showUpgrades && renderUpgradesModal()}
      </div>
    );
  };

  const renderPausedOverlay = () => {
    const isLandscape = viewport.isCompactLandscape;
    return (
      <div
        className="absolute inset-0 z-30 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        <div
          className={`w-full rounded-2xl border border-white/18 bg-[#0c1a12]/94 text-white shadow-2xl ${
            isLandscape ? 'max-w-[520px] p-4' : 'max-w-[340px] p-5'
          }`}
        >
          <div className="text-center">
            <h2 className="font-display text-2xl text-white">Paused</h2>
            <div className="mt-1 text-xs font-bold text-[#a7f3d0] tabular-nums">
              Stage {hud.stageNum} · {hud.squadCount} Bunnies · {hud.carrotsEarned} Carrots
            </div>
          </div>

          <div
            className={`mt-5 grid gap-2.5 ${
              isLandscape ? 'grid-cols-3' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={handleResumeSaved}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#86efac]/55 border-b-[4px] border-b-[#116932] bg-gradient-to-b from-[#3ae06d] to-[#1ca849] px-4 py-2.5 text-sm font-black text-white shadow-md hover:brightness-105 active:translate-y-0.5 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume
            </button>
            <button
              type="button"
              onClick={handleCashOut}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-[#fde68a] hover:bg-white/16 active:scale-95 cursor-pointer"
            >
              <Trophy className="h-4 w-4" />
              Collect & End
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/16 active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Save & Exit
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
        className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        <div
          className={`w-full rounded-2xl border border-white/18 bg-[#0c1a12]/94 text-white shadow-2xl ${
            isLandscape ? 'max-w-[640px] p-4' : 'max-w-[400px] p-5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown
                className={`h-5 w-5 ${victory ? 'text-[#fde047]' : 'text-[#fb923c]'}`}
              />
              <h2 className="font-display text-2xl text-white">
                {victory ? 'Run Complete!' : 'Brigade Overrun'}
              </h2>
            </div>
            <span className="text-xs font-extrabold text-[#fde68a] tabular-nums">
              Best {Math.max(bestScore, s.score)}
            </span>
          </div>

          <div
            className={`mt-4 grid gap-2 ${
              isLandscape ? 'grid-cols-6' : 'grid-cols-3'
            }`}
          >
            <div className="rounded-xl bg-white/[0.06] px-2.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                Score
              </div>
              <div className="text-base font-black text-white tabular-nums">{s.score}</div>
            </div>
            <div className="rounded-xl bg-white/[0.06] px-2.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                Carrots
              </div>
              <div className="text-base font-black text-[#fdba74] tabular-nums">
                +{s.bonusCarrots}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.06] px-2.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                XP
              </div>
              <div className="text-base font-black text-[#4ade80] tabular-nums">+{s.xp}</div>
            </div>
            <div className="rounded-xl bg-white/[0.06] px-2.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                Stages
              </div>
              <div className="text-base font-black text-[#fde68a] tabular-nums">
                {s.stagesCleared}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.06] px-2.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                Peak Squad
              </div>
              <div className="text-base font-black text-[#38bdf8] tabular-nums">
                {s.peakSquad}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.06] px-2.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                Best Combo
              </div>
              <div className="text-base font-black text-[#86efac] tabular-nums">
                {s.bestCombo ?? 0}
              </div>
            </div>
          </div>

          <div
            className={`mt-4 grid gap-2.5 ${
              isLandscape ? 'grid-cols-3' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={handleStartFresh}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#86efac]/55 border-b-[4px] border-b-[#116932] bg-gradient-to-b from-[#3ae06d] to-[#1ca849] px-4 py-2.5 text-sm font-black text-white shadow-md hover:brightness-105 active:translate-y-0.5 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={handleOpenUpgradesAfterRun}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-white/16 active:scale-95 cursor-pointer"
            >
              <ArrowUpCircle className="h-4 w-4 text-[#4ade80]" />
              Upgrades
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-white/16 active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              World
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
              'inset 0 0 60px rgba(251, 191, 36, 0.42), inset 0 0 16px rgba(253, 224, 71, 0.45)',
          }}
        />
      )}

      {/* Projected 3D floating callouts (+Bunnies, FLIPPED!, SHIELD BLOCKED!) */}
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
                ? 'max(112px, calc(env(safe-area-inset-top) + 102px))'
                : '82px',
          }}
        >
          {hud.bannerText && (
            <div
              className="text-center font-display text-lg tracking-wide text-white sm:text-xl"
              style={{
                textShadow: '0 3px 0 #144d24, 0 6px 18px rgba(6, 20, 10, 0.75)',
              }}
            >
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
