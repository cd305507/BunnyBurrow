import { Award, CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import {
  BASE_DECOR_ITEMS,
  DECOR_ITEMS_BY_ID,
  DECOR_SETS,
  DECOR_SET_ORDER,
  DECOR_SLOT_LABELS,
  getOwnedCountForSet,
  getSetItems,
} from '../game/burrowDecor';
import { DecorSetId, HudSnapshot } from '../game/types';
import { DecorItemIcon } from './DecorItemIcon';

interface DecorCollectionModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  starter: 'Starter',
  shop: 'Shop',
  orders: 'Orders',
  fishing: 'Fishing',
  lodge: 'Lodge',
  set_bonus: 'Set Bonus',
};

export function DecorCollectionModal({ hud, onClose }: DecorCollectionModalProps) {
  const [filterSet, setFilterSet] = useState<'all' | DecorSetId>('all');
  const ownedSet = new Set(hud.decor.ownedItemIds);
  const totalOwned = BASE_DECOR_ITEMS.filter((i) => ownedSet.has(i.id)).length;
  const setsToRender = filterSet === 'all' ? DECOR_SET_ORDER : [filterSet];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182c1f]/65 p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border-[3px] border-[#8fd6a8] bg-[#fffdf7] text-[#1d3526] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#d8efe0] bg-gradient-to-r from-[#eafaf0] via-[#fff9e8] to-[#fdf1f7] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#2eb85c] text-white shadow-sm sm:h-10 sm:w-10">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-[#1d3526] sm:text-lg">
                Burrow Decor Collection
              </h2>
              <p className="text-[11px] font-bold text-[#4b6e58] sm:text-xs">
                {totalOwned} of {BASE_DECOR_ITEMS.length} items collected ·{' '}
                {hud.decor.claimedSetBonuses.length}/4 bonus heirlooms unlocked
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Decor Collection"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c7e6d2] bg-white text-[#355943] hover:bg-[#eaf7ef]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Set Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#e2f2e7] bg-[#f7fcf9] px-4 py-2 sm:px-5">
          <button
            type="button"
            onClick={() => setFilterSet('all')}
            className={`shrink-0 rounded-xl px-3 py-1 text-[11px] font-extrabold transition ${
              filterSet === 'all'
                ? 'bg-[#2eb85c] text-white shadow-sm'
                : 'bg-white text-[#3d614b] hover:bg-[#eaf7ef]'
            }`}
          >
            All Sets ({totalOwned}/48)
          </button>
          {DECOR_SET_ORDER.map((setId) => {
            const meta = DECOR_SETS[setId];
            const count = getOwnedCountForSet(setId, hud.decor.ownedItemIds);
            const active = filterSet === setId;
            return (
              <button
                key={setId}
                type="button"
                onClick={() => setFilterSet(setId)}
                className={`shrink-0 rounded-xl px-3 py-1 text-[11px] font-extrabold transition ${
                  active
                    ? 'text-white shadow-sm'
                    : 'bg-white text-[#3d614b] hover:bg-[#eaf7ef]'
                }`}
                style={active ? { backgroundColor: meta.accentHex } : undefined}
              >
                {meta.name} ({count}/12)
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-3.5 sm:p-5">
          {setsToRender.map((setId) => {
            const meta = DECOR_SETS[setId];
            const items = getSetItems(setId, false);
            const bonus = DECOR_ITEMS_BY_ID.get(meta.bonusItemId);
            const count = getOwnedCountForSet(setId, hud.decor.ownedItemIds);
            const pct = Math.round((count / 12) * 100);
            const bonusOwned = bonus ? ownedSet.has(bonus.id) : false;

            return (
              <section
                key={setId}
                className="rounded-2xl border-2 p-3 sm:p-4"
                style={{ backgroundColor: meta.softBgHex, borderColor: meta.borderHex }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3
                      className="font-display text-sm font-extrabold sm:text-base"
                      style={{ color: meta.accentHex }}
                    >
                      {meta.name}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#5a615d]">{meta.tagline}</p>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white tabular-nums"
                    style={{ backgroundColor: meta.accentHex }}
                  >
                    {count} of 12
                  </span>
                </div>

                {/* Progress bar */}
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/80">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: meta.accentHex }}
                  />
                </div>

                {/* 12 Base Items Grid */}
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                  {items.map((item) => {
                    const owned = ownedSet.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between rounded-xl border-2 p-2 transition ${
                          owned
                            ? 'border-white bg-white shadow-sm'
                            : 'border-dashed border-[#bfc9c2] bg-white/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <DecorItemIcon
                            slot={item.slot}
                            setId={item.setId}
                            accentHex={item.accentHex}
                            secondaryHex={item.secondaryHex}
                            locked={!owned}
                            className="h-10 w-10 shrink-0"
                          />
                          {owned ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#e9fbf0] px-1.5 py-0.5 text-[9px] font-extrabold text-[#197d3e]">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Owned
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#eef2ef] px-1.5 py-0.5 text-[9px] font-bold text-[#687a6f]">
                              <Lock className="h-2.5 w-2.5" />
                              {SOURCE_LABELS[item.source]}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5">
                          <p
                            className={`text-[11px] font-extrabold leading-tight ${
                              owned ? 'text-[#1d3526]' : 'text-[#5b6c61]'
                            }`}
                          >
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-[9.5px] font-semibold text-[#6b7d72]">
                            {owned ? DECOR_SLOT_LABELS[item.slot] : item.hint}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Completion Bonus Card */}
                {bonus && (
                  <div
                    className={`mt-3 flex items-center gap-3 rounded-xl border-2 p-2.5 ${
                      bonusOwned
                        ? 'border-[#e8b848] bg-[#fff9e3]'
                        : 'border-dashed border-[#c9bba0] bg-white/75'
                    }`}
                  >
                    <DecorItemIcon
                      slot={bonus.slot}
                      setId={bonus.setId}
                      accentHex={bonus.accentHex}
                      secondaryHex={bonus.secondaryHex}
                      locked={!bonusOwned}
                      className="h-11 w-11 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Award
                          className={`h-3.5 w-3.5 shrink-0 ${
                            bonusOwned ? 'text-[#d48806]' : 'text-[#8c9690]'
                          }`}
                        />
                        <p className="truncate text-xs font-extrabold text-[#1d3526]">
                          Set Bonus: {bonus.name}
                        </p>
                      </div>
                      <p className="text-[10.5px] font-semibold text-[#5a6c61]">
                        {bonusOwned
                          ? 'Unlocked! Place it in your Grand Hall, Sunroom, or Trophy Room.'
                          : bonus.hint}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
