import { BunnyAppearance, FUR_PALETTES } from '../types';
import {
  BlockDef,
  BurrowHoleDef,
  CarrotSliceDef,
  CheckpointDef,
  EnemyDef,
  FloatingCallout,
  GoldenCloverDef,
  Particle,
  PlatformDef,
  PowerUpEntity,
  RoomData,
  StageThemeId,
  SunflowerGoalDef,
} from './types';

export interface PlayerRenderState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  isSprinting: boolean;
  isSkidding: boolean;
  isSlamming: boolean;
  isHoldingGoal: boolean;
  hasRadish: boolean;
  zoomieTimeLeft: number;
  invulnTimer: number;
  scaleX: number;
  scaleY: number;
  runPhase: number;
  earLag: number;
  nearBurrow: boolean;
}

export interface RootLootRenderFrame {
  time: number;
  room: RoomData;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  player: PlayerRenderState;
  powerUps: PowerUpEntity[];
  particles: Particle[];
  callouts: FloatingCallout[];
  toadstoolBounce: Record<string, number>;
  goalSway: number;
  goalGrabY: number | null;
  irisRadiusPct: number | null; // optional canvas-side tint
  virtualHeight: number;
  theme?: StageThemeId;
}

const RAINBOW_COLORS = ['#ff5f7e', '#ffba3b', '#ffe85a', '#4ce087', '#5bc0ff', '#b284ff'];

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export class RootLootRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly appearance: BunnyAppearance;

  constructor(canvas: HTMLCanvasElement, appearance: BunnyAppearance) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for Root & Loot');
    }
    this.ctx = ctx;
    this.appearance = appearance;
  }

  public getViewMetrics(virtualHeight: number): {
    width: number;
    height: number;
    scale: number;
    viewW: number;
    viewH: number;
    isCompactLandscape: boolean;
    isPortrait: boolean;
  } {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, this.canvas.width / dpr);
    const height = Math.max(1, this.canvas.height / dpr);
    const aspect = width / height;
    const isCompactLandscape = height <= 520 && aspect >= 1.32;
    const isPortrait = aspect < 1.0;

    let scale: number;
    if (isCompactLandscape) {
      // Landscape mobile: frame ~555 virtual px vertically so the floor sits cleanly above
      // the thumb controls while leaving generous upward sightline for high jumps & updrafts.
      const scaleByH = height / 555;
      const maxScaleForMinW = width / 900;
      scale = Math.min(scaleByH, maxScaleForMinW);
    } else if (isPortrait) {
      // Portrait mobile: preserve generous horizontal sightline (~540px wide) so upcoming gaps are clear
      scale = Math.min(height / 600, width / 540);
    } else {
      // Desktop / tablet: crisp classic side-scroller framing (viewW kept within 760..1040)
      const scaleByH = height / virtualHeight;
      const minScaleForMaxW = width / 1040;
      const maxScaleForMinW = width / 760;
      scale = Math.min(maxScaleForMinW, Math.max(scaleByH, minScaleForMaxW));
    }

    const viewW = width / scale;
    const viewH = height / scale;
    return { width, height, scale, viewW, viewH, isCompactLandscape, isPortrait };
  }

  public render(frame: RootLootRenderFrame): void {
    const ctx = this.ctx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { scale, viewW, viewH } = this.getViewMetrics(frame.virtualHeight);
    const theme: StageThemeId = frame.theme ?? 'meadow';

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.scale(scale, scale);

    // 1. Background parallax (surface vs cellar)
    if (frame.room.id === 'surface') {
      this.drawSurfaceBackground(ctx, viewW, viewH, frame.camX, frame.camY, frame.time, theme);
    } else {
      this.drawCellarBackground(ctx, viewW, viewH, frame.camX, frame.time);
    }

    // 2. World camera transform
    ctx.save();
    ctx.translate(
      Math.round(-frame.camX + frame.shakeX),
      Math.round(-frame.camY + frame.shakeY),
    );

    // Back-layer props: burrow holes, checkpoint ribbon, sunflower goal stalk
    for (const hole of frame.room.burrowHoles) {
      this.drawBurrowHole(ctx, hole, frame.time, frame.player.nearBurrow, frame.room.id);
    }
    if (frame.room.checkpoint) {
      this.drawCheckpoint(ctx, frame.room.checkpoint, frame.time);
    }
    if (frame.room.goal) {
      this.drawSunflowerGoal(ctx, frame.room.goal, frame.time, frame.goalSway, frame.goalGrabY);
    }

    // Platforms
    for (const p of frame.room.platforms) {
      if (p.x + p.w < frame.camX - 100 || p.x > frame.camX + viewW + 100) continue;
      const bounce = frame.toadstoolBounce[p.id] ?? 0;
      this.drawPlatform(ctx, p, bounce, frame.time, theme);
    }

    // Blocks
    for (const b of frame.room.blocks) {
      if (b.broken) continue;
      if (b.x + b.w < frame.camX - 80 || b.x > frame.camX + viewW + 80) continue;
      this.drawBlock(ctx, b, frame.time);
    }

    // Carrots & Golden Clovers
    for (const c of frame.room.carrots) {
      if (c.collected) continue;
      if (c.x < frame.camX - 50 || c.x > frame.camX + viewW + 50) continue;
      this.drawCarrotSlice(ctx, c, frame.time);
    }
    for (const cl of frame.room.clovers) {
      if (cl.collected) continue;
      if (cl.hiddenUntilBlockId) {
        const blocker = frame.room.blocks.find((bk) => bk.id === cl.hiddenUntilBlockId);
        if (blocker && !blocker.broken && !blocker.used) continue;
      }
      if (cl.x < frame.camX - 60 || cl.x > frame.camX + viewW + 60) continue;
      this.drawGoldenClover(ctx, cl, frame.time);
    }

    // Power-ups
    for (const pu of frame.powerUps) {
      if (pu.collected) continue;
      this.drawPowerUp(ctx, pu, frame.time);
    }

    // Enemies
    for (const enemy of frame.room.enemies) {
      if (enemy.x + enemy.w < frame.camX - 90 || enemy.x > frame.camX + viewW + 90) continue;
      this.drawEnemy(ctx, enemy, frame.time);
    }

    // Player Bunny
    this.drawBunny(ctx, frame.player, frame.time);

    // Particles & callouts
    this.drawParticles(ctx, frame.particles);
    this.drawCallouts(ctx, frame.callouts);

    ctx.restore();

    // 3. Foreground parallax grass / cellar vignette
    if (frame.room.id === 'surface') {
      this.drawSurfaceForegroundGrass(ctx, viewW, viewH, frame.camX, frame.time, theme);
    } else {
      this.drawCellarVignette(ctx, viewW, viewH, frame.time);
    }

    ctx.restore();
  }

  private drawSurfaceBackground(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    camY: number,
    time: number,
    theme: StageThemeId,
  ): void {
    // World-themed sky palettes!
    const palettes: Record<
      StageThemeId,
      {
        sky: [string, string, string, string];
        hillFar: string;
        hillNear: string;
        shrub: string;
        fence: string;
        fenceRail: string;
        mote: string;
        sun: string;
        sunGlow: string;
        isNight?: boolean;
      }
    > = {
      meadow: {
        sky: ['#6dc8fb', '#b8ecff', '#e8f9e4', '#fff5cf'],
        hillFar: '#a8dfa0',
        hillNear: '#84cb7d',
        shrub: '#62b35d',
        fence: '#f5ead6',
        fenceRail: '#eddcc2',
        mote: 'rgba(255, 255, 246, 0.8)',
        sun: '#fff5b8',
        sunGlow: 'rgba(255, 232, 130, 0.42)',
      },
      woods: {
        sky: ['#2b6b64', '#5aa18e', '#a9d9b4', '#d8efd0'],
        hillFar: '#4c8e70',
        hillNear: '#367554',
        shrub: '#245c3f',
        fence: '#c7a47e',
        fenceRail: '#ab855f',
        mote: 'rgba(220, 255, 165, 0.82)',
        sun: '#e9ffbe',
        sunGlow: 'rgba(180, 245, 160, 0.35)',
      },
      orchard: {
        sky: ['#f08ab0', '#f9bdd1', '#fde1c8', '#fff4d8'],
        hillFar: '#d49ab8',
        hillNear: '#94be7b',
        shrub: '#e87fa6',
        fence: '#fff2e8',
        fenceRail: '#f0d8cb',
        mote: 'rgba(255, 198, 224, 0.92)',
        sun: '#ffe8b8',
        sunGlow: 'rgba(255, 194, 152, 0.45)',
      },
      canyon: {
        sky: ['#e88346', '#f7b267', '#fde0a6', '#fff2cc'],
        hillFar: '#d98a55',
        hillNear: '#c26c3d',
        shrub: '#9c7838',
        fence: '#e6c294',
        fenceRail: '#cfa36e',
        mote: 'rgba(255, 236, 178, 0.85)',
        sun: '#fff0b2',
        sunGlow: 'rgba(255, 190, 92, 0.48)',
      },
      frost: {
        sky: ['#5ea1db', '#9fd0f5', '#dcefff', '#f5fbff'],
        hillFar: '#c2def5',
        hillNear: '#9ec4e6',
        shrub: '#467c72',
        fence: '#e8f4fc',
        fenceRail: '#cde2f2',
        mote: 'rgba(255, 255, 255, 0.94)',
        sun: '#ffffff',
        sunGlow: 'rgba(210, 240, 255, 0.46)',
      },
      starlight: {
        sky: ['#14183d', '#242b66', '#3d3982', '#644d9e'],
        hillFar: '#31326b',
        hillNear: '#222452',
        shrub: '#32487a',
        fence: '#9ca8d6',
        fenceRail: '#7d8ab8',
        mote: 'rgba(255, 242, 168, 0.92)',
        sun: '#fff6cc',
        sunGlow: 'rgba(176, 196, 255, 0.34)',
        isNight: true,
      },
    };

    const pal = palettes[theme];
    const horizonShiftY = Math.max(-140, Math.min(180, -camY * 0.45));

    const sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, pal.sky[0]);
    sky.addColorStop(0.55, pal.sky[1]);
    sky.addColorStop(0.85, pal.sky[2]);
    sky.addColorStop(1, pal.sky[3]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    // Twinkling stars & aurora ribbons in Starlight Sky-Keep
    if (pal.isNight) {
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 197 - camX * 0.04) % (viewW + 40) + (viewW + 40)) % (viewW + 40) - 20;
        const sy = 16 + ((i * 89) % Math.max(120, Math.floor(viewH * 0.6)));
        const twinkle = 0.45 + 0.55 * Math.sin(time * 2.6 + i * 1.9);
        ctx.fillStyle = `rgba(255, 252, 224, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.3 + (i % 3) * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle aurora band
      const auroraGrad = ctx.createLinearGradient(0, 40, viewW, 170);
      auroraGrad.addColorStop(0, 'rgba(90, 240, 190, 0.0)');
      auroraGrad.addColorStop(0.35, 'rgba(90, 240, 190, 0.14)');
      auroraGrad.addColorStop(0.68, 'rgba(167, 139, 250, 0.16)');
      auroraGrad.addColorStop(1, 'rgba(167, 139, 250, 0.0)');
      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, 130);
      ctx.quadraticCurveTo(viewW * 0.35, 58 + Math.sin(time * 0.8) * 14, viewW * 0.65, 112);
      ctx.quadraticCurveTo(viewW * 0.85, 145 - Math.cos(time * 0.7) * 12, viewW, 88);
      ctx.lineTo(viewW, 185);
      ctx.lineTo(0, 185);
      ctx.closePath();
      ctx.fill();
    }

    // Warm sun or glowing crescent moon
    const sunX = viewW * 0.82 - camX * 0.015;
    const sunY = Math.max(54, 86 + horizonShiftY * 0.25);
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 14, sunX, sunY, 145);
    sunGlow.addColorStop(0, pal.sun);
    sunGlow.addColorStop(0.35, pal.sunGlow);
    sunGlow.addColorStop(1, 'rgba(255, 232, 130, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 145, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fill();
    if (pal.isNight) {
      ctx.fillStyle = pal.sky[0];
      ctx.beginPath();
      ctx.arc(sunX + 11, sunY - 6, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fluffy clouds (0.1x parallax)
    const cloudSpan = 1280;
    const cloudScroll = (camX * 0.1 + time * 8) % cloudSpan;
    const clouds = [
      { x: 110, y: 78, s: 1.05 },
      { x: 430, y: 120, s: 0.85 },
      { x: 760, y: 66, s: 1.15 },
      { x: 1090, y: 108, s: 0.92 },
    ];
    for (let rep = -1; rep <= Math.ceil(viewW / cloudSpan) + 1; rep++) {
      for (const c of clouds) {
        const cx = c.x + rep * cloudSpan - cloudScroll;
        if (cx < -140 || cx > viewW + 140) continue;
        this.drawCloud(ctx, cx, c.y, c.s);
      }
    }

    // Far rolling hills / peaks (0.2x parallax, anchored to vertical camera)
    const hillBaseShift = -camY * 0.65;
    const hillOffset = -(camX * 0.2) % 900;
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(-200, viewH + 220);
    for (let x = -900; x <= viewW + 1000; x += 450) {
      const hx = x + hillOffset;
      if (theme === 'frost' || theme === 'canyon') {
        ctx.lineTo(hx + 225, 278 + hillBaseShift);
        ctx.lineTo(hx + 450, 392 + hillBaseShift);
      } else {
        ctx.quadraticCurveTo(hx + 225, 290 + hillBaseShift, hx + 450, 390 + hillBaseShift);
      }
    }
    ctx.lineTo(viewW + 200, viewH + 220);
    ctx.closePath();
    ctx.fill();

    // Distinct world-themed distant landmark silhouette (0.22x parallax)
    const landmarkSpan = 1350;
    const landmarkX =
      ((760 - camX * 0.22) % landmarkSpan + landmarkSpan) % landmarkSpan - 120;
    if (landmarkX > -160 && landmarkX < viewW + 160) {
      this.drawWorldLandmark(ctx, landmarkX, 344 + hillBaseShift, theme, time);
    }

    // Closer rolling hills (0.36x parallax)
    const hill2Offset = -(camX * 0.36) % 720;
    ctx.fillStyle = pal.hillNear;
    ctx.beginPath();
    ctx.moveTo(-200, viewH + 220);
    for (let x = -720; x <= viewW + 900; x += 360) {
      const hx = x + hill2Offset;
      ctx.quadraticCurveTo(hx + 180, 355 + hillBaseShift, hx + 360, 438 + hillBaseShift);
    }
    ctx.lineTo(viewW + 200, viewH + 220);
    ctx.closePath();
    ctx.fill();

    // Garden shrubs / evergreens along hills (0.45x)
    const shrubSpan = 560;
    const shrubScroll = (camX * 0.45) % shrubSpan;
    ctx.fillStyle = pal.shrub;
    for (let rep = -1; rep <= Math.ceil(viewW / shrubSpan) + 1; rep++) {
      const sx = rep * shrubSpan - shrubScroll + 120;
      const sy = 456 - camY * 0.82;
      ctx.beginPath();
      ctx.arc(sx, sy, 36, Math.PI, 0);
      ctx.arc(sx + 34, sy + 4, 26, Math.PI, 0);
      ctx.arc(sx - 30, sy + 6, 24, Math.PI, 0);
      ctx.fill();
    }

    // Wooden garden picket fence (0.68x parallax, anchored to ground horizon!)
    const fenceStep = 56;
    const fenceScroll = ((camX * 0.68) % fenceStep + fenceStep) % fenceStep;
    const fenceY = 446 - camY;
    ctx.fillStyle = pal.fenceRail;
    ctx.fillRect(0, fenceY + 14, viewW, 9);
    ctx.fillRect(0, fenceY + 34, viewW, 9);
    for (let fx = -fenceScroll - fenceStep; fx < viewW + fenceStep; fx += fenceStep) {
      ctx.fillStyle = pal.fence;
      ctx.beginPath();
      ctx.moveTo(fx, fenceY + 56);
      ctx.lineTo(fx, fenceY + 8);
      ctx.lineTo(fx + 10, fenceY - 2);
      ctx.lineTo(fx + 20, fenceY + 8);
      ctx.lineTo(fx + 20, fenceY + 56);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 98, 66, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Ambient themed particles (dandelion fluff / blossoms / snow / fireflies!)
    ctx.fillStyle = pal.mote;
    const moteCount = theme === 'frost' ? 24 : 15;
    for (let i = 0; i < moteCount; i++) {
      const fallSpeed = theme === 'frost' ? 38 : theme === 'orchard' ? 22 : 0;
      const px =
        ((i * 157 - camX * 0.55 + time * (16 + (i % 4) * 5)) % (viewW + 80) + (viewW + 80)) %
          (viewW + 80) -
        40;
      const py =
        ((40 + i * 73 + time * fallSpeed + Math.sin(time * 1.4 + i * 2.1) * 16) % (viewH + 30) +
          (viewH + 30)) %
          (viewH + 30) -
        15;
      ctx.beginPath();
      if (theme === 'orchard') {
        ctx.ellipse(px, py, 4.2, 2.2, time + i, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, 2.1 + (i % 2), 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  private drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(28, -8, 30, 0, Math.PI * 2);
    ctx.arc(58, 2, 24, 0, Math.PI * 2);
    ctx.arc(-26, 6, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawWorldLandmark(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    theme: StageThemeId,
    time: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    if (theme === 'meadow') {
      // Silo + Cozy Red Barn
      ctx.fillStyle = '#e8dfd0';
      ctx.fillRect(58, -12, 22, 54);
      ctx.fillStyle = '#c45848';
      ctx.beginPath();
      ctx.arc(69, -12, 11, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#c95c4b';
      ctx.fillRect(0, 0, 58, 42);
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(29, -22);
      ctx.lineTo(64, 4);
      ctx.closePath();
      ctx.fillStyle = '#9e4033';
      ctx.fill();
      ctx.fillStyle = '#f8f0df';
      ctx.fillRect(20, 16, 18, 26);
    } else if (theme === 'woods') {
      // Giant Ancient Hollow Oak silhouette
      ctx.fillStyle = '#3b5c48';
      ctx.fillRect(18, -28, 24, 72);
      ctx.fillStyle = '#285e42';
      ctx.beginPath();
      ctx.arc(30, -46, 36, 0, Math.PI * 2);
      ctx.arc(6, -34, 24, 0, Math.PI * 2);
      ctx.arc(54, -34, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath();
      ctx.arc(30, 8, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'orchard') {
      // Blossom Gazebo Pagoda
      ctx.fillStyle = '#c46f8a';
      ctx.fillRect(14, -4, 42, 46);
      ctx.fillStyle = '#fff0e6';
      ctx.fillRect(22, 8, 26, 34);
      ctx.fillStyle = '#9e4163';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(35, -30, 74, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb5d2';
      ctx.beginPath();
      ctx.arc(8, -14, 14, 0, Math.PI * 2);
      ctx.arc(62, -12, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'canyon') {
      // Sunlit Sandstone Mesa Arch
      ctx.fillStyle = '#b85b33';
      roundRect(ctx, 0, -24, 86, 68, 12);
      ctx.fill();
      ctx.fillStyle = '#e89b5a';
      ctx.beginPath();
      ctx.arc(43, 44, 22, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#d67442';
      ctx.fillRect(12, -34, 62, 14);
    } else if (theme === 'frost') {
      // Snow-Capped Alpine Pine Trio & Chalet
      ctx.fillStyle = '#5c7c99';
      for (const [tx, s] of [
        [-8, 0.9],
        [68, 1.05],
      ]) {
        ctx.beginPath();
        ctx.moveTo(tx, -38 * s);
        ctx.lineTo(tx - 18 * s, 42);
        ctx.lineTo(tx + 18 * s, 42);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#73513a';
      ctx.fillRect(14, 6, 40, 36);
      ctx.fillStyle = '#eff8ff';
      ctx.beginPath();
      ctx.moveTo(8, 8);
      ctx.lineTo(34, -18);
      ctx.lineTo(60, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe285';
      ctx.fillRect(28, 18, 12, 12);
    } else {
      // Starlight Floating Crystal Spire
      const hover = Math.sin(time * 1.8) * 5;
      ctx.translate(0, hover);
      ctx.fillStyle = '#4e489c';
      ctx.beginPath();
      ctx.moveTo(32, -52);
      ctx.lineTo(54, 4);
      ctx.lineTo(32, 34);
      ctx.lineTo(10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a79dff';
      ctx.beginPath();
      ctx.moveTo(32, -52);
      ctx.lineTo(44, 0);
      ctx.lineTo(32, 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSurfaceForegroundGrass(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    time: number,
    theme: StageThemeId,
  ): void {
    const fgColor: Record<StageThemeId, string> = {
      meadow: 'rgba(42, 128, 56, 0.30)',
      woods: 'rgba(22, 78, 52, 0.36)',
      orchard: 'rgba(168, 92, 128, 0.26)',
      canyon: 'rgba(146, 86, 40, 0.28)',
      frost: 'rgba(180, 220, 245, 0.34)',
      starlight: 'rgba(48, 52, 118, 0.36)',
    };
    const step = 46;
    const scroll = ((camX * 1.12) % step + step) % step;
    ctx.fillStyle = fgColor[theme];
    for (let x = -scroll - step; x < viewW + step; x += step) {
      const sway = Math.sin(time * 2.2 + x * 0.04) * 5;
      ctx.beginPath();
      ctx.moveTo(x, viewH + 4);
      ctx.quadraticCurveTo(x + 6 + sway, viewH - 18, x + 12 + sway, viewH - 25);
      ctx.quadraticCurveTo(x + 14 + sway * 0.5, viewH - 10, x + 22, viewH + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawCellarBackground(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    time: number,
  ): void {
    // Rich dark earth root cellar
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, '#24140d');
    bg.addColorStop(0.5, '#3b2417');
    bg.addColorStop(1, '#20110a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle earthen brick strata
    ctx.fillStyle = 'rgba(255, 224, 175, 0.035)';
    const brickW = 90;
    const brickH = 44;
    const ox = -(camX * 0.35) % brickW;
    for (let y = 0; y < viewH; y += brickH) {
      const shift = ((y / brickH) % 2) * (brickW * 0.5);
      for (let x = ox - brickW; x < viewW + brickW; x += brickW) {
        roundRect(ctx, x + shift + 3, y + 3, brickW - 6, brickH - 6, 8);
        ctx.fill();
      }
    }

    // Twisting wooden roots hanging from ceiling across the full extended cellar
    ctx.strokeStyle = '#5c3820';
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const rx = 95 + i * 165 - camX * 0.55;
      if (rx < -80 || rx > viewW + 80) continue;
      ctx.lineWidth = 10 + (i % 3) * 4;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.bezierCurveTo(rx - 22, 62, rx + 30, 108, rx + (i % 2 === 0 ? 18 : -16), 152 + (i % 3) * 28);
      ctx.stroke();
    }

    // Warm glowing mason-jar candle lanterns spanning the entire extended cellar
    const lanternXs = [150, 390, 640, 890, 1140, 1390, 1640, 1890, 2140, 2380];
    for (let i = 0; i < lanternXs.length; i++) {
      const lx = lanternXs[i] - camX * 0.8;
      if (lx < -140 || lx > viewW + 140) continue;
      const ly = 148 + (i % 2) * 32 + Math.sin(time * 1.4 + i * 1.7) * 4;
      const flicker = 0.92 + Math.sin(time * 6.5 + i * 2.9) * 0.08;

      // Rope
      ctx.strokeStyle = '#8b663f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, ly - 16);
      ctx.stroke();

      // Warm radial glow
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 128 * flicker);
      glow.addColorStop(0, 'rgba(255, 224, 122, 0.42)');
      glow.addColorStop(0.45, 'rgba(255, 166, 62, 0.14)');
      glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 128 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Jar body
      ctx.fillStyle = '#5e432e';
      roundRect(ctx, lx - 10, ly - 18, 20, 6, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 232, 165, 0.92)';
      roundRect(ctx, lx - 9, ly - 12, 18, 24, 5);
      ctx.fill();
      ctx.fillStyle = '#ffaa2b';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 1, 4.5, 7.5 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 2, 2.2, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden floating cellar dust motes
    ctx.fillStyle = 'rgba(255, 226, 130, 0.55)';
    for (let i = 0; i < 18; i++) {
      const mx = ((i * 119 - camX * 0.4 + Math.sin(time * 0.7 + i) * 26) % (viewW + 40) + (viewW + 40)) % (viewW + 40) - 20;
      const my = ((i * 67 + Math.cos(time * 0.8 + i * 1.3) * 22) % (viewH - 60)) + 20;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ceiling dirt overhang
    ctx.fillStyle = '#180d07';
    ctx.fillRect(0, 0, viewW, 24);
  }

  private drawCellarVignette(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    _time: number,
  ): void {
    const vig = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.52,
      viewH * 0.34,
      viewW * 0.5,
      viewH * 0.52,
      viewW * 0.72,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(18, 9, 4, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  private drawPlatform(
    ctx: CanvasRenderingContext2D,
    p: PlatformDef,
    bounceAmt: number,
    time: number,
    theme: StageThemeId = 'meadow',
  ): void {
    if (p.kind === 'ground') {
      const turfPal: Record<StageThemeId, { top: string; hi: string; soil1: string; soil2: string; soil3: string; flower: string }> = {
        meadow: { top: '#3cb04f', hi: '#62cf68', soil1: '#8d5b34', soil2: '#734525', soil3: '#522f18', flower: '#ffffff' },
        woods: { top: '#2b8a57', hi: '#4cb576', soil1: '#6e4a2f', soil2: '#553620', soil3: '#3c2414', flower: '#d9ffb3' },
        orchard: { top: '#4eb35d', hi: '#78d47a', soil1: '#8a5738', soil2: '#6e4228', soil3: '#4f2d1a', flower: '#ffb8d4' },
        canyon: { top: '#c98838', hi: '#e6ae57', soil1: '#a85a32', soil2: '#874322', soil3: '#5e2c15', flower: '#ffe47a' },
        frost: { top: '#dceeff', hi: '#ffffff', soil1: '#6d8aa6', soil2: '#516c87', soil3: '#384e66', flower: '#bae6fd' },
        starlight: { top: '#4a55a8', hi: '#7c86db', soil1: '#3c3469', soil2: '#2b2452', soil3: '#1b1638', flower: '#fde68a' },
      };
      const tp = turfPal[theme];

      // Rich layered garden soil
      const soil = ctx.createLinearGradient(0, p.y, 0, p.y + Math.min(p.h, 240));
      soil.addColorStop(0, tp.soil1);
      soil.addColorStop(0.28, tp.soil2);
      soil.addColorStop(1, tp.soil3);
      ctx.fillStyle = soil;
      ctx.fillRect(p.x, p.y + 12, p.w, p.h - 12);

      // Subtle pebbles
      ctx.fillStyle = 'rgba(255, 224, 180, 0.14)';
      for (let sx = p.x + 28; sx < p.x + p.w - 20; sx += 76) {
        roundRect(ctx, sx, p.y + 44 + ((sx * 7) % 36), 16, 10, 5);
        ctx.fill();
        roundRect(ctx, sx + 30, p.y + 72 + ((sx * 3) % 28), 10, 7, 3.5);
        ctx.fill();
      }

      // Lush themed turf / snow cap
      ctx.fillStyle = tp.top;
      roundRect(ctx, p.x - 4, p.y, p.w + 8, 22, 10);
      ctx.fill();
      ctx.fillStyle = tp.hi;
      roundRect(ctx, p.x - 2, p.y, p.w + 4, 10, 6);
      ctx.fill();
      // Hanging scalloped grass tufts
      ctx.fillStyle = tp.top;
      for (let gx = p.x + 12; gx < p.x + p.w - 14; gx += 32) {
        ctx.beginPath();
        ctx.arc(gx, p.y + 20, 9, 0, Math.PI);
        ctx.fill();
      }
      // Tiny blossoms along turf (or crystalline ice glint on slippery frost ledges!)
      if (p.slippery) {
        ctx.fillStyle = 'rgba(220, 248, 255, 0.72)';
        roundRect(ctx, p.x + 2, p.y + 1, p.w - 4, 8, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 220, 255, 0.85)';
        ctx.lineWidth = 2;
        for (let ix = p.x + 24; ix < p.x + p.w - 20; ix += 58) {
          ctx.beginPath();
          ctx.moveTo(ix, p.y + 2);
          ctx.lineTo(ix + 12, p.y + 14);
          ctx.stroke();
        }
      } else {
        for (let dx = p.x + 48; dx < p.x + p.w - 40; dx += 140) {
          ctx.fillStyle = tp.flower;
          ctx.beginPath();
          ctx.arc(dx, p.y - 2, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffd24a';
          ctx.beginPath();
          ctx.arc(dx, p.y - 2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (p.kind === 'cellar_floor') {
      ctx.fillStyle = '#5c412d';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#75543c';
      roundRect(ctx, p.x, p.y, p.w, 18, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(26, 14, 8, 0.45)';
      ctx.lineWidth = 2;
      for (let bx = p.x; bx < p.x + p.w; bx += 52) {
        roundRect(ctx, bx + 2, p.y + 18, 48, 26, 5);
        ctx.stroke();
      }
    } else if (p.kind === 'stone_wall') {
      ctx.fillStyle = '#9aa0a6';
      roundRect(ctx, p.x, p.y, p.w, p.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#686e75';
      ctx.lineWidth = 2;
      for (let sy = p.y; sy < p.y + p.h - 4; sy += 24) {
        const off = ((sy - p.y) / 24) % 2 === 0 ? 0 : 18;
        for (let sx = p.x + off; sx < p.x + p.w - 6; sx += 38) {
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          roundRect(ctx, sx + 2, sy + 2, Math.min(34, p.x + p.w - sx - 4), 20, 4);
          ctx.fill();
          ctx.stroke();
        }
      }
      // Mossy cap
      ctx.fillStyle = '#54be60';
      roundRect(ctx, p.x - 2, p.y - 2, p.w + 4, 11, 5);
      ctx.fill();
    } else if (p.kind === 'trellis') {
      const isMoving = Boolean(p.moveAxis && p.moveAmp && p.moveAmp > 2);

      // Subtle track rail & end-cap pins for moving platforms so players immediately see floating lifts
      if (isMoving && p.baseX != null && p.baseY != null && p.moveAmp != null) {
        const cx = p.baseX + p.w * 0.5;
        const cy = p.baseY + p.h * 0.5;
        ctx.save();
        const x1 = p.moveAxis === 'x' ? cx - p.moveAmp : cx;
        const y1 = p.moveAxis === 'y' ? cy - p.moveAmp : cy;
        const x2 = p.moveAxis === 'x' ? cx + p.moveAmp : cx;
        const y2 = p.moveAxis === 'y' ? cy + p.moveAmp : cy;
        ctx.strokeStyle = 'rgba(20, 12, 6, 0.38)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.setLineDash([8, 9]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = theme === 'starlight' ? 'rgba(255, 232, 148, 0.72)' : 'rgba(255, 250, 235, 0.75)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Rail end-cap pins
        for (const [px, py] of [
          [x1, y1],
          [x2, y2],
        ]) {
          ctx.fillStyle = '#24140a';
          ctx.beginPath();
          ctx.arc(px, py, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe082';
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Theme-contrasting palette so floating platforms pop sharply against hills, sky & fences
      const trellisPal: Record<
        StageThemeId,
        { body: string; bodyDark: string; topRim: string; topHi: string; leaf: string; trim: string }
      > = {
        meadow: {
          body: '#6e4021',
          bodyDark: '#4a2912',
          topRim: '#fff2cc',
          topHi: '#ffffff',
          leaf: '#2ecc63',
          trim: '#f4c753',
        },
        woods: {
          body: '#6b3e22',
          bodyDark: '#452512',
          topRim: '#f7e5b7',
          topHi: '#fff8e1',
          leaf: '#45df7a',
          trim: '#f0be4d',
        },
        orchard: {
          body: '#6d3e24',
          bodyDark: '#472613',
          topRim: '#fff0d6',
          topHi: '#ffffff',
          leaf: '#3ad46f',
          trim: '#ffca59',
        },
        // Canyon has terracotta/brown hills & pale tan fences -> use crisp dark walnut + vivid emerald-jade top ledge!
        canyon: {
          body: '#4a2819',
          bodyDark: '#2d160c',
          topRim: '#29c76f',
          topHi: '#b6ffd2',
          leaf: '#22b361',
          trim: '#ffd866',
        },
        frost: {
          body: '#354d66',
          bodyDark: '#1f3245',
          topRim: '#84ebff',
          topHi: '#ffffff',
          leaf: '#5cd6ff',
          trim: '#dbeeff',
        },
        starlight: {
          body: '#3f356e',
          bodyDark: '#251e47',
          topRim: '#ffd966',
          topHi: '#fff7c2',
          leaf: '#7ee6ff',
          trim: '#ffd966',
        },
      };
      const tp = trellisPal[theme];

      ctx.save();
      // Grounding drop shadow to separate floating beam from background hills/fences
      ctx.fillStyle = 'rgba(18, 9, 4, 0.34)';
      roundRect(ctx, p.x + 2, p.y + 5, p.w, p.h, 8);
      ctx.fill();

      // Main timber body with depth gradient
      const bodyGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      bodyGrad.addColorStop(0, tp.body);
      bodyGrad.addColorStop(1, tp.bodyDark);
      ctx.fillStyle = bodyGrad;
      roundRect(ctx, p.x, p.y, p.w, p.h, 7);
      ctx.fill();

      // Diagonal timber lattice cross-braces
      ctx.strokeStyle = 'rgba(255, 232, 195, 0.28)';
      ctx.lineWidth = 2.5;
      for (let tx = p.x + 16; tx < p.x + p.w - 16; tx += 26) {
        ctx.beginPath();
        ctx.moveTo(tx, p.y + 6);
        ctx.lineTo(tx + 11, p.y + p.h - 3);
        ctx.stroke();
      }

      // High-contrast top landing strip + bright bevel highlight
      ctx.fillStyle = tp.topRim;
      roundRect(ctx, p.x - 1, p.y - 1, p.w + 2, 9, 5);
      ctx.fill();
      ctx.fillStyle = tp.topHi;
      roundRect(ctx, p.x + 3, p.y, p.w - 6, 3.5, 2);
      ctx.fill();

      // Crisp dark outer silhouette stroke so platform never blends into any backdrop
      ctx.strokeStyle = '#1e1008';
      ctx.lineWidth = 2.6;
      roundRect(ctx, p.x, p.y, p.w, p.h, 7);
      ctx.stroke();

      // Brass/iron riveted end brackets (extra clear cue for floating/moving lifts)
      const capW = Math.min(13, p.w * 0.16);
      for (const capX of [p.x, p.x + p.w - capW]) {
        ctx.fillStyle = tp.trim;
        roundRect(ctx, capX, p.y + 1, capW, p.h - 2, 4);
        ctx.fill();
        ctx.strokeStyle = '#241409';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#3d2410';
        ctx.beginPath();
        ctx.arc(capX + capW * 0.5, p.y + p.h * 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle animated glow pips on moving lifts
      if (isMoving) {
        const pulse = 0.65 + Math.sin(time * 5.2) * 0.35;
        ctx.fillStyle = `rgba(255, 245, 175, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x + p.w * 0.5, p.y + p.h * 0.58, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cute dangling leaves with dark outline for crisp readability
      for (let lx = p.x + 24; lx < p.x + p.w - 20; lx += 52) {
        const sway = Math.sin(time * 2.1 + lx * 0.05) * 3;
        ctx.fillStyle = tp.leaf;
        ctx.strokeStyle = '#183d22';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(lx + sway, p.y + p.h + 6, 5.2, 8.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (p.kind === 'toadstool') {
      const cx = p.x + p.w * 0.5;
      const squash = 1 - bounceAmt * 0.32;
      const widen = 1 + bounceAmt * 0.22;
      ctx.save();
      ctx.translate(cx, p.y + p.h);
      ctx.scale(widen, squash);
      // Plump cream stalk
      ctx.fillStyle = '#f8efd7';
      roundRect(ctx, -18, -22, 36, 24, 9);
      ctx.fill();
      ctx.strokeStyle = '#d3c29f';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Bouncy red cap with white spots
      ctx.fillStyle = '#e84e43';
      ctx.beginPath();
      ctx.ellipse(0, -22, p.w * 0.52, 22, 0, Math.PI, 0);
      ctx.quadraticCurveTo(p.w * 0.52, -12, 0, -12);
      ctx.quadraticCurveTo(-p.w * 0.52, -12, -p.w * 0.52, -22);
      ctx.fill();
      // Gloss highlight & polka dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.ellipse(-20, -28, 7.5, 5.5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(16, -26, 7, 5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(-1, -36, 8.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle upward bounce chevron above cap
      const bob = Math.sin(time * 4.2) * 3;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -46 + bob);
      ctx.lineTo(0, -53 + bob);
      ctx.lineTo(8, -46 + bob);
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'flower_pot') {
      // Terracotta garden pot stair
      ctx.fillStyle = '#cf6d44';
      ctx.beginPath();
      ctx.moveTo(p.x + 6, p.y + 14);
      ctx.lineTo(p.x + p.w - 6, p.y + 14);
      ctx.lineTo(p.x + p.w - 11, p.y + p.h);
      ctx.lineTo(p.x + 11, p.y + p.h);
      ctx.closePath();
      ctx.fill();
      // Warm rim
      ctx.fillStyle = '#e38054';
      roundRect(ctx, p.x, p.y, p.w, 16, 5);
      ctx.fill();
      ctx.strokeStyle = '#994827';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Soil top hint
      ctx.fillStyle = '#5c3b20';
      ctx.fillRect(p.x + 5, p.y + 2, p.w - 10, 4);
    } else if (p.kind === 'crumble_bridge') {
      if (p.crumbleState === 'fallen') {
        // Subtle dashed ghost outline while bridge reforms
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 240, 200, 0.45)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 6]);
        roundRect(ctx, p.x + 2, p.y + 2, p.w - 4, p.h - 4, 6);
        ctx.stroke();
        ctx.restore();
        return;
      }
      const jitterX = p.crumbleState === 'shaking' ? Math.sin(time * 55) * 3.5 : 0;
      const jitterY = p.crumbleState === 'shaking' ? Math.cos(time * 48) * 1.6 : 0;
      ctx.save();
      ctx.translate(jitterX, jitterY);
      // Drop shadow for crisp separation from hills
      ctx.fillStyle = 'rgba(20, 10, 4, 0.34)';
      roundRect(ctx, p.x + 2, p.y + 4, p.w, p.h, 6);
      ctx.fill();
      // Plank body
      ctx.fillStyle = p.crumbleState === 'shaking' ? '#d9532f' : '#8f5a30';
      roundRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      // High-contrast light top rim so crumbling planks stand out clearly
      ctx.fillStyle = p.crumbleState === 'shaking' ? '#ffd080' : '#f7e5c3';
      roundRect(ctx, p.x + 2, p.y + 1, p.w - 4, 5.5, 3);
      ctx.fill();
      ctx.strokeStyle = p.crumbleState === 'shaking' ? '#4a1408' : '#241206';
      ctx.lineWidth = 2.6;
      roundRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.stroke();
      // Plank seams & crack marks so players recognize crumbling bridges immediately!
      ctx.strokeStyle = '#2d1608';
      ctx.lineWidth = 2.2;
      for (let sx = p.x + 22; sx < p.x + p.w - 12; sx += 24) {
        ctx.beginPath();
        ctx.moveTo(sx, p.y + 2);
        ctx.lineTo(sx - 3, p.y + p.h * 0.55);
        ctx.lineTo(sx + 2, p.y + p.h - 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (p.kind === 'boost_pad') {
      // Glowing Turbo Clover Speed Strip with animated scrolling chevrons!
      const dir = p.boostDir ?? 1;
      ctx.save();
      const grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
      grad.addColorStop(0, '#1aa858');
      grad.addColorStop(0.5, '#58f287');
      grad.addColorStop(1, '#ffd94a');
      ctx.fillStyle = grad;
      roundRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#14522d';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Animated chevrons
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const spacing = 22;
      const offset = ((time * 85 * dir) % spacing + spacing) % spacing;
      for (let cx = p.x + 12 + offset; cx < p.x + p.w - 10; cx += spacing) {
        ctx.beginPath();
        ctx.moveTo(cx - 5 * dir, p.y + 3.5);
        ctx.lineTo(cx + 2 * dir, p.y + p.h * 0.5);
        ctx.lineTo(cx - 5 * dir, p.y + p.h - 3.5);
        ctx.stroke();
      }
      ctx.restore();
    } else if (p.kind === 'updraft') {
      // Shimmering Wind / Starlight Updraft Column + Vent Base!
      const colH = p.updraftHeight ?? 260;
      const isStarlight = theme === 'starlight';
      ctx.save();
      const colGrad = ctx.createLinearGradient(0, p.y, 0, p.y - colH);
      colGrad.addColorStop(0, isStarlight ? 'rgba(170, 165, 255, 0.34)' : 'rgba(185, 255, 238, 0.36)');
      colGrad.addColorStop(0.65, isStarlight ? 'rgba(155, 235, 255, 0.16)' : 'rgba(220, 255, 245, 0.15)');
      colGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = colGrad;
      ctx.fillRect(p.x + 4, p.y - colH, p.w - 8, colH);

      // Rising animated wind ribbons
      ctx.strokeStyle = isStarlight ? 'rgba(224, 218, 255, 0.72)' : 'rgba(255, 255, 255, 0.74)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const rx = p.x + 16 + i * ((p.w - 32) / 2);
        const progress = ((time * 1.15 + i * 0.33) % 1);
        const ry = p.y - progress * (colH - 34);
        const wave = Math.sin(time * 5 + i * 2) * 5;
        ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.85;
        ctx.beginPath();
        ctx.moveTo(rx + wave, ry);
        ctx.quadraticCurveTo(rx - wave, ry - 18, rx + wave * 0.5, ry - 36);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Stone/wooden vent grille at base
      ctx.fillStyle = isStarlight ? '#4d4685' : '#6f7e78';
      roundRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#33403c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = isStarlight ? '#b9b5ff' : '#aaf5e0';
      for (let gx = p.x + 10; gx < p.x + p.w - 10; gx += 14) {
        roundRect(ctx, gx, p.y + 4, 8, p.h - 8, 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawBlock(ctx: CanvasRenderingContext2D, b: BlockDef, time: number): void {
    const by = b.y + (b.bumpOffset ?? 0);
    if (b.kind === 'wicker_crate') {
      if (b.used) {
        ctx.fillStyle = '#8b6a48';
        roundRect(ctx, b.x, by, b.w, b.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#5e4328';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Faint woven crosshatch
        ctx.strokeStyle = 'rgba(255, 224, 175, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + 10, by + 10);
        ctx.lineTo(b.x + b.w - 10, by + b.h - 10);
        ctx.moveTo(b.x + b.w - 10, by + 10);
        ctx.lineTo(b.x + 10, by + b.h - 10);
        ctx.stroke();
        return;
      }
      const pulse = 1 + Math.sin(time * 4.5 + b.x * 0.05) * 0.025;
      ctx.save();
      ctx.translate(b.x + b.w * 0.5, by + b.h * 0.5);
      ctx.scale(pulse, pulse);
      const hw = b.w * 0.5;
      const hh = b.h * 0.5;
      // Golden wicker crate
      const grad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, '#ffd463');
      grad.addColorStop(1, '#de9423');
      ctx.fillStyle = grad;
      roundRect(ctx, -hw, -hh, b.w, b.h, 9);
      ctx.fill();
      ctx.strokeStyle = '#8f5512';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Woven border strip
      ctx.strokeStyle = 'rgba(255, 248, 210, 0.65)';
      ctx.lineWidth = 2;
      roundRect(ctx, -hw + 5, -hh + 5, b.w - 10, b.h - 10, 5);
      ctx.stroke();
      // Corner rivets
      ctx.fillStyle = '#fff5cf';
      for (const [rx, ry] of [
        [-hw + 9, -hh + 9],
        [hw - 9, -hh + 9],
        [-hw + 9, hh - 9],
        [hw - 9, hh - 9],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Question mark
      ctx.font = '400 30px "Lilita One", "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#753f0a';
      ctx.fillText('?', 1.5, 2.5);
      ctx.fillStyle = '#fffdf2';
      ctx.fillText('?', 0, 1);
      ctx.restore();
    } else {
      // Cracked dirt block (smashable!)
      ctx.fillStyle = '#995f36';
      roundRect(ctx, b.x, by, b.w, b.h, 7);
      ctx.fill();
      ctx.fillStyle = '#b87a4a';
      roundRect(ctx, b.x + 3, by + 3, b.w - 6, 12, 4);
      ctx.fill();
      ctx.strokeStyle = '#5e3519';
      ctx.lineWidth = 2.5;
      roundRect(ctx, b.x, by, b.w, b.h, 7);
      ctx.stroke();
      // Dramatic fissure cracks
      ctx.strokeStyle = '#3d200d';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x + 12, by + 6);
      ctx.lineTo(b.x + 22, by + 22);
      ctx.lineTo(b.x + 14, by + 36);
      ctx.moveTo(b.x + 22, by + 22);
      ctx.lineTo(b.x + 36, by + 28);
      ctx.lineTo(b.x + 41, by + 44);
      ctx.stroke();
    }
  }

  private drawBurrowHole(
    ctx: CanvasRenderingContext2D,
    hole: BurrowHoleDef,
    time: number,
    nearAny: boolean,
    roomId: string,
  ): void {
    const cx = hole.x + hole.w * 0.5;
    const cy = hole.y + hole.h * 0.5;
    // Glowing aura underneath rim
    const glow = ctx.createRadialGradient(cx, cy + 4, 10, cx, cy + 4, 62);
    glow.addColorStop(0, hole.isExit ? 'rgba(130, 255, 165, 0.55)' : 'rgba(255, 212, 84, 0.5)');
    glow.addColorStop(1, 'rgba(255, 212, 84, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 62, 0, Math.PI * 2);
    ctx.fill();

    // Moss-rimmed burrow mound
    ctx.fillStyle = roomId === 'cellar' ? '#4a311e' : '#3a9e49';
    ctx.beginPath();
    ctx.ellipse(cx, hole.y + hole.h - 2, hole.w * 0.62, 22, 0, Math.PI, 0);
    ctx.fill();
    // Dark tunnel opening
    ctx.fillStyle = hole.isExit ? '#244a2a' : '#1b0f08';
    ctx.beginPath();
    ctx.ellipse(cx, hole.y + hole.h - 4, hole.w * 0.42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hole.isExit ? '#92ffaa' : '#ffd24a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Prompt bobbing arrow + high-contrast readable pill badge above burrow hole!
    const bob = Math.sin(time * 4.6) * 5;
    ctx.save();
    ctx.translate(cx, hole.y - 34 + bob);
    ctx.fillStyle = hole.isExit ? '#78ff9b' : nearAny ? '#ffd24a' : '#fff6d4';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-3, -10);
    ctx.lineTo(3, -10);
    ctx.lineTo(3, 0);
    ctx.lineTo(9, 0);
    ctx.closePath();
    ctx.fill();

    const label = hole.isExit ? 'EXIT ↓' : 'SECRET ↓';
    ctx.font = '800 12px "Nunito", sans-serif';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = hole.isExit ? '#175e34' : '#3a220c';
    roundRect(ctx, -tw * 0.5 - 9, -31, tw + 18, 20, 10);
    ctx.fill();
    ctx.strokeStyle = hole.isExit ? '#8cffad' : '#ffd24a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 0, -21);
    ctx.restore();
  }

  private drawCheckpoint(
    ctx: CanvasRenderingContext2D,
    cp: CheckpointDef,
    time: number,
  ): void {
    // Wooden post
    ctx.fillStyle = '#8b572f';
    roundRect(ctx, cp.x - 5, cp.y - 96, 10, 96, 4);
    ctx.fill();
    ctx.fillStyle = cp.activated ? '#ffd24a' : '#e6d8bd';
    ctx.beginPath();
    ctx.arc(cp.x, cp.y - 100, 9, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering ribbon banner
    const wave = Math.sin(time * (cp.activated ? 8 : 3.2)) * (cp.activated ? 7 : 3);
    ctx.fillStyle = cp.activated ? '#26c46d' : '#c9bda7';
    ctx.beginPath();
    ctx.moveTo(cp.x + 4, cp.y - 90);
    ctx.quadraticCurveTo(cp.x + 28, cp.y - 94 + wave, cp.x + 56, cp.y - 84 - wave * 0.5);
    ctx.lineTo(cp.x + 44, cp.y - 72 - wave * 0.3);
    ctx.lineTo(cp.x + 56, cp.y - 60 - wave * 0.5);
    ctx.quadraticCurveTo(cp.x + 28, cp.y - 66 + wave, cp.x + 4, cp.y - 62);
    ctx.closePath();
    ctx.fill();
    if (cp.activated) {
      ctx.fillStyle = '#fff9d6';
      ctx.font = '800 11px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHECK', cp.x + 25, cp.y - 73);
    }
  }

  private drawSunflowerGoal(
    ctx: CanvasRenderingContext2D,
    goal: SunflowerGoalDef,
    time: number,
    goalSway: number,
    goalGrabY: number | null,
  ): void {
    const baseX = goal.x;
    const baseY = goal.baseY;
    const topY = baseY - goal.height;
    const sway = Math.sin(time * 1.9) * 5 + goalSway;

    // Height bonus subtle golden markers along stalk
    const tiers = [
      { frac: 0.25, label: 'LOW', color: '#9ee884' },
      { frac: 0.52, label: 'MID', color: '#ffdf6b' },
      { frac: 0.78, label: 'HIGH', color: '#ffac42' },
      { frac: 0.96, label: 'TOP!', color: '#ff6978' },
    ];
    for (const tier of tiers) {
      const ty = baseY - goal.height * tier.frac;
      ctx.strokeStyle = 'rgba(255, 250, 210, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(baseX - 18, ty);
      ctx.lineTo(baseX + 18, ty);
      ctx.stroke();
      ctx.font = '800 10px "Nunito", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = tier.color;
      ctx.fillText(tier.label, baseX + 24, ty + 3);
    }

    // Green leafy base mound
    ctx.fillStyle = '#2d9344';
    ctx.beginPath();
    ctx.ellipse(baseX, baseY - 6, 38, 16, 0, Math.PI, 0);
    ctx.fill();

    // Thick gently curved stalk
    ctx.strokeStyle = '#3cb04f';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, baseY - 4);
    ctx.quadraticCurveTo(baseX + sway * 0.4, baseY - goal.height * 0.5, baseX + sway, topY);
    ctx.stroke();
    ctx.strokeStyle = '#62cf68';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(baseX - 2, baseY - 8);
    ctx.quadraticCurveTo(baseX - 2 + sway * 0.4, baseY - goal.height * 0.5, baseX - 2 + sway, topY);
    ctx.stroke();

    // Side leaves
    ctx.fillStyle = '#40b355';
    ctx.beginPath();
    ctx.ellipse(baseX - 28 + sway * 0.35, baseY - 110, 24, 11, -0.45, 0, Math.PI * 2);
    ctx.ellipse(baseX + 28 + sway * 0.55, baseY - 168, 22, 10, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Radiant Sunburst bloom at top
    const hx = baseX + sway;
    const hy = topY;
    const aura = ctx.createRadialGradient(hx, hy, 20, hx, hy, 88);
    aura.addColorStop(0, 'rgba(255, 228, 86, 0.65)');
    aura.addColorStop(1, 'rgba(255, 228, 86, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(hx, hy, 88, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(time * 0.28);
    for (let i = 0; i < 14; i++) {
      ctx.save();
      ctx.rotate((i / 14) * Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#ffd23f' : '#ffae2b';
      ctx.beginPath();
      ctx.ellipse(0, -40, 12, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Cozy smiling brown center disc
    ctx.fillStyle = '#6b3e1b';
    ctx.beginPath();
    ctx.arc(hx, hy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c622e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(hx - 8, hy - 4, 3.3, 0, Math.PI * 2);
    ctx.arc(hx + 8, hy - 4, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff5cf';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(hx, hy + 2, 10, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Subtle grab ring indicator during slide
    if (goalGrabY !== null) {
      ctx.strokeStyle = '#fff7cc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(baseX, goalGrabY, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawCarrotSlice(ctx: CanvasRenderingContext2D, c: CarrotSliceDef, time: number): void {
    const bob = c.magnetized ? 0 : Math.sin(time * 4.2 + c.x * 0.03) * 4;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    if (c.magnetized) {
      ctx.scale(1.18, 1.18);
    }
    ctx.rotate(Math.sin(time * 2.5 + c.x * 0.04) * 0.12);
    // Soft glow (brighter golden shimmer as it smoothly zips into the bunny!)
    ctx.fillStyle = c.magnetized ? 'rgba(255, 220, 96, 0.52)' : 'rgba(255, 166, 48, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, c.magnetized ? 19 : 16, 0, Math.PI * 2);
    ctx.fill();
    // Crisp round orange carrot coin slice
    ctx.fillStyle = '#ff7a22';
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c94f0c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffae42';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Tiny green leaf sprig
    ctx.fillStyle = '#38b551';
    ctx.beginPath();
    ctx.ellipse(2, -12, 3.5, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawGoldenClover(ctx: CanvasRenderingContext2D, cl: GoldenCloverDef, time: number): void {
    const bob = Math.sin(time * 3.1 + cl.slotIndex * 1.5) * 6;
    ctx.save();
    ctx.translate(cl.x, cl.y + bob);
    // Rotating halo
    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 36);
    aura.addColorStop(0, 'rgba(255, 224, 92, 0.72)');
    aura.addColorStop(1, 'rgba(255, 210, 48, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(Math.sin(time * 2.2) * 0.14);
    ctx.scale(1 + Math.sin(time * 5.2) * 0.06, 1 + Math.sin(time * 5.2) * 0.06);
    // 4 shimmering golden heart-leaves
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#b9780a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -10, 8.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8bd';
      ctx.beginPath();
      ctx.ellipse(-2.2, -13, 3.2, 4.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#fff6b0';
    ctx.beginPath();
    ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPowerUp(ctx: CanvasRenderingContext2D, pu: PowerUpEntity, time: number): void {
    const cx = pu.x + pu.w * 0.5;
    const cy = pu.y + pu.h * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    if (pu.kind === 'radish') {
      // Giant Crisp Radish
      const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 28);
      glow.addColorStop(0, 'rgba(255, 125, 175, 0.52)');
      glow.addColorStop(1, 'rgba(255, 125, 175, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      // Leaves
      ctx.fillStyle = '#2eab4d';
      ctx.beginPath();
      ctx.ellipse(-6, -15, 5, 10, -0.35, 0, Math.PI * 2);
      ctx.ellipse(6, -15, 5, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      // Plump magenta & cream bulb
      const rg = ctx.createLinearGradient(0, -12, 0, 16);
      rg.addColorStop(0, '#e83e7c');
      rg.addColorStop(0.62, '#ff6d9f');
      rg.addColorStop(1, '#fff6eb');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 1, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9e1c4b';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Shine
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(-5, -3, 3.2, 5.2, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Zoomie Clover (rainbow star-clover)
      const col = RAINBOW_COLORS[Math.floor(time * 9) % RAINBOW_COLORS.length];
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
      glow.addColorStop(0, `${col}aa`);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(time * 3.8);
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.fillStyle = RAINBOW_COLORS[(Math.floor(time * 9) + i) % RAINBOW_COLORS.length];
        ctx.beginPath();
        ctx.ellipse(0, -10, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyDef, time: number): void {
    const cx = e.x + e.w * 0.5;
    const cy = e.y + e.h * 0.5;
    const facing = e.vx >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(cx, e.y + e.h);
    if (e.state === 'squashed') {
      ctx.scale(1.28, 0.34);
    } else if (e.state === 'knocked') {
      ctx.translate(0, -e.h * 0.5);
      ctx.scale(1, -1);
      ctx.translate(0, e.h * 0.5);
    }
    ctx.scale(facing, 1);

    if (e.kind === 'beetle') {
      const legBob = Math.sin(time * 12 + (e.animPhase ?? 0)) * 3;
      // Legs
      ctx.strokeStyle = '#2d243b';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const lx of [-11, 0, 11]) {
        ctx.beginPath();
        ctx.moveTo(lx, -8);
        ctx.lineTo(lx + (lx === 0 ? -legBob : legBob), 0);
        ctx.stroke();
      }
      // Glossy indigo dome shell
      ctx.fillStyle = '#53437d';
      ctx.beginPath();
      ctx.ellipse(0, -14, e.w * 0.5, 16, 0, Math.PI, 0);
      ctx.lineTo(e.w * 0.5, -8);
      ctx.lineTo(-e.w * 0.5, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2d2247';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Gloss highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(-6, -21, 9, 4, -0.35, 0, Math.PI * 2);
      ctx.fill();
      // Cute grumpy eyes
      ctx.fillStyle = '#fff5e0';
      ctx.beginPath();
      ctx.arc(10, -15, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1629';
      ctx.beginPath();
      ctx.arc(11.5, -15, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2d2247';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(5, -21);
      ctx.lineTo(14, -18);
      ctx.stroke();
    } else if (e.kind === 'hopper') {
      // Lively Spring Meadow Frog (crouches before jumping!)
      const crouching = (e.vy ?? 0) === 0 && (e.hopTimer ?? 1) < 0.25;
      const inAir = (e.vy ?? 0) < -30 || (e.vy ?? 0) > 30;
      ctx.scale(crouching ? 1.16 : 1, crouching ? 0.78 : inAir ? 1.12 : 1);
      // Springy hind legs
      ctx.fillStyle = '#2d9e4d';
      ctx.beginPath();
      ctx.ellipse(-10, -7, 10, 6.5, inAir ? 0.4 : -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#195e2d';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Plump emerald frog body
      ctx.fillStyle = '#42c462';
      ctx.beginPath();
      ctx.ellipse(2, -16, 17, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#195e2d';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Cream belly
      ctx.fillStyle = '#eef8b8';
      ctx.beginPath();
      ctx.ellipse(6, -12, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Big cheerful frog eyes on top
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, -28, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#195e2d';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#1a241b';
      ctx.beginPath();
      ctx.arc(10, -28, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'bumble') {
      // Hovering Bumble Wasp with fluttering translucent wings!
      const wingFlap = Math.sin(time * 34 + (e.animPhase ?? 0)) * 0.45;
      // Fluttering wings
      ctx.save();
      ctx.translate(-2, -26);
      ctx.rotate(wingFlap - 0.3);
      ctx.fillStyle = 'rgba(232, 248, 255, 0.85)';
      ctx.strokeStyle = 'rgba(130, 175, 200, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -8, 7, 12, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Fuzzy golden body
      ctx.fillStyle = '#ffcb36';
      ctx.beginPath();
      ctx.ellipse(0, -16, 18, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Dark chocolate stripes
      ctx.fillStyle = '#362317';
      ctx.fillRect(-10, -28, 5, 24);
      ctx.fillRect(0, -29, 5, 26);
      ctx.strokeStyle = '#362317';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -16, 18, 13.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Expressive eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(11, -18, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f1612';
      ctx.beginPath();
      ctx.arc(12.5, -18, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'spiky') {
      // Unmistakable Spiky Urchin-Bug (don't stomp — vault over or bowl with a shell!)
      const legBob = Math.sin(time * 11 + (e.animPhase ?? 0)) * 2.5;
      ctx.fillStyle = '#3a1622';
      ctx.beginPath();
      ctx.arc(-9 + legBob, -3, 3.5, 0, Math.PI * 2);
      ctx.arc(9 - legBob, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Bright warning ivory spikes along dorsal crest
      ctx.fillStyle = '#fff5d6';
      ctx.strokeStyle = '#751b2b';
      ctx.lineWidth = 1.8;
      for (const [sx, sy, ang] of [
        [-13, -24, -0.55],
        [-4, -30, -0.18],
        [5, -30, 0.18],
        [13, -24, 0.55],
      ]) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-4.5, 6);
        ctx.lineTo(0, -8);
        ctx.lineTo(4.5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Crimson armored shell
      ctx.fillStyle = '#cf324f';
      ctx.beginPath();
      ctx.ellipse(0, -14, 19.5, 14, 0, Math.PI, 0);
      ctx.lineTo(19.5, -6);
      ctx.lineTo(-19.5, -6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6b1424';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Grumpy eyes
      ctx.fillStyle = '#fff6df';
      ctx.beginPath();
      ctx.arc(10, -14, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f1216';
      ctx.beginPath();
      ctx.arc(11.4, -14, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Roly-Poly (walks OR curls into armored bowling shell!)
      if (e.state === 'shell_idle' || e.state === 'shell_roll') {
        const spin = e.state === 'shell_roll' ? time * 18 * facing : 0;
        ctx.translate(0, -16);
        ctx.rotate(spin);
        ctx.fillStyle = '#5e768f';
        ctx.beginPath();
        ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#33465c';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Spiral shell ribs
        ctx.strokeStyle = '#8faac4';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0.2, Math.PI * 1.65);
        ctx.stroke();
        ctx.fillStyle = '#fff2d0';
        ctx.beginPath();
        ctx.arc(-5, -6, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const bob = Math.sin(time * 10 + (e.animPhase ?? 0)) * 2.5;
        // Feet
        ctx.fillStyle = '#33465c';
        ctx.beginPath();
        ctx.arc(-9 + bob, -3, 3.6, 0, Math.PI * 2);
        ctx.arc(9 - bob, -3, 3.6, 0, Math.PI * 2);
        ctx.fill();
        // Segmented slate shell
        ctx.fillStyle = '#66819c';
        ctx.beginPath();
        ctx.ellipse(0, -15, 21, 16, 0, Math.PI, 0);
        ctx.lineTo(21, -7);
        ctx.lineTo(-21, -7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#33465c';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Armor bands
        ctx.strokeStyle = '#a0b7ce';
        ctx.lineWidth = 2.4;
        for (const sx of [-9, -1, 7]) {
          ctx.beginPath();
          ctx.moveTo(sx, -28);
          ctx.quadraticCurveTo(sx - 3, -17, sx, -8);
          ctx.stroke();
        }
        // Little curious eyes
        ctx.fillStyle = '#fff6df';
        ctx.beginPath();
        ctx.arc(13, -14, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e2833';
        ctx.beginPath();
        ctx.arc(14.2, -14, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    void cy;
  }

  private drawBunny(ctx: CanvasRenderingContext2D, p: PlayerRenderState, time: number): void {
    // Blink softly during post-hit invulnerability
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0 && p.zoomieTimeLeft <= 0) {
      return;
    }

    const palette = FUR_PALETTES[this.appearance.furColor] ?? FUR_PALETTES.cream;
    const isZoomie = p.zoomieTimeLeft > 0;
    const radishScale = p.hasRadish ? 1.12 : 1.0;

    ctx.save();
    ctx.translate(p.x + p.w * 0.5, p.y + p.h);

    // Zoomie Clover rainbow aura behind bunny
    if (isZoomie) {
      const col = RAINBOW_COLORS[Math.floor(time * 12) % RAINBOW_COLORS.length];
      const aura = ctx.createRadialGradient(0, -28, 6, 0, -28, 44);
      aura.addColorStop(0, `${col}99`);
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -28, 44, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.hasRadish) {
      const aura = ctx.createRadialGradient(0, -28, 6, 0, -28, 36);
      aura.addColorStop(0, 'rgba(255, 160, 195, 0.34)');
      aura.addColorStop(1, 'rgba(255, 160, 195, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -28, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.scale(p.facing * p.scaleX * radishScale, p.scaleY * radishScale);

    // Thumper Slam cannonball spin tuck!
    if (p.isSlamming) {
      ctx.translate(0, -26);
      ctx.rotate(time * 16);
      ctx.translate(0, 26);
    }

    const stride = p.onGround ? Math.sin(p.runPhase) * (Math.abs(p.vx) > 25 ? 7 : 0) : 4;
    const bob = p.onGround && Math.abs(p.vx) > 20 ? Math.abs(Math.cos(p.runPhase)) * 3.5 : 0;

    // Ground contact shadow hint
    if (p.onGround) {
      ctx.fillStyle = 'rgba(26, 48, 28, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, -bob);

    // Fluffy cotton tail
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-15, -18, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80, 60, 45, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Back foot
    ctx.fillStyle = palette.primary;
    ctx.beginPath();
    ctx.ellipse(-6 - stride * 0.7, -5, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trailing back ear
    const earAngle = -0.22 + p.earLag;
    ctx.save();
    ctx.translate(-5, -42);
    ctx.rotate(earAngle - 0.14);
    ctx.fillStyle = palette.primary;
    ctx.beginPath();
    ctx.ellipse(0, -13, 6.2, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70, 50, 35, 0.25)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = palette.innerEar;
    ctx.beginPath();
    ctx.ellipse(0.5, -12, 3.2, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Plump torso
    const furFill = isZoomie
      ? RAINBOW_COLORS[Math.floor(time * 15) % RAINBOW_COLORS.length]
      : palette.primary;
    ctx.fillStyle = furFill;
    ctx.beginPath();
    ctx.ellipse(0, -21, 15.5, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(65, 45, 30, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Cozy cream belly patch
    ctx.fillStyle = palette.belly;
    ctx.beginPath();
    ctx.ellipse(5, -19, 8.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scarf accent if equipped
    if (this.appearance.scarfColor && this.appearance.scarfColor !== 'none') {
      ctx.fillStyle =
        this.appearance.scarfColor === 'berry'
          ? '#d6456a'
          : this.appearance.scarfColor === 'sunflower' || this.appearance.scarfColor === 'sunbeam'
            ? '#f5b82e'
            : this.appearance.scarfColor === 'sky'
              ? '#4ba8f5'
              : '#2ea85d';
      roundRect(ctx, -11, -34, 23, 7, 3.5);
      ctx.fill();
    }

    // Front foot
    ctx.fillStyle = furFill;
    ctx.beginPath();
    ctx.ellipse(6 + stride * 0.8, -5, 9.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(65, 45, 30, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Expressive round head
    ctx.fillStyle = furFill;
    ctx.beginPath();
    ctx.arc(3, -40, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(65, 45, 30, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Front floppy ear
    ctx.save();
    ctx.translate(1, -50);
    ctx.rotate(earAngle + 0.08);
    ctx.fillStyle = furFill;
    ctx.beginPath();
    ctx.ellipse(0, -13, 6.2, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(65, 45, 30, 0.26)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = palette.innerEar;
    ctx.beginPath();
    ctx.ellipse(0.6, -12, 3.2, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Hat flair hint matching Bunnyburrow avatar
    if (this.appearance.hatStyle === 'santa_hat') {
      ctx.fillStyle = '#e04248';
      ctx.beginPath();
      ctx.moveTo(-7, -50);
      ctx.lineTo(13, -50);
      ctx.lineTo(-4, -67);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -9, -53, 24, 6, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-6, -67, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.appearance.hatStyle === 'straw') {
      ctx.fillStyle = '#f0ca6e';
      ctx.beginPath();
      ctx.ellipse(3, -50, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, -6, -59, 18, 9, 4);
      ctx.fill();
    } else if (this.appearance.hatStyle === 'flower_crown') {
      for (const [fx, fc] of [
        [-4, '#ff7ba5'],
        [4, '#ffe159'],
        [11, '#85d6ff'],
      ] as const) {
        ctx.fillStyle = fc;
        ctx.beginPath();
        ctx.arc(fx, -52, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bright eye + rosy cheek + pink nose
    ctx.fillStyle = '#1f1814';
    ctx.beginPath();
    ctx.arc(10.5, -42, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(11.3, -43, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 130, 155, 0.55)';
    ctx.beginPath();
    ctx.ellipse(9.5, -36.5, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2829a';
    ctx.beginPath();
    ctx.arc(16.5, -39, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Arm pose (reaching forward when holding Giant Sunflower!)
    ctx.fillStyle = furFill;
    if (p.isHoldingGoal) {
      ctx.beginPath();
      ctx.ellipse(14, -30, 6.5, 4.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(8 - stride * 0.4, -22, 5.5, 4.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const pt of particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.kind === 'shock') {
        const r = pt.size * (1.8 - alpha);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.5, 5 * alpha);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.9, r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'petal') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.3, pt.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'debris') {
        ctx.fillStyle = pt.color;
        roundRect(ctx, -pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size, 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawCallouts(ctx: CanvasRenderingContext2D, callouts: FloatingCallout[]): void {
    for (const c of callouts) {
      const t = 1 - c.life / c.maxLife;
      const alpha = t < 0.72 ? 1 : (1 - t) / 0.28;
      const scale = t < 0.14 ? 0.7 + (t / 0.14) * 0.42 : 1.05 - Math.min(0.1, (t - 0.14) * 0.2);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(c.x, c.y);
      ctx.scale(scale, scale);
      ctx.font = '800 14px "Nunito", sans-serif';
      const tw = ctx.measureText(c.text).width;
      ctx.fillStyle = c.bgColor;
      roundRect(ctx, -tw * 0.5 - 9, -13, tw + 18, 25, 12.5);
      ctx.fill();
      ctx.fillStyle = c.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, 0, 0);
      ctx.restore();
    }
  }
}
