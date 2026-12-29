import * as THREE from 'three';

// ============================================================================
// Shared lettering for every in-world sign.
// Names use Lilita One, second lines use Baloo 2. Both load in index.html and
// main.tsx waits for them, because canvas text cannot swap fonts later.
// New signs should call createSign() instead of drawing their own text.
// ============================================================================

const SIGN_FAMILY = '"Lilita One", "Baloo 2", system-ui, sans-serif';
const TEXT_FAMILY = '"Baloo 2", system-ui, sans-serif';

/** Font string for sign names, big numbers and headlines. Lilita One only has weight 400. */
export const signFont = (px: number): string => `400 ${px}px ${SIGN_FAMILY}`;
/** Font string for second lines and small print. */
export const signTextFont = (px: number): string => `700 ${px}px ${TEXT_FAMILY}`;

/** Loads the sign fonts before the world is built. Never blocks the game for more than 2.5 seconds. */
export async function loadSignFonts(): Promise<void> {
  if (!('fonts' in document)) return;
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 2500));
  const fonts = Promise.all([
    document.fonts.load('400 64px "Lilita One"'),
    document.fonts.load('700 32px "Baloo 2"'),
  ]).then(() => undefined);
  await Promise.race([fonts, timeout]).catch(() => undefined);
}

/** Sets the largest font up to `px` that keeps `text` within `maxWidth`. */
export function setFittedFont(
  ctx: CanvasRenderingContext2D,
  font: (px: number) => string,
  text: string,
  px: number,
  maxWidth: number,
): number {
  ctx.font = font(px);
  const width = ctx.measureText(text).width;
  const size = width > maxWidth ? (px * maxWidth) / width : px;
  ctx.font = font(size);
  return size;
}

/** "BUNNY BRIGADE" -> "Bunny Brigade". Text that already has lower case is left alone. */
export function toTitleCase(text: string): string {
  if (text !== text.toUpperCase()) return text;
  return text
    .toLowerCase()
    .replace(/(^|[\s·&-])([a-z])/g, (_, lead: string, letter: string) => lead + letter.toUpperCase())
    .replace(/ To /g, ' to ');
}

export interface SignOptions {
  /** Main name. A leading "← " or trailing " →" / " ↑" becomes a drawn arrow. */
  name: string;
  subtitle?: string;
  /** Width / height of the face this goes on, so letters are never stretched. */
  aspect: number;
  /** cream: default. color: deep `face` with cream text. mat: woven doormat. */
  look?: 'cream' | 'color' | 'mat';
  border?: string;
  face?: string;
  /** The 3D board already has a frame, so draw no border. */
  framed?: boolean;
  /** Transparent corners, for flat planes. 3D boards keep filled corners. */
  cutout?: boolean;
  suns?: boolean;
}

type Arrow = 'left' | 'right' | 'up';

const shade = (hex: string, toward: string, amount: number): string =>
  `#${new THREE.Color(hex).lerp(new THREE.Color(toward), amount).getHexString()}`;

const signCache = new Map<string, THREE.CanvasTexture>();

export function createSign(options: SignOptions): THREE.CanvasTexture {
  const key = JSON.stringify(options);
  const cached = signCache.get(key);
  if (cached) return cached;

  const { aspect, look = 'cream', framed = false } = options;
  let name = toTitleCase(options.name);
  const subtitle = options.subtitle ? toTitleCase(options.subtitle) : '';
  let arrow: Arrow | null = null;
  if (/^←\s*/.test(name)) arrow = 'left';
  else if (/\s*(→|->)$/.test(name)) arrow = 'right';
  else if (/\s*↑$/.test(name)) arrow = 'up';
  if (arrow) name = name.replace(/^←\s*|\s*(→|->|↑)$/g, '');

  const isPhone = Math.min(window.innerWidth, window.innerHeight) < 640;
  const w = isPhone ? 512 : 768;
  const h = Math.round(w / aspect);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const fillRound = (x: number, y: number, rw: number, rh: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, rw, rh, r);
    ctx.fill();
  };

  // Border and face. Creams are deliberately warm: the ACES tone mapping dulls them.
  const border = look === 'color' ? '#f0ab2e' : (options.border ?? '#9a5c2c');
  const edge = framed ? 0 : Math.round(h * 0.075);
  const lip = framed ? 0 : Math.round(h * 0.03);
  const radius = h * 0.2;
  if (!framed) {
    ctx.fillStyle = shade(border, '#000000', 0.45);
    if (options.cutout) fillRound(0, 0, w, h, radius);
    else ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = border;
    if (options.cutout) fillRound(0, 0, w, h - lip, radius);
    else ctx.fillRect(0, 0, w, h - lip);
  }
  const faceGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (look === 'color') {
    const face = options.face ?? '#1e3a5f';
    faceGrad.addColorStop(0, shade(face, '#ffffff', 0.06));
    faceGrad.addColorStop(1, shade(face, '#000000', 0.15));
  } else if (look === 'mat') {
    faceGrad.addColorStop(0, '#edd199');
    faceGrad.addColorStop(1, '#e4c283');
  } else {
    faceGrad.addColorStop(0, '#fff1cf');
    faceGrad.addColorStop(1, '#ffdfa6');
  }
  ctx.fillStyle = faceGrad;
  if (framed) ctx.fillRect(0, 0, w, h);
  else fillRound(edge, edge, w - edge * 2, h - edge * 2 - lip, radius * 0.72);
  if (look === 'mat') {
    ctx.fillStyle = 'rgba(130, 82, 32, 0.12)';
    const step = Math.round(h / 22);
    for (let y = edge * 2; y < h - edge * 2 - lip; y += step) {
      ctx.fillRect(edge * 1.6, y, w - edge * 3.2, Math.max(2, step * 0.25));
    }
  }

  // Lettering, centered on the measured capital height
  const ink = look === 'color' ? '#fff6e0' : look === 'mat' ? '#1f5e31' : '#4a2a17';
  const subInk = look === 'color' ? '#ffd978' : look === 'mat' ? '#6c3e16' : '#a0480f';
  const innerH = h - edge * 2 - lip;
  const innerW = w - edge * 2;
  const nameMaxW = innerW * (options.suns ? 0.66 : arrow ? 0.7 : 0.84);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const namePx = setFittedFont(ctx, signFont, name, innerH * (subtitle ? 0.56 : 0.7), nameMaxW);
  const nameW = ctx.measureText(name).width;
  const capMetrics = ctx.measureText('H');
  const nameCap = capMetrics.actualBoundingBoxAscent + capMetrics.actualBoundingBoxDescent;
  let subPx = 0;
  let subCap = 0;
  let gap = 0;
  if (subtitle) {
    subPx = setFittedFont(ctx, signTextFont, subtitle, Math.min(namePx * 0.6, innerH * 0.32), innerW * 0.84);
    subCap = ctx.measureText('H').actualBoundingBoxAscent;
    gap = innerH * 0.13;
  }
  const nameY = edge + innerH / 2 - (nameCap + gap + subCap) / 2 + nameCap;
  const arrowW = arrow ? nameCap * 1.05 : 0;
  const arrowGap = arrow ? nameCap * 0.5 : 0;
  const nameX =
    w / 2 + (arrow === 'left' ? (arrowW + arrowGap) / 2 : arrow ? -(arrowW + arrowGap) / 2 : 0);
  ctx.font = signFont(namePx);
  ctx.fillStyle = ink;
  ctx.fillText(name, nameX, nameY);

  if (arrow) {
    const side = arrow === 'left' ? -1 : 1;
    ctx.save();
    ctx.translate(nameX + side * (nameW / 2 + arrowGap + arrowW / 2), nameY - nameCap / 2);
    ctx.rotate(arrow === 'left' ? Math.PI : arrow === 'up' ? -Math.PI / 2 : 0);
    ctx.strokeStyle = ink;
    ctx.lineWidth = nameCap * 0.24;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const a = nameCap * 0.42;
    ctx.beginPath();
    ctx.moveTo(-a, 0);
    ctx.lineTo(a, 0);
    ctx.moveTo(a * 0.25, -a * 0.75);
    ctx.lineTo(a, 0);
    ctx.lineTo(a * 0.25, a * 0.75);
    ctx.stroke();
    ctx.restore();
  }

  if (options.suns) {
    ctx.fillStyle = look === 'mat' ? ink : '#ffd45e';
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineCap = 'round';
    const r = nameCap * 0.24;
    ctx.lineWidth = r * 0.42;
    for (const side of [-1, 1]) {
      const sx = w / 2 + side * (nameW / 2 + nameCap * 0.85);
      const sy = nameY - nameCap / 2;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(ang) * r * 1.55, sy + Math.sin(ang) * r * 1.55);
        ctx.lineTo(sx + Math.cos(ang) * r * 2.05, sy + Math.sin(ang) * r * 2.05);
        ctx.stroke();
      }
    }
  }

  if (subtitle) {
    ctx.font = signTextFont(subPx);
    ctx.fillStyle = subInk;
    ctx.fillText(subtitle, w / 2, nameY + gap + subCap);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.name = `sign:${name}`;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  signCache.set(key, tex);
  return tex;
}
