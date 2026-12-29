import { BunnyAppearance, FUR_PALETTES } from '../types';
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

export interface HareVesterCamera {
  x: number;
  y: number;
  zoom: number;
}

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
  bumpRecoilTimer: number;
  cutPulse: number;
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
  camera: HareVesterCamera;
  tractor: TractorRenderState;
  appearance: BunnyAppearance;
  goldenEvent: GoldenClusterEvent | null;
  crows: CrowAgent[];
  flyingCobs: FlyingCob[];
  particles: WorldParticle[];
  hornWaves: HornWave[];
  callouts: FloatingCallout[];
  siloPourActive: boolean;
  weighIn: WeighInRenderState | null;
  showMiniMap: boolean;
}

const BORDER_PAD = 160;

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

    // 1. Lush sunny meadow surrounding the fenced farm field
    const meadowGrad = ctx.createLinearGradient(0, 0, 0, H);
    meadowGrad.addColorStop(0, '#78c966');
    meadowGrad.addColorStop(0.5, '#68ba5b');
    meadowGrad.addColorStop(1, '#58a84f');
    ctx.fillStyle = meadowGrad;
    ctx.fillRect(0, 0, W, H);

    // Soft meadow grass mottling & sunlit patches
    ctx.fillStyle = 'rgba(255, 250, 200, 0.14)';
    for (let i = 0; i < 150; i++) {
      const gx = (i * 211) % W;
      const gy = (i * 127) % H;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 36 + (i % 4) * 14, 17 + (i % 3) * 8, (i % 5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Warm tilled soil shaped to the course's unique field polygon!
    ctx.save();
    ctx.translate(BORDER_PAD, BORDER_PAD);

    const tracePerimeter = () => {
      const pts = grid.perimeter;
      if (pts.length < 3) {
        this.roundRectPath(ctx, 0, 0, grid.width, grid.height, 20);
        return;
      }
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
    };

    // Soft earthy soil border halo
    tracePerimeter();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#5c3c22';
    ctx.stroke();

    tracePerimeter();
    const soilGrad = ctx.createLinearGradient(0, 0, 0, grid.height);
    soilGrad.addColorStop(0, grid.soilColors[0]);
    soilGrad.addColorStop(0.5, grid.soilColors[1]);
    soilGrad.addColorStop(1, grid.soilColors[2]);
    ctx.fillStyle = soilGrad;
    ctx.fill();
    ctx.clip();

    // Tilled dirt furrow stripes
    for (let y = 0; y < grid.height; y += 26) {
      ctx.fillStyle =
        Math.floor(y / 26) % 2 === 0
          ? 'rgba(58, 34, 14, 0.16)'
          : 'rgba(218, 173, 118, 0.11)';
      ctx.fillRect(0, y, grid.width, 13);
    }

    // Soft soil pebbles for texture
    for (let i = 0; i < 240; i++) {
      const sx = (i * 97 + 13) % grid.width;
      const sy = (i * 61 + 29) % grid.height;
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
    ctx.font = '800 13px "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SILO DROP-OFF', silo.x + silo.width * 0.5, silo.y + silo.height * 0.58);

    // 4. Stamp wildflowers outside the soil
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

    // 5. Split-rail wooden fence around the shaped field perimeter
    this.drawFencePerimeter(ctx, grid);

    // 6. Optional scenic Duck Pond cove or Central Lily Pond Island!
    if (grid.pond) {
      this.drawPondStatic(ctx, grid.pond);
    }
  }

  private drawPondStatic(
    ctx: CanvasRenderingContext2D,
    pond: { x: number; y: number; rx: number; ry: number; isInterior: boolean },
  ): void {
    ctx.save();
    ctx.translate(BORDER_PAD + pond.x, BORDER_PAD + pond.y);

    // Lush grassy/sandy shore bank
    ctx.fillStyle = pond.isInterior ? '#65b357' : '#d6c18f';
    ctx.beginPath();
    ctx.ellipse(0, 0, pond.rx + 18, pond.ry + 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm sandy bank edge
    ctx.fillStyle = '#e0cc9b';
    ctx.beginPath();
    ctx.ellipse(0, 0, pond.rx + 8, pond.ry + 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sparkling turquoise pond water
    const waterGrad = ctx.createRadialGradient(-pond.rx * 0.2, -pond.ry * 0.25, 10, 0, 0, pond.rx);
    waterGrad.addColorStop(0, '#64d8f5');
    waterGrad.addColorStop(0.55, '#33b5de');
    waterGrad.addColorStop(1, '#1d8ab8');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner shallow water ring
    ctx.strokeStyle = 'rgba(225, 252, 255, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, pond.rx - 10, pond.ry - 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Cute green lily pads + pink lotus flowers
    const pads = [
      { x: -pond.rx * 0.42, y: -pond.ry * 0.18, r: 15, ang: 0.5, flower: true },
      { x: pond.rx * 0.36, y: pond.ry * 0.22, r: 17, ang: 2.2, flower: true },
      { x: -pond.rx * 0.1, y: pond.ry * 0.36, r: 13, ang: 4.1, flower: false },
      { x: pond.rx * 0.24, y: -pond.ry * 0.34, r: 14, ang: 1.4, flower: false },
    ];
    for (const pad of pads) {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.ang);
      ctx.fillStyle = '#3da34d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, pad.r, 0.28, Math.PI * 2 - 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#257034';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (pad.flower) {
        ctx.fillStyle = '#ff9ec2';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 4, Math.sin(a) * 4, 4.5, 2.5, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffe052';
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Small decorative wooden posts ringing an interior island pond
    if (pond.isInterior) {
      const postCount = 16;
      for (let i = 0; i < postCount; i++) {
        const th = (i / postCount) * Math.PI * 2;
        const px = Math.cos(th) * (pond.rx + 12);
        const py = Math.sin(th) * (pond.ry + 11);
        ctx.fillStyle = '#6f4219';
        ctx.fillRect(px - 4, py - 10, 8, 14);
        ctx.fillStyle = '#c48d53';
        ctx.fillRect(px - 3, py - 11, 6, 4);
      }
    }

    ctx.restore();
  }

  public stampStubble(grid: FieldGrid, col: number, row: number): void {
    const ctx = this.groundCtx;
    const wx = BORDER_PAD + (col + 0.5) * grid.cellW;
    const wy = BORDER_PAD + (row + 0.5) * grid.cellH;
    ctx.save();
    ctx.translate(wx, wy);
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

    // Seamless sunlit outer meadow gradient (zero hard edges on any ultra-wide or tall aspect ratio)
    const outerGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
    outerGrad.addColorStop(0, '#78c966');
    outerGrad.addColorStop(0.5, '#68ba5b');
    outerGrad.addColorStop(1, '#58a84f');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, viewportW, viewportH);

    const { camera, grid, time, goldenEvent, tractor, cfg } = frame;
    const scale = camera.zoom;
    const viewOriginX = viewportW * 0.5 - camera.x * scale;
    const viewOriginY = viewportH * 0.5 - camera.y * scale;

    // Visible world rectangle in field-interior coordinates (used for fast frustum culling)
    const visLeft = camera.x - (viewportW * 0.5) / scale;
    const visRight = camera.x + (viewportW * 0.5) / scale;
    const visTop = camera.y - (viewportH * 0.5) / scale;
    const visBottom = camera.y + (viewportH * 0.5) / scale;

    ctx.save();
    ctx.translate(viewOriginX, viewOriginY);
    ctx.scale(scale, scale);

    // Cached static terrain + permanent golden stubble
    ctx.drawImage(this.groundCanvas, -BORDER_PAD, -BORDER_PAD);
    // Cached fading tire tracks layer
    ctx.drawImage(this.trackCanvas, -BORDER_PAD, -BORDER_PAD);

    // Subtle animated pond water shimmer
    if (grid.pond) {
      const pd = grid.pond;
      ctx.save();
      ctx.translate(pd.x, pd.y);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const phase = (time * 0.45 + i * 0.33) % 1;
        ctx.globalAlpha = (1 - phase) * 0.45;
        ctx.beginPath();
        ctx.ellipse(
          Math.sin(i * 2.1) * pd.rx * 0.25,
          Math.cos(i * 1.7) * pd.ry * 0.2,
          10 + phase * 34,
          6 + phase * 20,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.restore();
    }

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
      const pulse = 0.72 + Math.sin(time * 6.5) * 0.22;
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

    // 4. Horn acoustic rings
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
        this.drawSpectator(
          ctx,
          grid.spectators[i],
          time,
          tractor.turboActive || frame.siloPourActive,
        );
      }
    }

    // 7. Y-SORTED WORLD ENTITIES (frustum-culled cornstalk rows, rocks, tractor + trailer, silo tower)
    const tractorSortY = tractor.y;
    const trailerSortY = tractor.trailerY;
    const siloSortY = grid.silo.y + 18;

    let tractorDrawn = false;
    let trailerDrawn = false;
    let siloDrawn = false;

    const tryDrawActorsUpTo = (maxY: number) => {
      if (!siloDrawn && siloSortY <= maxY) {
        this.drawBarnSiloTower(ctx, grid, time, frame.siloPourActive, tractor.trailerPct);
        siloDrawn = true;
      }
      if (!tractorDrawn && !trailerDrawn && Math.min(tractorSortY, trailerSortY) <= maxY) {
        if (trailerSortY <= tractorSortY && trailerSortY <= maxY) {
          this.drawTrailer(ctx, tractor, cfg, time);
          trailerDrawn = true;
        }
        if (tractorSortY <= maxY) {
          if (!trailerDrawn) {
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

    const { cols, rows, cellW, cellH, cells, windPhase, tint, rattle } = grid;
    const minVisibleRow = Math.max(0, Math.floor((visTop - 42) / cellH));
    const maxVisibleRow = Math.min(rows - 1, Math.ceil((visBottom + 42) / cellH));
    const minVisibleCol = Math.max(0, Math.floor((visLeft - 36) / cellW));
    const maxVisibleCol = Math.min(cols - 1, Math.ceil((visRight + 36) / cellW));

    for (let r = minVisibleRow; r <= maxVisibleRow; r++) {
      const rowBaseY = (r + 0.5) * cellH;
      tryDrawActorsUpTo(rowBaseY);

      for (let ri = 0; ri < grid.rocks.length; ri++) {
        const rk = grid.rocks[ri];
        if (!rk.smashed && rk.y >= r * cellH && rk.y < (r + 1) * cellH) {
          const distToTractor = Math.hypot(rk.x - tractor.x, rk.y - tractor.y);
          this.drawRock(ctx, rk, distToTractor, time);
        }
      }

      for (let c = minVisibleCol; c <= maxVisibleCol; c++) {
        const idx = r * cols + c;
        const st = cells[idx];
        if (st !== CornCellState.Stalk && st !== CornCellState.Golden) continue;
        const wx = (c + 0.5) * cellW;
        const sway =
          Math.sin(time * 2.2 + windPhase[idx]) * 3.2 +
          (rattle[idx] > 0.01 ? Math.sin(time * 38 + idx) * rattle[idx] * 6.0 : 0);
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

    // 10. Particles
    for (let i = 0; i < frame.particles.length; i++) {
      this.drawParticle(ctx, frame.particles[i]);
    }

    // 11. Swooping & pecking crows
    for (let i = 0; i < frame.crows.length; i++) {
      this.drawCrow(ctx, frame.crows[i], time);
    }

    // 12. Subtle rotating windmill shadow sweeping diagonally across the farm
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#1b3818';
    ctx.translate(grid.width * 0.86, grid.height * 0.25);
    ctx.rotate(time * 0.28);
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
        this.drawSpectator(
          ctx,
          grid.spectators[i],
          time,
          tractor.turboActive || frame.siloPourActive,
        );
      }
    }

    // 14. Near-tractor Silo directional chevron when trailer >= 70% full
    if (tractor.trailerPct >= 0.7 && !tractor.dumping && frame.phase === 'running') {
      const targetX = grid.silo.x + grid.silo.width * 0.5;
      const targetY = grid.silo.y + grid.silo.height * 0.55;
      const dist = Math.hypot(targetX - tractor.x, targetY - tractor.y);
      if (dist > 130) {
        const ang = Math.atan2(targetY - tractor.y, targetX - tractor.x);
        const ax = tractor.x + Math.cos(ang) * 74;
        const ay = tractor.y + Math.sin(ang) * 74;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        const pulse = 1 + Math.sin(time * 9) * 0.12;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = tractor.trailerPct >= 0.995 ? '#ff5b4a' : '#ffcf38';
        ctx.strokeStyle = '#5c3108';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-9, -10);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 10);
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

    ctx.restore(); // end world camera space

    // 16. Screen-space diegetic compass edge pointers & desktop-only compact mini-field radar!
    if (frame.phase === 'running') {
      this.drawOffscreenPointers(ctx, viewportW, viewportH, frame, viewOriginX, viewOriginY, scale);

      if (frame.showMiniMap) {
        const visibleFieldAreaRatio =
          Math.min(1, (visRight - visLeft) / grid.width) *
          Math.min(1, (visBottom - visTop) / grid.height);
        if (visibleFieldAreaRatio < 0.84) {
          this.drawMiniFieldRadar(ctx, viewportW, viewportH, frame);
        }
      }
    }
  }

  private drawOffscreenPointers(
    ctx: CanvasRenderingContext2D,
    vw: number,
    vh: number,
    frame: HareVesterRenderFrame,
    originX: number,
    originY: number,
    scale: number,
  ): void {
    const { grid, tractor, goldenEvent, crows, time } = frame;
    const isShort = vh < 500;
    const padTop = isShort ? 54 : 68;
    const padBottom = isShort ? 78 : 96;
    const padX = 32;

    const project = (wx: number, wy: number) => ({
      sx: originX + wx * scale,
      sy: originY + wy * scale,
    });

    const isOffscreen = (sx: number, sy: number) =>
      sx < 12 || sx > vw - 12 || sy < padTop - 10 || sy > vh - padBottom + 10;

    const drawEdgeBadge = (
      wx: number,
      wy: number,
      label: string,
      bg: string,
      border: string,
      textCol: string,
      pulseBoost = false,
    ) => {
      const { sx, sy } = project(wx, wy);
      if (!isOffscreen(sx, sy)) return;

      const cx = vw * 0.5;
      const cy = vh * 0.5;
      const ang = Math.atan2(sy - cy, sx - cx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      const minX = padX;
      const maxX = vw - padX;
      const minY = padTop;
      const maxY = vh - padBottom;

      // Intersect ray from screen center with padded screen box
      let tMax = Infinity;
      if (cos > 0.001) tMax = Math.min(tMax, (maxX - cx) / cos);
      else if (cos < -0.001) tMax = Math.min(tMax, (minX - cx) / cos);
      if (sin > 0.001) tMax = Math.min(tMax, (maxY - cy) / sin);
      else if (sin < -0.001) tMax = Math.min(tMax, (minY - cy) / sin);

      const px = Math.max(minX, Math.min(maxX, cx + cos * tMax));
      const py = Math.max(minY, Math.min(maxY, cy + sin * tMax));

      ctx.save();
      ctx.translate(px, py);
      const s = pulseBoost ? 1 + Math.sin(time * 8) * 0.06 : 1;
      ctx.scale(s, s);

      // Directional arrow tip pointing outside
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = border;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(11, -7);
      ctx.lineTo(11, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.font = '800 10px "Nunito", system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      const bw = Math.max(46, tw + 16);
      const bh = 22;
      this.roundRectPath(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 11);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = textCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    };

    // 1. Barn Silo beacon whenever player is carrying corn
    if (tractor.trailerPct >= 0.32 && !tractor.dumping) {
      const siloCx = grid.silo.x + grid.silo.width * 0.5;
      const siloCy = grid.silo.y + grid.silo.height * 0.5;
      const full = tractor.trailerPct >= 0.995;
      const high = tractor.trailerPct >= 0.7;
      drawEdgeBadge(
        siloCx,
        siloCy,
        full ? 'SILO x2!' : high ? 'SILO x1.5' : 'SILO',
        full ? '#fee2e2' : high ? '#fef3c7' : '#fdfaf2',
        full ? '#dc2626' : high ? '#d97706' : '#85582d',
        full ? '#991b1b' : high ? '#92400e' : '#5c3412',
        high,
      );
    }

    // 2. Active Golden Corn cluster beacon
    if (goldenEvent) {
      drawEdgeBadge(
        goldenEvent.x,
        goldenEvent.y,
        `GOLD ${Math.ceil(goldenEvent.timeLeft)}s`,
        '#fff7d1',
        '#e09a0b',
        '#784300',
        true,
      );
    }

    // 3. Nearest active pecking/incoming crow flock
    const activeCrow = crows.find((c) => c.state !== 'scattered');
    if (activeCrow) {
      drawEdgeBadge(
        activeCrow.x,
        activeCrow.y,
        'CROWS',
        '#eef2f7',
        '#475569',
        '#1e293b',
        false,
      );
    }
  }

  private drawMiniFieldRadar(
    ctx: CanvasRenderingContext2D,
    vw: number,
    vh: number,
    frame: HareVesterRenderFrame,
  ): void {
    const { grid, tractor, goldenEvent, crows, time } = frame;
    const isShort = vh < 500;
    const mapW = isShort ? 78 : 92;
    const mapH = Math.round(mapW * (grid.height / grid.width));
    const padRight = 12;
    const x = vw - mapW - padRight;
    const y = isShort ? 56 : 66;

    ctx.save();
    ctx.translate(x, y);

    // Subtle translucent farm radar frame
    this.roundRectPath(ctx, -4, -4, mapW + 8, mapH + 8, 10);
    ctx.fillStyle = 'rgba(253, 250, 242, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Soil base
    this.roundRectPath(ctx, 0, 0, mapW, mapH, 6);
    ctx.fillStyle = '#8b5f39';
    ctx.fill();

    // Uncut corn cells sampled every 2x2 for crisp clarity & minimal draw cost
    const sx = mapW / grid.cols;
    const sy = mapH / grid.rows;
    for (let r = 0; r < grid.rows; r += 2) {
      for (let c = 0; c < grid.cols; c += 2) {
        const st = grid.cells[r * grid.cols + c];
        if (st === CornCellState.Stalk) {
          ctx.fillStyle = '#48b54f';
          ctx.fillRect(c * sx, r * sy, sx * 2.1, sy * 2.1);
        } else if (st === CornCellState.Golden) {
          ctx.fillStyle = '#ffd23f';
          ctx.fillRect(c * sx, r * sy, sx * 2.3, sy * 2.3);
        }
      }
    }

    // Barn Silo marker at top center
    const siloRx = ((grid.silo.x + grid.silo.width * 0.5) / grid.width) * mapW;
    const siloRy = ((grid.silo.y + grid.silo.height * 0.45) / grid.height) * mapH;
    ctx.fillStyle = '#d9382e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.fillRect(siloRx - 6, siloRy - 3.5, 12, 7);
    ctx.strokeRect(siloRx - 6, siloRy - 3.5, 12, 7);

    // Golden Corn pulse dot
    if (goldenEvent) {
      const gx = (goldenEvent.x / grid.width) * mapW;
      const gy = (goldenEvent.y / grid.height) * mapH;
      const pulse = 3.5 + Math.sin(time * 8) * 1.2;
      ctx.fillStyle = '#ffcf38';
      ctx.strokeStyle = '#7a4b00';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, gy, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Crows dots
    ctx.fillStyle = '#1e293b';
    for (let i = 0; i < crows.length; i++) {
      if (crows[i].state === 'scattered') continue;
      const cx = Math.max(2, Math.min(mapW - 2, (crows[i].x / grid.width) * mapW));
      const cy = Math.max(2, Math.min(mapH - 2, (crows[i].y / grid.height) * mapH));
      ctx.beginPath();
      ctx.arc(cx, cy, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player tractor arrow
    const tx = (tractor.x / grid.width) * mapW;
    const ty = (tractor.y / grid.height) * mapH;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(tractor.angle);
    ctx.fillStyle = tractor.turboActive ? '#ffcf38' : '#ffffff';
    ctx.strokeStyle = '#15542b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-4, -3.6);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawFencePerimeter(ctx: CanvasRenderingContext2D, grid: FieldGrid): void {
    ctx.save();
    ctx.translate(BORDER_PAD, BORDER_PAD);
    const pts = grid.perimeter;
    if (pts.length < 3) {
      ctx.restore();
      return;
    }

    const gapL = grid.silo.x - 16;
    const gapR = grid.silo.x + grid.silo.width + 16;
    const isSiloGate = (px: number, py: number) => py < 85 && px > gapL && px < gapR;

    const drawRailSegment = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = 'rgba(35, 22, 10, 0.22)';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 6);
      ctx.lineTo(x2, y2 + 6);
      ctx.stroke();

      ctx.strokeStyle = '#8b5a2f';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#b9834b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 7);
      ctx.lineTo(x2, y2 - 7);
      ctx.stroke();
    };

    const drawPost = (px: number, py: number) => {
      ctx.fillStyle = '#6f4219';
      ctx.fillRect(px - 5, py - 17, 10, 22);
      ctx.fillStyle = '#c48d53';
      ctx.fillRect(px - 4, py - 18, 8, 5);
    };

    // Compute slightly outward-offset fence ring following any shaped field polygon!
    const fencePts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const curr = pts[i];
      const next = pts[(i + 1) % pts.length];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const outX = dy / len;
      const outY = -dx / len;
      fencePts.push({ x: curr.x + outX * 9, y: curr.y + outY * 9 });
    }

    for (let i = 0; i < fencePts.length; i++) {
      const a = fencePts[i];
      const b = fencePts[(i + 1) % fencePts.length];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      if (isSiloGate(mx, my)) continue;
      drawRailSegment(a.x, a.y, b.x, b.y);
    }

    let accumDist = 0;
    const postSpacing = 62;
    for (let i = 0; i < fencePts.length; i++) {
      const a = fencePts[i];
      const b = fencePts[(i + 1) % fencePts.length];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      if (accumDist >= postSpacing || i === 0) {
        if (!isSiloGate(a.x, a.y)) {
          drawPost(a.x, a.y);
        }
        accumDist = 0;
      }
      accumDist += segLen;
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
    ctx.fillStyle = 'rgba(34, 22, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 6, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const stemBase = golden
      ? '#d19b1e'
      : tintIdx === 0
        ? '#2f8235'
        : tintIdx === 1
          ? '#399640'
          : '#42a346';
    const leafCol = golden
      ? '#f2c33a'
      : tintIdx === 0
        ? '#4fb348'
        : tintIdx === 1
          ? '#5bc44f'
          : '#65cc58';

    ctx.strokeStyle = stemBase;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.quadraticCurveTo(x + sway * 0.45, y - 10, x + sway, y - 24);
    ctx.stroke();

    ctx.strokeStyle = leafCol;
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.28, y - 5);
    ctx.quadraticCurveTo(x - 12 + sway * 0.4, y - 11, x - 14 + sway * 0.55, y - 2);
    ctx.moveTo(x + sway * 0.35, y - 10);
    ctx.quadraticCurveTo(x + 12 + sway * 0.5, y - 16, x + 14 + sway * 0.65, y - 6);
    ctx.stroke();

    const cobX = x + sway * 0.5 + (tintIdx === 1 ? -4 : 4);
    const cobY = y - 11;
    ctx.fillStyle = golden ? '#ffe86e' : '#ffd242';
    ctx.beginPath();
    ctx.ellipse(cobX, cobY, 4.4, 7.2, tintIdx === 1 ? -0.35 : 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = golden ? '#b86e00' : '#a86b11';
    ctx.lineWidth = 1.2;
    ctx.stroke();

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

    if (distToTractor < 135) {
      const glow = 0.45 + Math.sin(time * 10) * 0.28;
      ctx.strokeStyle = `rgba(255, 110, 90, ${glow})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(30, 20, 10, 0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 6, radius * 1.05, radius * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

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
      tr.trailerPct >= 0.75 ? Math.sin(time * 12) * (tr.trailerPct - 0.7) * 0.1 : 0;

    ctx.save();
    ctx.translate(tr.trailerX, tr.trailerY);
    ctx.rotate(tr.trailerAngle + wobble);

    ctx.fillStyle = 'rgba(28, 16, 6, 0.34)';
    this.roundRectPath(ctx, -26, -15, 52, 36, 7);
    ctx.fill();

    ctx.fillStyle = '#2b2d30';
    ctx.fillRect(-14, -22, 16, 7);
    ctx.fillRect(-14, 15, 16, 7);
    ctx.fillStyle = pal.rimGold;
    ctx.fillRect(-10, -20, 8, 3);
    ctx.fillRect(-10, 17, 8, 3);

    this.roundRectPath(ctx, -25, -18, 50, 36, 6);
    ctx.fillStyle = pal.trailerTrim;
    ctx.fill();
    this.roundRectPath(ctx, -21, -14, 42, 28, 4);
    ctx.fillStyle = '#4e2c12';
    ctx.fill();

    ctx.strokeStyle = pal.trailerWood;
    ctx.lineWidth = 4;
    this.roundRectPath(ctx, -23, -16, 46, 32, 5);
    ctx.stroke();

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

      if (p >= 0.92) {
        const spAlpha = 0.6 + Math.sin(time * 10) * 0.35;
        ctx.fillStyle = `rgba(255, 255, 220, ${spAlpha})`;
        ctx.beginPath();
        ctx.arc(Math.sin(time * 5) * 11, liftY - 9, 4.2, 0, Math.PI * 2);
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
    ctx.rotate(tr.angle + tr.steerTilt * 0.13);

    // Subtle local tactile scale pulse when cutting thick corn (zero camera shake!)
    const localScale = 1 + tr.cutPulse * 0.025;
    ctx.scale(localScale, localScale);

    if (tr.dewBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(130, 228, 255, 0.75)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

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

    ctx.fillStyle = pal.rimGold;
    ctx.fillRect(-16, -23, 10, 6);
    ctx.fillRect(-16, 17, 10, 6);

    const bobY = Math.sin(tr.bobPhase) * 1.0;
    this.roundRectPath(ctx, -18, -16 + bobY, 44, 32, 8);
    ctx.fillStyle = tr.turboActive ? '#e09d12' : pal.bodyPrimary;
    ctx.fill();
    ctx.strokeStyle = pal.bodyDark;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = pal.stripeGold;
    ctx.fillRect(-10, -4 + bobY, 32, 8);

    ctx.fillStyle = '#144726';
    ctx.font = '900 6.5px "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JOHN HARE', 9, bobY);

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(17, -10 + bobY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(17, -10 + bobY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    this.roundRectPath(ctx, -17, -12 + bobY, 20, 24, 6);
    ctx.fillStyle = '#1a4227';
    ctx.fill();

    const driverBob = Math.sin(time * 9) * (tr.speed > 20 ? 1.5 : 0.6);
    ctx.save();
    ctx.translate(-7, driverBob + bobY);
    ctx.fillStyle = furHex;
    ctx.strokeStyle = '#6e5240';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-6, -5.5, 5.8, 2.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-6, 5.5, 5.8, 2.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = earHex;
    ctx.beginPath();
    ctx.ellipse(-6.5, -5.5, 3.6, 1.3, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-6.5, 5.5, 3.6, 1.3, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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
    trailerPct: number,
  ): void {
    const { silo } = grid;
    const cx = silo.x + silo.width * 0.5;
    const topY = silo.y - 42;

    ctx.save();
    ctx.fillStyle = 'rgba(28, 18, 10, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx + 6, topY + 50, 48, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inviting pad highlight pulse when trailer >= 70%
    if (trailerPct >= 0.7 && !pouring) {
      const pulse = 0.22 + Math.sin(time * 6) * 0.12;
      ctx.fillStyle = `rgba(255, 207, 56, ${pulse})`;
      this.roundRectPath(ctx, silo.x + 8, silo.y + 8, silo.width - 16, silo.height - 16, 10);
      ctx.fill();
    }

    this.roundRectPath(ctx, cx - 86, topY + 12, 172, 42, 8);
    ctx.fillStyle = '#c83e37';
    ctx.fill();
    ctx.strokeStyle = '#6f1d19';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#fff8ea';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 76, topY + 20, 32, 26);
    ctx.strokeRect(cx + 44, topY + 20, 32, 26);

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

    const wobble = pouring ? Math.sin(time * 24) * 2.2 : 0;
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

    this.roundRectPath(ctx, cx - 44, topY - 4, 88, 22, 6);
    ctx.fillStyle = pouring ? '#ffcf38' : '#fff6de';
    ctx.fill();
    ctx.strokeStyle = '#6f3e19';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5c2e0a';
    ctx.font = '900 11px "Nunito", system-ui, sans-serif';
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
    for (let i = 0; i < 8; i++) {
      const t = (time * 3.8 + i * 0.125) % 1;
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
    ctx.fillStyle = 'rgba(20, 15, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(crow.x, crow.y + 4, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(crow.x, crow.y - crow.z);
    const face = crow.vx >= 0 ? 1 : -1;
    ctx.scale(face, 1);

    ctx.strokeStyle = '#1e2028';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.quadraticCurveTo(-12, -10 - wing, -18, -2 - wing * 0.6);
    ctx.moveTo(2, -2);
    ctx.quadraticCurveTo(10, -10 - wing, 16, -2 - wing * 0.6);
    ctx.stroke();

    ctx.fillStyle = '#252936';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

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
    ctx.fillStyle = sp.shirt;
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sp.fur;
    ctx.beginPath();
    ctx.arc(0, -6, 9, 0, Math.PI * 2);
    ctx.fill();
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
    const lift = t * 36;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y - lift);
    ctx.font = '800 14px "Nunito", system-ui, sans-serif';
    const textW = ctx.measureText(c.text).width;
    const pillW = Math.max(66, textW + 20);
    this.roundRectPath(ctx, -pillW * 0.5, -13, pillW, 26, 13);
    ctx.fillStyle = c.bgColor;
    ctx.fill();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2.4;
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
    const isCompactLandscape = w > h && h < 520;

    // Warm County Fair barn-stage backdrop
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
    const count = Math.max(8, Math.floor(w / 64));
    const flagDrop = isCompactLandscape ? 30 : 42;
    for (let i = 0; i < count; i++) {
      const bx = (i / count) * w;
      const bw = w / count;
      const dip = Math.sin((i / count) * Math.PI) * (isCompactLandscape ? 10 : 16);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(bx + 2, 10 + dip);
      ctx.lineTo(bx + bw - 2, 10 + dip);
      ctx.lineTo(bx + bw * 0.5, 10 + flagDrop + dip);
      ctx.closePath();
      ctx.fill();
    }

    // Responsive Harvest Scale positioning:
    // - Short landscape phone: sits cleanly on the left 36% of the screen so ribbons/actions sit on the right
    // - Portrait phone & desktop: sits in the upper visual stage so HTML ribbons & summary sit cleanly below
    const scaleCx = isCompactLandscape ? w * 0.21 : w * 0.5;
    const dialR = isCompactLandscape
      ? Math.max(58, Math.min(92, Math.min(w * 0.14, h * 0.28)))
      : Math.max(66, Math.min(108, Math.min(w * 0.22, h * 0.155)));
    const dialY = isCompactLandscape
      ? Math.max(dialR + 48, h * 0.54)
      : Math.max(dialR + 58, Math.min(h * 0.25, 200));

    const bounce = wi.scaleBounce * Math.sin(time * 20) * 3.5;

    // Wooden pouring chute above scale
    ctx.fillStyle = '#a86f38';
    ctx.strokeStyle = '#4f2c0d';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(scaleCx - 20, -10);
    ctx.lineTo(scaleCx + 20, -10);
    ctx.lineTo(scaleCx + 15, dialY - dialR - 22);
    ctx.lineTo(scaleCx - 15, dialY - dialR - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (wi.displayWeightLb < wi.targetWeightLb - 5) {
      for (let i = 0; i < 6; i++) {
        const pt = (time * 4.5 + i * 0.17) % 1;
        const py = dialY - dialR - 22 + pt * 26;
        ctx.fillStyle = i % 2 === 0 ? '#ffe05a' : '#f5a623';
        ctx.beginPath();
        ctx.ellipse(
          scaleCx + Math.sin(time * 12 + i) * 6,
          py,
          5,
          3.6,
          pt * 3,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }

    // Giant Brass Harvest Scale
    ctx.save();
    ctx.translate(scaleCx, dialY + bounce);
    ctx.fillStyle = '#3b2413';
    ctx.beginPath();
    ctx.arc(0, 6, dialR + 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e5a92b';
    ctx.strokeStyle = '#6e4008';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, dialR + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(0, 0, dialR, 0, Math.PI * 2);
    ctx.fill();

    const maxScaleLb = Math.max(1600, Math.ceil(wi.targetWeightLb / 400) * 400);
    const startAng = Math.PI * 0.78;
    const sweepAng = Math.PI * 1.44;
    for (let i = 0; i <= 16; i++) {
      const a = startAng + (i / 16) * sweepAng;
      const major = i % 4 === 0;
      ctx.strokeStyle = major ? '#3b220d' : '#a8967d';
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(
        Math.cos(a) * (dialR - (major ? 15 : 9)),
        Math.sin(a) * (dialR - (major ? 15 : 9)),
      );
      ctx.lineTo(Math.cos(a) * (dialR - 4), Math.sin(a) * (dialR - 4));
      ctx.stroke();
    }

    // Rival benchmark notch
    const rivalFrac = Math.min(1, frame.cfg.rivalBenchmarkLb / maxScaleLb);
    const rivalAng = startAng + rivalFrac * sweepAng;
    ctx.strokeStyle = '#d63f58';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rivalAng) * (dialR - 19), Math.sin(rivalAng) * (dialR - 19));
    ctx.lineTo(Math.cos(rivalAng) * (dialR + 2), Math.sin(rivalAng) * (dialR + 2));
    ctx.stroke();

    // Swinging needle
    const frac = Math.min(1, wi.displayWeightLb / maxScaleLb);
    const needleAng = startAng + frac * sweepAng;
    ctx.strokeStyle = '#d63f58';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleAng) * (dialR - 18), Math.sin(needleAng) * (dialR - 18));
    ctx.stroke();

    ctx.fillStyle = '#3b2413';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Digital weight plaque inside lower scale face
    ctx.fillStyle = '#1d3c28';
    this.roundRectPath(ctx, -dialR * 0.64, dialR * 0.2, dialR * 1.28, dialR * 0.44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd95a';
    ctx.font = `400 ${Math.max(14, Math.round(dialR * 0.26))}px "Lilita One", "Nunito", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(wi.displayWeightLb).toLocaleString()} lb`, 0, dialR * 0.42);

    ctx.fillStyle = '#5c422a';
    ctx.font = `800 ${Math.max(9, Math.round(dialR * 0.11))}px "Nunito", system-ui, sans-serif`;
    ctx.fillText('HARVEST WEIGHT', 0, -dialR * 0.4);
    ctx.restore();

    // Celebratory confetti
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
