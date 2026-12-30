import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { bunnyAudio } from '../game/audio';
import { BrigadeEngine, BrigadeHud } from '../game/brigade/engine';
import { getRoadLevel } from '../game/brigade/levels';
import { MapPoints } from '../game/brigade/mapScene';
import {
  BRIGADE_UPGRADE_COSTS,
  BrigadeWinSummary,
  LEVEL_COUNT,
  getHelp,
  getHelpSteps,
} from '../game/brigade/types';
import { LEVELS_PER_WORLD, WORLDS, getWorldIndex } from '../game/brigade/worlds';
import { BrigadeUpgradeKey, BrigadeUpgrades, BunnyAppearance } from '../game/types';
import { useViewportLayout } from '../hooks/useViewportLayout';

interface BunnyBrigadeOverlayProps {
  rescuedBabies: string[];
  playerAppearance: BunnyAppearance;
  bagCarrots: number;
  bagGoldenCarrots: number;
  upgrades: BrigadeUpgrades;
  sunflowerBonus: boolean;
  onBuyUpgrade: (key: BrigadeUpgradeKey) => boolean;
  onWin: (level: number) => BrigadeWinSummary | null;
  onExit: () => void;
}

const UPGRADES: ReadonlyArray<{
  key: BrigadeUpgradeKey;
  name: string;
  text: string;
  effect: (level: number) => string;
}> = [
  { key: 'volley', name: 'Rapid Volley', text: 'Bunnies throw faster', effect: (n) => `${n * 3}% faster` },
  { key: 'power', name: 'Golden Power', text: 'Carrots hit critters harder', effect: (n) => `${n * 6}% stronger` },
  { key: 'recruits', name: 'Extra Recruits', text: 'Start every level with more bunnies', effect: (n) => `+${n} ${n === 1 ? 'bunny' : 'bunnies'}` },
];

const START_HUD: BrigadeHud = { screen: 'map', level: 1, left: 0, total: 1, paused: false, result: null };

const safe = (side: 'top' | 'bottom' | 'left' | 'right', px: number) =>
  `calc(${px}px + env(safe-area-inset-${side}))`;

/** Chunky solid button with real thickness that presses down. */
function ToyButton({
  children,
  onClick,
  tone = 'orange',
  className = '',
  label,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  tone?: 'orange' | 'cream' | 'red' | 'blue';
  className?: string;
  label?: string;
  disabled?: boolean;
}) {
  const colors = {
    orange: ['#ff8a24', '#c2540a', '#ffffff'],
    cream: ['#fff3d6', '#cfa968', '#5a3414'],
    red: ['#f04a4f', '#a81f2c', '#ffffff'],
    blue: ['#2f9df0', '#1563ac', '#ffffff'],
  }[tone];
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{ backgroundColor: colors[0], boxShadow: `0 5px 0 ${colors[1]}`, color: colors[2] }}
      className={`pointer-events-auto rounded-2xl font-display transition-transform duration-75 active:translate-y-[4px] active:!shadow-none disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

function CarrotIcon({ golden = false, size = 20 }: { golden?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M15.5 8.5C18 11 9 20.5 4.2 21.6c-1.2.3-2-.6-1.8-1.8C3.5 15 13 6 15.5 8.5Z" fill={golden ? '#ffbf1f' : '#ff7d1f'} />
      <path d="M8.5 13.2l2.2 2M6.2 16.2l1.7 1.5" stroke={golden ? '#d98a00' : '#d9570a'} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14.8 9.2c-1.5-3 .2-6 2-7 .6 1.6.6 3-.1 4.4 1.3-1.2 3-1.6 5-1-.8 2-3.2 4.6-6.9 3.6Z" fill="#42b84e" />
    </svg>
  );
}

function CritterIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <circle cx="24" cy="24" r="23" fill="#fff3d6" stroke="#5a2a18" strokeWidth="2.5" />
      <path d="M9 29C12 16 19 7 33 6c-3 4 0 6 2 10 2 4 3 8 4 13-9-4-21-4-30 0Z" fill="#e8352e" />
      <path d="M12 28h24c0 9-5 15-12 15S12 37 12 28Z" fill="#fffdf6" />
      <path d="M13 28h22v3c-3 3-19 3-22 0Z" fill="#ffc6a3" />
      <circle cx="18.5" cy="30.5" r="1.9" fill="#2a1a14" />
      <circle cx="29.5" cy="30.5" r="1.9" fill="#2a1a14" />
      <ellipse cx="24" cy="33" rx="3.4" ry="2.7" fill="#ff9c86" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="mx-auto">
      <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

function ArrowIcon({ back = false }: { back?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className={`mx-auto ${back ? '-scale-x-100' : ''}`}>
      <path d="M8 4l9 8-9 8" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#1d3a24]/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92dvh] w-full max-w-[350px] overflow-y-auto rounded-[28px] border-[5px] border-[#e9b65f] bg-[#fff7e3] p-5 text-center text-[#4a2c14] shadow-[0_7px_0_#b98235] short:max-w-[440px] short:p-4"
      >
        <h2 className="font-display text-[30px] leading-tight text-[#d9560c] short:text-[26px]">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function BunnyBrigadeOverlay({
  rescuedBabies,
  playerAppearance,
  bagCarrots,
  bagGoldenCarrots,
  upgrades,
  sunflowerBonus,
  onBuyUpgrade,
  onWin,
  onExit,
}: BunnyBrigadeOverlayProps) {
  const viewport = useViewportLayout();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BrigadeEngine | null>(null);
  const upgradesRef = useRef(upgrades);
  upgradesRef.current = upgrades;
  const paidRef = useRef(false);
  /** Losses in a row on one level. */
  const [losses, setLosses] = useState({ level: 0, count: 0 });
  const lostRef = useRef(false);
  const winRef = useRef(onWin);
  winRef.current = onWin;

  const [hud, setHud] = useState<BrigadeHud>(START_HUD);
  const [points, setPoints] = useState<MapPoints | null>(null);
  const [summary, setSummary] = useState<BrigadeWinSummary | null>(null);
  const [showUpgrades, setShowUpgrades] = useState(false);
  const [showWorlds, setShowWorlds] = useState(false);
  const [page, setPage] = useState(() => getWorldIndex((upgrades.roadCleared ?? 0) + 1));

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new BrigadeEngine({
      container: mountRef.current,
      appearance: playerAppearance,
      rescuedBabies,
      upgrades: upgradesRef.current,
      sunflowerBonus,
      onHud: (next) => {
        // Pay out once, at the moment the win card appears
        if (next.result === 'win' && !paidRef.current) {
          paidRef.current = true;
          setSummary(winRef.current(next.level));
        }
        if (next.result === 'win') setLosses({ level: 0, count: 0 });
        if (next.result === 'lose' && !lostRef.current) {
          lostRef.current = true;
          setLosses((l) => ({ level: next.level, count: l.level === next.level ? l.count + 1 : 1 }));
        }
        setHud(next);
      },
      onMapPoints: setPoints,
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // The scene is built once per visit. Upgrades are passed in when a level starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cleared = upgrades.roadCleared ?? 0;
  const next = Math.min(LEVEL_COUNT, cleared + 1);
  const finishedAll = cleared >= LEVEL_COUNT;

  const newestWorld = getWorldIndex(next);

  const openWorld = (index: number) => {
    setShowWorlds(false);
    setPage(index);
    engineRef.current?.showWorld(index);
  };

  const helpFor = (level: number) => getHelpSteps(losses.level === level ? losses.count : 0);

  const start = (level: number) => {
    paidRef.current = false;
    lostRef.current = false;
    setSummary(null);
    setShowUpgrades(false);
    engineRef.current?.startLevel(level, upgrades, sunflowerBonus, helpFor(level));
  };

  const backToMap = () => {
    engineRef.current?.setProgress(upgradesRef.current);
    engineRef.current?.showMap();
    setSummary(null);
    // After a win, show where the road goes next. After anything else, stay in the world just played.
    const cleared = upgradesRef.current.roadCleared ?? 0;
    openWorld(getWorldIndex(hud.result === 'win' && hud.level === cleared ? Math.min(LEVEL_COUNT, cleared + 1) : hud.level));
  };

  const wide = !viewport.isPhonePortrait;
  const at = (p: { x: number; y: number }): CSSProperties => ({ left: `${p.x * 100}%`, top: `${p.y * 100}%` });

  const renderMap = () => (
    <>
      {points?.stops.map((p, i) => {
        const level = page * LEVELS_PER_WORLD + i + 1;
        const open = level <= next;
        return (
          <button
            key={level}
            type="button"
            disabled={!open}
            onClick={() => start(level)}
            aria-label={`Level ${level}, ${getRoadLevel(level).name}${level <= cleared ? ', won. Play again' : open ? '. Play' : ', locked'}`}
            style={at(p)}
            className="pointer-events-auto absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full outline-offset-4 focus-visible:outline-4 focus-visible:outline-white"
          >
            <span
              className={`absolute top-[calc(50%+16px)] left-1/2 flex h-7 min-w-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-white px-1.5 font-display text-base leading-none text-white ${level <= cleared ? 'bg-[#4aa83a]' : open ? 'bg-[#f07a14]' : 'bg-[#7d8d99]'}`}
            >
              {level}
            </span>
          </button>
        );
      })}

      <div className="absolute inset-x-0 flex items-start justify-between gap-2.5" style={{ top: safe('top', 12), paddingLeft: safe('left', 14), paddingRight: safe('right', 14) }}>
        <ToyButton tone="red" label="Leave Bunny Brigade" onClick={onExit} className="h-12 w-12 shrink-0">
          <CrossIcon />
        </ToyButton>
        <ToyButton
          tone="cream"
          label={`World ${page + 1}, ${WORLDS[page].name}. See all worlds`}
          onClick={() => setShowWorlds(true)}
          className={`h-12 min-w-0 px-3 ${wide ? 'min-w-[230px]' : 'flex-1'}`}
        >
          <span className="block text-small leading-none text-[#a5691f]">World {page + 1}</span>
          <span className="mt-0.5 block truncate text-lg leading-tight">{WORLDS[page].name}</span>
        </ToyButton>
        <ToyButton tone="cream" onClick={() => setShowUpgrades(true)} className="h-12 shrink-0 px-3 text-lg">
          Upgrades
        </ToyButton>
      </div>

      <div
        className={`absolute flex items-center gap-2.5 ${wide ? '' : 'inset-x-0 justify-center px-3.5'}`}
        style={wide ? { right: safe('right', viewport.isCompactLandscape ? 20 : 36), bottom: safe('bottom', viewport.isCompactLandscape ? 16 : 36) } : { bottom: safe('bottom', 26) }}
      >
        <ToyButton tone="cream" label="Previous world" disabled={page === 0} onClick={() => openWorld(page - 1)} className="h-12 w-12 shrink-0">
          <ArrowIcon back />
        </ToyButton>
        <ToyButton onClick={() => start(next)} className={viewport.isCompactLandscape ? 'px-8 py-2' : wide ? 'min-w-[280px] px-12 py-5' : 'min-w-0 flex-1 px-3 py-3'}>
          <span className={`block leading-none ${viewport.isCompactLandscape ? 'text-[26px]' : wide ? 'text-[46px]' : 'text-[34px]'}`}>Play</span>
          <span className={`mt-1 block font-sans font-extrabold ${wide && !viewport.isCompactLandscape ? 'text-base' : 'text-small'}`}>
            {finishedAll ? 'Play again: ' : ''}Level {next}: {getRoadLevel(next).name}
          </span>
        </ToyButton>
        <ToyButton tone="cream" label="Next world" disabled={page >= newestWorld} onClick={() => openWorld(page + 1)} className="h-12 w-12 shrink-0">
          <ArrowIcon />
        </ToyButton>
      </div>
      {finishedAll && (
        <div className="absolute inset-x-0 text-center font-display text-xl text-white [text-shadow:0_2px_0_#33702f]" style={{ top: safe('top', 72) }}>
          All 300 levels won!
        </div>
      )}
    </>
  );

  const news = hud.screen === 'road' ? getRoadLevel(hud.level).news : undefined;

  const renderRoad = () => (
    <>
      {news && hud.left === hud.total && (
        <div className="absolute inset-x-0 flex justify-center px-3" style={{ bottom: safe('bottom', wide ? 14 : 84) }} role="status">
          <span className="rounded-2xl border-[3px] border-[#e9b65f] bg-[#fff7e3] px-3.5 py-2 text-center font-display text-base leading-tight text-[#b8480a]">{news}</span>
        </div>
      )}
      <div
        className={`absolute flex items-center ${wide ? 'w-[24%] max-w-[330px]' : 'left-1/2 w-[62%] -translate-x-1/2'}`}
        style={{ bottom: safe('bottom', wide ? 14 : 20), ...(wide ? { left: safe('left', 16) } : {}) }}
      >
        <div className="z-10 -mr-3 h-12 w-12 shrink-0">
          <CritterIcon />
        </div>
        <div className="relative h-8 flex-1 overflow-hidden rounded-r-xl border-[3px] border-[#5a2a18] bg-[#6d4030]" role="status" aria-label={`${hud.left} critters left`}>
          <div className="h-full bg-[#ff5a36] transition-[width] duration-150" style={{ width: `${(hud.left / hud.total) * 100}%` }} />
          <span className="absolute inset-0 flex items-center justify-center font-display text-[22px] leading-none tabular-nums text-white [text-shadow:0_2px_0_#5a1a0c,0_0_3px_#5a1a0c]">
            {hud.left}
          </span>
        </div>
      </div>
      <div className="absolute" style={{ top: safe('top', 12), right: safe('right', 12) }}>
        <ToyButton tone="red" label="Pause" onClick={() => engineRef.current?.setPaused(true)} className="h-12 w-12">
          <CrossIcon />
        </ToyButton>
      </div>
    </>
  );

  const renderCard = () => {
    const big = 'w-full py-3 text-2xl short:py-2';
    if (hud.screen === 'road' && hud.result === 'lose') {
      const help = helpFor(hud.level);
      return (
        <Card title={hud.left <= hud.total / 4 ? 'So close!' : 'Good try!'}>
          <p className={`mt-1 text-lg font-extrabold ${help ? 'mb-1' : 'mb-5'}`}>
            {hud.left} {hud.left === 1 ? 'critter' : 'critters'} left
          </p>
          {help > 0 && (
            <p className="mb-5 text-base font-bold leading-snug text-[#3f8f2f]">
              Friends are coming! Next try: {getHelp(help).extraBunnies} more bunnies and weaker critters.
            </p>
          )}
          <ToyButton onClick={() => start(hud.level)} className={big}>
            Try again
          </ToyButton>
          <button type="button" onClick={backToMap} className="mt-4 px-4 py-2 text-sm font-extrabold text-[#8a5a2c] underline underline-offset-4">
            Back to map
          </button>
        </Card>
      );
    }
    if (hud.screen === 'road' && hud.result === 'win') {
      return (
        <Card title={hud.level === LEVEL_COUNT ? 'You won it all!' : hud.level % LEVELS_PER_WORLD === 0 ? 'World cleared!' : 'You did it!'}>
          <p className="mt-1 font-extrabold">Level {hud.level} of {LEVEL_COUNT}: {getRoadLevel(hud.level).name}</p>
          {hud.level % LEVELS_PER_WORLD === 0 && hud.level < LEVEL_COUNT && (
            <p className="mt-1 text-base font-bold text-[#7a5a38]">Next stop: {WORLDS[getWorldIndex(hud.level + 1)].name}</p>
          )}
          {summary && (
            <div className="my-4 flex items-center justify-center gap-5 font-display text-2xl">
              <span className="flex items-center gap-1.5"><CarrotIcon size={28} />+{summary.carrots}</span>
              {summary.golden > 0 && <span className="flex items-center gap-1.5"><CarrotIcon golden size={28} />+{summary.golden}</span>}
              <span className="text-[#2f7fd0]">+{summary.xp} XP</span>
            </div>
          )}
          {hud.level < LEVEL_COUNT ? (
            <>
              <ToyButton onClick={() => start(hud.level + 1)} className={big}>
                Next: Level {hud.level + 1}
              </ToyButton>
              <button type="button" onClick={backToMap} className="mt-4 px-4 py-2 text-sm font-extrabold text-[#8a5a2c] underline underline-offset-4">
                Back to map
              </button>
            </>
          ) : (
            <ToyButton onClick={backToMap} className={big}>
              Back to map
            </ToyButton>
          )}
        </Card>
      );
    }
    if (hud.screen === 'road' && hud.paused) {
      return (
        <Card title="Paused">
          <div className="mt-4 flex flex-col gap-4 short:gap-3">
            <ToyButton onClick={() => engineRef.current?.setPaused(false)} className={big}>
              Keep going
            </ToyButton>
            <ToyButton tone="cream" onClick={() => start(hud.level)} className="w-full py-2.5 text-lg">
              Restart
            </ToyButton>
            <ToyButton tone="cream" onClick={backToMap} className="w-full py-2.5 text-lg">
              Leave
            </ToyButton>
          </div>
        </Card>
      );
    }
    if (showWorlds) {
      return (
        <Card title="Worlds">
          <ul className="mt-3 flex flex-col gap-2 text-left">
            {WORLDS.map((w, i) => {
              const won = Math.max(0, Math.min(LEVELS_PER_WORLD, cleared - i * LEVELS_PER_WORLD));
              const locked = i > newestWorld;
              return (
                <li key={w.num} ref={i === page ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined}>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => openWorld(i)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-2xl border-[3px] px-3 py-1.5 ${i === page ? 'border-[#f07a14] bg-[#ffe9c0]' : 'border-[#f0dcae] bg-white/60'} disabled:opacity-55`}
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-base text-white ${won === LEVELS_PER_WORLD ? 'bg-[#4aa83a]' : locked ? 'bg-[#7d8d99]' : 'bg-[#f07a14]'}`}>
                      {w.num}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-left font-display text-lg leading-tight">{w.name}</span>
                    <span className="shrink-0 text-sm font-extrabold tabular-nums text-[#7a5a38]">{locked ? 'Locked' : `${won}/${LEVELS_PER_WORLD}`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <ToyButton tone="cream" onClick={() => setShowWorlds(false)} className="mt-4 w-full py-2.5 text-lg">
            Done
          </ToyButton>
        </Card>
      );
    }
    if (showUpgrades) {
      return (
        <Card title="Upgrades">
          <p className="mt-1 text-sm font-bold leading-snug text-[#7a5a38]">
            Buy a boost once and it helps in every level, forever. Win levels to earn carrots.
          </p>
          <div className="mt-2 mb-3 flex justify-center gap-5 font-extrabold tabular-nums">
            <span className="flex items-center gap-1"><CarrotIcon />{bagCarrots}</span>
            <span className="flex items-center gap-1"><CarrotIcon golden />{bagGoldenCarrots}</span>
          </div>
          <ul className="flex flex-col gap-3 text-left short:gap-2">
            {UPGRADES.map(({ key, name, text, effect }) => {
              const level = upgrades[key];
              const costs = BRIGADE_UPGRADE_COSTS[key];
              const full = level >= costs.length;
              const golden = key === 'recruits';
              const canBuy = !full && (golden ? bagGoldenCarrots : bagCarrots) >= costs[level];
              return (
                <li key={key} className="flex items-center justify-between gap-3 border-b-2 border-[#f0dcae] pb-3 last:border-0 short:pb-2">
                  <div className="min-w-0">
                    <div className="font-display text-lg leading-tight">{name}</div>
                    <div className="text-small font-bold text-[#7a5a38]">{text}</div>
                    <div className="mt-1.5 flex gap-1" aria-label={`Level ${level} of ${costs.length}`}>
                      {costs.map((_, i) => (
                        <span key={i} className={`h-2.5 w-5 rounded-full ${i < level ? 'bg-[#5fc24b]' : 'bg-[#ecd9ac]'}`} />
                      ))}
                    </div>
                    <div className="mt-1 text-small font-extrabold text-[#3f8f2f]">
                      {level > 0 && `Now ${effect(level)}`}
                      {level > 0 && !full && ' · '}
                      {!full && <span className="text-[#c25a0c]">Next {effect(level + 1)}</span>}
                    </div>
                  </div>
                  <ToyButton
                    tone={canBuy ? 'orange' : 'cream'}
                    disabled={!canBuy}
                    label={full ? `${name} is full` : `Buy ${name} for ${costs[level]} ${golden ? 'golden carrots' : 'carrots'}`}
                    onClick={() => {
                      if (onBuyUpgrade(key)) bunnyAudio.playUnlock();
                    }}
                    className="flex h-11 min-w-[78px] shrink-0 items-center justify-center gap-1 px-3 text-lg"
                  >
                    {full ? 'Full' : <><CarrotIcon golden={golden} />{costs[level]}</>}
                  </ToyButton>
                </li>
              );
            })}
          </ul>
          {sunflowerBonus && <p className="mt-2 text-small font-extrabold text-[#a06a00]">Full sunflower garden: 1 extra bunny</p>}
          <ToyButton tone="cream" onClick={() => setShowUpgrades(false)} className="mt-4 w-full py-2.5 text-lg">
            Done
          </ToyButton>
        </Card>
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-50 h-dvh w-dvw overflow-hidden bg-[#7cc447] font-sans select-none">
      <div ref={mountRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 z-20">{hud.screen === 'map' ? renderMap() : !hud.result && renderRoad()}</div>
      {renderCard()}
    </div>
  );
}
