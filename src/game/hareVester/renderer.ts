import { BunnyAppearance, FUR_PALETTES } from '../types';
import { getRibbonPalette } from './persistence';
import {
  CornCellState,
  CrowAgent,
  FieldGrid,
  FloatingCallout,
  FlyingCob,
  GoldenClusterEvent,
  HareVesterBestRecord,
  HareVesterConfig,
  HareVesterPhase,
  HareVesterStats,
  HornWave,
  WeighInRibbon,
  WorldParticle,
} from './types';

export interface TractorRenderState {
  x: number;
  y: number;
  angle: number;
  speed: number;
  steerTilt: number;
  bladeSpin: number;
  trailerX: number;
  trailerY: number;
  trailerAngle: number;
  trailerPct: number;
  turboActive: boolean;
  dewBuffTimer: number;
  spinOutTimer: number;
  dumping: boolean;
  inMud: boolean;
  bobPhase: number;
}

export interface WeighInRenderState {
  elapsed: number;
  displayWeightLb: number;
  targetWeightLb: number;
  revealedRibbons: number;
  scaleBounce: number;
  ribbons: WeighInRibbon[];
  stats: HareVesterStats;
  bestRecord: HareVesterBestRecord;
  isNewBest: boolean;
}

export interface HareVesterRenderFrame {
  phase: HareVesterPhase;
  time: number;
  cfg: HareVesterConfig;
  grid: FieldGrid;
  tractor: TractorRenderState;
  appearance: BunnyAppearance;
  goldenEvent: GoldenClusterEvent | null;
  crows: CrowAgent[];
  flyingCobs: FlyingCob[];
  particles: WorldParticle[];
  hornWaves: HornWave[];
  callouts: FloatingCallout[];
  shakeX: number;
  shakeY: number;
  hitFlash: number;
  siloPourActive: boolean;
  weighIn: WeighInRenderState | null;
}

const BORDER_PAD = 92;

export class HareVesterRenderer {
  private groundCanvas: HTMLCanvasElement;
  private groundCtx: CanvasRenderingContext2D;
  private trackCanvas: HTMLCanvasElement;
  private trackCtx: CanvasRenderingContext2D;
  private worldW: number;
  private worldH: number;
  private fadeTick = 0;

  constructor(cfg: HareVesterConfig) {
    this.worldW = cfg.fieldWidth + BORDER_PAD * 2;
    this.worldH = cfg.fieldHeight + BORDER_PAD * 2;

    this.groundCanvas = document.createElement('canvas');
    this.groundCanvas.width = this.worldW;
    this.groundCanvas.height = this.worldH;
    this.groundCtx = this.groundCanvas.getContext('2d')!;

    this.trackCanvas = document.createElement('canvas');
    this.trackCanvas.width = this.worldW;
    this.trackCanvas.height = this.worldH;
    this.trackCtx = this.trackCanvas.getContext('2d')!;
  }

  public rebuildGroundCache(grid: FieldGrid): void {
    const ctx = this.groundCtx;
    const W = this.worldW;
    const H = this.worldH;
    ctx.clearRect(0, 0, W, H);
    this.trackCtx.clearRect(0, 0, W, H);

    // 1. Lush sunny meadow border surrounding the farm field
    const meadowGrad = ctx.createLinearGradient(0, 0, 0, H);
    meadowGrad.addColorStop(0, '#78c966');
    meadowGrad.addColorStop(0.5, '#68ba5b');
    meadowGrad.addColorStop(1, '#58a84f');
    ctx.fillStyle = meadowGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle meadow grass mottling
    ctx.fillStyle = 'rgba(255, 250, 200, 0.14)';
    for (let i = 0; i < 110; i++) {
      const gx = ((i * 197) % W);
      const gy = ((i * 113) % H);
      ctx.beginPath();
      ctx.ellipse(gx, gy, 34 + (i % 4) * 14, 16 + (i % 3) * 8, (i % 5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Rounded warm tilled soil rectangle
    ctx.save();
    ctx.translate(BORDER_PAD, BORDER_PAD);
    this.roundRectPath(ctx, -6, -6, grid.width + 12, grid.height + 12, 24);
    ctx.fillStyle = '#5c3c22';
    ctx.fill();

    this.roundRectPath(ctx, 0, 0, grid.width, grid.height, 20);
    const soilGrad = ctx.createLinearGradient(0, 0, 0, grid.height);
    soilGrad.addColorStop(0, '#8d6039');
    soilGrad.addColorStop(0.5, '#825732');
    soilGrad.addColorStop(1, '#734b2a');
    ctx.fillStyle = soilGrad;
    ctx.fill();
    ctx.clip();

    // Tilled dirt furrow stripes
    for (let y = 0; y < grid.height; y += 26) {
      ctx.fillStyle = (Math.floor(y / 26) % 2 === 0)
        ? 'rgba(58, 34, 14, 0.16)'
        : 'rgba(218, 173, 118, 0.11)';
      ctx.fillRect(0, y, grid.width, 13);
    }

    // Soft soil pebbles for visual texture
    for (let i = 0; i < 240; i++) {
      const sx = ((i * 97 + 13) % grid.width);
      const sy = ((i * 61 + 29) % grid.height);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(65,38,16,0.22)' : 'rgba(220,180,126,0.18)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.5 + (i % 3), 1.6 + (i % 2), (i % 6) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Barn Silo concrete unloading apron with checkered edge
    const silo = grid.silo;
    this.roundRectPath(ctx, silo.x - 10, silo.y - 6, silo.width + 20, silo.height + 14, 14);
    ctx.fillStyle = '#c9c2b2';
    ctx.fill();
    this.roundRectPath(ctx, silo.x, silo.y, silo.width, silo.height, 10);
    ctx.fillStyle = '#e8e0cf';
    ctx.fill();
    ctx.save();
    this.roundRectPath(ctx, silo.x, silo.y, silo.width, silo.height, 10);
    ctx.clip();
    const sq = 18;
    for (let cy = silo.y; cy < silo.y + silo.height; cy += sq) {
      for (let cx = silo.x; cx < silo.x + silo.width; cx += sq) {
        const isEdge =
          cy >= silo.y + silo.height - sq * 1.1 ||
          cx < silo.x + sq * 0.9 ||
          cx >= silo.x + silo.width - sq * 0.9;
        if (isEdge) {
          const on = (Math.floor((cx - silo.x) / sq) + Math.floor((cy - silo.y) / sq)) % 2 === 0;
          ctx.fillStyle = on ? '#d94848' : '#fff8ea';
          ctx.fillRect(cx, cy, sq, sq);
        }
      }
    }
    ctx.restore();

    // Silo drop-off markings
    ctx.strokeStyle = '#d89b28';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 7]);
    this.roundRectPath(ctx, silo.x + 22, silo.y + 20, silo.width - 44, silo.height - 42, 8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#6f4219';
    ctx.font = '800 13px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SILO DROP-OFF', silo.x + silo.width * 0.5, silo.y + silo.height * 0.58);

    // 4. Stamp subtle wildflower tufts outside the soil
    ctx.restore();
    ctx.save();
    ctx.translate(BORDER_PAD, BORDER_PAD);
    for (let i = 0; i < grid.wildflowers.length; i++) {
      const f = grid.wildflowers[i];
      ctx.fillStyle = '#40873c';
      ctx.beginPath();
      ctx.arc(f.x, f.y + 2, f.size * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5a623';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Split-rail wooden fence around the field perimeter
    this.drawFencePerimeter(ctx, grid);
  }

  public stampStubble(grid: FieldGrid, col: number, row: number): void {
    const ctx = this.groundCtx;
    const wx = BORDER_PAD + (col + 0.5) * grid.cellW;
    const wy = BORDER_PAD + (row + 0.5) * grid.cellH;
    ctx.save();
    ctx.translate(wx, wy);
    // Warm golden stubble row tuft stamped permanently onto ground cache!
    const offsets = [-8, -2, 4, 9];
    for (let i = 0; i < offsets.length; i++) {
      const ox = offsets[i] + ((col * 7 + row * 3 + i) % 3) - 1;
      const oy = ((col * 5 + row * 11 + i * 2) % 5) - 2.5;
      ctx.strokeStyle = '#6c471e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ox, oy + 4);
      ctx.lineTo(ox + (i % 2 === 0 ? 1.5 : -1.5), oy - 3.5);
      ctx.stroke();

      ctx.strokeStyle = i % 2 === 0 ? '#e3b346' : '#c99632';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox, oy + 3);
      ctx.lineTo(ox + (i % 2 === 0 ? 1.2 : -1.2), oy - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  public stampTireTracks(
    lx1: number,
    ly1: number,
    lx2: number,
    ly2: number,
    angle: number,
    inMud: boolean,
    turbo: boolean,
  ): void {
    const ctx = this.trackCtx;
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const trackOffsets = [-16, 16];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = inMud ? 9.5 : 7.2;
    ctx.strokeStyle = turbo
      ? 'rgba(255, 208, 66, 0.28)'
      : inMud
        ? 'rgba(54, 31, 14, 0.42)'
        : 'rgba(66, 40, 18, 0.24)';
    for (let i = 0; i < trackOffsets.length; i++) {
      const o = trackOffsets[i];
      ctx.beginPath();
      ctx.moveTo(BORDER_PAD + lx1 + perpX * o, BORDER_PAD + ly1 + perpY * o);
      ctx.lineTo(BORDER_PAD + lx2 + perpX * o, BORDER_PAD + ly2 + perpY * o);
      ctx.stroke();
    }
    ctx.restore();
  }

  public fadeTireTracks(): void {
    this.fadeTick += 1;
    if (this.fadeTick % 12 !== 0) return;
    const ctx = this.trackCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    ctx.fillRect(0, 0, this.worldW, this.worldH);
    ctx.restore();
  }

  public render(
    ctx: CanvasRenderingContext2D,
    viewportW: number,
    viewportH: number,
    frame: HareVesterRenderFrame,
  ): void {
    if (frame.phase === 'weigh_in' && frame.weighIn) {
      this.renderWeighInStage(ctx, viewportW, viewportH, frame);
      return;
    }

    // Fill outer background with matching sunny farm grass
    ctx.fillStyle = '#58a84f';
    ctx.fillRect(0, 0, viewportW, viewportH);

    // Compute responsive fit so the entire fenced cornfield & spectators are readable with zero scrollbars
    const scaleX = viewportW / this.worldW;
    const scaleY = viewportH / this.worldH;
    const scale = Math.min(scaleX, scaleY) * 1.02;
    const offsetX = (viewportW - this.worldW * scale) * 0.5 + frame.shakeX;
    const offsetY = (viewportH - this.worldH * scale) * 0.5 + frame.shakeY;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Cached static terrain + permanent golden stubble
    ctx.drawImage(this.groundCanvas, 0, 0);
    // Cached fading tire tracks layer
    ctx.drawImage(this.trackCanvas, 0, 0);

    // World origin shifted inside the fence
    ctx.save();
    ctx.translate(BORDER_PAD, BORDER_PAD);

    const { grid, time, goldenEvent, tractor, cfg } = frame;

    // 1. Mud pits (flat ground decals)
    for (let i = 0; i < grid.mudPits.length; i++) {
      const m = grid.mudPits[i];
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.fillStyle = 'rgba(72, 43, 21, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 0, m.rx, m.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(48, 28, 12, 0.58)';
      ctx.beginPath();
      ctx.ellipse(-m.rx * 0.14, m.ry * 0.08, m.rx * 0.72, m.ry * 0.65, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Subtle muddy sheen
      ctx.fillStyle = 'rgba(205, 195, 170, 0.22)';
      ctx.beginPath();
      ctx.ellipse(m.rx * 0.18, -m.ry * 0.2, m.rx * 0.26, m.ry * 0.15, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Refreshing garden sprinkler zone
    for (let i = 0; i < grid.sprinklers.length; i++) {
      const sp = grid.sprinklers[i];
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.fillStyle = 'rgba(114, 216, 255, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, sp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 238, 255, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, sp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating water spray arcs
      ctx.rotate(sp.angle);
      for (let arm = 0; arm < 2; arm++) {
        ctx.rotate(Math.PI);
        const grad = ctx.createLinearGradient(0, 0, sp.radius * 0.96, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0.8)');
        grad.addColorStop(1, 'rgba(125,220,255,0.0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius * 0.72, -0.55, 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sp.radius * 0.92, -6);
        ctx.stroke();
      }
      // Brass nozzle center
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Timed Golden Corn spotlight ring
    if (goldenEvent) {
      const pulse = 0.7 + Math.sin(time * 7) * 0.25;
      const pct = Math.max(0, goldenEvent.timeLeft / goldenEvent.duration);
      const rad = goldenEvent.radius + 10;
      const spot = ctx.createRadialGradient(
        goldenEvent.x,
        goldenEvent.y,
        8,
        goldenEvent.x,
        goldenEvent.y,
        rad + 14,
      );
      spot.addColorStop(0, `rgba(255, 224, 90, ${0.32 * pulse})`);
      spot.addColorStop(1, 'rgba(255, 210, 60, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(goldenEvent.x, goldenEvent.y, rad + 14, 0, Math.PI * 2);
      ctx.fill();

      // Shrinking timer ring
      ctx.strokeStyle = '#ffcf38';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(
        goldenEvent.x,
        goldenEvent.y,
        rad,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * pct,
      );
      ctx.stroke();
    }

    // 4. Horn soundwave rings
    for (let i = 0; i < frame.hornWaves.length; i++) {
      const hw = frame.hornWaves[i];
      const alpha = Math.max(0, hw.life / hw.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 232, 115, ${alpha * 0.9})`;
      ctx.lineWidth = 8 * alpha + 2;
      ctx.beginPath();
      ctx.arc(hw.x, hw.y, hw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(hw.x, hw.y, Math.max(2, hw.radius - 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Hay bales outside corners
    for (let i = 0; i < grid.hayBales.length; i++) {
      this.drawHayBale(ctx, grid.hayBales[i].x, grid.hayBales[i].y, grid.hayBales[i].angle);
    }

    // 6. Cheering spectators behind the top/side fences
    for (let i = 0; i < grid.spectators.length; i++) {
      if (grid.spectators[i].y < grid.height * 0.5) {
        this.drawSpectator(ctx, grid.spectators[i], time, tractor.turboActive || frame.siloPourActive);
      }
    }

    // 7. Y-SORTED WORLD ENTITIES (cornstalk rows, rocks, tractor + trailer, silo tower)
    const tractorSortY = tractor.y;
    const trailerSortY = tractor.trailerY;
    const siloSortY = grid.silo.y + 18;

    let tractorDrawn = false;
    let trailerDrawn = false;
    let siloDrawn = false;

    const tryDrawActorsUpTo = (maxY: number) => {
      if (!siloDrawn && siloSortY <= maxY) {
        this.drawBarnSiloTower(ctx, grid, time, frame.siloPourActive);
        siloDrawn = true;
      }
      // Draw trailer and tractor in correct depth order relative to each other
      if (!tractorDrawn && !trailerDrawn && Math.min(tractorSortY, trailerSortY) <= maxY) {
        if (trailerSortY <= tractorSortY && trailerSortY <= maxY) {
          this.drawTrailer(ctx, tractor, cfg, time);
          trailerDrawn = true;
        }
        if (tractorSortY <= maxY) {
          if (!trailerDrawn) {
            // Keep articulated hitch visible under tractor when tractor is in front
            this.drawHitch(ctx, tractor);
          }
          this.drawTractor(ctx, tractor, cfg, frame.appearance, time);
          tractorDrawn = true;
        }
      } else {
        if (!trailerDrawn && trailerSortY <= maxY) {
          this.drawHitch(ctx, tractor);
          this.drawTrailer(ctx, tractor, cfg, time);
          trailerDrawn = true;
        }
        if (!tractorDrawn && tractorSortY <= maxY) {
          this.drawHitch(ctx, tractor);
          this.drawTractor(ctx, tractor, cfg, frame.appearance, time);
          tractorDrawn = true;
        }
      }
    };

    // Row-by-row cornstalk rendering interleaved with rocks & actors
    const { cols, rows, cellW, cellH, cells, windPhase, tint, rattle } = grid;
    for (let r = 0; r < rows; r++) {
      const rowBaseY = (r + 0.5) * cellH;
      tryDrawActorsUpTo(rowBaseY);

      // Draw any rocks whose center lies within this row band
      for (let ri = 0; ri < grid.rocks.length; ri++) {
        const rk = grid.rocks[ri];
        if (!rk.smashed && rk.y >= r * cellH && rk.y < (r + 1) * cellH) {
          const distToTractor = Math.hypot(rk.x - tractor.x, rk.y - tractor.y);
          this.drawRock(ctx, rk, distToTractor, time);
        }
      }

      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const st = cells[idx];
        if (st !== CornCellState.Stalk && st !== CornCellState.Golden) continue;
        const wx = (c + 0.5) * cellW;
        const sway =
          Math.sin(time * 2.3 + windPhase[idx]) * 3.4 +
          (rattle[idx] > 0.01 ? Math.sin(time * 42 + idx) * rattle[idx] * 6.5 : 0);
        this.drawCornStalk(ctx, wx, rowBaseY, sway, st === CornCellState.Golden, tint[idx], time);
      }
    }
    tryDrawActorsUpTo(Infinity);

    // 8. Animated Barn Silo corn pour stream when dumping
    if (frame.siloPourActive) {
      this.drawSiloPourStream(ctx, grid.silo, tractor, time);
    }

    // 9. Flying corn cobs arcing magnetically into trailer
    for (let i = 0; i < frame.flyingCobs.length; i++) {
      this.drawFlyingCob(ctx, frame.flyingCobs[i]);
    }

    // 10. Particles (chaff, exhaust puffs, gold sparks, mud droplets, feathers, dew)
    for (let i = 0; i < frame.particles.length; i++) {
      this.drawParticle(ctx, frame.particles[i]);
    }

    // 11. Swooping & pecking crows (always flying clearly above corn)
    for (let i = 0; i < frame.crows.length; i++) {
      this.drawCrow(ctx, frame.crows[i], time);
    }

    // 12. Subtle rotating windmill shadow sweeping diagonally across the farm
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#1b3818';
    ctx.translate(grid.width * 0.86, grid.height * 0.25);
    ctx.rotate(time * 0.32);
    for (let blade = 0; blade < 4; blade++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(290, -34);
      ctx.lineTo(290, 34);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 13. Front spectators along bottom edge
    for (let i = 0; i < grid.spectators.length; i++) {
      if (grid.spectators[i].y >= grid.height * 0.5) {
        this.drawSpectator(ctx, grid.spectators[i], time, tractor.turboActive || frame.siloPourActive);
      }
    }

    // 14. Directional Silo Arrow near tractor when trailer >= 70% full!
    if (tractor.trailerPct >= 0.7 && !tractor.dumping && frame.phase === 'running') {
      const targetX = grid.silo.x + grid.silo.width * 0.5;
      const targetY = grid.silo.y + grid.silo.height * 0.55;
      const dist = Math.hypot(targetX - tractor.x, targetY - tractor.y);
      if (dist > 130) {
        const ang = Math.atan2(targetY - tractor.y, targetX - tractor.x);
        const ax = tractor.x + Math.cos(ang) * 76;
        const ay = tractor.y + Math.sin(ang) * 76;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        const pulse = 1 + Math.sin(time * 10) * 0.14;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = tractor.trailerPct >= 0.995 ? '#ff5b4a' : '#ffcf38';
        ctx.strokeStyle = '#5c3108';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-9, -11);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 15. World-space floating callouts
    for (let i = 0; i < frame.callouts.length; i++) {
      this.drawCallout(ctx, frame.callouts[i]);
    }

    ctx.restore(); // end field interior
    ctx.restore(); // end camera scale/offset

    // Subtle rock-hit red edge flash
    if (frame.hitFlash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(235, 68, 52, ${frame.hitFlash * 0.28})`;
      ctx.fillRect(0, 0, viewportW, viewportH);
      ctx.restore();
    }
  }

  private drawFencePerimeter(ctx: CanvasRenderingContext2D, grid: FieldGrid): void {
    ctx.save();
    ctx.translate(BORDER_PAD, BORDER_PAD);
    const w = grid.width;
    const h = grid.height;

    const drawRailSegment = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = 'rgba(35, 22, 10, 0.22)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 7);
      ctx.lineTo(x2, y2 + 7);
      ctx.stroke();

      ctx.strokeStyle = '#8b5a2f';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#b9834b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 8);
      ctx.lineTo(x2, y2 - 8);
      ctx.stroke();
    };

    // Leave open bay at the top center for the Barn Silo!
    const gapL = grid.silo.x - 16;
    const gapR = grid.silo.x + grid.silo.width + 16;
    drawRailSegment(0, -10, gapL, -10);
    drawRailSegment(gapR, -10, w, -10);
    drawRailSegment(0, h + 10, w, h + 10);
    drawRailSegment(-10, -10, -10, h + 10);
    drawRailSegment(w + 10, -10, w + 10, h + 10);

    // Fence posts
    const drawPost = (px: number, py: number) => {
      ctx.fillStyle = '#6f4219';
      ctx.fillRect(px - 5, py - 18, 10, 24);
      ctx.fillStyle = '#c48d53';
      ctx.fillRect(px - 4, py - 19, 8, 5);
    };
    for (let x = 0; x <= w; x += 62) {
      if (x < gapL + 2 || x > gapR - 2) drawPost(x, -10);
      drawPost(x, h + 10);
    }
    for (let y = 0; y <= h; y += 64) {
      drawPost(-10, y);
      drawPost(w + 10, y);
    }
    ctx.restore();
  }

  private drawCornStalk(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    sway: number,
    golden: boolean,
    tintIdx: number,
    time: number,
  ): void {
    // Contact shadow
    ctx.fillStyle = 'rgba(34, 22, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 6, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stalk stem & curved leaves
    const stemBase = golden ? '#d19b1e' : tintIdx === 0 ? '#2f8235' : tintIdx === 1 ? '#399640' : '#42a346';
    const leafCol = golden ? '#f2c33a' : tintIdx === 0 ? '#4fb348' : tintIdx === 1 ? '#5bc44f' : '#65cc58';

    ctx.strokeStyle = stemBase;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.quadraticCurveTo(x + sway * 0.45, y - 10, x + sway, y - 24);
    ctx.stroke();

    // Side arching corn leaves
    ctx.strokeStyle = leafCol;
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.28, y - 5);
    ctx.quadraticCurveTo(x - 12 + sway * 0.4, y - 11, x - 14 + sway * 0.55, y - 2);
    ctx.moveTo(x + sway * 0.35, y - 10);
    ctx.quadraticCurveTo(x + 12 + sway * 0.5, y - 16, x + 14 + sway * 0.65, y - 6);
    ctx.stroke();

    // Plump corn cob peeking out
    const cobX = x + sway * 0.5 + (tintIdx === 1 ? -4 : 4);
    const cobY = y - 11;
    ctx.fillStyle = golden ? '#ffe86e' : '#ffd242';
    ctx.beginPath();
    ctx.ellipse(cobX, cobY, 4.4, 7.2, tintIdx === 1 ? -0.35 : 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = golden ? '#b86e00' : '#a86b11';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Golden tassel crown swaying at the top
    ctx.fillStyle = golden ? '#fff6a6' : '#f4cf58';
    ctx.beginPath();
    ctx.ellipse(x + sway, y - 25, golden ? 5.8 : 4.2, golden ? 4.4 : 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (golden) {
      const tw = 0.65 + Math.sin(time * 9 + x) * 0.35;
      ctx.fillStyle = `rgba(255, 255, 255, ${tw})`;
      ctx.beginPath();
      ctx.arc(x + sway + 4, y - 29, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawRock(
    ctx: CanvasRenderingContext2D,
    rk: { x: number; y: number; radius: number; variant: number; hitFlash: number },
    distToTractor: number,
    time: number,
  ): void {
    const { x, y, radius } = rk;
    ctx.save();
    ctx.translate(x, y);

    // Subtle warning glint when tractor gets close
    if (distToTractor < 125) {
      const glow = 0.45 + Math.sin(time * 14) * 0.35;
      ctx.strokeStyle = `rgba(255, 110, 90, ${glow})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(30, 20, 10, 0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 6, radius * 1.05, radius * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jagged gray field boulder
    ctx.fillStyle = rk.hitFlash > 0 ? '#ffd0c4' : '#7b8288';
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.78, rk.variant * 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9ca5ad';
    ctx.beginPath();
    ctx.ellipse(-radius * 0.22, -radius * 0.2, radius * 0.56, radius * 0.38, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#474f57';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.78, rk.variant * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawHitch(ctx: CanvasRenderingContext2D, tr: TractorRenderState): void {
    const backX = tr.x - Math.cos(tr.angle) * 24;
    const backY = tr.y - Math.sin(tr.angle) * 24;
    const frontX = tr.trailerX + Math.cos(tr.trailerAngle) * 24;
    const frontY = tr.trailerY + Math.sin(tr.trailerAngle) * 24;
    ctx.save();
    ctx.strokeStyle = '#47311f';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(backX, backY);
    ctx.lineTo(frontX, frontY);
    ctx.stroke();
    ctx.strokeStyle = '#755436';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(backX, backY);
    ctx.lineTo(frontX, frontY);
    ctx.stroke();
    ctx.restore();
  }

  private drawTrailer(
    ctx: CanvasRenderingContext2D,
    tr: TractorRenderState,
    cfg: HareVesterConfig,
    time: number,
  ): void {
    const pal = cfg.tractorPalette;
    const wobble =
      tr.trailerPct >= 0.75
        ? Math.sin(time * 16) * (tr.trailerPct - 0.7) * 0.14
        : 0;

    ctx.save();
    ctx.translate(tr.trailerX, tr.trailerY);
    ctx.rotate(tr.trailerAngle + wobble);

    // Shadow
    ctx.fillStyle = 'rgba(28, 16, 6, 0.34)';
    this.roundRectPath(ctx, -26, -15, 52, 36, 7);
    ctx.fill();

    // Trailer wheels
    ctx.fillStyle = '#2b2d30';
    ctx.fillRect(-14, -22, 16, 7);
    ctx.fillRect(-14, 15, 16, 7);
    ctx.fillStyle = pal.rimGold;
    ctx.fillRect(-10, -20, 8, 3);
    ctx.fillRect(-10, 17, 8, 3);

    // Open wooden grain bed
    this.roundRectPath(ctx, -25, -18, 50, 36, 6);
    ctx.fillStyle = pal.trailerTrim;
    ctx.fill();
    this.roundRectPath(ctx, -21, -14, 42, 28, 4);
    ctx.fillStyle = '#4e2c12';
    ctx.fill();

    // Side plank highlights
    ctx.strokeStyle = pal.trailerWood;
    ctx.lineWidth = 4;
    this.roundRectPath(ctx, -23, -16, 46, 32, 5);
    ctx.stroke();

    // Growing physical GOLDEN CORN PILE inside trailer!
    if (tr.trailerPct > 0.02) {
      const p = Math.min(1, tr.trailerPct);
      const pileW = 14 + p * 27;
      const pileH = 12 + p * 18;
      const liftY = -p * 7.5;
      const grad = ctx.createRadialGradient(-3, liftY - 4, 2, 0, liftY, pileW * 0.72);
      grad.addColorStop(0, '#fff085');
      grad.addColorStop(0.55, '#ffc830');
      grad.addColorStop(1, '#cf890c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, liftY, pileW * 0.68, pileH * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny cob speckles on top of pile
      const cobCount = Math.floor(3 + p * 11);
      for (let i = 0; i < cobCount; i++) {
        const ang = i * 1.9;
        const rr = ((i * 5) % 10) * 0.1 * pileW * 0.5;
        ctx.fillStyle = i % 3 === 0 ? '#fff9bf' : '#f29e1d';
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(ang) * rr,
          liftY + Math.sin(ang) * rr * 0.7,
          3.4,
          2.0,
          ang,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      // Overflowing warning sparkle when near/at 100%!
      if (p >= 0.92) {
        const spAlpha = 0.6 + Math.sin(time * 12) * 0.4;
        ctx.fillStyle = `rgba(255, 255, 220, ${spAlpha})`;
        ctx.beginPath();
        ctx.arc(Math.sin(time * 6) * 11, liftY - 9, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffcf38';
        ctx.lineWidth = 2.5;
        this.roundRectPath(ctx, -26, -19, 52, 38, 7);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawTractor(
    ctx: CanvasRenderingContext2D,
    tr: TractorRenderState,
    cfg: HareVesterConfig,
    appearance: BunnyAppearance,
    time: number,
  ): void {
    const pal = cfg.tractorPalette;
    const bladeHW = tr.turboActive ? cfg.turboBladeHalfWidth : cfg.bladeHalfWidth;
    const furHex = FUR_PALETTES[appearance.furColor]?.primary ?? '#fff5e4';
    const earHex = FUR_PALETTES[appearance.furColor]?.innerEar ?? '#f5a9b8';

    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.rotate(tr.angle + tr.steerTilt * 0.14);

    // Dew buff shimmering aura
    if (tr.dewBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(130, 228, 255, 0.75)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Golden Overdrive aura
    if (tr.turboActive) {
      const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 56);
      glow.addColorStop(0, 'rgba(255, 220, 75, 0.48)');
      glow.addColorStop(1, 'rgba(255, 165, 20, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground contact shadow
    ctx.fillStyle = 'rgba(26, 15, 6, 0.36)';
    this.roundRectPath(ctx, -26, -19, 54, 42, 10);
    ctx.fill();

    // Spinning front cutter header bar
    ctx.save();
    ctx.translate(31, 0);
    ctx.fillStyle = tr.turboActive ? '#ffca38' : pal.headerSilver;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    this.roundRectPath(ctx, -7, -bladeHW, 14, bladeHW * 2, 5);
    ctx.fill();
    ctx.stroke();

    // Spinning reel bars
    const reelCount = tr.turboActive ? 7 : 5;
    for (let i = 0; i < reelCount; i++) {
      const ry = -bladeHW + 7 + (i / (reelCount - 1)) * (bladeHW * 2 - 14);
      const slide = Math.sin(tr.bladeSpin + i * 1.1) * 4.5;
      ctx.strokeStyle = tr.turboActive ? '#fff7c2' : '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(slide - 3, ry - 4);
      ctx.lineTo(slide + 3, ry + 4);
      ctx.stroke();
    }
    ctx.restore();

    // Chunky rear & front tractor tires
    ctx.fillStyle = '#24272b';
    this.roundRectPath(ctx, -22, -25, 22, 10, 4);
    ctx.fill();
    this.roundRectPath(ctx, -22, 15, 22, 10, 4);
    ctx.fill();
    this.roundRectPath(ctx, 10, -21, 14, 8, 3);
    ctx.fill();
    this.roundRectPath(ctx, 10, 13, 14, 8, 3);
    ctx.fill();

    // Gold rims
    ctx.fillStyle = pal.rimGold;
    ctx.fillRect(-16, -23, 10, 6);
    ctx.fillRect(-16, 17, 10, 6);

    // Main chunky tractor hood ("JOHN HARE" green & gold!)
    const bobY = Math.sin(tr.bobPhase) * 1.2;
    this.roundRectPath(ctx, -18, -16 + bobY, 44, 32, 8);
    ctx.fillStyle = tr.turboActive ? '#e09d12' : pal.bodyPrimary;
    ctx.fill();
    ctx.strokeStyle = pal.bodyDark;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Golden racing stripe along hood
    ctx.fillStyle = pal.stripeGold;
    ctx.fillRect(-10, -4 + bobY, 32, 8);

    // Painted "JOHN HARE" badge on hood
    ctx.fillStyle = '#144726';
    ctx.font = '900 6.5px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JOHN HARE', 9, bobY);

    // Exhaust chimney stack on front hood
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(17, -10 + bobY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(17, -10 + bobY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Open cab frame + bobbing bunny driver inside!
    this.roundRectPath(ctx, -17, -12 + bobY, 20, 24, 6);
    ctx.fillStyle = '#1a4227';
    ctx.fill();

    // Bunny driver head & ears peeking out clearly
    const driverBob = Math.sin(time * 10) * (tr.speed > 20 ? 1.8 : 0.7);
    ctx.save();
    ctx.translate(-7, driverBob + bobY);
    ctx.fillStyle = furHex;
    ctx.strokeStyle = '#6e5240';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Expressive bunny ears streaming slightly back
    ctx.beginPath();
    ctx.ellipse(-6, -5.5, 5.8, 2.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-6, 5.5, 5.8, 2.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pink inner ears matching player bunny
    ctx.fillStyle = earHex;
    ctx.beginPath();
    ctx.ellipse(-6.5, -5.5, 3.6, 1.3, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-6.5, 5.5, 3.6, 1.3, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Headlights glowing at front
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath();
    ctx.arc(24, -10 + bobY, 3.2, 0, Math.PI * 2);
    ctx.arc(24, 10 + bobY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBarnSiloTower(
    ctx: CanvasRenderingContext2D,
    grid: FieldGrid,
    time: number,
    pouring: boolean,
  ): void {
    const { silo } = grid;
    const cx = silo.x + silo.width * 0.5;
    const topY = silo.y - 42;

    ctx.save();
    // Tower shadow
    ctx.fillStyle = 'rgba(28, 18, 10, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx + 6, topY + 50, 48, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Red wooden barn base flanking silo
    this.roundRectPath(ctx, cx - 86, topY + 12, 172, 42, 8);
    ctx.fillStyle = '#c83e37';
    ctx.fill();
    ctx.strokeStyle = '#6f1d19';
    ctx.lineWidth = 3;
    ctx.stroke();

    // White barn trim cross
    ctx.strokeStyle = '#fff8ea';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 76, topY + 20, 32, 26);
    ctx.strokeRect(cx + 44, topY + 20, 32, 26);

    // Tall galvanized grain silo dome
    ctx.fillStyle = '#d7dde3';
    ctx.strokeStyle = '#5f6c78';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, topY + 14, 34, Math.PI, 0);
    ctx.lineTo(cx + 34, topY + 52);
    ctx.lineTo(cx - 34, topY + 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wooden chute funnel hanging out toward pad
    const wobble = pouring ? Math.sin(time * 28) * 2.5 : 0;
    ctx.fillStyle = '#8b572a';
    ctx.strokeStyle = '#4a2b10';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 12, topY + 46);
    ctx.lineTo(cx + 12, topY + 46);
    ctx.lineTo(cx + 9 + wobble, topY + 66);
    ctx.lineTo(cx - 9 + wobble, topY + 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Silo sign banner
    this.roundRectPath(ctx, cx - 44, topY - 4, 88, 22, 6);
    ctx.fillStyle = pouring ? '#ffcf38' : '#fff6de';
    ctx.fill();
    ctx.strokeStyle = '#6f3e19';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5c2e0a';
    ctx.font = '900 11px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pouring ? 'BANKING!' : 'BARN SILO', cx, topY + 7);

    ctx.restore();
  }

  private drawSiloPourStream(
    ctx: CanvasRenderingContext2D,
    silo: { x: number; y: number; width: number; chuteX: number; chuteY: number },
    tr: TractorRenderState,
    time: number,
  ): void {
    ctx.save();
    // Cascading golden corn arc from trailer up into the Barn Silo chute!
    for (let i = 0; i < 8; i++) {
      const t = ((time * 3.8 + i * 0.125) % 1);
      const sx = tr.trailerX;
      const sy = tr.trailerY - 6;
      const ex = silo.chuteX;
      const ey = silo.chuteY + 4;
      const cx = (sx + ex) * 0.5;
      const cy = Math.min(sy, ey) - 48;
      const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex;
      const py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey;
      ctx.fillStyle = i % 2 === 0 ? '#ffe052' : '#f5a623';
      ctx.beginPath();
      ctx.ellipse(px, py, 5.5, 4, time * 8 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFlyingCob(ctx: CanvasRenderingContext2D, cob: FlyingCob): void {
    ctx.save();
    ctx.translate(cob.x, cob.y);
    ctx.rotate(cob.progress * Math.PI * 3.5);
    ctx.fillStyle = cob.golden ? '#fff06e' : cob.dew ? '#9cecff' : '#ffd242';
    ctx.strokeStyle = cob.golden ? '#b06400' : '#965c0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, cob.golden ? 7.5 : 5.8, cob.golden ? 4.4 : 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawCrow(ctx: CanvasRenderingContext2D, crow: CrowAgent, time: number): void {
    const wing = Math.sin(crow.flapPhase + time * 18) * (crow.state === 'pecking' ? 3 : 11);
    ctx.save();
    // Ground shadow
    ctx.fillStyle = 'rgba(20, 15, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(crow.x, crow.y + 4, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(crow.x, crow.y - crow.z);
    const face = crow.vx >= 0 ? 1 : -1;
    ctx.scale(face, 1);

    // Flapping wings
    ctx.strokeStyle = '#1e2028';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.quadraticCurveTo(-12, -10 - wing, -18, -2 - wing * 0.6);
    ctx.moveTo(2, -2);
    ctx.quadraticCurveTo(10, -10 - wing, 16, -2 - wing * 0.6);
    ctx.stroke();

    // Glossy dark body
    ctx.fillStyle = '#252936';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Yellow beak & bright eye
    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.moveTo(8, -1);
    ctx.lineTo(15, 1);
    ctx.lineTo(8, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawParticle(ctx: CanvasRenderingContext2D, p: WorldParticle): void {
    const a = Math.max(0, (p.life / p.maxLife) * p.alpha);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y - p.z);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.kind === 'chaff' || p.kind === 'feather') {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'confetti') {
      ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawHayBale(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(28, 18, 8, 0.25)';
    this.roundRectPath(ctx, -22, -11, 44, 28, 6);
    ctx.fill();
    this.roundRectPath(ctx, -22, -14, 44, 26, 6);
    ctx.fillStyle = '#e8b948';
    ctx.fill();
    ctx.strokeStyle = '#996a1c';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#754c12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(-10, 12);
    ctx.moveTo(10, -14);
    ctx.lineTo(10, 12);
    ctx.stroke();
    ctx.restore();
  }

  private drawSpectator(
    ctx: CanvasRenderingContext2D,
    sp: { x: number; y: number; fur: string; earTint: string; shirt: string; phase: number },
    time: number,
    cheering: boolean,
  ): void {
    const hop = Math.abs(Math.sin(time * (cheering ? 9 : 3.2) + sp.phase)) * (cheering ? 9 : 3.5);
    ctx.save();
    ctx.translate(sp.x, sp.y - hop);
    ctx.fillStyle = 'rgba(20, 45, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 12 + hop, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shirt body
    ctx.fillStyle = sp.shirt;
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = sp.fur;
    ctx.beginPath();
    ctx.arc(0, -6, 9, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.ellipse(-4.5, -18, 3.3, 8, -0.15, 0, Math.PI * 2);
    ctx.ellipse(4.5, -18, 3.3, 8, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sp.earTint;
    ctx.beginPath();
    ctx.ellipse(-4.5, -18, 1.7, 5, -0.15, 0, Math.PI * 2);
    ctx.ellipse(4.5, -18, 1.7, 5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawCallout(ctx: CanvasRenderingContext2D, c: FloatingCallout): void {
    const t = 1 - c.life / c.maxLife;
    const alpha = c.life < 0.3 ? Math.max(0, c.life / 0.3) : 1;
    const lift = t * 38;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y - lift);
    ctx.font = '900 15px "Outfit", system-ui, sans-serif';
    const textW = ctx.measureText(c.text).width;
    const pillW = Math.max(70, textW + 22);
    this.roundRectPath(ctx, -pillW * 0.5, -14, pillW, 28, 14);
    ctx.fillStyle = c.bgColor;
    ctx.fill();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = c.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, 0, 1);
    ctx.restore();
  }

  private renderWeighInStage(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    frame: HareVesterRenderFrame,
  ): void {
    const wi = frame.weighIn!;
    const time = frame.time;

    // Warm County Fair barn-stage radial backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#5a331a');
    bg.addColorStop(0.58, '#8a5229');
    bg.addColorStop(1, '#4c2b14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical barn siding planks
    ctx.strokeStyle = 'rgba(30, 14, 4, 0.22)';
    ctx.lineWidth = 3;
    for (let px = 0; px < w; px += 48) {
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }

    // Overhead festive pennant bunting
    const colors = ['#e64a55', '#ffd24a', '#39b86c', '#fff6e0', '#3d9de8'];
    const count = Math.max(10, Math.floor(w / 62));
    for (let i = 0; i < count; i++) {
      const bx = (i / count) * w;
      const bw = w / count;
      const dip = Math.sin((i / count) * Math.PI) * 18;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(bx + 2, 16 + dip);
      ctx.lineTo(bx + bw - 2, 16 + dip);
      ctx.lineTo(bx + bw * 0.5, 58 + dip);
      ctx.closePath();
      ctx.fill();
    }

    // Centered Harvest Scale stage (kept in upper 58% so bottom HTML action/summary bar fits cleanly!)
    const scaleCx = w * 0.5;
    const dialY = Math.min(h * 0.34, 275);
    const dialR = Math.max(76, Math.min(118, Math.min(w, h) * 0.165));
    const bounce = wi.scaleBounce * Math.sin(time * 24) * 5;

    // Animated wooden chute pouring golden corn down onto the scale pan
    ctx.fillStyle = '#a86f38';
    ctx.strokeStyle = '#4f2c0d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(scaleCx - 24, -10);
    ctx.lineTo(scaleCx + 24, -10);
    ctx.lineTo(scaleCx + 18, dialY - dialR - 30);
    ctx.lineTo(scaleCx - 18, dialY - dialR - 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (wi.displayWeightLb < wi.targetWeightLb - 5) {
      for (let i = 0; i < 6; i++) {
        const pt = ((time * 4.5 + i * 0.17) % 1);
        const py = dialY - dialR - 30 + pt * 36;
        ctx.fillStyle = i % 2 === 0 ? '#ffe05a' : '#f5a623';
        ctx.beginPath();
        ctx.ellipse(
          scaleCx + Math.sin(time * 12 + i) * 7,
          py,
          5.5,
          4,
          pt * 3,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }

    // Giant Harvest Scale outer ring
    ctx.save();
    ctx.translate(scaleCx, dialY + bounce);
    ctx.fillStyle = '#3b2413';
    ctx.beginPath();
    ctx.arc(0, 6, dialR + 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e5a92b';
    ctx.strokeStyle = '#6e4008';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, dialR + 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream analog scale face
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(0, 0, dialR, 0, Math.PI * 2);
    ctx.fill();

    // Tick marks (0 to 2000 lb)
    const maxScaleLb = Math.max(1600, Math.ceil(wi.targetWeightLb / 400) * 400);
    const startAng = Math.PI * 0.78;
    const sweepAng = Math.PI * 1.44;
    for (let i = 0; i <= 16; i++) {
      const a = startAng + (i / 16) * sweepAng;
      const major = i % 4 === 0;
      ctx.strokeStyle = major ? '#3b220d' : '#a8967d';
      ctx.lineWidth = major ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (dialR - (major ? 18 : 11)), Math.sin(a) * (dialR - (major ? 18 : 11)));
      ctx.lineTo(Math.cos(a) * (dialR - 5), Math.sin(a) * (dialR - 5));
      ctx.stroke();
    }

    // Rival benchmark notch ("Farmer Barnaby")
    const rivalFrac = Math.min(1, frame.cfg.rivalBenchmarkLb / maxScaleLb);
    const rivalAng = startAng + rivalFrac * sweepAng;
    ctx.strokeStyle = '#d63f58';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rivalAng) * (dialR - 22), Math.sin(rivalAng) * (dialR - 22));
    ctx.lineTo(Math.cos(rivalAng) * (dialR + 2), Math.sin(rivalAng) * (dialR + 2));
    ctx.stroke();

    // Swinging needle
    const frac = Math.min(1, wi.displayWeightLb / maxScaleLb);
    const needleAng = startAng + frac * sweepAng;
    ctx.strokeStyle = '#d63f58';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleAng) * (dialR - 22), Math.sin(needleAng) * (dialR - 22));
    ctx.stroke();

    ctx.fillStyle = '#3b2413';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    // Digital readout plaque right inside lower scale face
    ctx.fillStyle = '#1d3c28';
    this.roundRectPath(ctx, -dialR * 0.62, dialR * 0.2, dialR * 1.24, dialR * 0.44, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd95a';
    ctx.font = `900 ${Math.round(dialR * 0.25)}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(wi.displayWeightLb).toLocaleString()} lb`, 0, dialR * 0.42);

    ctx.fillStyle = '#5c422a';
    ctx.font = `800 ${Math.round(dialR * 0.11)}px "Outfit", system-ui, sans-serif`;
    ctx.fillText('HARVEST WEIGHT', 0, -dialR * 0.42);

    ctx.restore();

    // Stamped County Fair Ribbons drawn crisp right below the scale dial
    const ribbonY = dialY + dialR + 48;
    const gap = Math.min(18, w * 0.02);
    const cardW = Math.min(156, (w - 48 - gap * 3) / 4);
    const totalW = cardW * 4 + gap * 3;
    const startX = (w - totalW) * 0.5;
    for (let i = 0; i < wi.ribbons.length; i++) {
      const rb = wi.ribbons[i];
      const shown = i < wi.revealedRibbons;
      const pal = getRibbonPalette(shown ? rb.tier : 'none');
      const rx = startX + i * (cardW + gap);
      const pop = shown ? 1 : 0.92;
      ctx.save();
      ctx.translate(rx + cardW * 0.5, ribbonY + 34);
      ctx.scale(pop, pop);
      ctx.globalAlpha = shown ? 1 : 0.45;
      this.roundRectPath(ctx, -cardW * 0.5, -34, cardW, 70, 14);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = shown && rb.unlocked ? 3.5 : 2;
      ctx.stroke();

      // Rosette badge dot
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(0, -18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shown ? pal.label : '?', 0, -17.5);

      ctx.fillStyle = pal.text;
      ctx.font = '800 11px "Outfit", system-ui, sans-serif';
      ctx.fillText(rb.title, 0, 4);
      ctx.font = '900 13px "Outfit", system-ui, sans-serif';
      ctx.fillText(shown ? rb.valueText : '—', 0, 22);
      ctx.restore();
    }

    // Celebratory confetti particles in front of stage
    for (let i = 0; i < frame.particles.length; i++) {
      this.drawParticle(ctx, frame.particles[i]);
    }
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }
}
