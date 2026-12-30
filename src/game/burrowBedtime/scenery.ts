/** Where everything sits on each screen, and how the sky changes during a level. */

const files = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' });
export const art = (name: string) => files[`./art/${name}.webp`];

export type LayoutId = 'port' | 'land' | 'desk';
type Light = 'set' | 'night' | 'morn';

export interface StageLayout {
  width: number;
  height: number;
  /** How far the painted clouds reach past the stage on each side */
  bleedX: number;
  bleedY: number;
  moon: [x: number, y: number, size: number];
  balloon: [x: number, y: number, size: number];
  /** Drifting clouds: height, size, seconds to cross */
  clouds: Array<[y: number, size: number, seconds: number]>;
}

export const LAYOUTS: Record<LayoutId, StageLayout> = {
  port: {
    width: 390, height: 844, bleedX: 190, bleedY: 120,
    moon: [318, 26, 54], balloon: [4, 520, 46],
    clouds: [[96, 0.62, 70], [438, 0.7, 95], [190, 0.4, 120]],
  },
  land: {
    width: 844, height: 390, bleedX: 260, bleedY: 70,
    moon: [664, 14, 50], balloon: [42, 196, 62],
    clouds: [[4, 0.55, 80], [44, 0.4, 120], [120, 0.7, 150]],
  },
  desk: {
    width: 1440, height: 810, bleedX: 330, bleedY: 170,
    moon: [1300, 128, 124], balloon: [12, 236, 112],
    clouds: [[18, 1.25, 95], [96, 0.8, 140], [250, 1.5, 190]],
  },
};

export interface PodSpot {
  x: number;
  /** Where the bottom bunny sits */
  y: number;
  /** Size, where 1 makes a pod 82 units wide */
  scale: number;
}

/** Fits 4 to 10 pods: two rows on an upright phone, one row everywhere else */
export function getPodSpots(id: LayoutId, count: number): PodSpot[] {
  const row = (n: number, middle: number, y: number, pitch: number, scale: number): PodSpot[] =>
    Array.from({ length: n }, (_, i) => ({ x: middle + (i - (n - 1) / 2) * pitch, y, scale }));
  if (id === 'port') {
    const top = Math.ceil(count / 2);
    const scale = Math.min(1.05, 376 / top / 86);
    return [...row(top, 195, 389, scale * 86, scale), ...row(count - top, 195, 719, scale * 86, scale)];
  }
  const [middle, y, room, largest] = id === 'land' ? [426, 352, 588, 1] : [720, 712, 1200, 2.05];
  const scale = Math.min(largest, room / count / 82);
  return row(count, middle, y, scale * 82, scale);
}

type SkyStop = [color: string, height: number];
const SKIES = {
  sunset: [['#0d5a86', 0], ['#2a9db3', 0.4], ['#8fd6c8', 0.6], ['#ffd49c', 0.76], ['#ff9f82', 0.9]],
  night: [['#04153b', 0], ['#0b2f6b', 0.4], ['#1c58a3', 0.66], ['#4b93cf', 0.85]],
  twilight: [['#0a2a5e', 0], ['#1d6296', 0.42], ['#49a3b4', 0.66], ['#f3b7a2', 0.84]],
  polar: [['#031030', 0], ['#07285a', 0.45], ['#0d4a78', 0.7], ['#2a7f9c', 0.88]],
  dawn: [['#123f7c', 0], ['#4a8fc4', 0.4], ['#ffc0a0', 0.66], ['#ffdf9a', 0.84]],
  day: [['#2389d8', 0], ['#5cbdf0', 0.42], ['#b5e8f7', 0.68], ['#fff3cf', 0.86]],
  gold: [['#1c6fa6', 0], ['#66b7c4', 0.36], ['#ffd98a', 0.62], ['#ff9d5c', 0.8], ['#f77f63', 0.92]],
} satisfies Record<string, SkyStop[]>;

export const skyGradient = (name: keyof typeof SKIES) =>
  `linear-gradient(${SKIES[name].map(([c, h]) => `${c} calc(1000px + var(--bb-h) * ${h})`).join()})`;

type Change = [start: number, end: number];

export interface SkyScene {
  sky: [keyof typeof SKIES, keyof typeof SKIES];
  light: [Light, Light];
  stars: Change;
  /** 1 is up, 0 or less is below the clouds */
  moon: Change;
  aurora: Change;
  rainbow: Change;
  /** Seconds between shooting stars, or 0 for none */
  shooting: number;
  goodnight: string;
}

/** Levels take these in turn, so the sky is never the same twice in a row */
export const SKY_SCENES: SkyScene[] = [
  { sky: ['sunset', 'night'], light: ['set', 'night'], stars: [0.15, 1], moon: [-0.12, 1], aurora: [0, 0], rainbow: [0, 0], shooting: 7, goodnight: 'Good night, clouds' },
  { sky: ['dawn', 'day'], light: ['set', 'morn'], stars: [0.5, 0], moon: [1, -0.3], aurora: [0, 0], rainbow: [0, 1], shooting: 0, goodnight: 'What a morning' },
  { sky: ['twilight', 'polar'], light: ['night', 'night'], stars: [0.5, 1], moon: [1, 1], aurora: [0.12, 1], rainbow: [0, 0], shooting: 7, goodnight: 'The northern lights are out' },
  { sky: ['day', 'gold'], light: ['morn', 'set'], stars: [0, 0.15], moon: [-0.3, 0.7], aurora: [0, 0], rainbow: [0, 0], shooting: 0, goodnight: 'A golden evening nap' },
  { sky: ['gold', 'night'], light: ['set', 'night'], stars: [0.1, 1], moon: [0.4, 1], aurora: [0, 0], rainbow: [0, 0], shooting: 1.6, goodnight: 'Make a wish' },
  { sky: ['night', 'dawn'], light: ['night', 'set'], stars: [1, 0.2], moon: [1, 0.1], aurora: [0, 0], rainbow: [0, 0], shooting: 7, goodnight: 'Asleep before sunrise' },
];

/** Soft curtains of light, painted once and then only moved */
export function paintAurora(canvas: HTMLCanvasElement, n: number) {
  const c = canvas.getContext('2d');
  if (!c) return;
  for (let x = -20; x < 920; x += 2) {
    const y = 150 + Math.sin(x / 95 + n * 2) * 46 + Math.sin(x / 37 + n) * 14;
    const glow = 0.1 + 0.13 * (0.5 + 0.5 * Math.sin(x / 23 + n * 4)) * (0.6 + 0.4 * Math.sin(x / 7));
    const top = y - 120 - 40 * Math.sin(x / 60 + n);
    const g = c.createLinearGradient(0, top, 0, y + 34);
    g.addColorStop(0, 'rgba(90,170,255,0)');
    g.addColorStop(0.45, n ? `rgba(70,215,235,${glow * 0.7})` : `rgba(80,235,200,${glow * 0.8})`);
    g.addColorStop(0.86, `rgba(130,255,190,${glow * 1.9})`);
    g.addColorStop(1, 'rgba(130,255,190,0)');
    c.fillStyle = g;
    c.fillRect(x - 5, top, 11, y + 34 - top);
  }
}

export function paintRainbow(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const g = c.createRadialGradient(450, 450, 340, 450, 450, 440);
  const inner = ['140,120,240', '70,180,250', '95,214,120', '255,221,80', '255,160,70', '255,92,120'];
  g.addColorStop(0, 'rgba(140,120,240,0)');
  inner.forEach((rgb, i) => g.addColorStop(0.1 + i * 0.16, `rgba(${rgb},0.62)`));
  g.addColorStop(1, 'rgba(255,92,120,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 900, 460);
}
