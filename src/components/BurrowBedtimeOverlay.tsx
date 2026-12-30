import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Lightbulb, Plus, RotateCcw, Star, Undo2, X } from 'lucide-react';
import '../game/burrowBedtime/bedtime.css';
import { type BedtimeBoard, createBedtimeBoard } from '../game/burrowBedtime/board';
import { BEDTIME_CHAPTERS, BEDTIME_LEVEL_COUNT } from '../game/burrowBedtime/levels';
import {
  type BedtimeResult,
  type BedtimeReward,
  type BedtimeSaveState,
  countStars,
  getMoveGoal,
  getNextLevel,
  getStars,
  STAR_FEW_MOVES,
  STAR_FINISHED,
  STAR_NO_EXTRA_POD,
} from '../game/burrowBedtime/progress';
import { art, type LayoutId, LAYOUTS } from '../game/burrowBedtime/scenery';
import type { GameSettings } from '../game/types';

interface BurrowBedtimeOverlayProps {
  progress: BedtimeSaveState;
  settings: GameSettings;
  onLevelFinished: (result: BedtimeResult) => BedtimeReward | null;
  onExit: () => void;
}

/** Long enough to enjoy the finished sky. A tap skips it. */
const WIN_CARD_DELAY_MS = 1300;

const FIRST_TIPS: Record<number, string> = {
  1: 'Tap a pod to wake its top bunny',
  21: "Move the top bunny to see who's hiding",
};

const pickLayout = (width: number, height: number): LayoutId =>
  width > height && height <= 520 ? 'land' : width / height < 1.05 ? 'port' : 'desk';

const StarIcon = ({ on }: { on: boolean }) => <Star aria-hidden="true" className={on ? 'bb-star-on' : 'bb-star-off'} />;

export function BurrowBedtimeOverlay({ progress, settings, onLevelFinished, onExit }: BurrowBedtimeOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const insetRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<BedtimeBoard | null>(null);
  const winTimer = useRef(0);
  const restarts = useRef(0);

  const [layout, setLayout] = useState<LayoutId>(() => pickLayout(window.innerWidth, window.innerHeight));
  const [level, setLevel] = useState(() => getNextLevel(progress));
  const [tip, setTip] = useState('');
  const [status, setStatus] = useState({ moves: 0, usedExtraPod: false, canUndo: false });
  const [reward, setReward] = useState<BedtimeReward | null>(null);
  const [showCard, setShowCard] = useState(false);
  const [showLevels, setShowLevels] = useState(false);

  const levelRef = useRef(level);
  const finishedRef = useRef(onLevelFinished);
  finishedRef.current = onLevelFinished;

  const startLevel = useCallback((next: number) => {
    window.clearTimeout(winTimer.current);
    if (next !== levelRef.current) restarts.current = 0;
    levelRef.current = next;
    setLevel(next);
    setReward(null);
    setShowCard(false);
    setShowLevels(false);
    boardRef.current?.start(next);
    setTip(FIRST_TIPS[next] ?? '');
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const frame = frameRef.current;
    const inset = insetRef.current;
    if (!root || !frame || !inset || !stageRef.current) return;
    const board = createBedtimeBoard(stageRef.current, {
      onChange: setStatus,
      onTip: setTip,
      onWin: (result) => {
        // Saved right away, so closing the game before the card appears loses nothing
        setReward(finishedRef.current({ level: levelRef.current, ...result }));
        winTimer.current = window.setTimeout(() => setShowCard(true), WIN_CARD_DELAY_MS);
      },
      onSkip: () => setShowCard(true),
    });
    boardRef.current = board;

    // Scales the stage to the space clear of the notch and home bar. The sky still fills the screen.
    const fit = () => {
      const id = pickLayout(root.clientWidth, root.clientHeight);
      const { width, height } = LAYOUTS[id];
      const pad = getComputedStyle(inset);
      const [top, right, bottom, left] = [pad.paddingTop, pad.paddingRight, pad.paddingBottom, pad.paddingLeft].map(parseFloat);
      const freeWidth = root.clientWidth - left - right;
      const freeHeight = root.clientHeight - top - bottom;
      const scale = Math.min(freeWidth / width, freeHeight / height);
      frame.style.width = `${width}px`;
      frame.style.height = `${height}px`;
      frame.style.transform = `translate(${left + (freeWidth - width * scale) / 2}px, ${top + (freeHeight - height * scale) / 2}px) scale(${scale})`;
      board.setLayout(id);
      setLayout(id);
    };
    const watcher = new ResizeObserver(fit);
    watcher.observe(root);
    fit();
    startLevel(levelRef.current);
    if (import.meta.env.DEV) Object.assign(window, { bedtimeBoard: board });
    return () => {
      watcher.disconnect();
      window.clearTimeout(winTimer.current);
      board.destroy();
      boardRef.current = null;
    };
  }, [startLevel]);

  useEffect(() => {
    boardRef.current?.setSound(settings.soundEnabled, settings.volume);
  }, [settings.soundEnabled, settings.volume]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (showLevels) setShowLevels(false);
      else onExit();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showLevels, onExit]);

  const restart = () => {
    startLevel(level);
    restarts.current += 1;
    if (restarts.current >= 3) setTip('Try a hint, or add an extra pod');
  };

  const nextLevel = getNextLevel(progress);
  const isLast = level === BEDTIME_LEVEL_COUNT;
  const stars = reward?.stars ?? 0;
  const prizes = reward
    ? [
        `+${reward.carrots} carrots`,
        reward.golden > 0 ? `+${reward.golden} golden carrot` : '',
        reward.furniture ? 'new furniture' : '',
      ].filter(Boolean)
    : [];

  return (
    <div ref={rootRef} className={`bb-root bb-${layout}`} role="dialog" aria-label="Burrow Bedtime">
      <div
        ref={insetRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          visibility: 'hidden',
          paddingTop: 'env(safe-area-inset-top)',
          paddingRight: 'env(safe-area-inset-right)',
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingLeft: 'env(safe-area-inset-left)',
        }}
      />
      <div ref={frameRef} className="bb-frame">
        <div ref={stageRef} className="bb-stage" />
        <button type="button" className="bb-button bb-exit" onClick={onExit} aria-label="Leave Burrow Bedtime">
          <X />
        </button>
        <button type="button" className="bb-title" onClick={() => setShowLevels(true)} aria-label={`Level ${level}. Choose a level`}>
          <strong className="font-display">Burrow Bedtime</strong>
          <span>
            Level {level}
            <ChevronDown />
          </span>
        </button>
        <div className="bb-tip" aria-live="polite">
          {tip}
        </div>
        <div className="bb-bar">
          <button type="button" className="bb-button" disabled={!status.canUndo || Boolean(reward)} onClick={() => boardRef.current?.undo()}>
            <Undo2 />
            Undo
          </button>
          <button type="button" className="bb-button" disabled={Boolean(reward)} onClick={() => boardRef.current?.hint()}>
            <Lightbulb />
            Hint
          </button>
          <button type="button" className="bb-button" disabled={status.usedExtraPod || Boolean(reward)} onClick={() => boardRef.current?.addPod()}>
            <Plus />
            {layout === 'desk' ? 'Extra pod' : 'Pod'}
          </button>
          <button type="button" className="bb-button" onClick={restart}>
            <RotateCcw />
            Restart
          </button>
        </div>
      </div>

      {showCard && reward && (
        <div className="bb-cover">
          <div className="bb-card bb-win">
            <div className="bb-family">
              {['rose', 'sun', 'sea', 'plum'].map((c) => (
                <img key={c} alt="" src={art(`${c}-sleep`)} />
              ))}
            </div>
            <h2 className="font-display">All tucked in</h2>
            <div className="bb-stars-earned">
              <div>
                <StarIcon on={Boolean(stars & STAR_FINISHED)} />
                Finished
              </div>
              <div>
                <StarIcon on={Boolean(stars & STAR_NO_EXTRA_POD)} />
                No extra pod
              </div>
              <div>
                <StarIcon on={Boolean(stars & STAR_FEW_MOVES)} />
                {getMoveGoal(level)} moves or fewer
              </div>
            </div>
            <p>{prizes.join(' · ')}</p>
            <div className="bb-win-actions">
              <button type="button" className="bb-button" onClick={() => startLevel(level)}>
                <RotateCcw />
                Replay
              </button>
              <button
                type="button"
                autoFocus
                className="bb-button bb-main font-display"
                onClick={() => (isLast ? setShowLevels(true) : startLevel(level + 1))}
              >
                {isLast ? 'All levels' : 'Next level'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showLevels && (
        <div className="bb-cover" onClick={() => setShowLevels(false)}>
          <div className="bb-card bb-levels" onClick={(e) => e.stopPropagation()}>
            <header>
              <h2 className="font-display">Levels</h2>
              <button type="button" onClick={() => setShowLevels(false)} aria-label="Close levels">
                <X />
              </button>
            </header>
            <div className="bb-levels-scroll">
              {BEDTIME_CHAPTERS.map((chapter, i) => (
                <section key={chapter.name}>
                  <h3>
                    Chapter {i + 1}: {chapter.name}
                  </h3>
                  <div className="bb-levels-grid">
                    {Array.from({ length: chapter.to - chapter.from + 1 }, (_, n) => chapter.from + n).map((n) => {
                      const earned = countStars(getStars(progress, n));
                      return (
                        <button
                          key={n}
                          type="button"
                          disabled={n > nextLevel}
                          onClick={() => startLevel(n)}
                          aria-label={n > nextLevel ? `Level ${n}, locked` : `Level ${n}, ${earned} of 3 stars`}
                          className={`bb-level font-display ${n === nextLevel && !earned ? 'bb-level-next' : ''}`}
                        >
                          {n}
                          {earned > 0 && (
                            <span>
                              {[1, 2, 3].map((s) => (
                                <StarIcon key={s} on={s <= earned} />
                              ))}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
              <p className="bb-more">More chapters are on the way</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
