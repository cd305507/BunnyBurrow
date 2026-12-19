import { useState } from 'react';
import {
  ArrowUpCircle,
  Car,
  Check,
  Gauge,
  MapPin,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { HudSnapshot, QuestCost, ThemedCarId } from '../game/types';
import {
  CAR_UPGRADE_TIERS,
  MAX_CAR_UPGRADE_LEVEL,
  THEMED_CAR_DEFS,
  getCarStatsForLevel,
} from '../game/themedCars';

interface MechanicShopModalProps {
  hud: HudSnapshot;
  onUpgradeCar: (carId: ThemedCarId) => { ok: boolean; reason?: string; newLevel?: number };
  onSummonCar: (carId: ThemedCarId) => void;
  onClose: () => void;
}

function CarEmblemSvg({ carId, level }: { carId: ThemedCarId; level: number }) {
  const goldRim = level >= 4 ? '#facc15' : '#cbd5e1';
  return (
    <svg viewBox="0 0 88 52" className="h-14 w-20 shrink-0" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="44" cy="46" rx="34" ry="4" fill="rgba(20, 42, 28, 0.14)" />
      {/* Lv.5 underglow */}
      {level >= 5 && (
        <ellipse cx="44" cy="44" rx="30" ry="3.5" fill="rgba(56, 189, 248, 0.45)" />
      )}
      {/* Lv.4 spoiler */}
      {level >= 4 && (
        <g>
          <path d="M13 24 L17 14 L23 14 L20 24 Z" fill="#1e293b" />
          <rect x="11" y="12" width="16" height="3.5" rx="1.5" fill="#facc15" />
        </g>
      )}
      {/* Lv.3 turbo exhaust */}
      {level >= 3 && (
        <g>
          <rect x="6" y="31" width="10" height="4" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
          <path d="M6 33 L1 31 L2 33 L1 35 Z" fill="#fb923c" />
        </g>
      )}

      {/* Car Body by Theme */}
      {carId === 'carrot_roadster' && (
        <g>
          <path
            d="M16 34 C16 21 30 19 52 21 L76 28 C79 29.5 79 33 75 35 L18 36 Z"
            fill="#f97316"
            stroke="#9a3412"
            strokeWidth="1.6"
          />
          <path d="M14 25 L6 18 L15 21 L10 13 L18 20 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
          <path d="M40 20 L48 14 L56 21 Z" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.2" />
          <line x1="36" y1="24" x2="36" y2="33" stroke="#c2410c" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="56" y1="25" x2="56" y2="33" stroke="#c2410c" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}

      {carId === 'acorn_buggy' && (
        <g>
          <path
            d="M17 36 C17 20 34 15 56 18 C67 20 74 26 74 35 Z"
            fill="#b45309"
            stroke="#451a03"
            strokeWidth="1.6"
          />
          <path
            d="M16 27 C17 15 27 12 37 14 L39 27 Z"
            fill="#78350f"
            stroke="#451a03"
            strokeWidth="1.5"
          />
          <line x1="20" y1="18" x2="35" y2="23" stroke="#a16207" strokeWidth="1.2" />
          <line x1="22" y1="24" x2="36" y2="17" stroke="#a16207" strokeWidth="1.2" />
          <path d="M42 18 L48 12 L56 18 Z" fill="#fef3c7" stroke="#78350f" strokeWidth="1.2" />
        </g>
      )}

      {carId === 'strawberry_coupe' && (
        <g>
          <path
            d="M16 35 C15 21 30 16 53 19 C67 21 76 27 76 35 Z"
            fill="#e11d48"
            stroke="#881337"
            strokeWidth="1.6"
          />
          <path d="M16 22 L10 17 L18 19 L17 12 L24 18 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
          <circle cx="30" cy="27" r="1.4" fill="#fde047" />
          <circle cx="42" cy="24" r="1.4" fill="#fde047" />
          <circle cx="53" cy="29" r="1.4" fill="#fde047" />
          <circle cx="64" cy="28" r="1.4" fill="#fde047" />
          <path d="M44 19 L50 13 L58 20 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
        </g>
      )}

      {carId === 'toadstool_van' && (
        <g>
          <rect x="20" y="25" width="48" height="12" rx="4" fill="#fef3c7" stroke="#78350f" strokeWidth="1.5" />
          <path
            d="M14 26 C14 11 74 11 74 26 Z"
            fill="#ef4444"
            stroke="#991b1b"
            strokeWidth="1.6"
          />
          <circle cx="29" cy="18" r="3.4" fill="#fffbeb" />
          <circle cx="44" cy="15" r="4" fill="#fffbeb" />
          <circle cx="59" cy="19" r="3" fill="#fffbeb" />
          <rect x="52" y="27" width="12" height="6" rx="2" fill="#bae6fd" stroke="#0369a1" strokeWidth="1" />
        </g>
      )}

      {carId === 'clover_kart' && (
        <g>
          <path
            d="M15 35 L20 24 L64 24 L76 32 L76 36 Z"
            fill="#16a34a"
            stroke="#14532d"
            strokeWidth="1.6"
          />
          <circle cx="23" cy="17" r="4" fill="#4ade80" stroke="#15803d" strokeWidth="1.1" />
          <circle cx="30" cy="17" r="4" fill="#4ade80" stroke="#15803d" strokeWidth="1.1" />
          <circle cx="26.5" cy="12" r="4" fill="#4ade80" stroke="#15803d" strokeWidth="1.1" />
          <rect x="38" y="21" width="14" height="5" rx="2" fill="#fef08a" stroke="#15803d" strokeWidth="1" />
        </g>
      )}

      {carId === 'pumpkin_cruiser' && (
        <g>
          <ellipse cx="45" cy="27" rx="28" ry="12" fill="#ea580c" stroke="#9a3412" strokeWidth="1.6" />
          <ellipse cx="45" cy="27" rx="18" ry="12" fill="#f97316" stroke="#c2410c" strokeWidth="1.2" />
          <ellipse cx="45" cy="27" rx="8" ry="12" fill="#fb923c" stroke="#c2410c" strokeWidth="1" />
          <path d="M44 15 C45 9 50 8 52 11" fill="none" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="71" cy="29" r="2.8" fill="#fef08a" stroke="#b45309" strokeWidth="1.1" />
        </g>
      )}

      {/* Lv.2 racing stripe accent */}
      {level >= 2 && (
        <rect x="24" y="32" width="42" height="2.4" rx="1" fill="#ffffff" fillOpacity="0.85" />
      )}
      {/* Lv.5 bunny ears */}
      {level >= 5 && (
        <g>
          <ellipse cx="41" cy="8" rx="2.6" ry="6.5" transform="rotate(-12 41 8)" fill="#fff7ed" stroke="#9a3412" strokeWidth="1.1" />
          <ellipse cx="49" cy="8" rx="2.6" ry="6.5" transform="rotate(14 49 8)" fill="#fff7ed" stroke="#9a3412" strokeWidth="1.1" />
        </g>
      )}

      {/* Wheels */}
      <circle cx="28" cy="39" r="7.2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
      <circle cx="28" cy="39" r="3.4" fill={goldRim} />
      <circle cx="62" cy="39" r="7.2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
      <circle cx="62" cy="39" r="3.4" fill={goldRim} />
    </svg>
  );
}

function canAffordCost(hud: HudSnapshot, cost: QuestCost): boolean {
  return (
    hud.carrots >= (cost.carrots ?? 0) &&
    hud.goldenCarrots >= (cost.goldenCarrots ?? 0) &&
    hud.berries >= (cost.berries ?? 0) &&
    hud.clovers >= (cost.clovers ?? 0) &&
    hud.mushrooms >= (cost.mushrooms ?? 0) &&
    hud.apples >= (cost.apples ?? 0)
  );
}

function formatCostItems(cost: QuestCost): Array<{ label: string; need: number; key: keyof QuestCost }> {
  const items: Array<{ label: string; need: number; key: keyof QuestCost }> = [];
  if (cost.carrots) items.push({ label: 'Carrots', need: cost.carrots, key: 'carrots' });
  if (cost.clovers) items.push({ label: 'Clovers', need: cost.clovers, key: 'clovers' });
  if (cost.berries) items.push({ label: 'Berries', need: cost.berries, key: 'berries' });
  if (cost.mushrooms) items.push({ label: 'Mushrooms', need: cost.mushrooms, key: 'mushrooms' });
  if (cost.apples) items.push({ label: 'Apples', need: cost.apples, key: 'apples' });
  if (cost.goldenCarrots) items.push({ label: 'Golden Carrots', need: cost.goldenCarrots, key: 'goldenCarrots' });
  return items;
}

export function MechanicShopModal({
  hud,
  onUpgradeCar,
  onSummonCar,
  onClose,
}: MechanicShopModalProps) {
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);

  const handleUpgrade = (carId: ThemedCarId, carName: string) => {
    const res = onUpgradeCar(carId);
    if (res.ok) {
      setFeedback({
        text: `${carName} upgraded to Lv. ${res.newLevel}! New parts installed right on the car.`,
        tone: 'ok',
      });
    } else {
      setFeedback({
        text: res.reason ?? 'Need more harvest ingredients to upgrade this ride.',
        tone: 'warn',
      });
    }
  };

  const handleSummon = (carId: ThemedCarId, carName: string) => {
    onSummonCar(carId);
    setFeedback({
      text: `${carName} pulled right into the Wrench & Whiskers driveway! Close to hop in and drive.`,
      tone: 'ok',
    });
  };

  const getOwned = (key: keyof QuestCost): number => {
    switch (key) {
      case 'carrots':
        return hud.carrots;
      case 'goldenCarrots':
        return hud.goldenCarrots;
      case 'berries':
        return hud.berries;
      case 'clovers':
        return hud.clovers;
      case 'mushrooms':
        return hud.mushrooms;
      case 'apples':
        return hud.apples;
      default:
        return 0;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border-2 border-[#f3cf7a] bg-[#fdfaf2] text-[#1d3526] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e8dec5] bg-[#fff7e2] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1e3a5f] text-[#fde047] shadow-md">
              <Wrench className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#16314a]">
                Wrench &amp; Whiskers Garage
              </h2>
              <p className="text-xs font-semibold text-[#546778]">
                Upgrade all 6 themed Bunnyburrow cars with real 3D custom parts or summon any ride to the driveway!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mechanic Shop"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dfd5bd] bg-white text-[#35523f] shadow-sm transition hover:bg-[#f4efe1]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Harvest Wallet Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebe3ce] bg-[#f8f4e8] px-5 py-2.5 text-xs font-bold text-[#385240] tabular-nums">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{hud.carrots} Carrots</span>
            <span className="text-[#b8b09c]">·</span>
            <span>{hud.clovers} Clovers</span>
            <span className="text-[#b8b09c]">·</span>
            <span>{hud.berries} Berries</span>
            <span className="text-[#b8b09c]">·</span>
            <span>{hud.mushrooms} Mushrooms</span>
            <span className="text-[#b8b09c]">·</span>
            <span>{hud.apples} Apples</span>
            <span className="text-[#b8b09c]">·</span>
            <span className="text-[#b45309]">{hud.goldenCarrots} Golden Carrots</span>
          </div>
          <span className="text-[11px] font-semibold text-[#5b7161]">
            Controls: WASD Drive · Shift Boost · Space Honk &amp; Hop
          </span>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`flex items-center justify-between gap-2 border-b px-5 py-2 text-xs font-bold ${
              feedback.tone === 'ok'
                ? 'border-[#b9e6c9] bg-[#e9faef] text-[#146c3a]'
                : 'border-[#f5cfa0] bg-[#fff3e0] text-[#9a4b06]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="rounded px-1.5 py-0.5 text-[11px] underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Cars Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {THEMED_CAR_DEFS.map((car) => {
              const currentLevel = Math.max(
                1,
                Math.min(MAX_CAR_UPGRADE_LEVEL, hud.carUpgrades?.[car.id] ?? 1),
              );
              const isMaxed = currentLevel >= MAX_CAR_UPGRADE_LEVEL;
              const stats = getCarStatsForLevel(car.id, currentLevel);
              const nextTier = !isMaxed ? CAR_UPGRADE_TIERS[currentLevel] : null;
              const nextStats = !isMaxed ? getCarStatsForLevel(car.id, currentLevel + 1) : null;
              const affordable = nextTier ? canAffordCost(hud, nextTier.cost) : false;
              const costItems = nextTier ? formatCostItems(nextTier.cost) : [];

              const speedPct = Math.min(100, Math.round((stats.maxSpeed / 33) * 100));
              const boostPct = Math.min(100, Math.round((stats.boostSpeed / 47) * 100));

              return (
                <div
                  key={car.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#e3dac4] bg-white p-4 shadow-sm"
                >
                  <div>
                    {/* Top Row: SVG + Name + Level */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-16 w-22 shrink-0 items-center justify-center rounded-xl border border-[#ece6d8] bg-[#fcf9f0] px-1">
                          <CarEmblemSvg carId={car.id} level={currentLevel} />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-extrabold text-[#16314a]">
                            {car.name}
                          </h3>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#4e6b58]">
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="h-3 w-3 text-[#d97706]" />
                              {car.regionLabel}
                            </span>
                            <span>·</span>
                            <span className="text-[#1e3a5f]">
                              Lv. {currentLevel}/{MAX_CAR_UPGRADE_LEVEL}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#4f6758]">
                      {car.tagline}
                    </p>

                    {/* Stat Bars */}
                    <div className="mt-3 space-y-1.5 rounded-xl border border-[#efeae0] bg-[#faf8f2] p-2.5 text-[11px] tabular-nums">
                      <div className="flex items-center justify-between font-bold text-[#2b4936]">
                        <span className="inline-flex items-center gap-1">
                          <Gauge className="h-3.5 w-3.5 text-[#0284c7]" />
                          Top Speed
                        </span>
                        <span>
                          {Math.round(stats.maxSpeed * 1.9)} km/h
                          {nextStats && (
                            <span className="ml-1 text-[#16a34a]">
                              → {Math.round(nextStats.maxSpeed * 1.9)}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e3dfd2]">
                        <div
                          className="h-full rounded-full bg-[#0284c7] transition-all"
                          style={{ width: `${speedPct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-0.5 font-bold text-[#2b4936]">
                        <span className="inline-flex items-center gap-1">
                          <Zap className="h-3.5 w-3.5 text-[#ea580c]" />
                          Turbo Boost
                        </span>
                        <span>
                          {Math.round(stats.boostSpeed * 1.9)} km/h
                          {nextStats && (
                            <span className="ml-1 text-[#16a34a]">
                              → {Math.round(nextStats.boostSpeed * 1.9)}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e3dfd2]">
                        <div
                          className="h-full rounded-full bg-[#ea580c] transition-all"
                          style={{ width: `${boostPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Next Upgrade Details or Max Badge */}
                    {nextTier ? (
                      <div className="mt-3 rounded-xl border border-[#f2dfb1] bg-[#fffaf0] p-2.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#9a5006]">
                          <Sparkles className="h-3.5 w-3.5 text-[#d97706]" />
                          Next: Lv. {nextTier.level} — {nextTier.title}
                        </div>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#6b5a3c]">
                          {nextTier.visualAddon}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold tabular-nums">
                          {costItems.map((ci) => {
                            const have = getOwned(ci.key);
                            const ok = have >= ci.need;
                            return (
                              <span
                                key={ci.key}
                                className={ok ? 'text-[#15803d]' : 'text-[#b91c1c]'}
                              >
                                {have}/{ci.need} {ci.label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#b7e8c7] bg-[#ecfdf3] px-3 py-2 text-xs font-extrabold text-[#157347]">
                        <Check className="h-4 w-4" />
                        Maxed Out! Bunny Legend Custom Installed
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isMaxed || !affordable}
                      onClick={() => handleUpgrade(car.id, car.name)}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold shadow-sm transition ${
                        isMaxed
                          ? 'cursor-default bg-[#e8f5ec] text-[#1e7a48]'
                          : affordable
                            ? 'bg-[#d97706] text-white hover:bg-[#b45309] active:scale-[0.98]'
                            : 'cursor-not-allowed bg-[#ece9df] text-[#847c6d]'
                      }`}
                    >
                      <ArrowUpCircle className="h-4 w-4" />
                      {isMaxed ? 'Max Level' : `Upgrade Lv. ${currentLevel + 1}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSummon(car.id, car.name)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#bdd4e8] bg-[#eff7ff] px-3 py-2 text-xs font-extrabold text-[#1e3a5f] shadow-sm transition hover:bg-[#e0f0ff] active:scale-[0.98]"
                      title="Pull this car right onto the Wrench & Whiskers driveway"
                    >
                      <Car className="h-4 w-4" />
                      Summon
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
