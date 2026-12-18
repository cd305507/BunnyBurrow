import { Award, Clock, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { HorseScorecardResult } from '../game/coursesAndCorn';

interface HorseScorecardModalProps {
  result: HorseScorecardResult;
  onRideAgain: () => void;
  onClose: () => void;
}

export function HorseScorecardModal({
  result,
  onRideAgain,
  onClose,
}: HorseScorecardModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border-2 border-[#e6d5ab] bg-[#fffcf4] text-[#243226] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Banner */}
        <div
          className="relative flex items-center justify-between gap-3 px-5 py-4 text-white"
          style={{
            background: `linear-gradient(125deg, ${result.ribbonColor}, #1e5f40)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-2 ring-white/40">
              <Award className="h-7 w-7 text-amber-200" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
                  Judges&apos; Official Scorecard
                </h2>
                {result.isNewBest && (
                  <span className="rounded-md bg-amber-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-950">
                    New High Score
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-white/90 sm:text-sm">{result.ribbon}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Scorecard"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Course Summary Stats */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#e8dec0] bg-[#fff7e2] p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a6a2a]">
                Total Score
              </div>
              <div className="font-display text-2xl font-black text-[#1d3624]">
                {result.totalScore}
              </div>
            </div>
            <div className="rounded-2xl border border-[#d6e8d9] bg-[#f1faf3] p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2e6f46]">
                Clean Jumps
              </div>
              <div className="font-display text-2xl font-black text-[#1a5934]">
                {result.cleanJumps}/{result.totalJumps}
              </div>
            </div>
            <div className="rounded-2xl border border-[#e6dcd0] bg-[#faf4ee] p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#87523a]">
                Faults
              </div>
              <div className="font-display text-2xl font-black text-[#692f19]">
                {result.faults}
              </div>
            </div>
            <div className="rounded-2xl border border-[#d6e4f2] bg-[#f2f7fc] p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#2f5b8a]">
                <Clock className="h-3 w-3" />
                Time
              </div>
              <div className="font-display text-2xl font-black text-[#1c3e61]">
                {result.elapsedSec.toFixed(1)}s
              </div>
            </div>
          </div>

          {/* 3 Bunny Judge Score Cards */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4d6653]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              Panel Scores (out of 10)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {result.judges.map((judge) => (
                <div
                  key={judge.name}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#e9e0c9] bg-white p-3.5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black text-white shadow-inner"
                          style={{ backgroundColor: judge.accentColor }}
                        >
                          {judge.name.split(' ')[1]?.[0] ?? 'J'}
                        </span>
                        <div>
                          <div className="text-xs font-extrabold text-[#1c3323]">
                            {judge.name}
                          </div>
                          <div className="text-[10px] font-bold text-[#617867]">
                            {judge.role}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="my-3 flex items-baseline justify-center rounded-xl border border-[#efe7d0] bg-[#fffaf0] py-2">
                      <span
                        className="font-display text-3xl font-black"
                        style={{ color: judge.accentColor }}
                      >
                        {judge.score.toFixed(1)}
                      </span>
                      <span className="ml-1 text-xs font-bold text-[#8a7d65]">/ 10</span>
                    </div>

                    <p className="text-xs leading-relaxed text-[#475f4d]">
                      &ldquo;{judge.comment}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Jump-by-Jump Execution Breakdown */}
          {result.jumpBreakdown && result.jumpBreakdown.length > 0 && (
            <div>
              <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#4d6653]">
                Jump-by-Jump Points ({result.perfectJumps} Perfect)
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {result.jumpBreakdown.map((jb) => {
                  const badgeCls =
                    jb.grade === 'PERFECT'
                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                      : jb.grade === 'GREAT'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : jb.grade === 'CLEAN'
                          ? 'bg-sky-100 text-sky-800 border-sky-300'
                          : 'bg-rose-100 text-rose-800 border-rose-300';
                  return (
                    <div
                      key={jb.jumpNumber}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#e9e0c9] bg-white px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-extrabold text-[#1e3525]">
                          {jb.jumpNumber}. {jb.jumpName}
                        </div>
                        <div className="text-[10px] font-semibold text-[#617867]">
                          {jb.centeredPct}% center · {jb.heightM.toFixed(2)}m lift
                          {jb.faults > 0 ? ` · +${jb.faults} faults` : ''}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black tracking-wide ${badgeCls}`}
                        >
                          {jb.grade}
                        </span>
                        <span className="font-mono font-black text-[#1d3624]">
                          +{jb.points}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Rewards Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#cde8d5] bg-[#eefaf1] px-4 py-2.5 text-xs font-extrabold text-[#1f5936]">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Round Rewards
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <span>+{result.xpReward} XP</span>
              <span>+{result.carrotReward} Carrots</span>
              {result.goldenCarrotReward > 0 && (
                <span className="text-[#b56804]">
                  +{result.goldenCarrotReward} Golden Carrot{result.goldenCarrotReward > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ece3cd] bg-[#faf4e4] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#d6ccb4] bg-white px-4 py-2 text-xs font-extrabold text-[#364d3b] transition hover:bg-[#f5efe0]"
          >
            Back to Valley
          </button>
          <button
            type="button"
            onClick={onRideAgain}
            className="flex items-center gap-1.5 rounded-xl bg-[#1e7e4c] px-5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#17663d] active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Ride Again
          </button>
        </div>
      </div>
    </div>
  );
}
