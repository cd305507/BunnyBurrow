import { bunnyAudio } from '../audio';
import { BunnyAppearance, GameSettings } from '../types';
import { createStageByIndex, GROUND_Y, TOTAL_ROOT_LOOT_LEVELS } from './levelData';
import {
  buildRootLootReward,
  loadRootLootBest,
  saveRootLootBest,
  saveRootLootRun,
} from './persistence';
import { RootLootRenderer } from './renderer';
import {
  BlockDef,
  EnemyDef,
  FloatingCallout,
  Particle,
  PowerUpEntity,
  RL_PHYSICS,
  RoomData,
  RootLootBestRecord,
  RootLootHudSnapshot,
  RootLootPhase,
  RootLootRewardPayload,
  RootLootRoomId,
  RootLootSummary,
  StageData,
} from './types';

export interface RootLootTouchInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  slam: boolean;
  sprint: boolean;
}

export interface RootLootEngineCallbacks {
  onHudUpdate: (hud: RootLootHudSnapshot) => void;
  onRewardEarned: (reward: RootLootRewardPayload) => void;
  onTransitionPulse?: (kind: 'burrow_dive' | 'finish') => void;
}

const PLAYER_W = 34;
const PLAYER_H = 50;
const VIRTUAL_HEIGHT = 580;

export class RootLootEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: RootLootRenderer;
  private readonly callbacks: RootLootEngineCallbacks;
  private muted: boolean;

  private levelIndex = 1;
  private stage: StageData;
  private roomId: RootLootRoomId = 'surface';
  private phase: RootLootPhase = 'ready';
  private rafId: number | null = null;
  private lastTs = 0;
  private accumulator = 0;
  private worldTime = 0;
  private hudEmitTimer = 0;

  // Player physics state
  private px = 110;
  private py = 440;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1;
  private onGround = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpHeldPrev = false;
  private isSlamming = false;
  private isHoldingGoal = false;
  private scaleX = 1;
  private scaleY = 1;
  private runPhase = 0;
  private earLag = 0;
  private skidSoundTimer = 0;
  private lastSafeX = 110;
  private lastSafeY = 440;

  // Gameplay status
  private hearts: number = RL_PHYSICS.maxHearts;
  private hasRadish = false;
  private zoomieTimeLeft = 0;
  private boostTimer = 0;
  private onSlippery = false;
  private inUpdraft = false;
  private invulnTimer = 0;
  private stompGraceTimer = 0;
  private carrots = 0;
  private carrotStreak = 0;
  private carrotStreakTimer = 0;
  private clovers: [boolean, boolean, boolean] = [false, false, false];
  private cloverIds = new Set<string>();
  private score = 0;
  private comboChain = 0;
  private bestStompChain = 0;
  private elapsedSec = 0;
  private secretVaultFound = false;
  private bestRecord: RootLootBestRecord;
  private summary: RootLootSummary | null = null;
  private reward: RootLootRewardPayload | null = null;

  // Juice & FX
  private camX = 0;
  private camY = 0;
  private shakeTimer = 0;
  private shakeMag = 0;
  private hitStopTimer = 0;
  private toadstoolBounce: Record<string, number> = {};
  private goalSway = 0;
  private goalGrabY: number | null = null;
  private goalGrabInitialY: number | null = null;
  private finishTimer = 0;
  private burrowCooldown = 0;
  private powerUpSeq = 1;
  private calloutSeq = 1;
  private powerUps: PowerUpEntity[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];

  // Input
  private keys = new Set<string>();
  private touch: RootLootTouchInput = {
    left: false,
    right: false,
    jump: false,
    slam: false,
    sprint: false,
  };
  private queuedJumpPress = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    appearance: BunnyAppearance,
    settings: GameSettings,
    callbacks: RootLootEngineCallbacks,
  ) {
    this.canvas = canvas;
    this.renderer = new RootLootRenderer(canvas, appearance);
    this.callbacks = callbacks;
    this.muted = !settings.soundEnabled;
    this.bestRecord = loadRootLootBest();
    this.levelIndex = Math.min(
      this.bestRecord.highestUnlockedLevel,
      Math.max(1, this.bestRecord.lastPlayedLevel || 1),
    );
    this.stage = createStageByIndex(this.levelIndex);
    this.resetStageState('ready');

    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false, capture: true });
    window.addEventListener('keyup', this.handleKeyUp, { capture: true });
    window.addEventListener('blur', this.handleWindowBlur);

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private get room(): RoomData {
    return this.roomId === 'surface' ? this.stage.surface : this.stage.cellar;
  }

  private handleResize = (): void => this.resize();

  private handleWindowBlur = (): void => {
    this.keys.clear();
  };

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  private normalizeKey(e: KeyboardEvent): string {
    if (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar') return 'Space';
    return e.code;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = this.normalizeKey(e);
    const isGameKey =
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'KeyZ' ||
      code === 'KeyX' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight';

    if (isGameKey) {
      e.preventDefault();
      // Prevent focused UI buttons (like Pause/Mute) or underlying 3D listeners from hijacking Spacebar!
      if (this.phase === 'running' || code === 'Space') {
        e.stopPropagation();
      }
    }
    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      e.stopPropagation();
      if (this.phase === 'running' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }
    if (this.phase === 'ready' && (code === 'Space' || code === 'Enter')) {
      this.startRun();
      return;
    }
    if (this.phase === 'cleared' && (code === 'Space' || code === 'Enter')) {
      if (this.levelIndex < TOTAL_ROOT_LOOT_LEVELS) {
        this.nextLevel();
      } else {
        this.restart();
      }
      return;
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = this.normalizeKey(e);
    if (code === 'Space') {
      e.preventDefault();
    }
    this.keys.delete(code);
  };

  public setTouchInput(next: Partial<RootLootTouchInput>): void {
    if (next.jump === true && !this.touch.jump) {
      this.queuedJumpPress = true;
    }
    Object.assign(this.touch, next);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.emitHud();
  }

  public selectLevel(nextIndex: number, autoStart = false): void {
    const clamped = Math.min(
      this.bestRecord.highestUnlockedLevel,
      Math.max(1, Math.floor(nextIndex)),
    );
    this.levelIndex = clamped;
    this.bestRecord = { ...this.bestRecord, lastPlayedLevel: clamped };
    saveRootLootBest(this.bestRecord);
    this.keys.clear();
    this.resetStageState(autoStart ? 'running' : 'ready');
    this.emitHud();
  }

  public nextLevel(): void {
    bunnyAudio.unlock();
    const target = Math.min(TOTAL_ROOT_LOOT_LEVELS, this.levelIndex + 1);
    this.levelIndex = target;
    this.bestRecord = { ...this.bestRecord, lastPlayedLevel: target };
    saveRootLootBest(this.bestRecord);
    this.keys.clear();
    this.resetStageState('running');
    this.emitHud();
  }

  public startRun(): void {
    bunnyAudio.unlock();
    if (this.phase === 'ready') {
      this.phase = 'running';
      this.emitHud();
    } else if (this.phase === 'cleared') {
      this.restart();
    }
  }

  public restart(): void {
    bunnyAudio.unlock();
    this.keys.clear();
    this.resetStageState('running');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'running') {
      this.phase = 'paused';
      this.keys.clear();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'running';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  private resetStageState(targetPhase: RootLootPhase): void {
    this.stage = createStageByIndex(this.levelIndex);
    this.roomId = 'surface';
    this.phase = targetPhase;
    this.px = this.stage.surface.spawnX;
    this.py = this.stage.surface.spawnY;
    this.lastSafeX = this.px;
    this.lastSafeY = this.py;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpHeldPrev = false;
    this.isSlamming = false;
    this.isHoldingGoal = false;
    this.scaleX = 1;
    this.scaleY = 1;
    this.runPhase = 0;
    this.earLag = 0;
    this.hearts = RL_PHYSICS.maxHearts;
    this.hasRadish = false;
    this.zoomieTimeLeft = 0;
    this.boostTimer = 0;
    this.onSlippery = false;
    this.inUpdraft = false;
    this.invulnTimer = 0;
    this.stompGraceTimer = 0;
    this.carrots = 0;
    this.carrotStreak = 0;
    this.carrotStreakTimer = 0;
    this.clovers = [false, false, false];
    this.cloverIds.clear();
    this.score = 0;
    this.comboChain = 0;
    this.bestStompChain = 0;
    this.elapsedSec = 0;
    this.secretVaultFound = false;
    this.summary = null;
    this.reward = null;
    this.powerUps = [];
    this.particles = [];
    this.callouts = [];
    this.toadstoolBounce = {};
    this.goalSway = 0;
    this.goalGrabY = null;
    this.goalGrabInitialY = null;
    this.finishTimer = 0;
    this.burrowCooldown = 0;
    this.shakeTimer = 0;
    this.hitStopTimer = 0;
    this.camX = 0;
    this.camY = 0;
    this.snapCamera();
    this.emitHud();
  }

  private playSfx(fn: () => void): void {
    if (!this.muted) fn();
  }

  private getInput(): {
    left: boolean;
    right: boolean;
    jump: boolean;
    down: boolean;
    sprint: boolean;
  } {
    return {
      left: this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touch.left,
      right: this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touch.right,
      jump:
        this.keys.has('Space') ||
        this.keys.has('ArrowUp') ||
        this.keys.has('KeyW') ||
        this.keys.has('KeyZ') ||
        this.touch.jump,
      down: this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touch.slam,
      sprint:
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.keys.has('KeyX') ||
        this.touch.sprint,
    };
  }

  private loop = (ts: number): void => {
    const rawDt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    if (this.phase === 'running' || this.phase === 'finishing') {
      this.accumulator += rawDt;
      while (this.accumulator >= RL_PHYSICS.fixedDt) {
        this.step(RL_PHYSICS.fixedDt);
        this.accumulator -= RL_PHYSICS.fixedDt;
      }
    } else if (this.phase === 'ready') {
      this.worldTime += rawDt;
      this.updateParticles(rawDt);
      this.updateCamera(rawDt);
    }

    this.renderFrame();

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.08 && (this.phase === 'running' || this.phase === 'finishing')) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private step(dt: number): void {
    this.worldTime += dt;

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.updateParticles(dt * 0.25);
      return;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Decay toadstool bounces & block bumps
    for (const k of Object.keys(this.toadstoolBounce)) {
      this.toadstoolBounce[k] = Math.max(0, this.toadstoolBounce[k] - dt * 4.2);
    }
    for (const b of this.room.blocks) {
      if (b.bumpOffset && b.bumpOffset < 0) {
        b.bumpOffset = Math.min(0, b.bumpOffset + dt * 95);
      }
    }

    // Animate moving platforms & special course platforms (crumble bridges, boost pads, updrafts)
    this.updateMovingPlatforms();
    this.updateCrumbleBridges(dt);

    if (this.phase === 'finishing') {
      this.stepSunflowerCeremony(dt);
      this.updateParticles(dt);
      this.updateCallouts(dt);
      this.updateCamera(dt);
      return;
    }

    this.elapsedSec += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.stompGraceTimer > 0) this.stompGraceTimer = Math.max(0, this.stompGraceTimer - dt);
    if (this.burrowCooldown > 0) this.burrowCooldown = Math.max(0, this.burrowCooldown - dt);
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (Math.random() < 0.55) {
        this.particles.push({
          x: this.px + (this.facing > 0 ? 2 : PLAYER_W - 2),
          y: this.py + PLAYER_H - 12 + (Math.random() - 0.5) * 16,
          vx: -this.facing * (70 + Math.random() * 60),
          vy: (Math.random() - 0.5) * 35,
          size: 3 + Math.random() * 2.5,
          color: Math.random() < 0.5 ? '#5ef29d' : '#fff078',
          life: 0.28,
          maxLife: 0.28,
          gravity: 30,
          kind: 'sparkle',
          rot: 0,
          vRot: 0,
        });
      }
    }
    if (this.zoomieTimeLeft > 0) {
      this.zoomieTimeLeft = Math.max(0, this.zoomieTimeLeft - dt);
      if (Math.random() < 0.45) {
        this.particles.push({
          x: this.px + Math.random() * PLAYER_W,
          y: this.py + Math.random() * PLAYER_H,
          vx: (Math.random() - 0.5) * 45,
          vy: -30 - Math.random() * 40,
          size: 3 + Math.random() * 2.5,
          color: ['#ff5f7e', '#ffdf4d', '#50e088', '#60c4ff', '#bc85ff'][
            Math.floor(Math.random() * 5)
          ],
          life: 0.4,
          maxLife: 0.4,
          gravity: 80,
          kind: 'rainbow',
          rot: 0,
          vRot: 0,
        });
      }
    }
    if (this.carrotStreakTimer > 0) {
      this.carrotStreakTimer -= dt;
      if (this.carrotStreakTimer <= 0) this.carrotStreak = 0;
    }
    if (this.skidSoundTimer > 0) this.skidSoundTimer -= dt;

    const input = this.getInput();
    const jumpPressed = (input.jump && !this.jumpHeldPrev) || this.queuedJumpPress;
    const jumpReleased = !input.jump && this.jumpHeldPrev;
    this.queuedJumpPress = false;
    this.jumpHeldPrev = input.jump;

    if (jumpPressed) {
      this.jumpBufferTimer = RL_PHYSICS.jumpBufferSec;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Horizontal run + sprint + boost pads + frost ice glide + crisp turnaround skid
    const baseMaxSpeed =
      input.sprint || this.zoomieTimeLeft > 0 ? RL_PHYSICS.sprintSpeed : RL_PHYSICS.runSpeed;
    const maxSpeed = this.boostTimer > 0 ? Math.max(baseMaxSpeed, 455) : baseMaxSpeed;
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const iceMult = this.onGround && this.onSlippery ? 0.38 : 1.0;
    const accel = (this.onGround ? RL_PHYSICS.groundAccel : RL_PHYSICS.airAccel) * iceMult;
    const decel = (this.onGround ? RL_PHYSICS.groundDecel : RL_PHYSICS.airDecel) * iceMult;

    if (moveDir !== 0 && !this.isSlamming) {
      const targetVx = moveDir * maxSpeed;
      const reversing =
        this.onGround &&
        Math.sign(this.vx) !== 0 &&
        Math.sign(this.vx) !== moveDir &&
        Math.abs(this.vx) > 120;
      const stepAccel = reversing ? accel * 1.9 : accel;
      if (this.vx < targetVx) this.vx = Math.min(targetVx, this.vx + stepAccel * dt);
      else if (this.vx > targetVx) this.vx = Math.max(targetVx, this.vx - stepAccel * dt);
      this.facing = moveDir > 0 ? 1 : -1;
      if (reversing && this.skidSoundTimer <= 0) {
        this.playSfx(() => bunnyAudio.playRlSkid());
        this.skidSoundTimer = 0.2;
        this.spawnDust(
          this.px + PLAYER_W * 0.5,
          this.py + PLAYER_H,
          4,
          this.onSlippery ? '#d4f2ff' : '#e5d4b3',
        );
      }
    } else {
      if (Math.abs(this.vx) <= decel * dt) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * decel * dt;
    }

    // Coyote time & jump execution
    if (this.onGround) {
      this.coyoteTimer = RL_PHYSICS.coyoteTimeSec;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      const boostJumpMult = this.boostTimer > 0 ? 1.09 : input.sprint ? 1.04 : 1.0;
      this.vy = RL_PHYSICS.jumpVel * boostJumpMult;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.isSlamming = false;
      this.scaleX = 0.78;
      this.scaleY = 1.26;
      this.playSfx(() => bunnyAudio.playRlJump(input.sprint || this.boostTimer > 0));
      this.spawnDust(this.px + PLAYER_W * 0.5, this.py + PLAYER_H, 5, '#e8e0cf');
    }

    // Variable jump height cut
    if (jumpReleased && this.vy < -160 && !this.isSlamming && !this.inUpdraft) {
      this.vy *= RL_PHYSICS.jumpCutMult;
    }

    // Thumper Slam midair!
    if (!this.onGround && input.down && !this.isSlamming && this.vy > -120) {
      this.isSlamming = true;
      this.vx *= 0.25;
      this.vy = RL_PHYSICS.thumperVel;
      this.scaleX = 0.76;
      this.scaleY = 1.28;
    }

    // Check burrow hole entry when standing on top and pressing S / Down
    if (this.onGround && input.down && this.burrowCooldown <= 0) {
      const hole = this.findNearbyBurrowHole();
      if (hole) {
        this.enterBurrowHole(hole);
        return;
      }
    }

    // Wind / Starlight Updraft Buoyancy Check
    this.inUpdraft = false;
    for (const p of this.room.platforms) {
      if (p.kind !== 'updraft') continue;
      const colH = p.updraftHeight ?? 250;
      const inColX = this.px + PLAYER_W > p.x + 6 && this.px < p.x + p.w - 6;
      const inColY = this.py + PLAYER_H > p.y - colH && this.py < p.y + 8;
      if (inColX && inColY && !this.isSlamming) {
        this.inUpdraft = true;
        const targetVy = input.jump ? -460 : -310;
        if (this.vy > targetVy) {
          this.vy = Math.max(targetVy, this.vy - 2450 * dt);
        }
        this.onGround = false;
        if (Math.random() < 0.35) {
          this.particles.push({
            x: p.x + 8 + Math.random() * (p.w - 16),
            y: this.py + PLAYER_H,
            vx: (Math.random() - 0.5) * 30,
            vy: -180 - Math.random() * 140,
            size: 2.5 + Math.random() * 2,
            color: 'rgba(220, 255, 245, 0.9)',
            life: 0.4,
            maxLife: 0.4,
            gravity: -60,
            kind: 'sparkle',
            rot: 0,
            vRot: 0,
          });
        }
      }
    }

    // Gravity
    if (!this.isSlamming && !this.inUpdraft) {
      this.vy = Math.min(RL_PHYSICS.maxFallSpeed, this.vy + RL_PHYSICS.gravity * dt);
    }

    // Axis-separated collision resolution (X then Y)
    this.moveAndCollideX(dt);
    this.moveAndCollideY(dt, input.jump);

    // Track gentle safe respawn ledge on solid ground
    if (this.onGround && !this.isNearGap(this.px, this.py + PLAYER_H + 8)) {
      this.lastSafeX = this.px;
      this.lastSafeY = this.py;
    }

    // Pit fall: gentle heart loss & safe respawn!
    if (this.py > this.room.pitKillY) {
      this.damagePlayer(true);
      return;
    }

    // Collectibles (with smooth magnetic pull!), checkpoints, power-ups, enemies, sunflower goal
    this.checkCarrotsAndClovers(dt);
    this.checkCheckpoint();
    this.updatePowerUps(dt);
    this.updateEnemies(dt, input.jump);
    this.checkGoalCollision();

    // Update bunny squash/stretch & ear physics
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);
    if (this.onGround && Math.abs(this.vx) > 25) {
      this.runPhase += dt * Math.abs(this.vx) * 0.048;
    }
    const targetEarLag = Math.max(-0.55, Math.min(0.45, -this.vx * 0.0011 + this.vy * 0.00045));
    this.earLag += (targetEarLag - this.earLag) * Math.min(1, dt * 11);

    this.updateParticles(dt);
    this.updateCallouts(dt);
    this.updateCamera(dt);
  }

  private updateMovingPlatforms(): void {
    for (const p of this.room.platforms) {
      if (!p.moveAxis || !p.moveAmp || !p.moveSpeed) continue;
      const oldX = p.x;
      const oldY = p.y;
      const wave = Math.sin(this.worldTime * p.moveSpeed + (p.movePhase ?? 0)) * p.moveAmp;
      if (p.moveAxis === 'x' && p.baseX !== undefined) {
        p.x = p.baseX + wave;
      } else if (p.moveAxis === 'y' && p.baseY !== undefined) {
        p.y = p.baseY + wave;
      }
      const dx = p.x - oldX;
      const dy = p.y - oldY;
      p.prevX = oldX;
      p.prevY = oldY;

      // Carry bunny seamlessly when standing on top of this moving platform!
      if (
        this.onGround &&
        this.px + PLAYER_W > oldX + 2 &&
        this.px < oldX + p.w - 2 &&
        Math.abs(this.py + PLAYER_H - oldY) <= 8
      ) {
        this.px += dx;
        this.py += dy;
      }
    }
  }

  private updateCrumbleBridges(dt: number): void {
    for (const p of this.room.platforms) {
      if (p.kind !== 'crumble_bridge') continue;
      if (p.crumbleState === 'shaking') {
        p.crumbleTimer = (p.crumbleTimer ?? 0.58) - dt;
        if (Math.random() < 0.35) {
          this.spawnDust(p.x + Math.random() * p.w, p.y + p.h, 1, '#c79a6b');
        }
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'fallen';
          p.crumbleTimer = 2.8;
          this.spawnDust(p.x + p.w * 0.5, p.y + p.h * 0.5, 6, '#9c6b3d');
        }
      } else if (p.crumbleState === 'fallen') {
        p.crumbleTimer = (p.crumbleTimer ?? 2.8) - dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'solid';
          p.crumbleTimer = 0;
        }
      }
    }
  }

  private isNearGap(x: number, probeY: number): boolean {
    const cx = x + PLAYER_W * 0.5;
    for (const p of this.room.platforms) {
      if (p.oneWay || p.kind === 'crumble_bridge' || p.kind === 'updraft') continue;
      if (cx >= p.x + 18 && cx <= p.x + p.w - 18 && probeY >= p.y - 2 && probeY <= p.y + 30) {
        return false;
      }
    }
    return true;
  }

  private moveAndCollideX(dt: number): void {
    this.px += this.vx * dt;
    // Clamp to room edges
    if (this.px < 0) {
      this.px = 0;
      this.vx = 0;
    }
    if (this.px + PLAYER_W > this.room.width) {
      this.px = this.room.width - PLAYER_W;
      this.vx = 0;
    }

    for (const p of this.room.platforms) {
      if (p.oneWay || p.kind === 'updraft' || p.crumbleState === 'fallen') continue;
      if (this.overlaps(this.px, this.py, PLAYER_W, PLAYER_H, p.x, p.y, p.w, p.h)) {
        if (this.vx > 0) this.px = p.x - PLAYER_W;
        else if (this.vx < 0) this.px = p.x + p.w;
        this.vx = 0;
      }
    }

    for (const b of this.room.blocks) {
      if (b.broken) continue;
      if (this.overlaps(this.px, this.py, PLAYER_W, PLAYER_H, b.x, b.y, b.w, b.h)) {
        if (this.vx > 0) this.px = b.x - PLAYER_W;
        else if (this.vx < 0) this.px = b.x + b.w;
        this.vx = 0;
      }
    }
  }

  private moveAndCollideY(dt: number, jumpHeld: boolean): void {
    const prevBottom = this.py + PLAYER_H;
    const prevTop = this.py;
    const wasOnGround = this.onGround;
    this.onGround = false;
    this.onSlippery = false;
    this.py += this.vy * dt;

    // 1. Platforms (solid + one-way top-only + toadstools + crumble bridges + turbo boost pads!)
    for (const p of this.room.platforms) {
      if (p.crumbleState === 'fallen') continue;
      if (this.px + PLAYER_W <= p.x + 2 || this.px >= p.x + p.w - 2) continue;

      if (p.oneWay || p.kind === 'crumble_bridge' || p.kind === 'boost_pad' || p.kind === 'updraft') {
        if (this.vy >= 0 && prevBottom <= p.y + 12 && this.py + PLAYER_H >= p.y) {
          if (p.kind === 'toadstool') {
            this.py = p.y - PLAYER_H;
            this.vy = RL_PHYSICS.toadstoolBounceVel * (jumpHeld ? 1.07 : 1.0);
            this.isSlamming = false;
            this.toadstoolBounce[p.id] = 1.0;
            this.scaleX = 0.72;
            this.scaleY = 1.35;
            this.playSfx(() => bunnyAudio.playRlToadstoolBounce());
            this.spawnShock(p.x + p.w * 0.5, p.y, '#ffdf6b', 22);
          } else if (p.kind === 'updraft') {
            // Standable vent grille at base while updraft gently lifts you
            this.py = p.y - PLAYER_H;
            this.handleLanding();
          } else {
            this.py = p.y - PLAYER_H;
            this.handleLanding();
            if (p.slippery) this.onSlippery = true;
            if (p.kind === 'crumble_bridge' && (!p.crumbleState || p.crumbleState === 'solid')) {
              p.crumbleState = 'shaking';
              p.crumbleTimer = 0.58;
            }
            if (p.kind === 'boost_pad') {
              const dir = p.boostDir ?? 1;
              this.facing = dir;
              this.vx = dir * 465;
              if (this.boostTimer < 0.35) {
                this.playSfx(() => bunnyAudio.playRlJump(true));
                this.spawnShock(this.px + PLAYER_W * 0.5, p.y, '#64f5a3', 18);
              }
              this.boostTimer = 0.85;
            }
          }
        }
        continue;
      }

      if (this.overlaps(this.px, this.py, PLAYER_W, PLAYER_H, p.x, p.y, p.w, p.h)) {
        if (this.vy >= 0 && prevBottom <= p.y + 20) {
          this.py = p.y - PLAYER_H;
          this.handleLanding();
          if (p.slippery) this.onSlippery = true;
        } else if (this.vy < 0 && prevTop >= p.y + p.h - 20) {
          this.py = p.y + p.h;
          this.vy = 0;
        }
      }
    }

    // 2. Blocks (with Head-Bonk Corner Correction + Thumper Slam smashing!)
    for (const b of this.room.blocks) {
      if (b.broken) continue;
      if (!this.overlaps(this.px, this.py, PLAYER_W, PLAYER_H, b.x, b.y, b.w, b.h)) continue;

      if (this.vy >= 0 && prevBottom <= b.y + 22) {
        this.py = b.y - PLAYER_H;
        if (this.isSlamming) {
          this.handleThumperBlockImpact(b);
        } else {
          this.handleLanding();
        }
      } else if (this.vy < 0) {
        // Head-bonk corner nudge: if barely clipping an edge, slide neatly around!
        const leftOverlap = this.px + PLAYER_W - b.x;
        const rightOverlap = b.x + b.w - this.px;
        if (leftOverlap <= RL_PHYSICS.headBonkNudgePx && !this.isSolidAt(this.px - leftOverlap, this.py)) {
          this.px -= leftOverlap + 1;
          continue;
        }
        if (rightOverlap <= RL_PHYSICS.headBonkNudgePx && !this.isSolidAt(this.px + rightOverlap + 1, this.py)) {
          this.px += rightOverlap + 1;
          continue;
        }
        this.py = b.y + b.h;
        this.vy = 45;
        this.bumpBlockFromBelow(b);
      }
    }

    if (wasOnGround && this.onGround) {
      this.comboChain = 0;
    }
  }

  private isSolidAt(x: number, y: number): boolean {
    for (const b of this.room.blocks) {
      if (!b.broken && this.overlaps(x, y, PLAYER_W, PLAYER_H, b.x, b.y, b.w, b.h)) return true;
    }
    return false;
  }

  private handleLanding(): void {
    if (this.isSlamming) {
      this.isSlamming = false;
      this.vy = 0;
      this.onGround = true;
      this.scaleX = 1.42;
      this.scaleY = 0.62;
      this.triggerShake(6.5, 0.16);
      this.playSfx(() => bunnyAudio.playRlThumperSlam());
      this.spawnShock(this.px + PLAYER_W * 0.5, this.py + PLAYER_H, '#ffea94', 28);
      this.spawnDust(this.px + PLAYER_W * 0.5, this.py + PLAYER_H, 10, '#d8be8f');
      // Shockwave stuns nearby enemies!
      for (const e of this.room.enemies) {
        if (e.state !== 'walk') continue;
        const dist = Math.abs(e.x + e.w * 0.5 - (this.px + PLAYER_W * 0.5));
        if (dist < 130 && Math.abs(e.y + e.h - (this.py + PLAYER_H)) < 48) {
          this.knockEnemyOut(e, 150, 'SLAM!');
        }
      }
    } else {
      if (!this.onGround && this.vy > 220) {
        this.scaleX = 1.24;
        this.scaleY = 0.78;
        this.spawnDust(this.px + PLAYER_W * 0.5, this.py + PLAYER_H, 5, '#e8e0cf');
      }
      this.vy = 0;
      this.onGround = true;
    }
  }

  private handleThumperBlockImpact(b: BlockDef): void {
    this.isSlamming = false;
    this.playSfx(() => bunnyAudio.playRlThumperSlam());
    this.triggerShake(7, 0.18);
    this.spawnShock(b.x + b.w * 0.5, b.y + b.h * 0.5, '#ffdf70', 26);

    if (b.kind === 'cracked_dirt') {
      this.smashBlock(b);
      this.vy = -260;
      this.onGround = false;
    } else {
      if (!b.used) {
        this.triggerCrateReward(b);
      }
      this.vy = -220;
      this.onGround = false;
    }
  }

  private bumpBlockFromBelow(b: BlockDef): void {
    if (b.kind === 'wicker_crate') {
      if (!b.used) {
        this.triggerCrateReward(b);
      } else {
        b.bumpOffset = -6;
      }
    } else if (b.kind === 'cracked_dirt') {
      if (this.hasRadish) {
        this.smashBlock(b);
      } else {
        b.bumpOffset = -8;
        this.playSfx(() => bunnyAudio.playRlCratePop(false));
        this.spawnDust(b.x + b.w * 0.5, b.y + b.h, 4, '#a66b3f');
      }
    }
  }

  private triggerCrateReward(b: BlockDef): void {
    b.used = true;
    b.bumpOffset = -14;
    if (b.reward === 'carrots') {
      this.playSfx(() => bunnyAudio.playRlCratePop(false));
      this.addScore(100);
      this.carrots += 3;
      this.addCallout(b.x + b.w * 0.5, b.y - 12, '+3 CARROTS', '#fff7d4', '#e07a1a');
      this.spawnSparkles(b.x + b.w * 0.5, b.y, '#ffae34', 9);
    } else if (b.reward === 'radish') {
      this.playSfx(() => bunnyAudio.playRlCratePop(true));
      this.powerUps.push({
        id: this.powerUpSeq++,
        kind: 'radish',
        x: b.x + 10,
        y: b.y - 30,
        vx: 78,
        vy: -140,
        w: 30,
        h: 30,
        popTimer: 0.25,
      });
    } else if (b.reward === 'zoomie') {
      this.playSfx(() => bunnyAudio.playRlCratePop(true));
      this.powerUps.push({
        id: this.powerUpSeq++,
        kind: 'zoomie',
        x: b.x + 10,
        y: b.y - 30,
        vx: 112,
        vy: -260,
        w: 30,
        h: 30,
        popTimer: 0.25,
      });
    }
  }

  private smashBlock(b: BlockDef): void {
    b.broken = true;
    this.hitStopTimer = 0.04;
    this.playSfx(() => bunnyAudio.playRlBlockBreak());
    this.addScore(80);
    if (b.reward === 'carrots') {
      this.carrots += 4;
      this.addCallout(b.x + b.w * 0.5, b.y, '+4 CARROTS!', '#fff9d6', '#e07a1a');
    }
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: b.x + b.w * 0.5 + (Math.random() - 0.5) * 26,
        y: b.y + b.h * 0.5 + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 260,
        vy: -160 - Math.random() * 200,
        size: 6 + Math.random() * 5,
        color: i % 2 === 0 ? '#a8693b' : '#734423',
        life: 0.65,
        maxLife: 0.65,
        gravity: 920,
        kind: 'debris',
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private checkCarrotsAndClovers(dt: number): void {
    // Use the bunny's FULL visual silhouette (including tall ears & radish scale!) so any
    // floating carrot slice or clover you visually brush across collects smoothly every time.
    const extraScale = this.hasRadish ? 6 : 0;
    const visLeft = this.px - 16 - extraScale;
    const visRight = this.px + PLAYER_W + 16 + extraScale;
    const visTop = this.py - 30 - extraScale; // covers tall ears!
    const visBottom = this.py + PLAYER_H + 8;
    const pcx = this.px + PLAYER_W * 0.5;
    const pcy = this.py + 12; // centered between bunny's torso & head/ears
    const magnetRadius = this.zoomieTimeLeft > 0 ? 122 : 84;

    for (const c of this.room.carrots) {
      if (c.collected) continue;
      if (c.origX === undefined) {
        c.origX = c.x;
        c.origY = c.y;
      }

      const dx = pcx - c.x;
      const dy = pcy - c.y;
      const dist = Math.hypot(dx, dy);

      // Gentle magnetic swoop when bunny jumps or runs near floating carrot slices!
      if (!c.magnetized && dist < magnetRadius) {
        c.magnetized = true;
      }
      if (c.magnetized) {
        const pullSpeed = 620;
        if (dist > 1) {
          const step = Math.min(dist, pullSpeed * dt);
          c.x += (dx / dist) * step;
          c.y += (dy / dist) * step;
        }
      }

      const inVisualBox =
        c.x >= visLeft && c.x <= visRight && c.y >= visTop && c.y <= visBottom;

      if (inVisualBox || dist < 38) {
        c.collected = true;
        this.carrots += 1;
        this.carrotStreak += 1;
        this.carrotStreakTimer = 1.6;
        this.addScore(25);
        this.playSfx(() => bunnyAudio.playRlCarrotChime(this.carrotStreak));
        this.spawnSparkles(c.x, c.y, '#ffb33f', 6);
        if (this.carrots % 50 === 0) {
          this.addScore(500);
          this.hearts = Math.min(RL_PHYSICS.maxHearts, this.hearts + 1);
          this.addCallout(pcx, this.py - 16, `${this.carrots}! +HEART`, '#fffce0', '#20994f');
        }
      }
    }

    for (const cl of this.room.clovers) {
      if (cl.collected) continue;
      if (cl.hiddenUntilBlockId) {
        const bk = this.room.blocks.find((b) => b.id === cl.hiddenUntilBlockId);
        if (bk && !bk.broken && !bk.used) continue;
      }
      const inCloverBox =
        cl.x >= visLeft - 6 &&
        cl.x <= visRight + 6 &&
        cl.y >= visTop - 8 &&
        cl.y <= visBottom + 6;
      if (inCloverBox || Math.hypot(pcx - cl.x, pcy - cl.y) < 46) {
        cl.collected = true;
        this.clovers[cl.slotIndex] = true;
        this.cloverIds.add(cl.id);
        this.addScore(1000);
        this.playSfx(() => bunnyAudio.playRlCloverArpeggio());
        this.triggerShake(4, 0.14);
        this.spawnSparkles(cl.x, cl.y, '#ffe159', 18);
        this.addCallout(cl.x, cl.y - 20, 'GOLDEN CLOVER! +1000', '#3d2800', '#ffd23f');
      }
    }
  }

  private checkCheckpoint(): void {
    const cp = this.room.checkpoint;
    if (!cp || cp.activated) return;
    if (this.px + PLAYER_W > cp.x - 10 && Math.abs(this.py + PLAYER_H - cp.y) < 120) {
      cp.activated = true;
      this.lastSafeX = cp.x;
      this.lastSafeY = cp.y - PLAYER_H - 2;
      this.playSfx(() => bunnyAudio.playRlCheckpoint());
      this.spawnSparkles(cp.x + 20, cp.y - 76, '#6df2a1', 14);
      this.addCallout(cp.x, cp.y - 108, 'CHECKPOINT!', '#ffffff', '#1e9d55');
    }
  }

  private updatePowerUps(dt: number): void {
    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      if (pu.popTimer > 0) pu.popTimer -= dt;
      pu.vy = Math.min(600, pu.vy + 980 * dt);
      pu.x += pu.vx * dt;
      pu.y += pu.vy * dt;

      // Ground bounce
      for (const p of this.room.platforms) {
        if (pu.x + pu.w < p.x || pu.x > p.x + p.w) continue;
        if (pu.vy >= 0 && pu.y + pu.h >= p.y && pu.y + pu.h <= p.y + 24) {
          pu.y = p.y - pu.h;
          pu.vy = pu.kind === 'zoomie' ? -360 : 0;
        }
      }

      if (this.overlaps(this.px, this.py, PLAYER_W, PLAYER_H, pu.x, pu.y, pu.w, pu.h)) {
        pu.collected = true;
        if (pu.kind === 'radish') {
          this.hasRadish = true;
          this.hearts = Math.min(RL_PHYSICS.maxHearts, this.hearts + 1);
          this.addScore(400);
          this.playSfx(() => bunnyAudio.playRlRadishPowerUp());
          this.spawnSparkles(pu.x + 15, pu.y + 15, '#ff73a3', 14);
          this.addCallout(this.px + PLAYER_W * 0.5, this.py - 16, 'CRISP RADISH!', '#ffffff', '#d6346d');
        } else {
          this.zoomieTimeLeft = RL_PHYSICS.zoomieDurationSec;
          this.addScore(500);
          this.playSfx(() => bunnyAudio.playRlZoomieShimmer());
          this.spawnSparkles(pu.x + 15, pu.y + 15, '#ffe85a', 18);
          this.addCallout(this.px + PLAYER_W * 0.5, this.py - 16, 'ZOOMIE CLOVER!', '#211c3d', '#ffdf4d');
        }
      }
    }
    this.powerUps = this.powerUps.filter((pu) => !pu.collected && pu.y < this.room.pitKillY);
  }

  private updateEnemies(dt: number, jumpHeld: boolean): void {
    const alive: EnemyDef[] = [];

    for (const e of this.room.enemies) {
      e.animPhase = (e.animPhase ?? 0) + dt;
      if (e.shellCooldown && e.shellCooldown > 0) e.shellCooldown -= dt;

      if (e.state === 'squashed') {
        e.timer = (e.timer ?? 0) - dt;
        if (e.timer > 0) alive.push(e);
        continue;
      }

      if (e.state === 'knocked') {
        e.vy = (e.vy ?? 0) + 1200 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.y < this.room.pitKillY + 120) alive.push(e);
        continue;
      }

      if (e.state === 'walk') {
        if (e.kind === 'bumble') {
          // Hovering aerial critter patrolling sky lanes in smooth sine arcs!
          if (e.baseY === undefined) e.baseY = e.y;
          e.x += e.vx * dt;
          if (e.x < e.patrolMinX) {
            e.x = e.patrolMinX;
            e.vx = Math.abs(e.vx);
          } else if (e.x + e.w > e.patrolMaxX) {
            e.x = e.patrolMaxX - e.w;
            e.vx = -Math.abs(e.vx);
          }
          e.y = e.baseY + Math.sin(this.worldTime * 3.4 + (e.animPhase ?? 0)) * (e.hoverAmp ?? 24);
        } else if (e.kind === 'hopper') {
          // Lively Meadow Hopper: crouches briefly then springs in parabolic arcs!
          if (e.baseY === undefined) e.baseY = e.y;
          const onFloor = e.y >= e.baseY - 0.5 && (e.vy ?? 0) >= 0;
          if (onFloor) {
            e.y = e.baseY;
            e.vy = 0;
            e.hopTimer = (e.hopTimer ?? 0.65) - dt;
            if (e.hopTimer <= 0) {
              e.vy = -445;
              e.hopTimer = 1.05;
            }
          } else {
            e.vy = (e.vy ?? 0) + 1280 * dt;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            if (e.y > e.baseY) {
              e.y = e.baseY;
              e.vy = 0;
            }
            if (e.x < e.patrolMinX) {
              e.x = e.patrolMinX;
              e.vx = Math.abs(e.vx);
            } else if (e.x + e.w > e.patrolMaxX) {
              e.x = e.patrolMaxX - e.w;
              e.vx = -Math.abs(e.vx);
            }
          }
        } else {
          e.x += e.vx * dt;
          if (e.x < e.patrolMinX) {
            e.x = e.patrolMinX;
            e.vx = Math.abs(e.vx);
          } else if (e.x + e.w > e.patrolMaxX) {
            e.x = e.patrolMaxX - e.w;
            e.vx = -Math.abs(e.vx);
          }
        }
      } else if (e.state === 'shell_roll') {
        e.x += e.vx * dt;
        // Bounce off solid blocks & smash cracked dirt!
        for (const b of this.room.blocks) {
          if (b.broken) continue;
          if (this.overlaps(e.x, e.y, e.w, e.h, b.x, b.y, b.w, b.h)) {
            if (b.kind === 'cracked_dirt') {
              this.smashBlock(b);
            } else {
              e.vx = -e.vx;
              this.playSfx(() => bunnyAudio.playRlShellKick());
            }
          }
        }
        // Bowl into other enemies (including spiky ones!)
        for (const other of this.room.enemies) {
          if (other.id === e.id || other.state === 'knocked' || other.state === 'squashed') continue;
          if (this.overlaps(e.x, e.y, e.w, e.h, other.x, other.y, other.w, other.h)) {
            this.comboChain += 1;
            this.bestStompChain = Math.max(this.bestStompChain, this.comboChain);
            this.knockEnemyOut(other, 200 * this.comboChain, `BOWL x${this.comboChain}!`);
          }
        }
        // Bounce off room bounds / walls
        if (e.x < 10) {
          e.x = 10;
          e.vx = Math.abs(e.vx);
        }
        if (e.x + e.w > this.room.width - 10) {
          e.x = this.room.width - e.w - 10;
          e.vx = -Math.abs(e.vx);
        }
      }

      // Check player collision with enemy (generous stomp zone first, smaller forgiving hurtbox!)
      const generousHit = this.overlaps(
        this.px - 6,
        this.py + 2,
        PLAYER_W + 12,
        PLAYER_H + 2,
        e.x - 5,
        e.y - 4,
        e.w + 10,
        e.h + 4,
      );

      if (generousHit) {
        // Zoomie invincibility knocks everything flying!
        if (this.zoomieTimeLeft > 0) {
          this.comboChain += 1;
          this.bestStompChain = Math.max(this.bestStompChain, this.comboChain);
          this.knockEnemyOut(e, 200 * this.comboChain, 'ZOOMIE!');
          alive.push(e);
          continue;
        }

        // Kick an idle curled Roly-Poly shell sideways with a generous touch radius!
        if (e.state === 'shell_idle' && (!e.shellCooldown || e.shellCooldown <= 0)) {
          const dir = this.px + PLAYER_W * 0.5 < e.x + e.w * 0.5 ? 1 : -1;
          e.state = 'shell_roll';
          e.vx = dir * 485;
          e.shellCooldown = 0.28;
          this.stompGraceTimer = Math.max(this.stompGraceTimer, 0.22);
          this.playSfx(() => bunnyAudio.playRlShellKick());
          this.addCallout(e.x + e.w * 0.5, e.y - 10, 'STRIKE!', '#ffffff', '#396285');
          alive.push(e);
          continue;
        }

        // Spiky critters cannot be bare-stomped — leap over them or bowl them with a shell!
        if (e.kind === 'spiky') {
          if (
            this.overlaps(
              this.px + 6,
              this.py + 6,
              PLAYER_W - 12,
              PLAYER_H - 10,
              e.x + 5,
              e.y + 4,
              e.w - 10,
              e.h - 4,
            )
          ) {
            this.damagePlayer(false);
          }
          alive.push(e);
          continue;
        }

        // Super-forgiving Mario aerial stomp check:
        // Any airborne downward/cresting approach whose feet are above the lower part of the bug counts as a stomp!
        const prevFeetY = this.py + PLAYER_H - this.vy * RL_PHYSICS.fixedDt;
        const currFeetY = this.py + PLAYER_H;
        const fallingOntoTop =
          !this.onGround &&
          this.vy >= -95 &&
          currFeetY <= e.y + e.h * 0.88 &&
          prevFeetY <= e.y + e.h * 0.72;

        if (fallingOntoTop || this.isSlamming) {
          this.handleEnemyStomp(e, jumpHeld);
        } else if (
          e.state !== 'shell_idle' &&
          (!e.shellCooldown || e.shellCooldown <= 0) &&
          this.overlaps(
            this.px + 7,
            this.py + 6,
            PLAYER_W - 14,
            PLAYER_H - 12,
            e.x + 5,
            e.y + 7,
            e.w - 10,
            e.h - 7,
          )
        ) {
          this.damagePlayer(false);
        }
      }

      alive.push(e);
    }

    this.room.enemies = alive;
  }

  private handleEnemyStomp(e: EnemyDef, jumpHeld: boolean): void {
    this.comboChain += 1;
    this.bestStompChain = Math.max(this.bestStompChain, this.comboChain);
    this.isSlamming = false;
    this.stompGraceTimer = 0.24;
    this.py = e.y - PLAYER_H;
    this.vy = jumpHeld ? RL_PHYSICS.stompBounceHoldVel : RL_PHYSICS.stompBounceVel;
    this.scaleX = 0.78;
    this.scaleY = 1.26;
    this.hitStopTimer = 0.032;
    this.triggerShake(4, 0.1);
    this.playSfx(() => bunnyAudio.playRlStomp(this.comboChain));

    const pts = (e.kind === 'bumble' || e.kind === 'hopper' ? 150 : 100) * this.comboChain;
    this.addScore(pts);
    this.spawnSparkles(e.x + e.w * 0.5, e.y, '#ffe66d', 10);

    if (e.kind === 'rolypoly') {
      // Roly-Poly curls up (or stops rolling!) ready to kick!
      e.state = 'shell_idle';
      e.vx = 0;
      e.shellCooldown = 0.25;
      this.addCallout(e.x + e.w * 0.5, e.y - 12, 'KICK IT!', '#fffce0', '#41658a');
    } else {
      e.state = 'squashed';
      e.timer = 0.42;
      this.addCallout(
        e.x + e.w * 0.5,
        e.y - 12,
        this.comboChain >= 2 ? `BOOP x${this.comboChain}! +${pts}` : `+${pts}`,
        '#ffffff',
        '#299e56',
      );
    }
  }

  private knockEnemyOut(e: EnemyDef, pts: number, label: string): void {
    e.state = 'knocked';
    e.vx = (e.x >= this.px ? 1 : -1) * 210;
    e.vy = -380;
    this.addScore(pts);
    this.playSfx(() => bunnyAudio.playRlStomp(this.comboChain));
    this.spawnSparkles(e.x + e.w * 0.5, e.y + 10, '#ffdf6b', 9);
    this.addCallout(e.x + e.w * 0.5, e.y - 14, `${label} +${pts}`, '#fffce0', '#db5d34');
  }

  private damagePlayer(fromPit: boolean): void {
    if (!fromPit && (this.invulnTimer > 0 || this.stompGraceTimer > 0 || this.zoomieTimeLeft > 0)) return;

    this.playSfx(() => bunnyAudio.playRlHurt());
    this.triggerShake(7.5, 0.22);

    if (!fromPit && this.hasRadish) {
      this.hasRadish = false;
      this.invulnTimer = 1.65;
      this.vy = -360;
      this.addCallout(this.px + PLAYER_W * 0.5, this.py - 16, 'OUCH!', '#ffffff', '#c93a5d');
      return;
    }

    this.hearts -= 1;
    this.comboChain = 0;

    if (this.hearts <= 0) {
      // Cozy gentle retry at checkpoint (or start) with full hearts — no harsh punish!
      this.hearts = RL_PHYSICS.maxHearts;
      this.hasRadish = false;
      const cp = this.stage.surface.checkpoint;
      if (this.roomId === 'surface' && cp?.activated) {
        this.px = cp.x;
        this.py = cp.y - PLAYER_H - 4;
      } else if (this.roomId === 'cellar') {
        this.px = this.stage.cellar.spawnX;
        this.py = this.stage.cellar.spawnY;
      } else {
        this.px = this.stage.surface.spawnX;
        this.py = this.stage.surface.spawnY;
      }
      this.vx = 0;
      this.vy = 0;
      this.invulnTimer = 1.8;
      this.addCallout(this.px + PLAYER_W * 0.5, this.py - 20, 'TRY AGAIN!', '#fffce0', '#e07a1a');
      return;
    }

    if (fromPit) {
      this.px = this.lastSafeX;
      this.py = this.lastSafeY - 12;
      this.vx = 0;
      this.vy = -220;
      this.invulnTimer = 1.8;
      this.addCallout(this.px + PLAYER_W * 0.5, this.py - 16, '-1 HEART', '#ffffff', '#c93a5d');
    } else {
      this.invulnTimer = 1.65;
      this.vy = -340;
      this.vx = -this.facing * 170;
      this.addCallout(this.px + PLAYER_W * 0.5, this.py - 16, '-1 HEART', '#ffffff', '#c93a5d');
    }
  }

  private findNearbyBurrowHole() {
    const pcx = this.px + PLAYER_W * 0.5;
    for (const h of this.room.burrowHoles) {
      if (
        pcx >= h.x - 16 &&
        pcx <= h.x + h.w + 16 &&
        Math.abs(this.py + PLAYER_H - (h.y + h.h)) < 26
      ) {
        return h;
      }
    }
    return null;
  }

  private enterBurrowHole(hole: { targetRoom: RootLootRoomId; targetX: number; targetY: number }): void {
    this.playSfx(() => bunnyAudio.playRlBurrowWarp());
    this.callbacks.onTransitionPulse?.('burrow_dive');
    this.roomId = hole.targetRoom;
    this.px = hole.targetX;
    this.py = hole.targetY;
    this.lastSafeX = this.px;
    this.lastSafeY = this.py;
    this.vx = 0;
    this.vy = 0;
    this.isSlamming = false;
    this.burrowCooldown = 0.7;
    if (hole.targetRoom === 'cellar') {
      if (!this.secretVaultFound) {
        this.secretVaultFound = true;
        this.addScore(400);
        this.addCallout(this.px + 20, this.py - 14, 'SECRET ROOT CELLAR!', '#2c1807', '#ffd24a');
      }
    } else {
      this.addCallout(this.px + 20, this.py - 14, 'BACK TO GARDEN!', '#ffffff', '#22a055');
    }
    this.snapCamera();
    this.emitHud();
  }

  private checkGoalCollision(): void {
    const goal = this.room.goal;
    if (!goal || this.phase !== 'running') return;
    if (this.px + PLAYER_W >= goal.x - 20 && this.px <= goal.x + 28 && this.py + PLAYER_H >= goal.baseY - goal.height - 20) {
      this.phase = 'finishing';
      this.isHoldingGoal = true;
      this.isSlamming = false;
      this.vx = 0;
      this.vy = 0;
      this.px = goal.x - PLAYER_W * 0.5 - 6;
      this.goalGrabY = Math.max(goal.baseY - goal.height + 16, Math.min(goal.baseY - 36, this.py + PLAYER_H * 0.5));
      this.goalGrabInitialY = this.goalGrabY;
      this.finishTimer = 0;
      this.goalSway = 18;
      this.playSfx(() => bunnyAudio.playRlSunflowerFanfare());
      this.callbacks.onTransitionPulse?.('finish');
      this.spawnPetalConfetti(goal.x, goal.baseY - goal.height, 28);
    }
  }

  private stepSunflowerCeremony(dt: number): void {
    const goal = this.room.goal;
    if (!goal) return;
    this.finishTimer += dt;
    this.goalSway *= Math.pow(0.08, dt);

    const targetSlideY = goal.baseY - PLAYER_H;
    if (this.py < targetSlideY) {
      this.py = Math.min(targetSlideY, this.py + 210 * dt);
      this.goalGrabY = this.py + 24;
      if (Math.random() < 0.45) {
        this.spawnPetalConfetti(goal.x, this.py + 20, 1);
      }
    } else {
      this.isHoldingGoal = false;
      this.goalGrabY = null;
    }

    if (this.finishTimer >= 1.55) {
      this.completeStage();
    }
  }

  private completeStage(): void {
    const goal = this.stage.surface.goal!;
    const grabY = this.goalGrabInitialY ?? this.goalGrabY ?? this.py;
    const heightRatio = Math.max(0, Math.min(1, (goal.baseY - grabY) / goal.height));
    const effectiveHeightBonus =
      heightRatio >= 0.78 ? 1500 : heightRatio >= 0.52 ? 900 : heightRatio >= 0.25 ? 450 : 200;
    const effectiveLabel =
      heightRatio >= 0.78
        ? 'SUNBURST TOP!'
        : heightRatio >= 0.52
          ? 'HIGH PETAL!'
          : heightRatio >= 0.25
            ? 'MID BLOOM'
            : 'LOW PETAL';

    const timeBonus = Math.max(0, Math.round((this.stage.parTimeSec - this.elapsedSec) * 18));
    const totalScore = this.score + timeBonus + effectiveHeightBonus;
    const cloversCount = this.clovers.filter(Boolean).length;

    const saved = saveRootLootRun(
      totalScore,
      this.elapsedSec,
      Array.from(this.cloverIds),
      this.levelIndex,
    );
    this.bestRecord = saved.record;

    this.summary = {
      levelIndex: this.levelIndex,
      courseScore: this.score,
      timeBonus,
      heightBonus: effectiveHeightBonus,
      heightLabel: effectiveLabel,
      totalScore,
      elapsedSec: this.elapsedSec,
      carrotsCollected: this.carrots,
      cloversCollected: cloversCount,
      bestStompChain: this.bestStompChain,
      secretVaultFound: this.secretVaultFound,
      isNewBestScore: saved.isNewBestScore,
      isNewBestTime: saved.isNewBestTime,
    };

    this.reward = buildRootLootReward(this.summary);
    this.phase = 'cleared';
    this.callbacks.onRewardEarned(this.reward);
    this.emitHud();
  }

  private addScore(pts: number): void {
    this.score += pts;
  }

  private addCallout(x: number, y: number, text: string, color: string, bgColor: string): void {
    this.callouts.push({
      id: this.calloutSeq++,
      x,
      y,
      text,
      color,
      bgColor,
      life: 0.92,
      maxLife: 0.92,
    });
  }

  private spawnDust(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2,
        vx: (Math.random() - 0.5) * 110,
        vy: -30 - Math.random() * 60,
        size: 3 + Math.random() * 4,
        color,
        life: 0.35 + Math.random() * 0.16,
        maxLife: 0.51,
        gravity: 140,
        kind: 'dust',
        rot: 0,
        vRot: 0,
      });
    }
  }

  private spawnSparkles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 3 + Math.random() * 3.2,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        gravity: 220,
        kind: 'sparkle',
        rot: 0,
        vRot: 0,
      });
    }
  }

  private spawnShock(x: number, y: number, color: string, size: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      color,
      life: 0.32,
      maxLife: 0.32,
      gravity: 0,
      kind: 'shock',
      rot: 0,
      vRot: 0,
    });
  }

  private spawnPetalConfetti(x: number, y: number, count: number): void {
    const colors = ['#ffd23f', '#ffae2b', '#ff7ba5', '#62e07f', '#fff8d4'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 24,
        vx: (Math.random() - 0.5) * 210,
        vy: -120 - Math.random() * 200,
        size: 4 + Math.random() * 4,
        color: colors[i % colors.length],
        life: 1.1 + Math.random() * 0.6,
        maxLife: 1.7,
        gravity: 240,
        kind: 'petal',
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private triggerShake(mag: number, dur: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
  }

  private updateParticles(dt: number): void {
    const next: Particle[] = [];
    for (const pt of this.particles) {
      pt.life -= dt;
      if (pt.life <= 0) continue;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
      next.push(pt);
    }
    this.particles = next;
  }

  private updateCallouts(dt: number): void {
    const next: FloatingCallout[] = [];
    for (const c of this.callouts) {
      c.life -= dt;
      if (c.life <= 0) continue;
      c.y -= 40 * dt;
      next.push(c);
    }
    this.callouts = next;
  }

  private computeTargetCamY(viewH: number, isCompactLandscape: boolean, isPortrait: boolean): number {
    if (isCompactLandscape) {
      // Place the floor ~162 virtual px (~95 CSS px) above the bottom edge so the bunny,
      // ground burrow entrances, and underground exit sit cleanly ABOVE the landscape touch buttons!
      const maxCamY = GROUND_Y + 162 - viewH;
      const minCamY = -135;
      const ceilingMargin = 92;
      return this.py < maxCamY + ceilingMargin
        ? Math.max(minCamY, this.py - ceilingMargin)
        : maxCamY;
    }
    if (isPortrait) {
      // Place the ground cleanly around ~58% down the tall screen so lifted touch controls rest on burrow soil!
      const baseCamY = GROUND_Y - viewH * 0.58;
      const highLift = this.py < GROUND_Y - 220 ? this.py - (GROUND_Y - 220) : 0;
      return baseCamY + highLift * 0.65;
    }
    if (viewH < VIRTUAL_HEIGHT - 10) {
      const maxCamY = GROUND_Y + 86 - viewH;
      const ceilingMargin = 95;
      return this.py < maxCamY + ceilingMargin
        ? Math.max(-115, this.py - ceilingMargin)
        : maxCamY;
    }
    // Standard desktop: gently pan up if bouncing way above sky trellises
    return this.py < 110 ? Math.max(-110, this.py - 110) : 0;
  }

  private snapCamera(): void {
    const { viewW, viewH, isCompactLandscape, isPortrait } =
      this.renderer.getViewMetrics(VIRTUAL_HEIGHT);
    const maxCamX = Math.max(0, this.room.width - viewW);
    const focusFrac = isPortrait ? 0.36 : 0.41;
    const targetX = this.px + PLAYER_W * 0.5 - viewW * focusFrac;
    this.camX = Math.max(0, Math.min(maxCamX, targetX));
    this.camY = this.computeTargetCamY(viewH, isCompactLandscape, isPortrait);
  }

  private updateCamera(dt: number): void {
    const { viewW, viewH, isCompactLandscape, isPortrait } =
      this.renderer.getViewMetrics(VIRTUAL_HEIGHT);
    const lookAhead = this.facing * (isPortrait ? 58 : 88);
    const focusFrac = isPortrait ? 0.36 : 0.41;
    const targetX = this.px + PLAYER_W * 0.5 + lookAhead - viewW * focusFrac;
    const maxCamX = Math.max(0, this.room.width - viewW);
    const clampedTargetX = Math.max(0, Math.min(maxCamX, targetX));
    this.camX += (clampedTargetX - this.camX) * Math.min(1, dt * 7.2);

    const targetCamY = this.computeTargetCamY(viewH, isCompactLandscape, isPortrait);

    if (this.phase === 'ready' && this.worldTime < 0.1) {
      this.camY = targetCamY;
    } else {
      this.camY += (targetCamY - this.camY) * Math.min(1, dt * 6.5);
    }
  }

  private overlaps(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number,
  ): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private renderFrame(): void {
    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const input = this.getInput();

    this.renderer.render({
      time: this.worldTime,
      room: this.room,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      player: {
        x: this.px,
        y: this.py,
        w: PLAYER_W,
        h: PLAYER_H,
        vx: this.vx,
        vy: this.vy,
        facing: this.facing,
        onGround: this.onGround,
        isSprinting: input.sprint || this.zoomieTimeLeft > 0,
        isSkidding:
          this.onGround &&
          Math.abs(this.vx) > 120 &&
          ((input.left && this.vx > 0) || (input.right && this.vx < 0)),
        isSlamming: this.isSlamming,
        isHoldingGoal: this.isHoldingGoal,
        hasRadish: this.hasRadish,
        zoomieTimeLeft: this.zoomieTimeLeft,
        invulnTimer: this.invulnTimer,
        scaleX: this.scaleX,
        scaleY: this.scaleY,
        runPhase: this.runPhase,
        earLag: this.earLag,
        nearBurrow: Boolean(this.findNearbyBurrowHole()),
      },
      powerUps: this.powerUps,
      particles: this.particles,
      callouts: this.callouts,
      toadstoolBounce: this.toadstoolBounce,
      goalSway: this.goalSway,
      goalGrabY: this.goalGrabY,
      irisRadiusPct: null,
      virtualHeight: VIRTUAL_HEIGHT,
      theme: this.stage.theme,
    });
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      phase: this.phase,
      levelIndex: this.levelIndex,
      worldNum: this.stage.worldNum,
      stageNum: this.stage.stageNum,
      theme: this.stage.theme,
      totalLevels: TOTAL_ROOT_LOOT_LEVELS,
      hasNextLevel: this.levelIndex < TOTAL_ROOT_LOOT_LEVELS,
      stageCode: this.stage.code,
      stageName: this.stage.name,
      room: this.roomId,
      nearBurrow: Boolean(this.findNearbyBurrowHole()),
      hearts: this.hearts,
      maxHearts: RL_PHYSICS.maxHearts,
      hasRadish: this.hasRadish,
      zoomieTimeLeft: this.zoomieTimeLeft,
      carrots: this.carrots,
      clovers: [...this.clovers] as [boolean, boolean, boolean],
      score: this.score,
      comboChain: this.comboChain,
      elapsedSec: this.elapsedSec,
      secretVaultFound: this.secretVaultFound,
      bestRecord: this.bestRecord,
      summary: this.summary,
      reward: this.reward,
      muted: this.muted,
    });
  }

  public dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown, true);
    window.removeEventListener('keyup', this.handleKeyUp, true);
    window.removeEventListener('blur', this.handleWindowBlur);
  }
}
