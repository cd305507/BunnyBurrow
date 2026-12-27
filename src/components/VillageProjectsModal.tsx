import {
  ArrowUpCircle,
  CheckCircle2,
  Compass,
  Hammer,
  Play,
  Sparkles,
  Star,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { HudSnapshot, QuestCost, VillageProjectId, WorldEventKind } from '../game/types';
import {
  MAX_PROJECT_LEVEL,
  VILLAGE_PROJECTS,
  VillageProjectDef,
  getProjectActivityForLevel,
  getProjectUpgradeCost,
} from '../game/villageProjects';
import {
  AppleIcon,
  BerryIcon,
  CarrotIcon,
  CloverIcon,
  GoldenCarrotIcon,
  MushroomIcon,
} from './CollectibleIcons';

interface VillageProjectsModalProps {
  hud: HudSnapshot;
  onBuildProject: (projectId: VillageProjectId) => boolean;
  onUpgradeProject: (projectId: VillageProjectId) => boolean;
  onStartHideAndSeek: () => boolean;
  onCancelHideAndSeek: () => void;
  onTriggerWorldEvent: (kind?: WorldEventKind) => void;
  onTrackWorldPoint: (goalId: string) => void;
  onOpenFurnitureStore?: () => void;
  onClose: () => void;
}

function canAffordCost(hud: HudSnapshot, cost: QuestCost): boolean {
  if ((cost.carrots ?? 0) > hud.carrots) return false;
  if ((cost.goldenCarrots ?? 0) > hud.goldenCarrots) return false;
  if ((cost.clovers ?? 0) > hud.clovers) return false;
  if ((cost.berries ?? 0) > hud.berries) return false;
  if ((cost.mushrooms ?? 0) > hud.mushrooms) return false;
  if ((cost.apples ?? 0) > hud.apples) return false;
  return true;
}

function CostChips({ hud, cost }: { hud: HudSnapshot; cost: QuestCost }) {
  const entries: Array<{
    key: string;
    need: number;
    have: number;
    icon: React.ReactNode;
  }> = [];
  if (cost.carrots)
    entries.push({
      key: 'carrots',
      need: cost.carrots,
      have: hud.carrots,
      icon: <CarrotIcon className="h-3.5 w-3.5" />,
    });
  if (cost.goldenCarrots)
    entries.push({
      key: 'golden',
      need: cost.goldenCarrots,
      have: hud.goldenCarrots,
      icon: <GoldenCarrotIcon className="h-3.5 w-3.5" />,
    });
  if (cost.berries)
    entries.push({
      key: 'berries',
      need: cost.berries,
      have: hud.berries,
      icon: <BerryIcon className="h-3.5 w-3.5" />,
    });
  if (cost.mushrooms)
    entries.push({
      key: 'mushrooms',
      need: cost.mushrooms,
      have: hud.mushrooms,
      icon: <MushroomIcon className="h-3.5 w-3.5" />,
    });
  if (cost.clovers)
    entries.push({
      key: 'clovers',
      need: cost.clovers,
      have: hud.clovers,
      icon: <CloverIcon className="h-3.5 w-3.5" />,
    });
  if (cost.apples)
    entries.push({
      key: 'apples',
      need: cost.apples,
      have: hud.apples,
      icon: <AppleIcon className="h-3.5 w-3.5" />,
    });

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {entries.map((e) => {
        const ok = e.have >= e.need;
        return (
          <span
            key={e.key}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-extrabold tabular-nums ${
              ok
                ? 'border-[#8edba9] bg-[#ecfff2] text-[#157a3c]'
                : 'border-[#f0c7b4] bg-[#fff4ee] text-[#b84c27]'
            }`}
          >
            {e.icon}
            {e.have}/{e.need}
          </span>
        );
      })}
    </div>
  );
}

export function VillageProjectsModal({
  hud,
  onBuildProject,
  onUpgradeProject,
  onStartHideAndSeek,
  onCancelHideAndSeek,
  onTriggerWorldEvent,
  onTrackWorldPoint,
  onOpenFurnitureStore,
  onClose,
}: VillageProjectsModalProps) {
  const [tab, setTab] = useState<'projects' | 'events'>('projects');
  const [justBuiltMsg, setJustBuiltMsg] = useState<string | null>(null);

  const builtCount = hud.builtProjects.length;
  const totalProjects = VILLAGE_PROJECTS.length;

  const handleBuild = (p: VillageProjectDef) => {
    const ok = onBuildProject(p.id);
    if (ok) {
      setJustBuiltMsg(`${p.name} constructed!`);
    }
  };

  const handleUpgrade = (p: VillageProjectDef, nextLevel: number) => {
    const ok = onUpgradeProject(p.id);
    if (ok) {
      const upg = p.levelUpgrades.find((u) => u.level === nextLevel);
      setJustBuiltMsg(
        `${p.name} Lv.${nextLevel} unlocked: ${upg ? upg.title : 'Wild Upgrade'}!`,
      );
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182c1f]/65 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border-[3px] border-[#8fd6a8] bg-[#fffdf7] text-[#1d3526] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#d8efe0] bg-gradient-to-r from-[#eafaf0] via-[#fff9e8] to-[#eef7ff] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2eb85c] text-white shadow-sm">
              <Hammer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#1d3526]">
                Cloverfield &amp; Valley Builder
              </h2>
              <p className="text-xs font-semibold text-[#4b6e58]">
                {builtCount}/{totalProjects} Projects Built · {MAX_PROJECT_LEVEL} Wild Levels Each ·{' '}
                {hud.hideAndSeekWins} Hide &amp; Seek Wins · {hud.eventsCompleted} Events Cleared
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Village Builder"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c7e6d2] bg-white text-[#355943] hover:bg-[#eaf7ef]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e2f2e7] bg-[#f7fcf9] px-4 py-2.5 sm:px-5">
          <button
            type="button"
            onClick={() => setTab('projects')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              tab === 'projects'
                ? 'bg-[#2eb85c] text-white shadow-sm'
                : 'bg-white text-[#3d614b] hover:bg-[#eaf7ef]'
            }`}
          >
            <Hammer className="h-3.5 w-3.5" />
            Projects ({builtCount}/{totalProjects})
          </button>
          {onOpenFurnitureStore && (
            <button
              type="button"
              onClick={onOpenFurnitureStore}
              className="flex items-center gap-1.5 rounded-xl bg-[#fff3e2] px-3 py-1.5 text-xs font-extrabold text-[#8c4b1f] hover:bg-[#ffe7c7]"
            >
              Open Furniture Store
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('events')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              tab === 'events'
                ? 'bg-[#e87924] text-white shadow-sm'
                : 'bg-white text-[#3d614b] hover:bg-[#fff3e6]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Hide &amp; Seek + Events
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'projects' ? (
            <div className="space-y-3">
              {justBuiltMsg && (
                <div className="rounded-2xl border-2 border-[#7edba0] bg-[#edfff3] px-4 py-2.5 text-xs font-extrabold text-[#167a3c]">
                  {justBuiltMsg}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {VILLAGE_PROJECTS.map((project) => {
                  const built = hud.builtProjects.includes(project.id);
                  const level = built ? Math.max(1, hud.projectLevels[project.id] ?? 1) : 0;
                  const canUpgrade = built && level < MAX_PROJECT_LEVEL;
                  const nextLevel = level + 1;
                  const nextUpgrade = project.levelUpgrades.find((u) => u.level === nextLevel);
                  const currentUpgrade = project.levelUpgrades.find((u) => u.level === level);
                  const upgradeCost = canUpgrade
                    ? getProjectUpgradeCost(project, nextLevel)
                    : null;
                  const affordable = !built && canAffordCost(hud, project.cost);
                  const upgradeAffordable =
                    canUpgrade && upgradeCost !== null && canAffordCost(hud, upgradeCost);

                  return (
                    <div
                      key={project.id}
                      className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 transition ${
                        level >= MAX_PROJECT_LEVEL
                          ? 'border-[#f4c44e] bg-gradient-to-br from-[#fffdf2] to-[#f1fff5]'
                          : built
                            ? 'border-[#86daa4] bg-[#f1fff5]'
                            : 'border-[#e3eee6] bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-sm font-extrabold text-[#1d3526]">
                              {project.name}
                            </h3>
                            <p className="text-[11px] font-bold text-[#5e806b]">
                              {project.locationName}
                            </p>
                          </div>
                          {built ? (
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white ${
                                level >= MAX_PROJECT_LEVEL ? 'bg-[#e59a13]' : 'bg-[#2eb85c]'
                              }`}
                            >
                              {level >= MAX_PROJECT_LEVEL ? (
                                <Star className="h-3 w-3 fill-current" />
                              ) : (
                                <CheckCircle2 className="h-3 w-3" />
                              )}
                              Lv.{level}/{MAX_PROJECT_LEVEL}
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-full bg-[#fff3d6] px-2 py-0.5 text-[10px] font-extrabold text-[#b86b00]">
                              +{project.xpReward} XP
                            </span>
                          )}
                        </div>

                        {built && (
                          <div className="mt-2 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10.5px] font-extrabold text-[#2a6f44]">
                              <span className="truncate">
                                {currentUpgrade ? currentUpgrade.title : 'Lv.1 Foundation Built'}
                              </span>
                              <span className="shrink-0 font-mono text-[#a66208]">
                                {Math.round((level / MAX_PROJECT_LEVEL) * 100)}%
                              </span>
                            </div>
                            <div
                              className="h-2 w-full overflow-hidden rounded-full bg-[#d9eee0]"
                              aria-label={`Level ${level} of ${MAX_PROJECT_LEVEL}`}
                            >
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#2eb85c] via-[#f59e0b] to-[#ec4899] transition-all"
                                style={{ width: `${Math.min(100, (level / MAX_PROJECT_LEVEL) * 100)}%` }}
                              />
                            </div>
                            <p className="text-[10.5px] font-extrabold text-[#1673aa]">
                              Activity: {getProjectActivityForLevel(project, level).activityName}
                            </p>
                          </div>
                        )}

                        <p className="mt-1.5 text-xs font-medium leading-snug text-[#466352]">
                          {project.tagline}
                        </p>

                        <div className="mt-2 rounded-xl bg-[#f4faf6] px-2.5 py-1.5 text-[11px] font-extrabold text-[#1d7a44]">
                          Perk: {project.perkLabel}
                        </div>
                      </div>

                      <div className="mt-3 space-y-2">
                        {!built && (
                          <>
                            <p className="text-[10.5px] font-bold text-[#6e5210]">
                              Unlocks {MAX_PROJECT_LEVEL - 1} wild levels up to:{' '}
                              <span className="font-extrabold">
                                {project.levelUpgrades[project.levelUpgrades.length - 1]?.title}
                              </span>
                            </p>
                            <CostChips hud={hud} cost={project.cost} />
                          </>
                        )}
                        {canUpgrade && upgradeCost && nextUpgrade && (
                          <div className="space-y-1.5 rounded-xl border border-[#cdecd7] bg-white/90 p-2.5">
                            <p className="text-[11px] font-extrabold text-[#8a5706]">
                              Next Lv.{nextLevel}: {nextUpgrade.title}
                            </p>
                            <p className="text-[10.5px] font-semibold leading-snug text-[#536c5b]">
                              {nextUpgrade.teaser}
                            </p>
                            {nextUpgrade.activityName && (
                              <p className="text-[10px] font-extrabold text-[#1673aa]">
                                Mini-Activity: {nextUpgrade.activityName}
                              </p>
                            )}
                            <CostChips hud={hud} cost={upgradeCost} />
                          </div>
                        )}

                        {!built ? (
                          <button
                            type="button"
                            disabled={!affordable}
                            onClick={() => handleBuild(project)}
                            className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                              affordable
                                ? 'bg-[#2eb85c] text-white shadow-[0_3px_0_#1e8a42] hover:bg-[#25a450] active:translate-y-0.5'
                                : 'cursor-not-allowed bg-[#e6eee9] text-[#8ba394]'
                            }`}
                          >
                            <Hammer className="h-3.5 w-3.5" />
                            {affordable ? 'Build Project!' : 'Gather More Harvest'}
                          </button>
                        ) : canUpgrade ? (
                          <button
                            type="button"
                            disabled={!upgradeAffordable}
                            onClick={() => handleUpgrade(project, nextLevel)}
                            className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                              upgradeAffordable
                                ? 'bg-[#eb9c19] text-white shadow-[0_3px_0_#b87407] hover:bg-[#d88c0f] active:translate-y-0.5'
                                : 'cursor-not-allowed bg-[#e9ece7] text-[#84998b]'
                            }`}
                          >
                            <ArrowUpCircle className="h-3.5 w-3.5" />
                            {upgradeAffordable
                              ? `Upgrade to Lv.${nextLevel}!`
                              : `Need Harvest for Lv.${nextLevel}`}
                          </button>
                        ) : (
                          <div className="rounded-xl bg-[#fff8df] px-2.5 py-2 text-center text-[11px] font-extrabold text-[#9e6404]">
                            ★ Max Lv.{MAX_PROJECT_LEVEL}! All wild upgrades unlocked — visit to play!
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Baby Bunny Hide-and-Seek Card + Clear How-to-Play */}
              <div className="rounded-2xl border-2 border-[#f4acc5] bg-[#fff7fa] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-[#8a234b]">
                      Baby Bunny Hide-and-Seek
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-[#6e4255]">
                      Reward:{' '}
                      <span className="font-extrabold text-[#b86700]">
                        +120 XP, +2 Golden Carrots &amp; +12 Carrots
                      </span>{' '}
                      per round!
                    </p>
                  </div>
                  <span className="rounded-full bg-[#ffe3ee] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#b8285c]">
                    {hud.hideAndSeekWins} Wins
                  </span>
                </div>

                <ol className="mt-2.5 grid grid-cols-1 gap-1.5 rounded-xl border border-[#f5cad9] bg-white/85 p-2.5 text-[11px] font-semibold text-[#613b4b] sm:grid-cols-3">
                  <li>
                    <strong className="text-[#c72c61]">1. Start Round:</strong> 3 rescued babies
                    scamper to a valley region.
                  </li>
                  <li>
                    <strong className="text-[#c72c61]">2. Follow Beams:</strong> Follow your compass
                    &amp; pink glowing beacons.
                  </li>
                  <li>
                    <strong className="text-[#c72c61]">3. Tag All 3:</strong> Walk near each peeking
                    bunny before time runs out!
                  </li>
                </ol>

                {hud.activeHideAndSeek ? (
                  <div className="mt-3 rounded-xl border border-[#f5b8ce] bg-white p-3">
                    <div className="flex items-center justify-between text-xs font-extrabold text-[#8a234b]">
                      <span>
                        Searching {hud.activeHideAndSeek.regionName} (
                        {hud.activeHideAndSeek.foundIds.length}/{hud.activeHideAndSeek.totalCount}{' '}
                        found)
                      </span>
                      <span className="font-mono text-[#d6336c]">
                        {formatCountdown(Math.ceil(hud.activeHideAndSeek.timeLeft))}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#5e4650]">
                      Clue: “{hud.activeHideAndSeek.clue}”
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onTrackWorldPoint('active_hide_seek');
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#e64072] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#cc2f60]"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Track Hider
                      </button>
                      <button
                        type="button"
                        onClick={onCancelHideAndSeek}
                        className="rounded-xl border border-[#e5c4d0] bg-white px-3 py-1.5 text-xs font-bold text-[#6b4855] hover:bg-[#fff0f5]"
                      >
                        End Round
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3">
                    {hud.rescuedBabies.length < 3 ? (
                      <p className="text-xs font-bold text-[#9c4b68]">
                        Rescue at least 3 lost baby bunnies to unlock Hide-and-Seek (
                        {hud.rescuedBabies.length}/3 rescued).
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (onStartHideAndSeek()) onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#e64072] px-4 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_#b82854] hover:bg-[#cf3363]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Start Hide &amp; Seek Round!
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Rotating Live World Events Card + Clear How-to-Play */}
              <div className="rounded-2xl border-2 border-[#ffd280] bg-[#fffaf0] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-[#7d4708]">
                      Live Rotating Valley Events
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-[#6e5534]">
                      Timed valley-wide mini-events happen automatically—or launch one right now!
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ffefc9] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#a65f00]">
                    <Timer className="h-3 w-3" />
                    {hud.activeWorldEvent
                      ? `${formatCountdown(Math.ceil(hud.activeWorldEvent.timeLeft))} left`
                      : `Next in ${formatCountdown(hud.nextEventInSec)}`}
                  </span>
                </div>

                <ol className="mt-2.5 grid grid-cols-1 gap-1.5 rounded-xl border border-[#f5d89e] bg-white/85 p-2.5 text-[11px] font-semibold text-[#664e2b] sm:grid-cols-3">
                  <li>
                    <strong className="text-[#b86700]">Golden Shower:</strong> Hop into the target
                    region &amp; grab falling golden carrots!
                  </li>
                  <li>
                    <strong className="text-[#1e783d]">Firefly Swarm:</strong> Run &amp; jump
                    through glowing firefly orbs in the marked clearing.
                  </li>
                  <li>
                    <strong className="text-[#2a5da8]">Pippin&apos;s Cart:</strong> Visit Pippin in
                    Cloverfield Square to swap harvest for rare rewards.
                  </li>
                </ol>

                {hud.activeWorldEvent ? (
                  <div className="mt-3 rounded-xl border border-[#f5d38c] bg-white p-3">
                    <p className="text-xs font-extrabold text-[#7d4708]">
                      Active Now: {hud.activeWorldEvent.title}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#63513a]">
                      {hud.activeWorldEvent.subtitle}
                      {hud.activeWorldEvent.kind !== 'merchant_wagon' &&
                        ` (${hud.activeWorldEvent.progress}/${hud.activeWorldEvent.target})`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onTrackWorldPoint('active_world_event');
                        onClose();
                      }}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-[#eb8c1e] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#d17811]"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Point Compass to Event
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerWorldEvent('golden_shower');
                        onClose();
                      }}
                      className="rounded-xl border border-[#f2c977] bg-white px-3 py-1.5 text-xs font-extrabold text-[#8c5406] hover:bg-[#fff4d9]"
                    >
                      Launch Golden Carrot Shower
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerWorldEvent('firefly_catch');
                        onClose();
                      }}
                      className="rounded-xl border border-[#a6e09e] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1e783d] hover:bg-[#ecfff0]"
                    >
                      Launch Firefly Swarm
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerWorldEvent('merchant_wagon');
                        onClose();
                      }}
                      className="rounded-xl border border-[#a8c6f5] bg-white px-3 py-1.5 text-xs font-extrabold text-[#2a5da8] hover:bg-[#edf5ff]"
                    >
                      Summon Pippin&apos;s Cart
                    </button>
                  </div>
                )}
              </div>

              {/* Natural Harvest Regrowth Note */}
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#c7e6d2] bg-[#f2fbf5] p-3.5 text-xs font-semibold text-[#395e47]">
                <Sun className="mt-0.5 h-4 w-4 shrink-0 text-[#28a85a]" />
                <span>
                  <strong className="font-extrabold text-[#1d3526]">
                    Natural Valley Regrowth:
                  </strong>{' '}
                  Picked outdoor carrots, berries, mushrooms, and clovers naturally sprout back
                  every 5–10 minutes while you roam elsewhere—or ring the Springtime Bell in
                  Cloverfield Square for an instant full bloom!
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
