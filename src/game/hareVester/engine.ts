import { bunnyAudio } from '../audio';
import { BunnyAppearance, GameSettings } from '../types';
import {
  clampInsideFieldShape,
  generateFieldGrid,
  getNextPattern,
  isInsidePlayableField,
  isInsideSiloPad,
  pickRandomPattern,
  spawnGoldenCluster,
} from './fieldGenerator';
import {
  buildHareVesterReward,
  evaluateWeighInRibbons,
  loadHareVesterBest,
  saveHareVesterBest,
  saveHareVesterLastPattern,
} from './persistence';
import { HareVesterCamera, HareVesterRenderer, WeighInRenderState } from './renderer';
import {
  CornCellState,
  CrowAgent,
  DEFAULT_HARE_VESTER_CONFIG,
  FieldGrid,
  FieldPatternId,
  FloatingCallout,
  FlyingCob,
  GoldenClusterEvent,
  HareVesterBestRecord,
  HareVesterConfig,
  HareVesterHudSnapshot,
  HareVesterPhase,
  HareVesterRewardPayload,
  HareVesterStats,
  HornWave,
  WeighInRibbon,
  WorldParticle,
  getTrailerMultiplier,
} from './types';

export interface HareVesterCallbacks {
  onHudUpdate: (hud: HareVesterHudSnapshot) => void;
  onRewardEarned?: (reward: HareVesterRewardPayload) => void;
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class HareVesterEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cfg: HareVesterConfig;
  private appearance: BunnyAppearance;
  private callbacks: HareVesterCallbacks;
  private renderer: HareVesterRenderer;
  private grid: FieldGrid;

  private rafId = 0;
  private lastTs = 0;
  private disposed = false;
  private globalTime = 0;
  private hudEmitTimer = 0;
  private viewportW = 1;
  private viewportH = 1;

  // Smooth, shake-free responsive camera
  private camX = 0;
  private camY = 0;
  private camZoom = 1;

  // Game State
  private phase: HareVesterPhase = 'ready';
  private countdownTimer = 0;
  private countdownNum = 3;
  private timeLeftSec: number;
  private lastCountdownBeep = 11;

  // Tractor physics state
  private tractorX = 0;
  private tractorY = 0;
  private tractorAngle = -Math.PI * 0.5;
  private speed = 0;
  private steerTilt = 0;
  private bladeSpin = 0;
  private bobPhase = 0;
  private cutPulse = 0;
  private bumpRecoilTimer = 0;
  private trailerX = 0;
  private trailerY = 0;
  private trailerAngle = -Math.PI * 0.5;
  private prevTractorX = 0;
  private prevTractorY = 0;

  // Loop & Risk/Reward State
  private bankedWeightLb = 0;
  private trailerFill = 0; // 0..trailerCapacity
  private stalksCut = 0;
  private biggestSingleBankLb = 0;
  private siloDeposits = 0;
  private goldenCobsCollected = 0;
  private crowsScattered = 0;
  private rockHits = 0;
  private turboActivations = 0;

  private turboEnergy = 0;
  private turboFullAutoTimer = 0;
  private turboActiveTimer = 0;
  private hornCooldown = 0;
  private dewBuffTimer = 0;
  private inMud = false;
  private siloPourActive = false;
  private dumpTickTimer = 0;
  private cutSoundTimer = 0;
  private exhaustTimer = 0;
  private goldenSpawnTimer = 11.5;
  private crowSpawnTimer = 8.0;
  private fullLoadAnnounced = false;
  private nextEntityId = 1;

  // Dynamic entities
  private goldenEvent: GoldenClusterEvent | null = null;
  private crows: CrowAgent[] = [];
  private flyingCobs: FlyingCob[] = [];
  private particles: WorldParticle[] = [];
  private hornWaves: HornWave[] = [];
  private callouts: FloatingCallout[] = [];

  // Weigh-In Ceremony state
  private weighIn: WeighInRenderState | null = null;
  private bestRecord: HareVesterBestRecord = loadHareVesterBest();
  private isNewBest = false;
  private reward: HareVesterRewardPayload | null = null;
  private rewardSent = false;
  private stats: HareVesterStats;

  // Input state
  private keys = new Set<string>();
  private virtualX = 0;
  private virtualY = 0;
  private muted = false;
  private volume = 0.7;
  private showMiniMap = true;

  // Gentle synthesized tractor engine hum
  private audioCtx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    appearance: BunnyAppearance,
    settings: GameSettings,
    callbacks: HareVesterCallbacks,
    config: HareVesterConfig = DEFAULT_HARE_VESTER_CONFIG,
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.cfg = config;
    this.appearance = appearance;
    this.callbacks = callbacks;
    this.muted = !settings.soundEnabled;
    this.volume = settings.volume;
    this.timeLeftSec = config.heatDurationSec;

    this.renderer = new HareVesterRenderer(config);
    const initialPattern: FieldPatternId = this.bestRecord.lastPattern ?? 'meadow_oval';
    this.grid = generateFieldGrid(config, initialPattern);
    this.renderer.rebuildGroundCache(this.grid);
    this.stats = this.createStats();
    this.resetTractorPose();

    this.resize();
    this.snapCameraToTarget();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);

    this.emitHud();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private createStats(): HareVesterStats {
    return {
      pattern: this.grid.pattern,
      bankedWeightLb: 0,
      unbankedRawLb: 0,
      unbankedHalfCreditLb: 0,
      ribbonBonusLb: 0,
      finalWeightLb: 0,
      stalksCut: 0,
      totalInitialStalks: this.grid.totalInitialStalks,
      cleanlinessPct: 0,
      biggestSingleBankLb: 0,
      siloDeposits: 0,
      goldenCobsCollected: 0,
      crowsScattered: 0,
      rockHits: 0,
      turboActivations: 0,
      beatRival: false,
    };
  }

  private resetTractorPose(): void {
    this.tractorX = this.grid.spawnX;
    this.tractorY = this.grid.spawnY;
    this.tractorAngle = -Math.PI * 0.5;
    this.prevTractorX = this.tractorX;
    this.prevTractorY = this.tractorY;
    this.speed = 0;
    this.steerTilt = 0;
    this.cutPulse = 0;
    this.bumpRecoilTimer = 0;
    this.trailerAngle = this.tractorAngle;
    this.trailerX = this.tractorX - Math.cos(this.tractorAngle) * 58;
    this.trailerY = this.tractorY - Math.sin(this.tractorAngle) * 58;
  }

  private computeCameraTarget(): HareVesterCamera {
    const vw = Math.max(1, this.viewportW);
    const vh = Math.max(1, this.viewportH);
    const minDim = Math.min(vw, vh);
    const isCompactLandscape = vw > vh && vh < 520;
    const isPhoneOrCompact = vw < 768 || vh < 520;
    const isDesktop = vw >= 1024 && vh >= 620;

    // Guarantee full-bleed coverage of the farm world (zero tiny centered square or letterbox gaps)
    const coverZoom = Math.max(vw / (this.cfg.fieldWidth + 240), vh / (this.cfg.fieldHeight + 220));

    let targetZoom: number;
    if (isCompactLandscape) {
      // Wider sightline on horizontal mobile so upcoming curves, rocks & rows are easy to read while steering!
      const landscapeZoom = Math.min(0.92, Math.max(0.64, minDim / 485));
      targetZoom = Math.max(coverZoom, landscapeZoom);
    } else if (isPhoneOrCompact) {
      // Crisp, tactile close-up action scale on vertical mobile
      const actionZoom = Math.min(1.08, Math.max(0.76, minDim / 445));
      targetZoom = Math.max(coverZoom, actionZoom);
    } else if (isDesktop) {
      // Wide farm panorama that fills the desktop screen cleanly edge-to-edge
      targetZoom = Math.min(1.24, Math.max(0.82, coverZoom));
    } else {
      // Tablet: rich mid-close follow view
      const tabletZoom = Math.min(1.15, Math.max(0.84, minDim / 720));
      targetZoom = Math.max(coverZoom, tabletZoom);
    }

    const visW = vw / targetZoom;
    const visH = vh / targetZoom;

    // Gentle velocity look-ahead while driving; steady balanced framing while ready
    let desiredX: number;
    let desiredY: number;
    if (this.phase === 'ready') {
      desiredX = this.cfg.fieldWidth * 0.5;
      desiredY = this.cfg.fieldHeight * 0.44;
    } else {
      const lookAhead = Math.min(72, this.speed * 0.22);
      desiredX = this.tractorX + Math.cos(this.tractorAngle) * lookAhead;
      desiredY = this.tractorY + Math.sin(this.tractorAngle) * lookAhead;
    }

    // Clamp cleanly within the lush farm meadow boundaries, with extra HUD breathing room top/bottom
    const minBoundX = -135;
    const maxBoundX = this.cfg.fieldWidth + 135;
    const minBoundY = -135;
    const maxBoundY = this.cfg.fieldHeight + 145;

    const spanX = maxBoundX - minBoundX;
    const spanY = maxBoundY - minBoundY;

    const clampedX =
      visW >= spanX
        ? this.cfg.fieldWidth * 0.5
        : Math.max(minBoundX + visW * 0.5, Math.min(maxBoundX - visW * 0.5, desiredX));

    const clampedY =
      visH >= spanY
        ? this.cfg.fieldHeight * 0.5
        : Math.max(minBoundY + visH * 0.5, Math.min(maxBoundY - visH * 0.5, desiredY));

    return { x: clampedX, y: clampedY, zoom: targetZoom };
  }

  private snapCameraToTarget(): void {
    const target = this.computeCameraTarget();
    this.camX = target.x;
    this.camY = target.y;
    this.camZoom = target.zoom;
  }

  private updateCamera(dt: number): void {
    const target = this.computeCameraTarget();
    const posEase = 1 - Math.exp(-6.2 * dt);
    const zoomEase = 1 - Math.exp(-5.0 * dt);
    this.camX += (target.x - this.camX) * posEase;
    this.camY += (target.y - this.camY) * posEase;
    this.camZoom += (target.zoom - this.camZoom) * zoomEase;
  }

  public setPattern(pattern: FieldPatternId): void {
    if (this.phase !== 'ready') return;
    this.bestRecord = saveHareVesterLastPattern(pattern);
    this.grid = generateFieldGrid(this.cfg, pattern);
    this.renderer.rebuildGroundCache(this.grid);
    this.stats = this.createStats();
    this.resetTractorPose();
    this.emitHud();
  }

  public startRun(pattern?: FieldPatternId): void {
    bunnyAudio.unlock();
    this.initEngineHum();
    const nextPattern = pattern ?? this.grid.pattern;
    this.bestRecord = saveHareVesterLastPattern(nextPattern);
    this.grid = generateFieldGrid(this.cfg, nextPattern);
    this.renderer.rebuildGroundCache(this.grid);
    this.resetTractorPose();

    this.timeLeftSec = this.cfg.heatDurationSec;
    this.lastCountdownBeep = 11;
    this.bankedWeightLb = 0;
    this.trailerFill = 0;
    this.stalksCut = 0;
    this.biggestSingleBankLb = 0;
    this.siloDeposits = 0;
    this.goldenCobsCollected = 0;
    this.crowsScattered = 0;
    this.rockHits = 0;
    this.turboActivations = 0;
    this.turboEnergy = 0;
    this.turboFullAutoTimer = 0;
    this.turboActiveTimer = 0;
    this.hornCooldown = 0;
    this.dewBuffTimer = 0;
    this.bumpRecoilTimer = 0;
    this.cutPulse = 0;
    this.inMud = false;
    this.siloPourActive = false;
    this.fullLoadAnnounced = false;
    this.goldenEvent = null;
    this.goldenSpawnTimer = 11.5;
    this.crowSpawnTimer = 8.0;
    this.crows = [];
    this.flyingCobs = [];
    this.particles = [];
    this.hornWaves = [];
    this.callouts = [];
    this.weighIn = null;
    this.reward = null;
    this.rewardSent = false;
    this.isNewBest = false;
    this.stats = this.createStats();

    this.phase = 'countdown';
    this.countdownTimer = 2.1;
    this.countdownNum = 3;
    this.snapCameraToTarget();
    if (!this.muted) bunnyAudio.playCountdownTick(false);
    this.emitHud();
  }

  public restartWithFreshPattern(): void {
    this.startRun(pickRandomPattern(this.grid.pattern));
  }

  public startNextCourse(): void {
    this.startRun(getNextPattern(this.grid.pattern));
  }

  public setShowMiniMap(show: boolean): void {
    this.showMiniMap = show;
  }

  public togglePause(): void {
    if (this.phase === 'running') {
      this.phase = 'paused';
      this.silenceEngineHum();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'running';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public setMuted(muted: boolean, volume = this.volume): void {
    this.muted = muted;
    this.volume = volume;
    if (muted) this.silenceEngineHum();
    this.emitHud();
  }

  public setVirtualStick(x: number, y: number): void {
    const len = Math.hypot(x, y);
    if (len > 1) {
      this.virtualX = x / len;
      this.virtualY = y / len;
    } else {
      this.virtualX = x;
      this.virtualY = y;
    }
  }

  public triggerHorn(): void {
    if (this.phase !== 'running' || this.hornCooldown > 0) return;
    this.hornCooldown = this.cfg.hornCooldownSec;
    if (!this.muted) bunnyAudio.playTractorHorn();

    this.hornWaves.push({
      x: this.tractorX,
      y: this.tractorY,
      radius: 18,
      maxRadius: this.cfg.hornRadius,
      life: 0.44,
      maxLife: 0.44,
    });

    // Rattle nearby cornstalks (purely local plant animation, zero screen shake)
    const rad = this.cfg.hornRadius;
    const minC = Math.max(0, Math.floor((this.tractorX - rad) / this.grid.cellW));
    const maxC = Math.min(this.grid.cols - 1, Math.floor((this.tractorX + rad) / this.grid.cellW));
    const minR = Math.max(0, Math.floor((this.tractorY - rad) / this.grid.cellH));
    const maxR = Math.min(this.grid.rows - 1, Math.floor((this.tractorY + rad) / this.grid.cellH));
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const wx = (c + 0.5) * this.grid.cellW;
        const wy = (r + 0.5) * this.grid.cellH;
        const d = Math.hypot(wx - this.tractorX, wy - this.tractorY);
        if (d <= rad) {
          this.grid.rattle[r * this.grid.cols + c] = Math.min(1, 1 - d / rad + 0.35);
        }
      }
    }

    // Scatter crows for bonus points!
    let scared = 0;
    for (let i = 0; i < this.crows.length; i++) {
      const cw = this.crows[i];
      if (cw.state === 'scattered') continue;
      const d = Math.hypot(cw.x - this.tractorX, cw.y - this.tractorY);
      if (d <= rad + 28) {
        cw.state = 'scattered';
        const ang = Math.atan2(cw.y - this.tractorY, cw.x - this.tractorX);
        cw.vx = Math.cos(ang) * 320;
        cw.vy = Math.sin(ang) * 320;
        scared += 1;
        this.spawnBurst(cw.x, cw.y, 18, 6, 'feather', '#252936');
      }
    }
    if (scared > 0) {
      this.crowsScattered += scared;
      const bonus = scared * 50;
      this.bankedWeightLb += bonus;
      if (!this.muted) bunnyAudio.playCrowScatter();
      this.pushCallout(
        this.tractorX,
        this.tractorY - 40,
        `CROW SCARE +${bonus} lb!`,
        '#0f3d7a',
        '#e6f2ff',
      );
    }
    this.emitHud();
  }

  public triggerTurbo(): void {
    if (this.phase !== 'running' || this.turboActiveTimer > 0) return;
    if (this.turboEnergy < this.cfg.turboEnergyNeeded) return;
    this.activateTurbo();
  }

  private activateTurbo(): void {
    this.turboEnergy = 0;
    this.turboFullAutoTimer = 0;
    this.turboActiveTimer = this.cfg.turboDurationSec;
    this.turboActivations += 1;
    if (!this.muted) bunnyAudio.playTurboIgnite();
    this.spawnBurst(this.tractorX, this.tractorY, 12, 12, 'spark', '#ffe052');
    this.pushCallout(
      this.tractorX,
      this.tractorY - 46,
      'GOLDEN OVERDRIVE!',
      '#7a4600',
      '#fff5c4',
    );
    this.emitHud();
  }

  private initEngineHum(): void {
    try {
      if (!this.audioCtx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      if (!this.engineOsc) {
        const osc = this.audioCtx.createOscillator();
        const filter = this.audioCtx.createBiquadFilter();
        const gain = this.audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 54;
        filter.type = 'lowpass';
        filter.frequency.value = 175;
        gain.gain.value = 0.0001;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        this.engineOsc = osc;
        this.engineGain = gain;
      }
    } catch {
      // Ignore if AudioContext unavailable
    }
  }

  private updateEngineHum(): void {
    if (!this.audioCtx || !this.engineOsc || !this.engineGain) return;
    if (this.muted || this.phase !== 'running') {
      this.silenceEngineHum();
      return;
    }
    const now = this.audioCtx.currentTime;
    const speedRatio = Math.min(1.4, this.speed / this.cfg.baseSpeed);
    const freq = 52 + speedRatio * 48 + (this.turboActiveTimer > 0 ? 28 : 0);
    const targetGain = Math.min(0.052, (0.016 + speedRatio * 0.02) * this.volume);
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  private silenceEngineHum(): void {
    if (!this.audioCtx || !this.engineGain) return;
    this.engineGain.gain.setTargetAtTime(0.0001, this.audioCtx.currentTime, 0.05);
  }

  private pushCallout(x: number, y: number, text: string, color: string, bgColor: string): void {
    this.callouts.push({
      id: this.nextEntityId++,
      x,
      y,
      text,
      color,
      bgColor,
      life: 1.2,
      maxLife: 1.2,
    });
    if (this.callouts.length > 6) this.callouts.shift();
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    kind: WorldParticle['kind'],
    color: string,
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = kind === 'confetti' ? 65 + Math.random() * 145 : 38 + Math.random() * 115;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: kind === 'exhaust' ? 36 + Math.random() * 20 : 46 + Math.random() * 64,
        size: kind === 'exhaust' ? 5 + Math.random() * 4 : 3.5 + Math.random() * 3,
        color,
        alpha: kind === 'exhaust' ? 0.55 : 1,
        life: kind === 'confetti' ? 1.8 + Math.random() : 0.45 + Math.random() * 0.35,
        maxLife: kind === 'confetti' ? 2.8 : 0.8,
        kind,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
      });
    }
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
  }

  private tick = (now: number): void => {
    if (this.disposed) return;
    const rawDt = (now - this.lastTs) / 1000;
    this.lastTs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.globalTime += dt;

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const nextNum = Math.ceil(this.countdownTimer / 0.7);
      if (nextNum !== this.countdownNum && nextNum >= 0) {
        this.countdownNum = nextNum;
        if (!this.muted) bunnyAudio.playCountdownTick(nextNum === 0);
        this.emitHud();
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'running';
        this.emitHud();
      }
      this.updateCamera(dt);
    } else if (this.phase === 'running') {
      this.updateSimulation(dt);
      this.updateCamera(dt);
    } else if (this.phase === 'ready') {
      this.updateCamera(dt);
    } else if (this.phase === 'weigh_in') {
      this.updateWeighIn(dt);
    }

    this.updateEngineHum();
    this.renderFrame();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08 && this.phase !== 'paused') {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private updateSimulation(dt: number): void {
    if (this.hornCooldown > 0) this.hornCooldown = Math.max(0, this.hornCooldown - dt);
    if (this.dewBuffTimer > 0) this.dewBuffTimer = Math.max(0, this.dewBuffTimer - dt);
    if (this.cutSoundTimer > 0) this.cutSoundTimer = Math.max(0, this.cutSoundTimer - dt);
    if (this.cutPulse > 0) this.cutPulse = Math.max(0, this.cutPulse - dt * 5.5);

    // Final 10s countdown tick
    this.timeLeftSec = Math.max(0, this.timeLeftSec - dt);
    if (this.timeLeftSec <= 10 && this.timeLeftSec > 0) {
      const secCeil = Math.ceil(this.timeLeftSec);
      if (secCeil < this.lastCountdownBeep) {
        this.lastCountdownBeep = secCeil;
        if (!this.muted) bunnyAudio.playCountdownTick(false);
      }
    }
    if (this.timeLeftSec <= 0) {
      this.enterWeighInCeremony();
      return;
    }

    // Decay stalk rattle
    const rattle = this.grid.rattle;
    for (let i = 0; i < rattle.length; i++) {
      if (rattle[i] > 0) rattle[i] = Math.max(0, rattle[i] - dt * 2.8);
    }

    // Rotate sprinklers
    for (let i = 0; i < this.grid.sprinklers.length; i++) {
      this.grid.sprinklers[i].angle += dt * 3.4;
    }

    // Turbo timers
    if (this.turboActiveTimer > 0) {
      this.turboActiveTimer = Math.max(0, this.turboActiveTimer - dt);
    } else if (this.turboEnergy >= this.cfg.turboEnergyNeeded) {
      this.turboFullAutoTimer += dt;
      if (this.turboFullAutoTimer >= 1.4) {
        this.activateTurbo();
      }
    }

    // 1. Arcade directional steering (WASD / Arrows / Touch-Anywhere Drag)
    let inX = this.virtualX;
    let inY = this.virtualY;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) inX -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) inX += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) inY -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) inY += 1;
    const inputLen = Math.hypot(inX, inY);
    if (inputLen > 1) {
      inX /= inputLen;
      inY /= inputLen;
    }

    // Check mud pit & sprinkler zone
    this.inMud = false;
    for (let i = 0; i < this.grid.mudPits.length; i++) {
      const m = this.grid.mudPits[i];
      const dx = this.tractorX - m.x;
      const dy = this.tractorY - m.y;
      const cos = Math.cos(-m.angle);
      const sin = Math.sin(-m.angle);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      if ((lx * lx) / (m.rx * m.rx) + (ly * ly) / (m.ry * m.ry) <= 1) {
        this.inMud = true;
        break;
      }
    }
    for (let i = 0; i < this.grid.sprinklers.length; i++) {
      const sp = this.grid.sprinklers[i];
      if (Math.hypot(this.tractorX - sp.x, this.tractorY - sp.y) <= sp.radius) {
        this.inMud = false;
        if (this.dewBuffTimer < 3.4) {
          this.dewBuffTimer = 4.0;
          this.spawnBurst(this.tractorX, this.tractorY, 16, 4, 'dew', '#9cecff');
        }
      }
    }

    // Smooth, crisp steering response
    const turbo = this.turboActiveTimer > 0;
    const maxSpd =
      (turbo ? this.cfg.turboSpeed : this.cfg.baseSpeed) *
      (this.inMud && !turbo ? 0.58 : 1.0);

    if (this.bumpRecoilTimer > 0) {
      this.bumpRecoilTimer = Math.max(0, this.bumpRecoilTimer - dt);
      this.speed = Math.max(0, this.speed - dt * 320);
      this.steerTilt = Math.sin(this.bumpRecoilTimer * 28) * 0.65;
    } else if (inputLen > 0.06) {
      const targetAngle = Math.atan2(inY, inX);
      const diff = wrapAngle(targetAngle - this.tractorAngle);
      const turnRate = this.inMud && !turbo ? 7.0 : 11.6;
      this.tractorAngle = wrapAngle(
        this.tractorAngle + Math.max(-turnRate * dt, Math.min(turnRate * dt, diff)),
      );
      this.steerTilt = this.steerTilt * 0.8 + Math.max(-1, Math.min(1, diff * 1.5)) * 0.2;
      const targetSpd = maxSpd * Math.min(1, inputLen);
      this.speed += (targetSpd - this.speed) * Math.min(1, dt * 8.4);
    } else {
      this.steerTilt *= 0.85;
      this.speed = Math.max(0, this.speed - dt * 420);
    }

    // Move tractor & glide smoothly inside the course's custom shaped field & around ponds!
    this.prevTractorX = this.tractorX;
    this.prevTractorY = this.tractorY;
    this.tractorX += Math.cos(this.tractorAngle) * this.speed * dt;
    this.tractorY += Math.sin(this.tractorAngle) * this.speed * dt;

    const clamped = clampInsideFieldShape(
      this.tractorX,
      this.tractorY,
      this.grid.perimeter,
      this.grid.pond,
      34,
    );
    this.tractorX = clamped.x;
    this.tractorY = clamped.y;

    // Articulated trailer follows tractor cleanly
    const hitchX = this.tractorX - Math.cos(this.tractorAngle) * 24;
    const hitchY = this.tractorY - Math.sin(this.tractorAngle) * 24;
    const desiredAng = Math.atan2(hitchY - this.trailerY, hitchX - this.trailerX);
    this.trailerAngle = desiredAng;
    this.trailerX = hitchX - Math.cos(this.trailerAngle) * 34;
    this.trailerY = hitchY - Math.sin(this.trailerAngle) * 34;

    this.bladeSpin += dt * (turbo ? 24 : this.speed > 20 ? 15 : 4);
    this.bobPhase += dt * (5.5 + (this.speed / this.cfg.baseSpeed) * 8);

    // Stamp fading tire tracks onto cached track canvas
    if (Math.hypot(this.tractorX - this.prevTractorX, this.tractorY - this.prevTractorY) > 1.2) {
      this.renderer.stampTireTracks(
        this.prevTractorX,
        this.prevTractorY,
        this.tractorX,
        this.tractorY,
        this.tractorAngle,
        this.inMud,
        turbo,
      );
      if (this.inMud && Math.random() < 0.42) {
        this.spawnBurst(this.tractorX, this.tractorY, 2, 1, 'mud', '#5a361a');
      }
      if (turbo && Math.random() < 0.6) {
        this.spawnBurst(
          this.tractorX - Math.cos(this.tractorAngle) * 18,
          this.tractorY - Math.sin(this.tractorAngle) * 18,
          4,
          1,
          'spark',
          '#ffe052',
        );
      }
    }
    this.renderer.fadeTireTracks();

    // Exhaust puffs
    this.exhaustTimer += dt;
    if (this.exhaustTimer >= (turbo ? 0.09 : 0.2)) {
      this.exhaustTimer = 0;
      const exX = this.tractorX + Math.cos(this.tractorAngle) * 17 + Math.sin(this.tractorAngle) * 10;
      const exY = this.tractorY + Math.sin(this.tractorAngle) * 17 - Math.cos(this.tractorAngle) * 10;
      this.spawnBurst(exX, exY, 18, 1, 'exhaust', turbo ? '#ffe899' : '#f1f5f9');
    }

    // 2. Spatial-grid Cutter Bar Corn Harvesting!
    this.harvestCornUnderBlade(dt, turbo);

    // 3. Rock hazard checks (deflected in Golden Overdrive!)
    this.checkRockCollisions(turbo);

    // 4. Barn Silo Drop-Off Zone automatic banking!
    this.updateSiloDropOff(dt);

    // 5. Timed Golden Corn Cluster spawner
    if (this.goldenEvent) {
      this.goldenEvent.timeLeft -= dt;
      if (this.goldenEvent.timeLeft <= 0) {
        for (let i = 0; i < this.goldenEvent.cellIndices.length; i++) {
          const idx = this.goldenEvent.cellIndices[i];
          if (this.grid.cells[idx] === CornCellState.Golden) {
            this.grid.cells[idx] = CornCellState.Stalk;
          }
        }
        this.goldenEvent = null;
      }
    } else {
      this.goldenSpawnTimer -= dt;
      if (this.goldenSpawnTimer <= 0 && this.grid.remainingStalks > 12) {
        this.goldenSpawnTimer = 13.5;
        const spawned = spawnGoldenCluster(this.grid, this.tractorX, this.tractorY);
        if (spawned) {
          this.goldenEvent = {
            ...spawned,
            timeLeft: 10.5,
            duration: 10.5,
          };
          this.pushCallout(spawned.x, spawned.y - 30, 'GOLDEN CORN!', '#7a4b00', '#fff4b8');
        }
      }
    }

    // 6. Swooping Crows flock spawner & pecking behavior
    this.updateCrows(dt);

    // 7. Flying Cobs, Horn Waves, Particles, Callouts
    this.updateEffects(dt);
  }

  private harvestCornUnderBlade(dt: number, turbo: boolean): void {
    const bladeCenterX = this.tractorX + Math.cos(this.tractorAngle) * 30;
    const bladeCenterY = this.tractorY + Math.sin(this.tractorAngle) * 30;
    const halfW = turbo ? this.cfg.turboBladeHalfWidth : this.cfg.bladeHalfWidth;
    const reach = halfW + (turbo ? 32 : 16);

    const { cols, rows, cellW, cellH, cells } = this.grid;
    const minC = Math.max(0, Math.floor((bladeCenterX - reach) / cellW));
    const maxC = Math.min(cols - 1, Math.floor((bladeCenterX + reach) / cellW));
    const minR = Math.max(0, Math.floor((bladeCenterY - reach) / cellH));
    const maxR = Math.min(rows - 1, Math.floor((bladeCenterY + reach) / cellH));

    let cutAny = false;
    const cos = Math.cos(-this.tractorAngle);
    const sin = Math.sin(-this.tractorAngle);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const idx = r * cols + c;
        const st = cells[idx];
        if (st !== CornCellState.Stalk && st !== CornCellState.Golden) continue;

        const wx = (c + 0.5) * cellW;
        const wy = (r + 0.5) * cellH;
        const dx = wx - bladeCenterX;
        const dy = wy - bladeCenterY;
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;

        const inBlade = Math.abs(lx) <= 22 && Math.abs(ly) <= halfW + 10;
        const inMagnet = turbo && Math.hypot(dx, dy) <= reach;
        if (!inBlade && !inMagnet) continue;

        const isGolden = st === CornCellState.Golden;
        cells[idx] = CornCellState.Stubble;
        this.grid.remainingStalks = Math.max(0, this.grid.remainingStalks - 1);
        this.stalksCut += 1;
        cutAny = true;

        this.renderer.stampStubble(this.grid, c, r);
        this.spawnBurst(wx, wy, 10, isGolden ? 5 : 2, 'chaff', isGolden ? '#ffe066' : '#65b84b');

        const midX = (wx + this.trailerX) * 0.5 + (Math.random() - 0.5) * 40;
        const midY = (wy + this.trailerY) * 0.5 - 48;
        this.flyingCobs.push({
          x: wx,
          y: wy,
          startX: wx,
          startY: wy,
          ctrlX: midX,
          ctrlY: midY,
          progress: 0,
          duration: 0.28 + Math.random() * 0.08,
          golden: isGolden,
          dew: this.dewBuffTimer > 0,
        });

        const baseUnits = isGolden ? 4.2 : 1.4;
        const dewBonus = this.dewBuffTimer > 0 ? 1.25 : 1.0;
        this.trailerFill = Math.min(this.cfg.trailerCapacity, this.trailerFill + baseUnits * dewBonus);

        if (isGolden) {
          this.goldenCobsCollected += 1;
          this.bankedWeightLb += 25;
          if (!this.muted) bunnyAudio.playCobPop(true, this.dewBuffTimer > 0);
          this.pushCallout(wx, wy - 20, 'GOLDEN COB +25!', '#7a4b00', '#fff5b8');
        } else if (Math.random() < 0.35 && !this.muted) {
          bunnyAudio.playCobPop(false, this.dewBuffTimer > 0);
        }

        if (!turbo) {
          this.turboEnergy = Math.min(
            this.cfg.turboEnergyNeeded,
            this.turboEnergy + (isGolden ? 2.2 : 0.85),
          );
        }
      }
    }

    if (cutAny) {
      // Purely local tactile bounce on the tractor hood (zero camera shake!)
      if (!turbo) this.speed = Math.max(92, this.speed - dt * 16);
      this.cutPulse = Math.min(1, this.cutPulse + 0.45);
      if (this.cutSoundTimer <= 0 && !this.muted) {
        this.cutSoundTimer = 0.095;
        bunnyAudio.playBladeCut();
      }
      if (this.trailerFill >= this.cfg.trailerCapacity - 0.1 && !this.fullLoadAnnounced) {
        this.fullLoadAnnounced = true;
        this.pushCallout(this.tractorX, this.tractorY - 46, 'FULL LOAD x2!', '#8a1e1e', '#ffe4db');
      }
    } else if (!turbo && this.speed > 40) {
      this.turboEnergy = Math.max(0, this.turboEnergy - dt * 1.15);
    }
  }

  private checkRockCollisions(turbo: boolean): void {
    for (let i = 0; i < this.grid.rocks.length; i++) {
      const rk = this.grid.rocks[i];
      if (rk.hitFlash > 0) rk.hitFlash = Math.max(0, rk.hitFlash - 0.06);
      if (rk.smashed) continue;
      const d = Math.hypot(this.tractorX - rk.x, this.tractorY - rk.y);
      if (d < rk.radius + 22) {
        if (turbo) {
          rk.smashed = true;
          this.spawnBurst(rk.x, rk.y, 12, 10, 'spark', '#ffe052');
          this.bankedWeightLb += 30;
          this.pushCallout(rk.x, rk.y - 24, 'SMASH +30 lb!', '#7a4b00', '#fff5b8');
        } else if (this.bumpRecoilTimer <= 0) {
          rk.hitFlash = 1;
          this.rockHits += 1;
          this.bumpRecoilTimer = 0.36;
          this.turboEnergy = 0;
          this.turboFullAutoTimer = 0;
          if (!this.muted) bunnyAudio.playRockBump();

          // Smooth elastic bounce away from boulder (zero camera shake, zero screen freeze!)
          const ang = Math.atan2(this.tractorY - rk.y, this.tractorX - rk.x);
          this.tractorX = rk.x + Math.cos(ang) * (rk.radius + 28);
          this.tractorY = rk.y + Math.sin(ang) * (rk.radius + 28);
          this.speed = Math.min(this.speed, 95);
          this.spawnBurst(rk.x, rk.y, 10, 7, 'spark', '#ffe4c4');

          const spill = this.trailerFill * 0.15;
          if (spill > 0.5) {
            this.trailerFill = Math.max(0, this.trailerFill - spill);
            this.fullLoadAnnounced = false;
            this.spawnBurst(this.trailerX, this.trailerY, 14, 12, 'corn_spill', '#ffd242');
            this.pushCallout(
              this.tractorX,
              this.tractorY - 40,
              `SPILL -${Math.round(spill)} lb`,
              '#8a1e1e',
              '#ffe4e6',
            );
          } else {
            this.pushCallout(this.tractorX, this.tractorY - 40, 'BONK!', '#8a1e1e', '#ffe4e6');
          }
        }
      }
    }
  }

  private updateSiloDropOff(dt: number): void {
    const onPad =
      isInsideSiloPad(this.grid.silo, this.tractorX, this.tractorY, 18) ||
      isInsideSiloPad(this.grid.silo, this.trailerX, this.trailerY, 18);

    if (onPad && this.trailerFill > 0.5) {
      if (!this.siloPourActive) {
        this.siloPourActive = true;
        this.dumpTickTimer = 0;
        const pct = this.trailerFill / this.cfg.trailerCapacity;
        const mult = getTrailerMultiplier(pct);
        const totalBank = Math.round(this.trailerFill * mult);
        this.bankedWeightLb += totalBank;
        this.siloDeposits += 1;
        this.biggestSingleBankLb = Math.max(this.biggestSingleBankLb, totalBank);
        this.trailerFill = 0;
        this.fullLoadAnnounced = false;

        if (!this.muted) bunnyAudio.playSiloBankComplete(mult);
        this.pushCallout(
          this.grid.silo.chuteX,
          this.grid.silo.y + 42,
          `BANKED +${totalBank} lb (${mult}x)`,
          '#115931',
          '#e3fae9',
        );
        this.spawnBurst(this.grid.silo.chuteX, this.grid.silo.chuteY + 12, 24, 14, 'spark', '#ffe052');
        this.emitHud();
      }
      this.dumpTickTimer += dt;
      if (this.dumpTickTimer >= 0.08 && !this.muted) {
        this.dumpTickTimer = 0;
        bunnyAudio.playSiloDumpTick(0.6);
      }
    } else if (this.siloPourActive) {
      this.dumpTickTimer += dt;
      if (this.dumpTickTimer >= 0.55) {
        this.siloPourActive = false;
      }
    }
  }

  private updateCrows(dt: number): void {
    this.crowSpawnTimer -= dt;
    const activeCount = this.crows.filter((c) => c.state !== 'scattered').length;
    if (this.crowSpawnTimer <= 0 && activeCount < 5) {
      this.crowSpawnTimer = 11.5;
      let targetX = this.goldenEvent ? this.goldenEvent.x : this.grid.spawnX;
      let targetY = this.goldenEvent ? this.goldenEvent.y : this.grid.spawnY;
      if (!this.goldenEvent) {
        for (let t = 0; t < 24; t++) {
          const cx = 110 + Math.random() * (this.cfg.fieldWidth - 220);
          const cy = 165 + Math.random() * (this.cfg.fieldHeight - 230);
          if (isInsidePlayableField(this.grid.perimeter, this.grid.pond, cx, cy, 48)) {
            targetX = cx;
            targetY = cy;
            break;
          }
        }
      }
      const flockId = this.nextEntityId++;
      for (let i = 0; i < 3; i++) {
        const edgeX = Math.random() > 0.5 ? -80 : this.cfg.fieldWidth + 80;
        const edgeY = Math.random() * this.cfg.fieldHeight;
        const dx = targetX + (Math.random() - 0.5) * 65 - edgeX;
        const dy = targetY + (Math.random() - 0.5) * 55 - edgeY;
        const d = Math.max(1, Math.hypot(dx, dy));
        this.crows.push({
          id: this.nextEntityId++,
          x: edgeX,
          y: edgeY,
          z: 58,
          vx: (dx / d) * 145,
          vy: (dy / d) * 145,
          state: 'incoming',
          peckTimer: 0,
          flapPhase: i * 1.4,
          flockId,
        });
      }
    }

    for (let i = this.crows.length - 1; i >= 0; i--) {
      const cw = this.crows[i];
      cw.x += cw.vx * dt;
      cw.y += cw.vy * dt;
      if (cw.state === 'incoming') {
        cw.z = Math.max(4, cw.z - dt * 16);
        if (cw.z <= 5) {
          cw.state = 'pecking';
          cw.vx = 0;
          cw.vy = 0;
        }
      } else if (cw.state === 'pecking') {
        cw.peckTimer += dt;
        if (cw.peckTimer >= 1.6) {
          cw.peckTimer = 0;
          if (this.trailerFill > 3) {
            this.trailerFill = Math.max(0, this.trailerFill - 0.8);
          }
        }
      } else {
        cw.z += dt * 75;
        if (
          cw.x < -140 ||
          cw.x > this.cfg.fieldWidth + 140 ||
          cw.y < -140 ||
          cw.y > this.cfg.fieldHeight + 140
        ) {
          this.crows.splice(i, 1);
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.flyingCobs.length - 1; i >= 0; i--) {
      const cob = this.flyingCobs[i];
      cob.progress += dt / cob.duration;
      const t = Math.min(1, cob.progress);
      cob.x =
        (1 - t) * (1 - t) * cob.startX +
        2 * (1 - t) * t * cob.ctrlX +
        t * t * this.trailerX;
      cob.y =
        (1 - t) * (1 - t) * cob.startY +
        2 * (1 - t) * t * cob.ctrlY +
        t * t * (this.trailerY - 6);
      if (cob.progress >= 1) this.flyingCobs.splice(i, 1);
    }

    for (let i = this.hornWaves.length - 1; i >= 0; i--) {
      const hw = this.hornWaves[i];
      hw.life -= dt;
      hw.radius = hw.maxRadius * (1 - Math.max(0, hw.life / hw.maxLife));
      if (hw.life <= 0) this.hornWaves.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      if (p.kind !== 'exhaust') p.vz -= 160 * dt;
      p.rot += p.vRot * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  private enterWeighInCeremony(): void {
    this.phase = 'weigh_in';
    this.silenceEngineHum();
    if (!this.muted) bunnyAudio.playCountdownTick(true);

    const cleanlinessPct =
      this.grid.totalInitialStalks > 0
        ? Math.min(100, (this.stalksCut / this.grid.totalInitialStalks) * 100)
        : 0;
    const unbankedRawLb = Math.round(this.trailerFill);
    const unbankedHalfCreditLb = Math.round(unbankedRawLb * 0.5);

    const partialStats = {
      pattern: this.grid.pattern,
      bankedWeightLb: Math.round(this.bankedWeightLb),
      unbankedRawLb,
      unbankedHalfCreditLb,
      stalksCut: this.stalksCut,
      totalInitialStalks: this.grid.totalInitialStalks,
      cleanlinessPct,
      biggestSingleBankLb: Math.round(this.biggestSingleBankLb),
      siloDeposits: this.siloDeposits,
      goldenCobsCollected: this.goldenCobsCollected,
      crowsScattered: this.crowsScattered,
      rockHits: this.rockHits,
      turboActivations: this.turboActivations,
    };

    const { ribbons, ribbonBonusLb } = evaluateWeighInRibbons(partialStats);
    const finalWeightLb =
      partialStats.bankedWeightLb + partialStats.unbankedHalfCreditLb + ribbonBonusLb;
    const beatRival = finalWeightLb >= this.grid.rivalBenchmarkLb;

    this.stats = {
      ...partialStats,
      ribbonBonusLb,
      finalWeightLb,
      beatRival,
    };

    const saved = saveHareVesterBest(this.stats);
    this.bestRecord = saved.record;
    this.isNewBest = saved.isNewBest;

    this.reward = buildHareVesterReward(
      this.stats,
      ribbons,
      this.isNewBest,
      this.grid.rivalBenchmarkLb,
    );
    this.weighIn = {
      elapsed: 0,
      displayWeightLb: 0,
      targetWeightLb: finalWeightLb,
      revealedRibbons: 0,
      scaleBounce: 0.7,
      ribbons,
      stats: this.stats,
      bestRecord: this.bestRecord,
      isNewBest: this.isNewBest,
    };
    this.particles = [];
    this.emitHud();
  }

  private updateWeighIn(dt: number): void {
    const wi = this.weighIn;
    if (!wi) return;
    wi.elapsed += dt;
    wi.scaleBounce = Math.max(0, wi.scaleBounce - dt * 1.6);

    const tickT = Math.min(1, wi.elapsed / 1.45);
    const eased = 1 - Math.pow(1 - tickT, 3);
    wi.displayWeightLb = wi.targetWeightLb * eased;

    const targetRev = Math.min(wi.ribbons.length, Math.floor(Math.max(0, wi.elapsed - 0.75) / 0.4));
    if (targetRev > wi.revealedRibbons) {
      const nextRibbon = wi.ribbons[wi.revealedRibbons];
      wi.revealedRibbons = targetRev;
      wi.scaleBounce = 0.55;
      if (!this.muted) bunnyAudio.playWeighInRibbon(nextRibbon.tier);
      const isCompactLandscape = this.viewportW > this.viewportH && this.viewportH < 520;
      const burstX = isCompactLandscape ? this.viewportW * 0.28 : this.viewportW * 0.5;
      const burstY = isCompactLandscape ? this.viewportH * 0.48 : this.viewportH * 0.28;
      this.spawnBurst(
        burstX,
        burstY,
        0,
        nextRibbon.tier === 'blue' ? 16 : 9,
        'confetti',
        nextRibbon.tier === 'blue' ? '#3b82f6' : nextRibbon.tier === 'gold' ? '#f59e0b' : '#f472b6',
      );
      this.emitHud();
    }

    if (wi.revealedRibbons >= wi.ribbons.length && !this.rewardSent && this.reward) {
      this.rewardSent = true;
      this.callbacks.onRewardEarned?.(this.reward);
      this.emitHud();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.rot += p.vRot * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private renderFrame(): void {
    const w = Math.max(1, this.viewportW);
    const h = Math.max(1, this.viewportH);

    this.renderer.render(this.ctx, w, h, {
      phase: this.phase,
      time: this.globalTime,
      cfg: this.cfg,
      grid: this.grid,
      camera: {
        x: this.camX,
        y: this.camY,
        zoom: this.camZoom,
      },
      tractor: {
        x: this.tractorX,
        y: this.tractorY,
        angle: this.tractorAngle,
        speed: this.speed,
        steerTilt: this.steerTilt,
        bladeSpin: this.bladeSpin,
        trailerX: this.trailerX,
        trailerY: this.trailerY,
        trailerAngle: this.trailerAngle,
        trailerPct: this.trailerFill / this.cfg.trailerCapacity,
        turboActive: this.turboActiveTimer > 0,
        dewBuffTimer: this.dewBuffTimer,
        bumpRecoilTimer: this.bumpRecoilTimer,
        cutPulse: this.cutPulse,
        dumping: this.siloPourActive,
        inMud: this.inMud,
        bobPhase: this.bobPhase,
      },
      appearance: this.appearance,
      goldenEvent: this.goldenEvent,
      crows: this.crows,
      flyingCobs: this.flyingCobs,
      particles: this.particles,
      hornWaves: this.hornWaves,
      callouts: this.callouts,
      siloPourActive: this.siloPourActive,
      weighIn: this.weighIn,
      showMiniMap: this.showMiniMap,
    });
  }

  private emitHud(): void {
    const trailerPct = Math.min(1, this.trailerFill / this.cfg.trailerCapacity);
    const cleanlinessPct =
      this.grid.totalInitialStalks > 0
        ? Math.min(100, (this.stalksCut / this.grid.totalInitialStalks) * 100)
        : 0;
    const ribbons: WeighInRibbon[] = this.weighIn ? this.weighIn.ribbons : [];
    const revealedRibbons = this.weighIn ? this.weighIn.revealedRibbons : 0;
    this.callbacks.onHudUpdate({
      phase: this.phase,
      pattern: this.grid.pattern,
      courseLevel: this.grid.courseLevel,
      rivalBenchmarkLb: this.grid.rivalBenchmarkLb,
      countdownNum: this.countdownNum,
      timeLeftSec: this.timeLeftSec,
      heatDurationSec: this.cfg.heatDurationSec,
      bankedWeightLb: Math.round(this.bankedWeightLb),
      trailerFill: this.trailerFill,
      trailerPct,
      trailerCapacity: this.cfg.trailerCapacity,
      loadMultiplier: getTrailerMultiplier(trailerPct),
      cleanlinessPct,
      turboPct:
        this.turboActiveTimer > 0
          ? this.turboActiveTimer / this.cfg.turboDurationSec
          : this.turboEnergy / this.cfg.turboEnergyNeeded,
      turboActive: this.turboActiveTimer > 0,
      turboTimeLeft: this.turboActiveTimer,
      hornReadyPct: 1 - Math.max(0, this.hornCooldown / this.cfg.hornCooldownSec),
      dewBuffTimer: this.dewBuffTimer,
      isDumping: this.siloPourActive,
      inMud: this.inMud,
      crowsActive: this.crows.filter((c) => c.state !== 'scattered').length,
      activeGoldenTimer: this.goldenEvent ? this.goldenEvent.timeLeft : 0,
      stats: {
        ...this.stats,
        bankedWeightLb: Math.round(this.bankedWeightLb),
        cleanlinessPct,
        stalksCut: this.stalksCut,
      },
      ribbons,
      revealedRibbons,
      bestRecord: this.bestRecord,
      isNewBest: this.isNewBest,
      reward: this.reward,
      muted: this.muted,
    });
  }

  private resize(): void {
    const parent = this.canvas.parentElement;
    const w = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const h = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    this.viewportW = w;
    this.viewportH = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private handleResize = (): void => {
    this.resize();
    if (this.phase === 'ready' || this.phase === 'paused') {
      this.snapCameraToTarget();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);

    if (e.code === 'Space' || e.code === 'KeyE') {
      if (this.phase === 'ready') this.startRun();
      else this.triggerHorn();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.triggerTurbo();
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'running' || this.phase === 'paused') {
        this.togglePause();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.silenceEngineHum();
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.engineOsc = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}
