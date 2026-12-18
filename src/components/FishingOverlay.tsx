import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Fish,
  Sparkles,
  Waves,
  X,
} from 'lucide-react';
import {
  FISH_BY_ID,
  FISHING_BAITS,
  FISHING_BAIT_ORDER,
  FISHING_RODS,
  RARITY_META,
  WATER_BODY_LABELS,
} from '../game/fishingData';
import { FishingBaitId, HudSnapshot } from '../game/types';
import { BaitIllustrationSvg, FishIllustrationSvg } from './FishIllustrations';

interface FishingOverlayProps {
  hud: HudSnapshot;
  isTouch: boolean;
  onActionPressChange: (pressed: boolean) => void;
  onExitFishing: () => void;
  onResolveCatch: (action: 'keep' | 'release') => void;
  onSelectBait: (baitId: FishingBaitId) => void;
  onMarkTutorialSeen: () => void;
  onOpenFishJournal: () => void;
}

export const FishingOverlay: React.FC<FishingOverlayProps> = ({
  hud,
  isTouch,
  onActionPressChange,
  onExitFishing,
  onResolveCatch,
  onSelectBait,
  onMarkTutorialSeen,
  onOpenFishJournal,
}) => {
  const active = hud.activeFishing;
  if (!active) return null;

  const rodDef = FISHING_RODS[active.equippedRod] ?? FISHING_RODS.twig_rod;
  const caught = active.pendingCatch;
  const caughtSpec = caught ? FISH_BY_ID[caught.speciesId] : null;
  const rarityMeta = caught ? RARITY_META[caught.rarity] : null;

  const handlePressStart = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onActionPressChange(true);
  };

  const handlePressEnd = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onActionPressChange(false);
  };

  const tensionPct = Math.round(active.reelTension * 100);
  const progressPct = Math.round(active.reelProgress * 100);
  const chargePct = Math.round(active.charge * 100);
  const bitePct =
    active.biteWindow > 0 ? Math.max(0, Math.min(100, (active.biteTimeLeft / active.biteWindow) * 100)) : 0;

  const isDangerTension = active.reelTension >= 0.78;
  const isMidTension = active.reelTension >= 0.48 && !isDangerTension;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR: Waterway + Directional Bigger-Fish Indicator + Exit / Journal */}
      <div className="flex flex-col items-center gap-2 pointer-events-none pt-14 sm:pt-12">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 bg-[#fffdf7]/95 border-2 border-[#7ccdf0] rounded-2xl px-3.5 py-2 shadow-lg max-w-[96vw]">
          <div className="flex items-center gap-1.5 text-[#0e5a78] font-extrabold text-xs sm:text-sm">
            <Waves className="w-4 h-4 text-[#0284c7]" />
            <span>{active.waterLabel}</span>
            <span className="text-[#8ba69c]">·</span>
            <span className="text-[#5c4028]">{rodDef.name}</span>
          </div>

          {/* Bigger fish direction indicator */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-extrabold border ${
              active.biggerFishDirection === 'ahead'
                ? 'bg-[#fff7db] border-[#f5be42] text-[#925100]'
                : 'bg-[#e8f7ff] border-[#7ccdf0] text-[#0c5e82]'
            }`}
          >
            {active.biggerFishDirection === 'left' && <ArrowLeft className="w-3.5 h-3.5 shrink-0" />}
            {active.biggerFishDirection === 'right' && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
            {active.biggerFishDirection === 'ahead' && <ArrowUp className="w-3.5 h-3.5 shrink-0" />}
            {active.biggerFishDirection === 'none' && <Fish className="w-3.5 h-3.5 shrink-0" />}
            <span>{active.biggerFishLabel}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenFishJournal}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#edf7f0] hover:bg-[#daf0e1] border border-[#9fd9b0] text-[#1e5a35] text-xs font-bold cursor-pointer"
              title="Open Fish Journal"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fish Journal</span>
            </button>
            <button
              type="button"
              onClick={onExitFishing}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-xs font-bold cursor-pointer"
              title="Put away fishing rod (Esc)"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isTouch ? 'Done' : 'Put Rod Away (Esc)'}</span>
            </button>
          </div>
        </div>

        {/* First-time brief fishing tutorial card */}
        {!hud.fishing.tutorialSeen && !caught && (
          <div className="pointer-events-auto bg-[#fffdf8] border-2 border-[#f5be42] rounded-2xl px-4 py-3 shadow-xl max-w-md w-full text-[#244230]">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-sm text-[#9c5a00]">
                <Sparkles className="w-4 h-4 text-[#f59e0b]" />
                <span>Quick Fishing Guide</span>
              </div>
              <button
                type="button"
                onClick={onMarkTutorialSeen}
                className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#22a055] text-white hover:bg-[#1b8646] cursor-pointer"
              >
                Got it!
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] leading-snug">
              <div className="bg-[#f3fbf6] border border-[#c7e9d1] rounded-xl p-2">
                <div className="font-extrabold text-[#1c6438] mb-0.5">1. Aim &amp; Cast</div>
                <div>{isTouch ? 'Drag to aim. Hold Cast & release!' : 'A/D to aim. Hold Space or Cast & release!'}</div>
              </div>
              <div className="bg-[#fff8e6] border border-[#f8d78b] rounded-xl p-2">
                <div className="font-extrabold text-[#9a5700] mb-0.5">2. Watch for !</div>
                <div>Wait past gentle nibbles, then tap fast on the big splash!</div>
              </div>
              <div className="bg-[#eef8ff] border border-[#bae6fd] rounded-xl p-2">
                <div className="font-extrabold text-[#0c5e82] mb-0.5">3. Reel &amp; Ease</div>
                <div>Hold to reel in. Release briefly if Tension turns red!</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CATCH CARD MODAL (when a fish or surprise is landed!) */}
      {caught && caughtSpec && rarityMeta && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c2329]/55 p-4">
          <div
            className="w-full max-w-md bg-[#fffdf8] rounded-3xl border-[3px] shadow-2xl overflow-hidden"
            style={{ borderColor: rarityMeta.borderHex }}
          >
            {/* Header ribbon */}
            <div
              className="px-5 py-3 flex items-center justify-between gap-2 border-b"
              style={{ backgroundColor: rarityMeta.bgHex, borderColor: rarityMeta.borderHex }}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wide border"
                  style={{
                    color: rarityMeta.textHex,
                    borderColor: rarityMeta.borderHex,
                    backgroundColor: '#ffffff',
                  }}
                >
                  {rarityMeta.label}
                </span>
                {caught.isNewSpecies && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#22a055] text-white">
                    NEW!
                  </span>
                )}
                {caught.isNewRecord && !caught.isNewSpecies && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#f59e0b] text-white">
                    RECORD!
                  </span>
                )}
                {caught.perfectHook && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-[#0284c7] text-white">
                    PERFECT!
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-[#4b6959]">
                {WATER_BODY_LABELS[caught.waterBody]}
              </span>
            </div>

            {/* Illustrated portrait */}
            <div className="p-5 flex flex-col items-center text-center">
              <div
                className="w-44 h-32 rounded-2xl border-2 flex items-center justify-center p-2 mb-3"
                style={{
                  background: `radial-gradient(circle at 50% 45%, #ffffff 0%, ${rarityMeta.bgHex} 100%)`,
                  borderColor: rarityMeta.borderHex,
                }}
              >
                <FishIllustrationSvg species={caughtSpec} discovered className="w-full h-full" />
              </div>

              <h2 className="text-2xl font-black text-[#1d3b2a] leading-tight">
                {caught.name}
              </h2>

              <div className="mt-1.5 flex items-center justify-center gap-2 text-sm font-extrabold text-[#365c45]">
                <span className="px-2.5 py-0.5 rounded-xl bg-[#f1f8f3] border border-[#c7e6d1]">
                  {caught.sizeCm.toFixed(1)} cm · {caught.sizeTier}
                </span>
                {caught.inHotspot && (
                  <span className="px-2.5 py-0.5 rounded-xl bg-[#fff7db] border border-[#f5be42] text-[#9a5700]">
                    Hotspot Catch!
                  </span>
                )}
              </div>

              <p className="mt-3 text-xs sm:text-sm text-[#4a6857] leading-relaxed max-w-sm">
                {caughtSpec.description}
              </p>

              {/* Reward preview */}
              <div className="mt-3.5 w-full grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-[#f3fbf5] border border-[#c4e8cf] p-2.5 text-left">
                  <div className="font-black text-[#1d6437] mb-0.5">Keep Catch</div>
                  <div className="text-[#3e614c] font-bold">
                    +{caught.xpEarned} XP · +{caught.carrotsEarned} Carrots
                    {caught.goldenCarrotsEarned > 0 ? ` · +${caught.goldenCarrotsEarned} Golden` : ''}
                    {caught.cloversEarned > 0 ? ` · +${caught.cloversEarned} Clovers` : ''}
                  </div>
                </div>
                <div className="rounded-xl bg-[#eef8ff] border border-[#bae6fd] p-2.5 text-left">
                  <div className="font-black text-[#0c5e82] mb-0.5">Release to Water</div>
                  <div className="text-[#2f6078] font-bold">
                    +{Math.round(caught.xpEarned * 1.25)} XP (+25% Kindness Bonus!)
                  </div>
                </div>
              </div>

              {/* Keep / Release Action Buttons */}
              <div className="mt-4 w-full grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onResolveCatch('keep')}
                  className="py-3 px-4 rounded-2xl bg-[#22a055] hover:bg-[#1a8646] active:scale-95 text-white font-black text-sm shadow-md transition cursor-pointer"
                >
                  Keep Catch
                </button>
                <button
                  type="button"
                  onClick={() => onResolveCatch('release')}
                  className="py-3 px-4 rounded-2xl bg-[#0ea5e9] hover:bg-[#0284c7] active:scale-95 text-white font-black text-sm shadow-md transition cursor-pointer"
                >
                  Release Safely
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM BAR: Bait Quick-Pick + Phase Meters + Primary Hold/Tap Fishing Button */}
      {!caught && (
        <div className="flex flex-col items-center gap-2 pb-1 sm:pb-2 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-md bg-[#fffdf8]/95 border-2 border-[#a8d8c2] rounded-3xl px-4 py-3 shadow-xl flex flex-col gap-2.5">
            {/* Status message & Hotspot tag */}
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="text-[#214531] truncate">{active.statusMessage}</span>
              {(active.phase === 'ready' || active.phase === 'charging') && (
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-lg border text-[11px] font-black ${
                    !active.aimInWater
                      ? 'bg-[#fef2f2] border-[#fca5a5] text-[#b91c1c]'
                      : active.aimInHotspot
                        ? 'bg-[#fff7db] border-[#f5be42] text-[#925100]'
                        : 'bg-[#e8f7ff] border-[#7ccdf0] text-[#0c5e82]'
                  }`}
                >
                  {!active.aimInWater
                    ? 'Aim at Water'
                    : active.aimInHotspot
                      ? `Hotspot! ${active.aimDistance}m`
                      : `Water ${active.aimDistance}m`}
                </span>
              )}
              {(active.phase === 'waiting' || active.phase === 'bite' || active.phase === 'reeling') &&
                active.inHotspot && (
                  <span className="shrink-0 px-2 py-0.5 rounded-lg bg-[#fff7db] border border-[#f5be42] text-[#925100] text-[11px] font-black">
                    Hotspot!
                  </span>
                )}
            </div>

            {/* Phase-specific live meters */}
            {(active.phase === 'ready' || active.phase === 'charging') && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-[#4d6e5a]">
                  <span>Cast Power ({active.aimDistance}m / {active.maxCastRange}m)</span>
                  <span>{isTouch ? 'Drag screen to aim' : 'A / D to aim'}</span>
                </div>
                <div className="h-3.5 rounded-full bg-[#e4f1ea] border border-[#badbc7] overflow-hidden">
                  <div
                    className="h-full transition-all duration-75 rounded-full"
                    style={{
                      width: `${active.phase === 'charging' ? Math.max(8, chargePct) : 30}%`,
                      backgroundColor: !active.aimInWater
                        ? '#f87171'
                        : active.aimInHotspot
                          ? '#f59e0b'
                          : '#0ea5e9',
                    }}
                  />
                </div>
              </div>
            )}

            {active.phase === 'bite' && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-black text-[#b45309]">
                  <span>BIG BITE! HOOK IT!</span>
                  <span>{active.biteTimeLeft.toFixed(1)}s</span>
                </div>
                <div className="h-4 rounded-full bg-[#fef3c7] border border-[#f59e0b] overflow-hidden">
                  <div
                    className="h-full bg-[#f59e0b] rounded-full transition-all duration-75"
                    style={{ width: `${bitePct}%` }}
                  />
                </div>
              </div>
            )}

            {active.phase === 'reeling' && (
              <div className="space-y-2">
                {/* Reel Catch Progress */}
                <div>
                  <div className="flex justify-between text-[11px] font-extrabold text-[#1d5e37] mb-0.5">
                    <span>
                      Catch Progress {active.perfectHook ? '· PERFECT HOOK!' : ''}
                    </span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-3.5 rounded-full bg-[#e3f4ea] border border-[#9fd9b0] overflow-hidden">
                    <div
                      className="h-full bg-[#22a055] rounded-full transition-all duration-75"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
                {/* Line Tension Meter */}
                <div>
                  <div className="flex justify-between text-[11px] font-extrabold mb-0.5">
                    <span
                      className={
                        isDangerTension
                          ? 'text-[#dc2626]'
                          : isMidTension
                            ? 'text-[#b45309]'
                            : 'text-[#0c6b96]'
                      }
                    >
                      {isDangerTension
                        ? 'HIGH TENSION — RELEASE BRIEFLY!'
                        : active.fishThrashing
                          ? 'Fish Splashing! Tap gently'
                          : 'Line Tension (Safe — Hold to Reel!)'}
                    </span>
                    <span className={isDangerTension ? 'text-[#dc2626]' : 'text-[#486858]'}>
                      {tensionPct}%
                    </span>
                  </div>
                  <div className="h-3.5 rounded-full bg-[#eef2f6] border border-[#cbd5e1] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-75"
                      style={{
                        width: `${tensionPct}%`,
                        backgroundColor: isDangerTension
                          ? '#ef4444'
                          : isMidTension
                            ? '#f59e0b'
                            : '#38bdf8',
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Primary tactile Cast / Hook / Reel button */}
            <button
              type="button"
              onPointerDown={handlePressStart}
              onPointerUp={handlePressEnd}
              onPointerCancel={handlePressEnd}
              onPointerLeave={handlePressEnd}
              className={`w-full py-3.5 px-5 rounded-2xl font-black text-base shadow-md transition active:scale-[0.98] cursor-pointer touch-none ${
                active.phase === 'bite'
                  ? 'bg-[#f59e0b] hover:bg-[#d97706] text-white ring-4 ring-[#fde68a]'
                  : active.phase === 'reeling'
                    ? isDangerTension
                      ? 'bg-[#ef4444] text-white'
                      : 'bg-[#22a055] hover:bg-[#1a8646] text-white'
                    : active.phase === 'waiting'
                      ? 'bg-[#e2f1f8] hover:bg-[#cfe8f5] text-[#0f4c6c] border-2 border-[#7ccdf0]'
                      : 'bg-[#0ea5e9] hover:bg-[#0284c7] text-white'
              }`}
            >
              {active.phase === 'ready' &&
                (isTouch ? 'HOLD TO CHARGE CAST' : 'HOLD SPACE OR CLICK TO CAST')}
              {active.phase === 'charging' && 'RELEASE TO LAUNCH BOBBER!'}
              {active.phase === 'casting' && 'Bobber Flying...'}
              {active.phase === 'waiting' && 'Waiting for Bite... (Tap to Pull Back)'}
              {active.phase === 'bite' && 'BITE! TAP / SPACE TO HOOK!'}
              {active.phase === 'reeling' &&
                (isDangerTension ? 'RELEASE TO EASE TENSION!' : 'HOLD TO REEL IN!')}
            </button>

            {/* Quick Bait Selector Row (when ready to cast) */}
            {(active.phase === 'ready' || active.phase === 'charging') && (
              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                {FISHING_BAIT_ORDER.map((baitId) => {
                  const def = FISHING_BAITS[baitId];
                  const qty = baitId === 'none' ? null : hud.fishing.baitCounts[baitId] ?? 0;
                  const disabled = baitId !== 'none' && (qty ?? 0) <= 0;
                  const selected = active.selectedBait === baitId;
                  return (
                    <button
                      key={baitId}
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelectBait(baitId)}
                      className={`flex-1 flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                        selected
                          ? 'bg-[#e8f8ef] border-[#22a055] text-[#175c32] shadow-sm'
                          : disabled
                            ? 'bg-[#f4f6f5] border-[#e2e8e5] text-[#9fb1a8] opacity-65 cursor-not-allowed'
                            : 'bg-white border-[#d6e5dc] text-[#3c5e4a] hover:bg-[#f6fbf8] cursor-pointer'
                      }`}
                      title={def.tagline}
                    >
                      <BaitIllustrationSvg baitId={baitId} className="w-5 h-5 shrink-0" />
                      <span className="truncate">{def.shortName}</span>
                      {qty !== null && (
                        <span className="text-[10px] font-black opacity-80">x{qty}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
