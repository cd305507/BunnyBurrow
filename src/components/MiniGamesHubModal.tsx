import { LEVEL_COUNT as BRIGADE_LEVEL_COUNT } from '../game/brigade/types';
import { BEDTIME_LEVEL_COUNT } from '../game/burrowBedtime/levels';
import { countFinished, getNextLevel } from '../game/burrowBedtime/progress';
import {
  Award,
  Clover,
  Compass,
  Eye,
  Flag,
  Gamepad2,
  Moon,
  Play,
  Sparkles,
  Target,
  Trophy,
  Users,
  Waves,
  Wheat,
  X,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';
import {
  COURSE_MUSHROOMS,
  MUSHROOM_COURSE_ID,
  MUSHROOM_COURSE_NAME,
  MUSHROOM_COURSE_TIME_LIMIT,
} from '../game/mushroomCourse';
import { TRIAL_COURSES } from '../game/worldData';

export type LaunchableMiniGameId =
  | 'brigade'
  | 'hop_run'
  | 'hare_vester'
  | 'root_loot'
  | 'burrow_bedtime'
  | 'egg_scramble'
  | 'sheep_roundup'
  | 'horse_jumping'
  | 'tractor_course'
  | 'ring_toss'
  | 'river_race'
  | 'hide_and_seek'
  | 'mushroom_course'
  | `trial:${string}`;

interface MiniGamesHubModalProps {
  hud: HudSnapshot;
  onLaunchMiniGame: (gameId: LaunchableMiniGameId) => void;
  onClose: () => void;
}

export function MiniGamesHubModal({
  hud,
  onLaunchMiniGame,
  onClose,
}: MiniGamesHubModalProps) {
  const canPlayHideAndSeek = hud.rescuedBabies.length >= 3;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border-2 border-[#a8e2ba] bg-[#fdfaf2] text-[#1d3526] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e5dec9] bg-gradient-to-r from-[#effbf2] via-[#fdf9ea] to-[#eef7ff] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1f8a52] text-white shadow-md">
              <Gamepad2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl text-[#163623]">
                Explorer&apos;s Mini-Games Board
              </h2>
              <p className="text-xs font-semibold text-[#4d6e58]">
                Jump straight into any Bunnyburrow arcade game, farm challenge, or race!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mini-Games Board"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d6decb] bg-white text-[#35523f] shadow-sm transition hover:bg-[#f2f8f3]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Mini-Games Grid */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* Featured Arcade & Adventure Mini-Games */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#3b6e4e]">
              <Sparkles className="h-3.5 w-3.5 text-[#e59217]" />
              Featured Mini-Games
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* 1. Bunny Brigade */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#b9e8c8] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7f9ee] text-[#1c8a4c]">
                        <Users className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Bunny Brigade
                        </h3>
                        <p className="text-small font-bold text-[#1f8a52]">
                          Road Battle · Level {hud.brigadeRoadLevel} of {BRIGADE_LEVEL_COUNT}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#fff5db] px-2 py-0.5 text-small font-extrabold text-[#9a5c07]">
                      {hud.brigadeUpgrades.roadCleared ?? 0}/{BRIGADE_LEVEL_COUNT} won
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Lead your bunnies up the road, burst barrels for new recruits, and hold off the critter crowds.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('brigade')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#22a055] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#1b8a47] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Bunny Brigade
                </button>
              </div>

              {/* Burrow Bedtime */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#a9d8ee] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e3f4fc] text-[#0f6d96]">
                        <Moon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Burrow Bedtime
                        </h3>
                        <p className="text-small font-bold text-[#0f6d96]">
                          Cozy Puzzle · Level {getNextLevel(hud.bedtime)} of {BEDTIME_LEVEL_COUNT}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#fff5db] px-2 py-0.5 text-small font-extrabold text-[#9a5c07]">
                      {countFinished(hud.bedtime)}/{BEDTIME_LEVEL_COUNT} done
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Hop sleepy baby bunnies between cloud pods until every family in matching pajamas is tucked in.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('burrow_bedtime')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#12759f] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0f6388] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Burrow Bedtime
                </button>
              </div>

              {/* 1b. Grand Hop-Run Championship */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#f4b9c2] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ffeef1] text-[#d63f58]">
                        <Trophy className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Grand Hop-Run
                        </h3>
                        <p className="text-small font-bold text-[#c43a51]">
                          Full-Screen 3D Course · Judges
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#fff4d6] px-2 py-0.5 text-small font-extrabold text-[#9a5c07]">
                      NEW
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Dash down a 3-lane behind-the-bunny obstacle track, chain close calls, and get scored live by the 3-Bunny Judges&apos; Stand!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('hop_run')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d63f58] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#bc3249] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Enter Hop-Run
                </button>
              </div>

              {/* 1c. Hare-vester Tractor Derby */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#f4d786] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff7dc] text-[#b47400]">
                        <Wheat className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Hare-vester
                        </h3>
                        <p className="text-small font-bold text-[#9c6300]">
                          75s Tractor Derby · Weigh-In
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#e8f8ee] px-2 py-0.5 text-small font-extrabold text-[#146b38]">
                      NEW
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Drive the chunky John Hare tractor across swaying cornfields, honk crows, bank up to 2x loads at the Barn Silo, and earn County Fair ribbons!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('hare_vester')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d48b0c] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#b87708] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Hare-vester
                </button>
              </div>

              {/* 1d. Root & Loot 2D Platformer */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#a8e2b8] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7faed] text-[#1c8a4c]">
                        <Clover className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Root &amp; Loot
                        </h3>
                        <p className="text-small font-bold text-[#1f8a52]">
                          World 1-1 · 2D Platformer
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#fff4d6] px-2 py-0.5 text-small font-extrabold text-[#9a5c07]">
                      NEW
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Hop across Clover Garden, stomp grumpy beetles, bowl Roly-Polies, dip into the Secret Root Cellar, and leap for the Giant Sunflower!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('root_loot')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#22a055] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#1b8a47] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Root &amp; Loot
                </button>
              </div>

              {/* 2. Golden Egg Scramble */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#fde09c] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff4d6] text-[#d97706]">
                        <Sparkles className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Golden Egg Scramble
                        </h3>
                        <p className="text-small font-bold text-[#b45309]">
                          Buttercup Farm · 40s Dash
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#fff4d6] px-2 py-0.5 text-small font-extrabold text-[#9a5c07]">
                      +135 XP
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Zoom around Buttercup Farm to scoop up 10 glowing farm eggs before the barnyard timer runs out!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('egg_scramble')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#e58e15] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#cc7b0c] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Egg Scramble
                </button>
              </div>

              {/* 3. Sunny Sheep Roundup */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#c6e4ff] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e6f3ff] text-[#0284c7]">
                        <Compass className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Sunny Sheep Roundup
                        </h3>
                        <p className="text-small font-bold text-[#0369a1]">
                          Buttercup Farm · 50s Herding
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#e6f3ff] px-2 py-0.5 text-small font-extrabold text-[#0369a1]">
                      +150 XP
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Guide 5 bouncy golden-halo lambs across the farm pasture and safely into the glowing green Barn Pen!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('sheep_roundup')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0284c7] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0369a1] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Sheep Roundup
                </button>
              </div>

              {/* 3b. Horse Show-Jumping Arena */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#b7e3c9] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7f7ee] text-[#1e7e4c]">
                        <Award className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Horse Show-Jumping
                        </h3>
                        <p className="text-small font-bold text-[#1e7e4c]">
                          7 Jumps · 3 Bunny Judges
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#e7f7ee] px-2 py-0.5 text-small font-extrabold text-[#1e7e4c]">
                      Scorecard
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Leap cross-rails, an oxer, stone wall, water-tray &amp; brush box while 3 judges raise official score cards!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('horse_jumping')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1e7e4c] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#17663d] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Jumping Course
                </button>
              </div>

              {/* 3c. Cornfield Tractor Course */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#fcd2a4] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff1e2] text-[#d96b14]">
                        <Wheat className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Tractor Cornfield Course
                        </h3>
                        <p className="text-small font-bold text-[#c25b0c]">
                          12 Gates · Dense Corn Harvest
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#fff1e2] px-2 py-0.5 text-small font-extrabold text-[#b45309]">
                      +Carrots
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Drive the red tractor across the huge cornfield through 12 slalom gates as dense stalks vanish behind you!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('tractor_course')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d96b14] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#ba5a0e] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Drive Tractor Course
                </button>
              </div>

              {/* 4. Bramble River Boat Race */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#a5e2f5] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e1f7ff] text-[#0e7490]">
                        <Waves className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Bramble River Boat Race
                        </h3>
                        <p className="text-small font-bold text-[#0e7490]">
                          Rapids &amp; Jump Ramps · Time Trial
                        </p>
                      </div>
                    </div>
                    {hud.boating.bestRiverRaceTime != null && (
                      <span className="rounded-lg bg-[#e1f7ff] px-2 py-0.5 tabular-nums text-small font-extrabold text-[#0e7490]">
                        {hud.boating.bestRiverRaceTime.toFixed(1)}s
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Launch straight into your favorite boat and carve through checkpoints, splash ramps, and river rapids!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('river_race')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0e7490] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0c5e75] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Launch Boat Race
                </button>
              </div>

              {/* 5. Carrot-Hoop Carnival Toss */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#ffc8b8] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff0eb] text-[#d94826]">
                        <Target className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Carrot-Hoop Carnival Toss
                        </h3>
                        <p className="text-small font-bold text-[#c2410c]">
                          Meadow Carnival · Ring Toss
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#fff0eb] px-2 py-0.5 text-small font-extrabold text-[#c2410c]">
                      +Carrots
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Step right up to the Meadow Carnival booth and toss golden hoops onto crisp carrot pegs for prizes!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('ring_toss')}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#e05729] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#c7481e] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Ring Toss
                </button>
              </div>

              {/* 6. Cozy Village Hide & Seek */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#e3c8ff] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f4ebff] text-[#7c3aed]">
                        <Eye className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base text-[#183825]">
                          Village Hide &amp; Seek
                        </h3>
                        <p className="text-small font-bold text-[#6d28d9]">
                          Wins: {hud.hideAndSeekWins}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#f4ebff] px-2 py-0.5 text-small font-extrabold text-[#6d28d9]">
                      3+ Babies
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4f6c58]">
                    Your rescued baby bunnies scatter into wiggly bushes around Cloverfield—spot them all before time runs out!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canPlayHideAndSeek}
                  onClick={() => onLaunchMiniGame('hide_and_seek')}
                  className={`mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold shadow-sm transition ${
                    canPlayHideAndSeek
                      ? 'bg-[#7c3aed] text-white hover:bg-[#6d28d9] active:scale-[0.98]'
                      : 'cursor-not-allowed bg-[#ece9f2] text-[#8d859c]'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {canPlayHideAndSeek
                    ? 'Start Hide & Seek'
                    : `Rescue ${3 - hud.rescuedBabies.length} More Babies`}
                </button>
              </div>
            </div>
          </div>

          {/* Hop Dash & Mushroom Bounce Courses */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#3b6e4e]">
              <Trophy className="h-3.5 w-3.5 text-[#d97706]" />
              Hop Dash &amp; Mushroom Bounce Courses
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {/* Whispering Woods Toadstool Hop */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#f2b5b5] bg-[#fff9f8] p-3.5 shadow-sm">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#7f1d1d]">
                      <Sparkles className="h-3.5 w-3.5 text-[#e11d48]" />
                      {MUSHROOM_COURSE_NAME}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-small font-semibold text-[#6b4d4d] tabular-nums">
                    <span>{COURSE_MUSHROOMS.length} mushrooms</span>
                    <span>·</span>
                    <span>{MUSHROOM_COURSE_TIME_LIMIT}s limit</span>
                    {hud.bestTrialTimes[MUSHROOM_COURSE_ID] != null && (
                      <>
                        <span>·</span>
                        <span className="tabular-nums font-extrabold text-[#1c8a4c]">
                          Best {hud.bestTrialTimes[MUSHROOM_COURSE_ID].toFixed(1)}s
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchMiniGame('mushroom_course')}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#dc2626] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#b91c1c] active:scale-[0.98]"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hop Mushrooms
                </button>
              </div>
              {TRIAL_COURSES.map((course) => {
                const best = hud.bestTrialTimes[course.id];
                return (
                  <div
                    key={course.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#e3dec8] bg-white p-3.5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#1c3e2a]">
                          <Flag className="h-3.5 w-3.5 text-[#ea580c]" />
                          {course.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-small font-semibold text-[#5a7563]">
                        <span>{course.rings.length} rings</span>
                        <span>·</span>
                        <span>{course.timeLimitSec}s limit</span>
                        {best != null && (
                          <>
                            <span>·</span>
                            <span className="tabular-nums font-extrabold text-[#1c8a4c]">
                              Best {best.toFixed(1)}s
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLaunchMiniGame(`trial:${course.id}`)}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#f5c782] bg-[#fff7e6] px-3 py-1.5 text-xs font-extrabold text-[#9c4c07] transition hover:bg-[#ffedd0] active:scale-[0.98]"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Start Course
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
