import React from 'react';
import { Check, Clock, Droplets, Lock, Sparkles, Sprout, Sun, X } from 'lucide-react';
import { formatGardenTimer } from '../game/garden';
import {
  GARDEN_MAX_PATCHES,
  GARDEN_PATCH_UNLOCK_COST,
  GARDEN_SEEDS,
  GardenSaveState,
  GardenSeedId,
  getGardenLevelInfo,
} from '../game/types';
import { CarrotIcon, CollectibleIcon } from './CollectibleIcons';

interface GardenModalProps {
  patchId: number | null;
  carrots: number;
  garden: GardenSaveState;
  onPlantSeed: (patchId: number, seedId: GardenSeedId) => boolean;
  onBuySeed: (seedId: GardenSeedId, qty?: number) => boolean;
  onUnlockPatches: () => boolean;
  onClose: () => void;
}

const SEED_ORDER: GardenSeedId[] = ['clover', 'carrot', 'berry', 'sunflower', 'golden_carrot'];

function SeedBadgeIcon({
  seedId,
  className = 'h-6 w-6',
}: {
  seedId: GardenSeedId;
  className?: string;
}) {
  if (seedId === 'sunflower') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        {Array.from({ length: 10 }).map((_, idx) => (
          <ellipse
            key={idx}
            cx="12"
            cy="4.5"
            rx="2.1"
            ry="4"
            fill="#ffd02b"
            stroke="#c47f00"
            strokeWidth="0.7"
            transform={`rotate(${idx * 36} 12 12)`}
          />
        ))}
        <circle cx="12" cy="12" r="4.6" fill="#5e3619" stroke="#3b200d" strokeWidth="1" />
      </svg>
    );
  }
  return <CollectibleIcon kind={seedId} className={className} />;
}

export const GardenModal: React.FC<GardenModalProps> = ({
  patchId,
  carrots,
  garden,
  onPlantSeed,
  onBuySeed,
  onUnlockPatches,
  onClose,
}) => {
  const gInfo = getGardenLevelInfo(garden.totalHarvests);
  const activePatchId = patchId ?? 0;
  const activePatch = garden.patches[activePatchId];
  const canPlantHere =
    activePatchId < garden.unlockedPatches && activePatch && activePatch.seed === null;

  const canExpand = garden.unlockedPatches < GARDEN_MAX_PATCHES;
  const canAffordExpand = carrots >= GARDEN_PATCH_UNLOCK_COST;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102418]/65 p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border-2 border-[#a4dfba] bg-[#fffef9] text-[#1d3526] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#dff0e5] bg-[#f4fbf6] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#27a85a] text-white shadow-sm">
              <Sprout className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-lg font-extrabold text-[#1d3526]">
                Plant Garden Patch #{activePatchId + 1}
              </h2>
              <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-[#477554] tabular-nums">
                <span>
                  Garden Lv.{gInfo.level} · {gInfo.title}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#c25408]">
                  <CarrotIcon className="h-3.5 w-3.5 shrink-0" />
                  {carrots}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Garden"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#cde6d6] bg-white text-[#285235] transition-colors hover:bg-[#ebf8f0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dcecd6] bg-[#f6fcf3] px-3.5 py-2.5 text-xs font-semibold text-[#315a3f]">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="h-4 w-4 text-[#0284c7]" />
              Water once while growing for <strong>+25% yield</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-[#b45309]">
              <Sparkles className="h-3.5 w-3.5" />
              10% Giant 2x luck
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {SEED_ORDER.map((seedId) => {
              const def = GARDEN_SEEDS[seedId];
              const owned = garden.seeds[seedId] ?? 0;
              const unlocked = gInfo.level >= def.unlockGardenLevel;
              const canPlant = canPlantHere && owned > 0;
              const price = def.costCarrots;
              const canBuy = price !== null && unlocked && carrots >= price;

              return (
                <div
                  key={seedId}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
                    canPlant
                      ? 'border-[#8adba4] bg-white shadow-sm'
                      : 'border-[#e3ebe0] bg-[#f8fbf7]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1f9ee]">
                          <SeedBadgeIcon seedId={seedId} className="h-6 w-6" />
                        </span>
                        <div>
                          <div className="text-sm font-extrabold text-[#1d3526]">{def.name}</div>
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#4a7457] tabular-nums">
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="h-3 w-3" />
                              {formatGardenTimer(def.growDurationSec)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{def.yieldLabel}</span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-extrabold tabular-nums ${
                          owned > 0 ? 'text-[#188040]' : 'text-[#738a7a]'
                        }`}
                      >
                        x{owned}
                      </span>
                    </div>

                    <p className="mt-2 text-xs font-medium leading-snug text-[#53705d]">
                      {def.description}
                    </p>
                    {seedId === 'sunflower' && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#b45309]">
                        <Sun className="h-3 w-3" /> Full Sunflower Garden = +1 Brigade Bunny
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {owned > 0 ? (
                      <>
                        <button
                          type="button"
                          disabled={!canPlant}
                          onClick={() => {
                            if (onPlantSeed(activePatchId, seedId)) {
                              onClose();
                            }
                          }}
                          className="h-10 flex-1 rounded-xl bg-[#27a85a] px-3 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#1f914c] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Plant {def.shortName}
                        </button>
                        {price !== null && unlocked && (
                          <button
                            type="button"
                            disabled={!canBuy}
                            title={`Buy 1 more ${def.name}`}
                            onClick={() => onBuySeed(seedId, 1)}
                            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#cde6d6] bg-[#f4fbf6] px-2.5 text-xs font-extrabold text-[#1c6e3b] transition-colors hover:bg-[#e5f6eb] disabled:cursor-not-allowed disabled:opacity-45 tabular-nums"
                          >
                            <span>+1</span>
                            <CarrotIcon className="h-3.5 w-3.5" />
                            <span>{price}</span>
                          </button>
                        )}
                      </>
                    ) : price === null ? (
                      <div className="w-full py-2 text-center text-xs font-bold text-[#94580d]">
                        Earn from Garden Quests
                      </div>
                    ) : !unlocked ? (
                      <div className="flex w-full items-center justify-center gap-1 py-2 text-xs font-bold text-[#5d7564]">
                        <Lock className="h-3.5 w-3.5" />
                        Unlocks at Garden Lv.{def.unlockGardenLevel}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => {
                          if (onBuySeed(seedId, 1) && canPlantHere) {
                            if (onPlantSeed(activePatchId, seedId)) {
                              onClose();
                            }
                          }
                        }}
                        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#9adbb2] bg-[#f1fcf5] px-3 text-xs font-extrabold text-[#196e3b] transition-colors hover:bg-[#e1f8ea] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 tabular-nums"
                      >
                        <span>Buy &amp; Plant</span>
                        <CarrotIcon className="h-3.5 w-3.5" />
                        <span>{price}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expand Garden Footer Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e3efd9] bg-[#f8fdf5] px-4 py-3">
            <div className="text-xs font-bold text-[#2b5239] tabular-nums">
              Garden Size: {garden.unlockedPatches} / {GARDEN_MAX_PATCHES} Patches
            </div>
            {canExpand ? (
              <button
                type="button"
                disabled={!canAffordExpand}
                onClick={() => onUnlockPatches()}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#27a85a] px-3.5 text-xs font-extrabold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#1f914c] disabled:cursor-not-allowed disabled:opacity-45 tabular-nums"
              >
                <span>Unlock +3 Patches</span>
                <CarrotIcon className="h-3.5 w-3.5" />
                <span>{GARDEN_PATCH_UNLOCK_COST}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#166534]">
                <Check className="h-4 w-4" /> Fully Expanded
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
