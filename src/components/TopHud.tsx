import {
  Anchor,
  ChevronDown,
  ChevronUp,
  Compass,
  Flag,
  Flame,
  Hammer,
  Home,
  Map as MapIcon,
  Navigation,
  Paintbrush,
  Palette,
  Settings,
  Shuffle,
  Sparkles,
  Sprout,
  Waves,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import React, { useRef, useState } from 'react';
import { HudSnapshot } from '../game/types';
import { BABY_BUNNIES } from '../game/worldData';
import {
  AppleIcon,
  BerryIcon,
  CarrotIcon,
  CloverIcon,
  GoldenCarrotIcon,
  LittleBunnyIcon,
  MushroomIcon,
} from './CollectibleIcons';

interface TopHudProps {
  hud: HudSnapshot;
  isTouchMode: boolean;
  user: User | null;
  onOpenBackpack: () => void;
  onOpenJournal: () => void;
  onOpenMap: () => void;
  onOpenProjects: () => void;
  onOpenCustomize: () => void;
  onOpenDecorate?: () => void;
  onOpenPause: () => void;
  onTrackGoal: (goalId: string) => void;
  onCycleNextGoal: () => void;
  onCancelFarmMiniGame: () => void;
}

interface ActiveAlertItem {
  id: string;
  kind: 'trial' | 'farm_game' | 'hide_seek' | 'world_event' | 'river_race' | 'pie_ferry' | 'lodge_hunt';
  title: string;
  progressText?: string;
  detail: string;
  timeText: string;
  onClick?: () => void;
}

export const TopHud = React.memo(function TopHud({
  hud,
  isTouchMode,
  user,
  onOpenBackpack,
  onOpenJournal,
  onOpenMap,
  onOpenProjects,
  onOpenCustomize,
  onOpenDecorate,
  onOpenPause,
  onTrackGoal,
  onCycleNextGoal,
  onCancelFarmMiniGame,
}: TopHudProps) {
  const [eventsExpanded, setEventsExpanded] = useState(false);

  const xpPct = Math.round(hud.levelInfo.progress * 100);
  const goal = hud.trackedGoal;
  const rescuedCount = hud.rescuedBabies.length;
  const totalBabies = BABY_BUNNIES.length;
  const activeBoat = hud.activeBoat;
  const activeMount = hud.activeMount;

  // Unwrap angle continuously across ±180° so the arrow never whips
  const prevDegRef = useRef(0);
  const prevGoalIdRef = useRef<string | null>(null);
  let arrowDeg = prevDegRef.current;
  if (goal) {
    const rawDeg = (goal.angleDiffRad * 180) / Math.PI;
    if (prevGoalIdRef.current !== goal.id) {
      prevGoalIdRef.current = goal.id;
      prevDegRef.current = rawDeg;
    } else {
      let delta = rawDeg - prevDegRef.current;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      prevDegRef.current += delta;
    }
    arrowDeg = Math.round(prevDegRef.current);
  } else {
    prevGoalIdRef.current = null;
  }

  // Consolidate active timed notifications (River Race, Pie Ferry, Hop Dash, Hide & Seek, World Events)
  const activeAlerts: ActiveAlertItem[] = [];
  if (hud.activeRiverRace) {
    activeAlerts.push({
      id: 'river_race',
      kind: 'river_race',
      title: `River Race · ${hud.activeRiverRace.checkpointsPassed}/${hud.activeRiverRace.totalCheckpoints}`,
      detail: hud.activeRiverRace.bestTime
        ? `Best: ${hud.activeRiverRace.bestTime.toFixed(1)}s · Gold < 44s`
        : 'Waterfall → Village Dock · Gold < 44s',
      timeText: `${hud.activeRiverRace.elapsed.toFixed(1)}s`,
    });
  }
  if (hud.activePieFerry) {
    activeAlerts.push({
      id: 'pie_ferry',
      kind: 'pie_ferry',
      title: "Hazel's Pie Ferry",
      detail: 'Deliver warm pies to Meadow Picnic Dock',
      timeText: `${Math.ceil(hud.activePieFerry.timeLeft)}s`,
    });
  }
  if (hud.activeFarmMiniGame) {
    activeAlerts.push({
      id: 'farm_game',
      kind: 'farm_game',
      title: `${hud.activeFarmMiniGame.title} · ${hud.activeFarmMiniGame.progress}/${hud.activeFarmMiniGame.total}`,
      detail: hud.activeFarmMiniGame.subtitle,
      timeText: `${hud.activeFarmMiniGame.timeRemainingSec.toFixed(1)}s`,
    });
  }
  if (hud.activeTrial) {
    const distPart =
      typeof hud.activeTrial.nextRingDist === 'number'
        ? ` · ${Math.round(hud.activeTrial.nextRingDist)}m`
        : '';
    activeAlerts.push({
      id: 'trial',
      kind: 'trial',
      title: `${hud.activeTrial.name}${distPart}`,
      detail: `${hud.activeTrial.ringsCollected}/${hud.activeTrial.totalRings} Rings${distPart}`,
      timeText: `${hud.activeTrial.timeLeft.toFixed(1)}s`,
    });
  }
  if (hud.activeHideAndSeek) {
    activeAlerts.push({
      id: 'hide_seek',
      kind: 'hide_seek',
      title: `Hide & Seek · ${hud.activeHideAndSeek.foundIds.length}/${hud.activeHideAndSeek.totalCount}`,
      detail: hud.activeHideAndSeek.regionName,
      timeText: `${Math.ceil(hud.activeHideAndSeek.timeLeft)}s`,
      onClick: () => onTrackGoal('active_hide_seek'),
    });
  }
  if (hud.activeWorldEvent) {
    activeAlerts.push({
      id: 'world_event',
      kind: 'world_event',
      title: hud.activeWorldEvent.title,
      detail:
        hud.activeWorldEvent.kind === 'merchant_wagon'
          ? 'Visit Cart in Village'
          : `${hud.activeWorldEvent.progress}/${hud.activeWorldEvent.target} · ${hud.activeWorldEvent.regionName}`,
      timeText: `${Math.ceil(hud.activeWorldEvent.timeLeft)}s`,
      onClick: () => onTrackGoal('active_world_event'),
    });
  }

  if (hud.lodgeHuntHud) {
    activeAlerts.unshift({
      id: 'lodge_hunt',
      kind: 'lodge_hunt',
      title: hud.lodgeHuntHud.title,
      progressText: hud.lodgeHuntHud.progressText,
      detail: hud.lodgeHuntHud.detail,
      timeText: hud.lodgeHuntHud.timeText ?? '',
    });
  }

  const primaryAlert = activeAlerts[0] ?? null;

  const renderAlertIcon = (kind: ActiveAlertItem['kind']) => {
    if (kind === 'river_race') {
      return <Flag className="h-3 w-3 shrink-0 text-white sm:h-3.5 sm:w-3.5" />;
    }
    if (kind === 'pie_ferry') {
      return <Waves className="h-3 w-3 shrink-0 text-white sm:h-3.5 sm:w-3.5" />;
    }
    if (kind === 'farm_game') {
      return <Sprout className="h-3 w-3 shrink-0 text-white sm:h-3.5 sm:w-3.5" />;
    }
    if (kind === 'trial') {
      return <Flag className="h-3 w-3 shrink-0 text-white sm:h-3.5 sm:w-3.5" />;
    }
    if (kind === 'hide_seek') {
      return <LittleBunnyIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />;
    }
    return <Sparkles className="h-3 w-3 shrink-0 text-white sm:h-3.5 sm:w-3.5" />;
  };

  const primaryStripTone =
    primaryAlert?.kind === 'river_race'
      ? 'bg-[#0284c7] hover:bg-[#0369a1]'
      : primaryAlert?.kind === 'pie_ferry'
        ? 'bg-[#c2410c] hover:bg-[#9a3412]'
        : primaryAlert?.kind === 'farm_game'
          ? 'bg-[#16a34a] hover:bg-[#15803d]'
          : primaryAlert?.kind === 'hide_seek'
            ? 'bg-[#e64072] hover:bg-[#d83365]'
            : primaryAlert?.kind === 'trial'
              ? 'bg-[#ff851b] hover:bg-[#ef7810]'
              : primaryAlert?.kind === 'lodge_hunt'
                ? 'bg-[#d97706] hover:bg-[#b45309]'
                : 'bg-[#df8619] hover:bg-[#cf7910]';

  const canShuffleGoal =
    !hud.activeTrial &&
    !hud.activeFarmMiniGame &&
    !hud.activeHideAndSeek &&
    !hud.activeRiverRace &&
    !hud.activePieFerry;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex max-w-[100vw] flex-col gap-1.5 overflow-x-clip px-2 pb-1 pt-[max(0.4rem,env(safe-area-inset-top))] full-hud:gap-2 full-hud:px-4 full-hud:pt-3.5 lg:grid lg:grid-cols-[276px_minmax(0,1fr)_auto] lg:items-start lg:gap-4">
      {/* Persistent Top Nav Row (< lg) / Split into Left & Right Grid Tracks (lg+) */}
      <div className="flex w-full min-w-0 items-start justify-between gap-1.5 full-hud:gap-2 lg:contents">
        {/* Top-Left Column: Strict single-column alignment; compact height on mobile matches right menu dock */}
        <div className="pointer-events-auto flex w-[166px] max-w-[46vw] shrink-0 flex-col gap-1.5 min-[400px]:w-[180px] sm:w-[244px] sm:max-w-[42vw] full-hud:w-[252px] full-hud:max-w-[252px] full-hud:gap-2 lg:order-1 lg:w-[276px] lg:max-w-[276px]">
          {/* Card 1: Player Level, Score, XP Bar + Little Bunny Counter (inline on mobile to match right dock height!) */}
          <div className="flex w-full flex-row items-stretch overflow-hidden rounded-2xl border-2 border-[#a4dfba] bg-white/95 shadow-md full-hud:flex-col">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 px-1.5 py-1 full-hud:gap-2.5 full-hud:px-2.5 full-hud:py-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#ffe98f] bg-[#ffb72b] font-display text-[11px] font-extrabold text-[#1d3526] shadow-sm tabular-nums full-hud:h-8 full-hud:w-8 full-hud:text-sm">
                {hud.levelInfo.level}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="hidden truncate text-xs font-extrabold text-[#1d3526] sm:inline">
                    {hud.regionName}
                  </span>
                  <span className="font-mono text-[10px] font-extrabold text-[#d97706] tabular-nums min-[390px]:text-[11px] sm:hidden">
                    {hud.score.toLocaleString()}
                  </span>
                  {hud.currentInteriorId ? (
                    <Home className="h-3 w-3 shrink-0 text-[#f28c28] full-hud:h-3.5 full-hud:w-3.5" />
                  ) : activeBoat ? (
                    <Anchor className="h-3 w-3 shrink-0 text-[#0284c7] full-hud:h-3.5 full-hud:w-3.5" />
                  ) : hud.isSwimming ? (
                    <Waves className="h-3 w-3 shrink-0 text-[#0284c7] full-hud:h-3.5 full-hud:w-3.5" />
                  ) : (
                    <Compass className="h-3 w-3 shrink-0 text-[#28a85a] full-hud:h-3.5 full-hud:w-3.5" />
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 full-hud:mt-1">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#dff3e6]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#2ec46a] to-[#7be45a] transition-all duration-200"
                      style={{ width: `${Math.max(8, xpPct)}%` }}
                    />
                  </div>
                  <span className="hidden font-mono text-[10px] font-extrabold text-[#d97706] tabular-nums full-hud:inline">
                    {hud.score.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenJournal}
              title="Open Lost Bunnies Journal (J)"
              aria-label={`Open Lost Bunnies Journal: ${rescuedCount} of ${totalBabies} rescued`}
              className="flex shrink-0 items-center justify-center gap-1 border-l border-[#f6cfdd] bg-[#fff5f8] px-2 py-1 text-left transition-colors hover:bg-[#ffe8f0] active:bg-[#ffdfea] full-hud:w-full full-hud:justify-between full-hud:gap-1.5 full-hud:border-l-0 full-hud:border-t full-hud:px-2.5 full-hud:py-1.5"
            >
              <div className="flex min-w-0 items-center gap-1 full-hud:gap-1.5">
                <LittleBunnyIcon className="h-3.5 w-3.5 shrink-0 full-hud:h-[18px] full-hud:w-[18px]" />
                <span className="hidden truncate text-[11px] font-extrabold text-[#1d3526] full-hud:inline">
                  {rescuedCount >= totalBabies ? 'Burrow Guardian' : 'Lost Bunnies'}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="font-mono text-[10px] font-extrabold text-[#d6336c] tabular-nums full-hud:text-[11px]">
                  {rescuedCount}/{totalBabies}
                </span>
                {!isTouchMode && (
                  <span className="hidden font-mono text-[10px] font-bold text-[#9c5a74] full-hud:inline">
                    J
                  </span>
                )}
              </div>
            </button>
          </div>

          {/* Card 2: Clear Goal + Live Events Card (Larger & easier to read on desktop/tablet) */}
          {(goal || primaryAlert) && (
            <div
              className={`w-full overflow-hidden rounded-2xl border-2 bg-white/96 shadow-lg ${
                goal?.readyToComplete
                  ? 'border-[#38c468] ring-2 ring-[#7de8a0]/40'
                  : 'border-[#c6e4d2]'
              }`}
            >
              {goal && (
                <div
                  className={`flex w-full items-stretch transition-colors ${
                    goal.readyToComplete ? 'bg-[#edfff2]/95' : 'bg-white/95'
                  }`}
                >
                  <button
                    type="button"
                    onClick={onOpenMap}
                    title={`${goal.title} — ${goal.subtitle}`}
                    className={`flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1.5 text-left transition-colors full-hud:gap-2.5 full-hud:px-3 full-hud:py-2.5 ${
                      goal.readyToComplete ? 'hover:bg-[#dffce7]' : 'hover:bg-[#f4fbff]'
                    }`}
                  >
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-sm full-hud:h-8 full-hud:w-8 ${
                        goal.readyToComplete
                          ? 'bg-[#2fb85d] text-white'
                          : 'bg-[#2da0e8] text-white'
                      }`}
                    >
                      <Navigation
                        className="h-3 w-3 full-hud:h-4 full-hud:w-4"
                        style={{ transform: `rotate(${arrowDeg}deg)` }}
                      />
                    </div>
                    <div className="min-w-0 flex-1 leading-tight full-hud:leading-snug">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10.5px] font-extrabold text-[#1d3526] full-hud:text-xs md:text-[13px]">
                          {goal.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#e6f5ff] px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-[#1673aa] tabular-nums full-hud:text-[11px]">
                          {goal.distance}m
                        </span>
                      </div>
                      <p className="mt-0.5 hidden line-clamp-2 text-[11px] font-semibold text-[#3f5f4c] full-hud:block md:text-xs">
                        {goal.subtitle}
                      </p>
                    </div>
                  </button>
                  {canShuffleGoal && (
                    <button
                      type="button"
                      onClick={onCycleNextGoal}
                      title="Shuffle to a different activity"
                      aria-label="Shuffle to a different activity"
                      className="flex w-6 shrink-0 items-center justify-center border-l border-[#d8eee0] text-[#288450] transition-colors hover:bg-[#e8f8ee] active:bg-[#d5f2e0] full-hud:w-8"
                    >
                      <Shuffle className="h-3 w-3 full-hud:h-3.5 full-hud:w-3.5" />
                    </button>
                  )}
                </div>
              )}

              {primaryAlert && (
                <div className={goal ? 'border-t border-black/5' : ''}>
                  <div
                    className={`flex items-stretch text-white transition-colors ${primaryStripTone}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (primaryAlert.onClick) {
                          primaryAlert.onClick();
                        } else {
                          setEventsExpanded((prev) => !prev);
                        }
                      }}
                      title={`${primaryAlert.title} — ${primaryAlert.detail}`}
                      className="flex min-w-0 flex-1 items-center gap-1 px-2 py-1 text-left sm:gap-1.5 sm:px-2.5 sm:py-1.5"
                    >
                      {renderAlertIcon(primaryAlert.kind)}
                      {primaryAlert.kind === 'trial' &&
                        typeof hud.activeTrial?.nextRingArrowDeg === 'number' && (
                          <span
                            className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/25"
                            title="Direction to next ring"
                          >
                            <Navigation
                              className="h-2.5 w-2.5 fill-white text-white transition-transform duration-100"
                              style={{
                                transform: `rotate(${Math.round(hud.activeTrial.nextRingArrowDeg)}deg)`,
                              }}
                            />
                          </span>
                        )}
                      <span className="truncate text-[9.5px] font-extrabold leading-tight sm:text-[10.5px]">
                        {primaryAlert.title}
                      </span>
                      {primaryAlert.progressText && (
                        <span className="shrink-0 font-mono text-[9.5px] font-extrabold text-white tabular-nums sm:text-[10.5px]">
                          {primaryAlert.progressText}
                        </span>
                      )}
                      {primaryAlert.timeText && (
                        <span className="shrink-0 font-mono text-[9.5px] font-extrabold text-white/95 tabular-nums sm:text-[10.5px]">
                          · {primaryAlert.timeText}
                        </span>
                      )}
                      {activeAlerts.length > 1 && (
                        <span className="shrink-0 rounded-full bg-white/25 px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none">
                          +{activeAlerts.length - 1}
                        </span>
                      )}
                    </button>

                    {primaryAlert.kind === 'farm_game' && (
                      <button
                        type="button"
                        onClick={onCancelFarmMiniGame}
                        title="Stop farm challenge"
                        aria-label="Stop farm challenge"
                        className="flex w-6 shrink-0 items-center justify-center border-l border-white/20 bg-black/10 transition-colors hover:bg-black/20 sm:w-7"
                      >
                        <X className="h-3.5 w-3.5 text-white" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setEventsExpanded((prev) => !prev)}
                      aria-label={
                        eventsExpanded ? 'Hide active event details' : 'Show active event details'
                      }
                      aria-expanded={eventsExpanded}
                      className="flex w-6 shrink-0 items-center justify-center border-l border-white/20 bg-black/10 transition-colors hover:bg-black/15 sm:w-7"
                    >
                      {eventsExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5 text-white" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-white" />
                      )}
                    </button>
                  </div>

                  {eventsExpanded && (
                    <div className="divide-y divide-[#eef4ef] bg-[#fffaf0] px-2 py-1 sm:px-2.5">
                      {activeAlerts.map((alert) => {
                        const content = (
                          <div className="flex items-center justify-between gap-1.5 py-1">
                            <div className="min-w-0 flex-1 leading-tight">
                              <p className="truncate text-[10px] font-extrabold text-[#1d3526] sm:text-[11px]">
                                {alert.title}
                                {alert.progressText ? ` · ${alert.progressText}` : ''}
                              </p>
                              <p className="truncate text-[9px] font-semibold text-[#5b6f62] sm:text-[10px]">
                                {alert.detail}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] font-extrabold text-[#c96206] tabular-nums">
                              {alert.timeText}
                            </span>
                          </div>
                        );

                        return alert.onClick ? (
                          <button
                            key={alert.id}
                            type="button"
                            onClick={alert.onClick}
                            className="block w-full text-left transition-colors hover:bg-[#fff2d9]"
                          >
                            {content}
                          </button>
                        ) : (
                          <div key={alert.id}>{content}</div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right Column: Responsive Resource Bar + Sleek Icon-Only Dock (never clips off-screen!) */}
        <div className="pointer-events-auto flex min-w-0 max-w-[calc(100vw-176px)] shrink flex-col items-end gap-1.5 sm:max-w-none sm:shrink-0 full-hud:gap-2 lg:order-3">
          <button
            type="button"
            onClick={onOpenBackpack}
            title="Open Backpack & Missing Items (B)"
            aria-label="Open Backpack and collected items"
            className="grid max-w-full grid-cols-3 items-center gap-x-2 gap-y-0.5 rounded-2xl border-2 border-[#f6ba6f] bg-white/95 px-2.5 py-1 shadow-md transition-colors hover:bg-[#fff8ec] active:scale-[0.98] sm:inline-flex sm:min-h-[36px] sm:w-fit sm:flex-nowrap sm:gap-2.5 sm:rounded-full sm:px-3.5 sm:py-1"
          >
            <div className="flex items-center gap-0.5 sm:gap-1" title="Carrots">
              <CarrotIcon className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span className="font-mono text-[10px] font-extrabold text-[#c95308] tabular-nums sm:text-xs">
                {hud.carrots}
              </span>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1" title="Golden Carrots">
              <GoldenCarrotIcon className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span className="font-mono text-[10px] font-extrabold text-[#b87b00] tabular-nums sm:text-xs">
                {hud.goldenCarrots}
              </span>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1" title="Wild Berries">
              <BerryIcon className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span className="font-mono text-[10px] font-extrabold text-[#bd295c] tabular-nums sm:text-xs">
                {hud.berries}
              </span>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1" title="Forest Mushrooms">
              <MushroomIcon className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span className="font-mono text-[10px] font-extrabold text-[#b85d09] tabular-nums sm:text-xs">
                {hud.mushrooms}
              </span>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1" title="Orchard Apples">
              <AppleIcon className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span className="font-mono text-[10px] font-extrabold text-[#c92a2a] tabular-nums sm:text-xs">
                {hud.apples}
              </span>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1" title="Lucky Clovers">
              <CloverIcon className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span className="font-mono text-[10px] font-extrabold text-[#198c44] tabular-nums sm:text-xs">
                {hud.clovers}
              </span>
            </div>
          </button>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {hud.activeBurrowRoom && !hud.decorMode && onOpenDecorate && (
              <button
                type="button"
                data-testid="burrow-decorate-btn"
                onClick={onOpenDecorate}
                title="Decorate Burrow Room"
                aria-label="Decorate this burrow room"
                className="order-2 inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#21964d] bg-gradient-to-b from-[#34c768] to-[#23a452] px-3.5 text-xs font-extrabold text-white shadow-md transition-transform hover:brightness-105 active:scale-95 sm:order-1 sm:h-11 sm:px-4 sm:text-[13px]"
              >
                <Paintbrush className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>Decorate</span>
              </button>
            )}

            {/* Compact Icon-Only Round Dock */}
            <div className="order-1 inline-flex max-w-full flex-nowrap items-center gap-1 rounded-full border-2 border-[#a4dfba] bg-white/95 p-1 shadow-md sm:order-2 sm:gap-1.5 sm:p-1">
            <button
              type="button"
              onClick={onOpenMap}
              title="Countryside Map (M)"
              aria-label="Open countryside map and goals"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#9ee0b5] bg-[#f1fcf5] text-[#229950] transition-transform hover:bg-[#e2f8ea] active:scale-95 sm:h-9 sm:w-9 sm:border-2"
            >
              <MapIcon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenProjects}
              title="Village Builder"
              aria-label="Open Cloverfield Village Builder and Events"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#f5c787] bg-[#fffaf2] text-[#d97706] transition-transform hover:bg-[#fff1dc] active:scale-95 sm:h-9 sm:w-9 sm:border-2"
            >
              <Hammer className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenCustomize}
              title="Customize Bunny (C)"
              aria-label="Customize bunny look"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#f5a7c0] bg-[#fff5f8] text-[#e04278] transition-transform hover:bg-[#ffe8f0] active:scale-95 sm:h-9 sm:w-9 sm:border-2"
            >
              <Palette className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenPause}
              title="Menu, Saves & Scoreboard"
              aria-label="Open menu, Google saves, and scoreboard"
              className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#8fd0f5] bg-[#f2faff] text-[#1d8ed8] transition-transform hover:bg-[#e3f4ff] active:scale-95 sm:h-9 sm:w-9 sm:border-2"
            >
              <Settings className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              {user && (
                <span
                  title={`Signed in as ${user.displayName ?? 'Player'}`}
                  className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#28a85a]"
                />
              )}
            </button>
            </div>
          </div>
        </div>
      </div>

      {/* Top-edge Mount Pill (pinned high on desktop so it never blocks the bunny or jump view!) */}
      {activeMount && (
        <div className="pointer-events-none fixed left-1/2 top-2 z-40 -translate-x-1/2 sm:top-2.5">
          <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-[#f6ba6f] bg-[#2a1f16]/95 px-3.5 py-1 text-white shadow-lg">
            <span className="text-[11px] font-extrabold text-[#ffe29a]">{activeMount.name}</span>
            <span className="font-mono text-[11px] font-extrabold text-white tabular-nums">
              {Math.round(activeMount.speedKmh)} km/h
            </span>
            <span className="hidden rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#ffd6a5] sm:inline">
              {activeMount.actionLabel}
            </span>
          </div>
        </div>
      )}

      {/* Center Top Track: Compact boat HUD badge (alerts render in dedicated centered layer) */}
      <div className="pointer-events-none flex w-full flex-col items-center gap-1 px-1 empty:hidden lg:order-2 lg:px-0">
        {isTouchMode && activeBoat && (
          <>
            {activeBoat.bigAirTimer > 0 && (
              <div className="animate-bounce rounded-full border-2 border-[#fff0a6] bg-gradient-to-r from-[#ff7b1c] to-[#ffb72b] px-3.5 py-0.5 font-display text-xs font-extrabold text-white shadow-lg">
                Big Air! +{activeBoat.bigAirXp} XP
              </div>
            )}
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#67d5f0] bg-[#0e394f]/95 px-3 py-1 text-white shadow-lg">
              <Anchor className="h-3 w-3 shrink-0 text-[#7be7ff]" />
              <span className="text-[11px] font-extrabold">{activeBoat.boatName}</span>
              <span className="font-mono text-[11px] font-extrabold text-[#ffe478] tabular-nums">
                {Math.round(activeBoat.speedKmh)} km/h
              </span>
              <div className="flex items-center gap-1">
                <Flame
                  className={`h-3 w-3 ${
                    activeBoat.isBoosting ? 'text-[#ff8c24]' : 'text-[#7be7ff]/80'
                  }`}
                />
                <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/20">
                  <div
                    className={`h-full rounded-full ${
                      activeBoat.isBoosting
                        ? 'bg-gradient-to-r from-[#ff7b1c] to-[#ffe154]'
                        : 'bg-gradient-to-r from-[#38bdf8] to-[#7be7ff]'
                    }`}
                    style={{ width: `${Math.round(activeBoat.boostCharge * 100)}%` }}
                  />
                </div>
              </div>
              {activeBoat.passengerCount > 0 && (
                <span className="rounded-full bg-[#ec4880] px-1.5 py-0.5 text-[9.5px] font-extrabold">
                  +{activeBoat.passengerCount}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
});
