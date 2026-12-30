import { BEDTIME_LEVELS } from './levels';
import {
  applyMove,
  type BedtimeMove,
  countMovable,
  isAsleep,
  isSolved,
  parseBoard,
  type Pods,
  POD_SIZE,
  solve,
} from './rules';
import {
  art,
  getPodSpots,
  type LayoutId,
  LAYOUTS,
  paintAurora,
  paintRainbow,
  type PodSpot,
  SKY_SCENES,
  skyGradient,
} from './scenery';

const PAJAMAS: Record<string, string> = {
  a: 'rose', b: 'sun', c: 'sea', d: 'plum', e: 'leaf', f: 'tang', g: 'pink',
};
const COLOR_NAMES: Record<string, string> = {
  a: 'red', b: 'yellow', c: 'turquoise', d: 'purple', e: 'green', f: 'orange', g: 'pink',
};
/** Sizes at scale 1 */
const PITCH = 50;
const BUNNY_LEFT = 51.2;
const BUNNY_TOP = 126.5;
const LIFT = 41;

export interface BoardState {
  moves: number;
  usedExtraPod: boolean;
  canUndo: boolean;
}

export interface BoardCallbacks {
  onChange: (state: BoardState) => void;
  onTip: (tip: string) => void;
  onWin: (result: { moves: number; usedExtraPod: boolean }) => void;
  /** Tapping anywhere after winning skips the wait */
  onSkip: () => void;
}

interface Bunny {
  color: string;
  hidden: boolean;
  el: HTMLDivElement;
  rest: HTMLImageElement;
  up: HTMLImageElement;
  hop?: Animation;
  pod?: number;
  x?: number;
  y?: number;
  look?: string;
}

interface PodView {
  root: HTMLDivElement;
  frames: HTMLImageElement[];
  dim: HTMLDivElement;
  blanket: HTMLImageElement;
  button: HTMLButtonElement;
  asleep: boolean;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', parent?: HTMLElement) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (el instanceof HTMLImageElement) {
    el.alt = '';
    el.draggable = false;
  }
  parent?.append(el);
  return el;
};
const mix = ([a, b]: [number, number], t: number) => a + (b - a) * t;

/**
 * Draws one level and handles taps. The board changes the moment a finger touches down and the
 * bunnies catch up from wherever they are, so a tap never waits for an animation.
 */
export function createBedtimeBoard(stage: HTMLElement, callbacks: BoardCallbacks) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scenery, back to front
  const skies = [make('div', 'bb-sky', stage), make('div', 'bb-sky', stage)];
  const stars = make('div', 'bb-stars', stage);
  const aurora = make('div', 'bb-aurora', stage);
  const rainbow = make('canvas', 'bb-rainbow', stage);
  const moon = make('img', 'bb-moon', stage);
  const air = make('div', 'bb-air', stage);
  const banks = [make('img', 'bb-clouds', stage), make('img', 'bb-clouds', stage)];
  const balloon = make('img', 'bb-balloon', stage);
  const podLayer = make('div', 'bb-layer', stage);
  const floors = [make('img', 'bb-clouds', stage), make('img', 'bb-clouds', stage)];
  const play = make('div', 'bb-layer', stage);
  const ring = make('div', 'bb-ring', play);
  moon.src = art('moon');
  balloon.src = art('balloon');
  rainbow.width = 900;
  rainbow.height = 460;
  paintRainbow(rainbow);
  for (let n = 0; n < 2; n++) {
    const canvas = make('canvas', '', aurora);
    canvas.width = 900;
    canvas.height = 300;
    paintAurora(canvas, n);
  }
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 220; i++) {
    const star = make('i', '', stars);
    const size = 1.4 + random() * random() * 4;
    star.style.cssText = `left:${random() * 100}%;top:${random() ** 1.3 * 100}%;width:${size}px;height:${size}px;animation-delay:${-random() * 5}s;animation-duration:${1.6 + random() * 3}s`;
  }

  let layoutId: LayoutId = 'port';
  let spots: PodSpot[] = [];
  let scene = SKY_SCENES[0];
  let pods: Bunny[][] = [];
  let views: PodView[] = [];
  let families = 1;
  let selected = -1;
  let history: BedtimeMove[] = [];
  let usedExtraPod = false;
  let won = false;
  let muted = false;
  let volume = 0.7;
  let shootTimer = 0;
  let audio: AudioContext | null = null;

  const text = (): Pods =>
    pods.map((pod) => pod.map((b) => (b.hidden ? b.color.toUpperCase() : b.color)).join(''));

  function thump(pitch = 170) {
    if (muted || volume <= 0) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume();
      const now = audio.currentTime;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.setValueAtTime(pitch, now);
      tone.frequency.exponentialRampToValueAtTime(pitch * 0.5, now + 0.1);
      gain.gain.setValueAtTime(0.17 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      tone.connect(gain).connect(audio.destination);
      tone.start(now);
      tone.stop(now + 0.15);
    } catch {
      // Sound is optional
    }
  }

  function shootStar() {
    if (calm || document.hidden) return;
    const { width, height } = LAYOUTS[layoutId];
    const star = make('div', 'bb-shooting', air);
    star.style.cssText = `left:${width * (0.05 + Math.random() * 0.45)}px;top:${height * (0.02 + Math.random() * 0.16)}px;width:${width * 0.13}px`;
    star.animate(
      [
        { transform: 'rotate(18deg) translateX(0)', opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: `rotate(18deg) translateX(${width * 0.5}px)`, opacity: 0 },
      ],
      { duration: 850, easing: 'ease-in' },
    ).onfinish = () => star.remove();
  }

  /** Moves the sky along with the number of families asleep */
  function lightSky() {
    const t = text().filter((p) => p && isAsleep(p)).length / families;
    for (const layer of [skies[1], banks[1], floors[1]]) layer.style.opacity = String(t);
    for (const v of views) v.frames[1].style.opacity = String(t);
    stars.style.opacity = String(mix(scene.stars, t));
    aurora.style.opacity = String(mix(scene.aurora, t));
    rainbow.style.opacity = String(mix(scene.rainbow, t));
    const rise = Math.max(-1, mix(scene.moon, t));
    moon.style.transform = `translateY(${(1 - rise) * LAYOUTS[layoutId].height * 0.62}px)`;
    air.classList.toggle('bb-dark', scene.light[t > 0.5 ? 1 : 0] === 'night');
  }

  function dressStage() {
    const l = LAYOUTS[layoutId];
    stage.style.width = `${l.width}px`;
    stage.style.height = `${l.height}px`;
    stage.style.setProperty('--bb-h', `${l.height}px`);
    scene.sky.forEach((name, i) => (skies[i].style.background = skyGradient(name)));
    scene.light.forEach((light, i) => {
      banks[i].src = art(`${layoutId}-back-${light}`);
      floors[i].src = art(`${layoutId}-floor-${light}`);
      for (const img of [banks[i], floors[i]]) {
        img.style.left = `${-l.bleedX}px`;
        img.style.top = `${-l.bleedY}px`;
        img.style.width = `${l.width + 2 * l.bleedX}px`;
        img.style.height = `${l.height + 2 * l.bleedY}px`;
      }
    });
    for (const [el, [x, y, size]] of [[moon, l.moon], [balloon, l.balloon]] as const) {
      Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${size}px` });
    }
    const arch = layoutId === 'port' ? 560 : l.width * 0.98;
    Object.assign(rainbow.style, {
      width: `${arch}px`,
      marginLeft: `${-arch / 2}px`,
      top: `${l.height * (layoutId === 'port' ? 0.1 : layoutId === 'land' ? 0.02 : 0.06)}px`,
    });
    air.replaceChildren();
    l.clouds.forEach(([y, size, seconds], i) => {
      const cloud = make('img', 'bb-drift', air);
      cloud.src = art(i % 2 ? 'cloudB' : 'cloudA');
      cloud.style.cssText = `top:${y - 60 * size}px;width:${240 * size}px;--from:${-l.bleedX - 260 * size}px;--to:${l.width + l.bleedX + 20}px;animation-duration:${seconds}s;animation-delay:${-seconds * (0.18 + i * 0.31)}s`;
    });
  }

  function addPodView(index: number) {
    const root = make('div', 'bb-pod', podLayer);
    const frames = scene.light.map((light) => {
      const img = make('img', '', root);
      img.src = art(`pod-${light}`);
      return img;
    });
    const dim = make('div', 'bb-dim', play);
    const blanket = make('img', 'bb-blanket', play);
    blanket.src = art('blanket');
    const button = make('button', 'bb-tap', play);
    button.type = 'button';
    button.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      tap(index);
    });
    // Keyboard and screen readers click without a pointer
    button.addEventListener('click', (e) => {
      if (!e.detail) tap(index);
    });
    views.push({ root, frames, dim, blanket, button, asleep: false });
  }

  function placePods() {
    spots = getPodSpots(layoutId, pods.length);
    play.style.setProperty('--k', String(spots[0].scale));
    podLayer.style.setProperty('--k', String(spots[0].scale));
    views.forEach((v, i) => {
      const { x, y, scale: k } = spots[i];
      const put = (el: HTMLElement, left: number, top: number) => {
        el.style.left = `${x - left * k}px`;
        el.style.top = `${y - top * k}px`;
      };
      put(v.root, 50, 273);
      put(v.dim, 32, 229);
      put(v.blanket, 48, 34);
      put(v.button, 41, 290);
    });
  }

  const spotFor = (pod: number, i: number, lifted: boolean) => {
    const { x, y, scale: k } = spots[pod];
    return [x - BUNNY_LEFT * k, y - (BUNNY_TOP + i * PITCH + (lifted ? LIFT : 0)) * k] as const;
  };
  const whereIs = (b: Bunny) => {
    const m = new DOMMatrix(getComputedStyle(b.el).transform);
    return [m.e, m.f] as const;
  };

  function setLook(b: Bunny, asleep: boolean) {
    const look = b.hidden ? 'hidden' : `${PAJAMAS[b.color]}-${asleep ? 'sleep' : 'sit'}`;
    if (b.look === look) return;
    const revealed = b.look === 'hidden';
    b.look = look;
    b.rest.src = art(look);
    b.el.classList.toggle('bb-asleep', asleep);
    if (revealed && !calm) {
      b.rest.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 240 });
    }
  }

  function settlePod(i: number) {
    const asleep = pods[i].length > 0 && isAsleep(text()[i]);
    const v = views[i];
    const justFell = asleep && !v.asleep;
    v.asleep = asleep;
    for (const b of pods[i]) setLook(b, asleep);
    v.dim.style.opacity = v.blanket.style.opacity = asleep ? '1' : '0';
    v.blanket.style.transform = asleep ? 'none' : 'translateY(30%) scale(.6)';
    if (justFell && !won) {
      thump(330);
      if (scene.shooting) shootStar();
    }
  }

  /** Sends every bunny to where the board says it should be */
  function draw(jump = false) {
    let hops = 0;
    pods.forEach((pod, p) =>
      pod.forEach((b, i) => {
        const lifted = p === selected && i === pod.length - 1;
        const [x, y] = spotFor(p, i, lifted);
        const changedPod = b.pod !== undefined && b.pod !== p;
        if (!jump && b.x === x && b.y === y) return;
        const from = b.x === undefined || jump || calm ? null : whereIs(b);
        Object.assign(b, { x, y, pod: p });
        b.hop?.cancel();
        const end = `translate(${x}px,${y}px)`;
        b.el.style.transform = end;
        const settle = () => {
          b.el.style.zIndex = String(100 - i + (lifted ? 200 : 0));
          b.el.classList.toggle('bb-up', lifted);
        };
        if (!from) return settle();
        const start = `translate(${from[0]}px,${from[1]}px)`;
        if (!changedPod) {
          settle();
          b.hop = b.el.animate([{ transform: start }, { transform: end }], {
            duration: 90,
            easing: 'cubic-bezier(.2,1.5,.5,1)',
          });
          return;
        }
        const { y: podY, scale: k } = spots[p];
        const peak = Math.min(from[1], y, podY - 300 * k) - 10 * k;
        b.el.style.zIndex = '600';
        b.el.classList.add('bb-up');
        const hop = b.el.animate(
          [
            { transform: start, easing: 'cubic-bezier(.2,.7,.5,1)' },
            { transform: `translate(${(from[0] + x) / 2}px,${peak}px)`, offset: 0.42, easing: 'cubic-bezier(.5,0,.8,.6)' },
            { transform: end },
          ],
          { duration: 210, delay: hops++ * 30, fill: 'backwards' },
        );
        b.hop = hop;
        hop.onfinish = () => {
          if (b.hop !== hop) return;
          settle();
          b.rest.animate(
            [{ transform: 'scale(1.15,.82)' }, { transform: 'scale(.96,1.05)', offset: 0.5 }, { transform: 'none' }],
            { duration: 190 },
          );
          thump();
          settlePod(p);
        };
      }),
    );
    const now = text();
    views.forEach((v, i) => {
      // A family falls asleep when its last bunny lands, not before
      if (jump || calm || !now[i] || !isAsleep(now[i])) settlePod(i);
      const names = pods[i].map((b) => (b.hidden ? 'hidden' : COLOR_NAMES[b.color]));
      const state = !names.length ? 'empty' : names.join(', ') + (isAsleep(now[i]) ? ', asleep' : '');
      v.button.setAttribute('aria-label', `Pod ${i + 1}: ${state}`);
      v.button.setAttribute('aria-pressed', String(i === selected));
    });
    lightSky();
    callbacks.onChange({ moves: history.length, usedExtraPod, canUndo: history.length > 0 });
  }

  const clearHint = () => ring.getAnimations().forEach((a) => a.cancel());

  function tap(i: number) {
    if (won) return callbacks.onSkip();
    clearHint();
    const now = text();
    if (selected < 0) {
      if (!now[i] || isAsleep(now[i])) return;
      selected = i;
      callbacks.onTip(history.length ? '' : 'Now tap where they should sleep');
      return draw();
    }
    if (i === selected) {
      selected = -1;
      callbacks.onTip('');
      return draw();
    }
    const count = countMovable(now, selected, i);
    if (!count) {
      const b = pods[selected].at(-1);
      if (isAsleep(now[i]) && b) {
        const [x, y] = spotFor(selected, pods[selected].length - 1, true);
        b.el.animate([-5, 5, -3, 0].map((q) => ({ transform: `translate(${x + q * spots[i].scale}px,${y}px)` })), { duration: 160 });
        return;
      }
      // No match, so pick this pod's bunny up instead
      selected = i;
      return draw();
    }
    const move = { from: selected, to: i, count };
    const next = applyMove(now, move);
    history.push(move);
    for (let n = 0; n < count; n++) pods[i].push(pods[selected].pop()!);
    revealFrom(next);
    selected = -1;
    callbacks.onTip('');
    // Set first, so the last family falling asleep does not start another sound
    const finished = isSolved(next);
    draw();
    if (finished) {
      won = true;
      callbacks.onWin({ moves: history.length, usedExtraPod });
    }
  }

  /** Blankets that came off stay off */
  function revealFrom(next: Pods) {
    pods.forEach((pod, p) => {
      const all = next[p].length === POD_SIZE && isAsleep(next[p]);
      pod.forEach((b, i) => {
        if (b.hidden && (all || next[p][i] === b.color)) b.hidden = false;
      });
    });
  }

  function rebuildViews() {
    for (const v of views) for (const el of [v.root, v.dim, v.blanket, v.button]) el.remove();
    views = [];
    pods.forEach((_, i) => addPodView(i));
    placePods();
  }

  return {
    start(level: number) {
      const { board, emptyPods } = BEDTIME_LEVELS[level - 1];
      scene = SKY_SCENES[(level - 1) % SKY_SCENES.length];
      for (const b of pods.flat()) {
        b.hop?.cancel();
        b.el.remove();
      }
      pods = parseBoard(board, emptyPods).map((pod) =>
        [...pod].map((letter) => {
          const color = letter.toLowerCase();
          const el = make('div', 'bb-bunny', play);
          const rest = make('img', '', el);
          const up = make('img', '', el);
          up.src = art(`${PAJAMAS[color]}-up`);
          return { color, hidden: letter !== color, el, rest, up };
        }),
      );
      families = new Set(board.replace(/ /g, '').toLowerCase()).size;
      selected = -1;
      history = [];
      usedExtraPod = false;
      won = false;
      clearHint();
      dressStage();
      rebuildViews();
      draw(true);
      window.clearInterval(shootTimer);
      if (scene.shooting) shootTimer = window.setInterval(shootStar, scene.shooting * 1000);
    },
    undo() {
      const move = won ? undefined : history.pop();
      if (!move) return;
      clearHint();
      selected = -1;
      for (let n = 0; n < move.count; n++) pods[move.from].push(pods[move.to].pop()!);
      callbacks.onTip('');
      draw();
    },
    hint() {
      if (won) return;
      clearHint();
      selected = -1;
      const { moves } = solve(text());
      const move = moves?.[0];
      if (!move) {
        callbacks.onTip(usedExtraPod ? 'Stuck from here. Try undo' : 'Stuck from here. Try undo or an extra pod');
        return draw();
      }
      selected = move.from;
      callbacks.onTip('Try this pod');
      draw();
      const { x, y, scale: k } = spots[move.to];
      Object.assign(ring.style, { left: `${x - 41 * k}px`, top: `${y - 237 * k}px` });
      ring.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }, { opacity: 0 }], { duration: 2000 });
    },
    addPod() {
      if (won || usedExtraPod) return;
      usedExtraPod = true;
      clearHint();
      pods.push([]);
      rebuildViews();
      callbacks.onTip('');
      draw(true);
      if (!calm) {
        views.at(-1)!.root.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.3,.4,1)' });
      }
    },
    setLayout(id: LayoutId) {
      if (id === layoutId && spots.length) return;
      layoutId = id;
      if (!pods.length) return;
      dressStage();
      placePods();
      draw(true);
    },
    setSound(on: boolean, level: number) {
      muted = !on;
      volume = level;
    },
    destroy() {
      window.clearInterval(shootTimer);
      for (const b of pods.flat()) b.hop?.cancel();
      void audio?.close().catch(() => {});
      stage.replaceChildren();
    },
    /** For testing */
    debug: () => ({ pods: text(), won, spotFor, whereIs: () => pods.map((pod) => pod.map(whereIs)) }),
  };
}

export type BedtimeBoard = ReturnType<typeof createBedtimeBoard>;
