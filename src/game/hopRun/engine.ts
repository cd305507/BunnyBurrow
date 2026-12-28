import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { bunnyAudio } from '../audio';
import { detectDeviceInfo } from '../device';
import { BunnyAppearance, GameSettings } from '../types';
import {
  buildRewardPayload,
  evaluateJudges,
  loadHopRunBest,
  pickLiveJudgeReaction,
  saveHopRunBest,
  saveHopRunProgress,
} from './judges';
import { HopRunPatternSpawner } from './patterns';
import { HopRunSceneAssets, buildHopRunScene } from './sceneBuilder';
import {
  HOP_RUN_THEMES,
  getHopRunThemeAtDistance,
  sampleHopRunThemeBlend,
} from './themes';
import {
  HOP_RUN_CHAMPIONSHIP_DISTANCE,
  HOP_RUN_MAX_HEARTS,
  HopRunBestRecord,
  HopRunCallout,
  HopRunCollectibleDef,
  HopRunHudSnapshot,
  HopRunJudgeCard,
  HopRunJudgeReaction,
  HopRunMode,
  HopRunObstacleDef,
  HopRunPhase,
  HopRunRewardPayload,
  HopRunStats,
  HopRunThemeId,
  MedalTier,
  getMultiplierForCombo,
  laneToX,
} from './types';

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface HopRunEngineCallbacks {
  onHudUpdate: (hud: HopRunHudSnapshot) => void;
  onRewardEarned?: (reward: HopRunRewardPayload) => void;
}

export class HopRunEngine {
  private container: HTMLElement;
  private callbacks: HopRunEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private assets: HopRunSceneAssets;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private isPhone: boolean;

  private spawner = new HopRunPatternSpawner();
  private obstacles: Array<{ def: HopRunObstacleDef; mesh: THREE.Group }> = [];
  private collectibles: Array<{ def: HopRunCollectibleDef; mesh: THREE.Group }> = [];
  private currentThemeId: HopRunThemeId = 'fairground';
  private currentThemeLabel = HOP_RUN_THEMES.fairground.label;

  private rafId = 0;
  private lastTs = 0;
  private disposed = false;
  private globalTime = 0;
  private hudEmitTimer = 0;

  // Game State
  private phase: HopRunPhase = 'ready';
  private mode: HopRunMode = 'championship';
  private countdownTimer = 0;
  private countdownNum = 3;

  private lane: 0 | 1 | 2 = 1;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private isGrounded = true;
  private jumpBufferTimer = 0;
  private squashTimer = 0;
  private squashMode: 'takeoff' | 'land' = 'land';
  private laneSwitchTimer = 0;
  private lastLaneSwitchTime = -99;
  private lastJumpTime = -99;
  private stumbleTimer = 0;
  private invulnTimer = 0;
  private mudTimer = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeStrength = 0;

  private distanceM = 0;
  private targetDistanceM = HOP_RUN_CHAMPIONSHIP_DISTANCE;
  private speedMps = 15.5;
  private elapsedSec = 0;
  private hearts = HOP_RUN_MAX_HEARTS;
  private combo = 0;
  private score = 0;
  private nextSpawnDist = 26;

  private stats: HopRunStats = this.createEmptyStats(HOP_RUN_CHAMPIONSHIP_DISTANCE);
  private callouts: HopRunCallout[] = [];
  private nextCalloutId = 1;
  private liveReactions: HopRunJudgeReaction[] = [];

  // Ceremony state
  private judgeCards: HopRunJudgeCard[] = [];
  private revealedJudgeCount = 0;
  private averageJudgeScore = 0;
  private medalTier: MedalTier = 'bronze';
  private ceremonyTimer = 0;
  private ceremonyFanfarePlayed = false;
  private bestRecord: HopRunBestRecord = loadHopRunBest();
  private isNewBest = false;
  private reward: HopRunRewardPayload | null = null;
  private rewardSent = false;
  private muted = false;

  // Crisp per-finger / per-pointer gesture tracking (multi-touch safe, zero 45° ambiguity)
  private activeGestures = new Map<
    number,
    { startX: number; startY: number; startTime: number; handled: boolean }
  >();
  private lastTouchTimestamp = 0;

  constructor(
    container: HTMLElement,
    appearance: BunnyAppearance,
    settings: GameSettings,
    callbacks: HopRunEngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.muted = !settings.soundEnabled;
    this.isSoftwareGl = detectSoftwareWebGL();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.isPhone = this.detectPhoneViewport(w, h);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = HOP_RUN_THEMES.fairground.exposure;
    this.applyPixelRatio();
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.userSelect = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 290);
    this.camera.position.set(0, 4.35, 8.2);
    this.camera.lookAt(0, 1.85, -24);

    this.assets = buildHopRunScene(appearance, {
      isPhone: this.isPhone,
      isSoftwareGl: this.isSoftwareGl,
      maxAnisotropy: this.renderer.capabilities.getMaxAnisotropy(),
    });

    // Subtle procedural studio reflections matching Bunny Brigade's warm sunlit speculars
    if (!this.isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const room = new RoomEnvironment();
      this.envRT = pmrem.fromScene(room, 0.04);
      this.assets.scene.environment = this.envRT.texture;
      this.assets.scene.environmentIntensity = 0.4;
      room.dispose();
      pmrem.dispose();
    }

    this.resize();
    this.resetWorldEntities(this.bestRecord.lastMode ?? 'championship', 1);
    this.emitHud();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    // Non-passive touch listeners block iOS Safari edge swipe-back & deliver 0ms multi-touch response
    const dom = this.renderer.domElement;
    dom.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    dom.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    dom.addEventListener('touchend', this.handleTouchEnd, { passive: false });
    dom.addEventListener('touchcancel', this.handleTouchCancel, { passive: false });
    // Pointer events for mouse / pen only (touch handled natively above so gestures never double-fire)
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerCancel);

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private createEmptyStats(targetDist: number): HopRunStats {
    return {
      distanceM: 0,
      targetDistanceM: targetDist,
      elapsedSec: 0,
      score: 0,
      basePoints: 0,
      cleanJumpCount: 0,
      cleanJumpPoints: 0,
      closeCallCount: 0,
      closeCallPoints: 0,
      collectiblesCount: 0,
      goldenCarrotsCollected: 0,
      ribbonsCollected: 0,
      collectiblePoints: 0,
      completionBonus: 0,
      timeBonus: 0,
      stumbles: 0,
      mudHits: 0,
      maxCombo: 0,
      comboUptimeSec: 0,
      avgSpeedMps: 0,
      finishedCourse: false,
    };
  }

  private detectPhoneViewport(w: number, h: number): boolean {
    const minDim = Math.min(w, h);
    if (minDim < 640) return true;
    const device = detectDeviceInfo();
    return device.isTouchDevice && minDim < 820;
  }

  private applyPixelRatio(): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const maxDpr = this.isPhone ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  private clearActiveEntities(): void {
    for (const o of this.obstacles) this.assets.scene.remove(o.mesh);
    for (const c of this.collectibles) this.assets.scene.remove(c.mesh);
    this.obstacles = [];
    this.collectibles = [];
    this.assets.clearParticles();
  }

  private resetWorldEntities(nextMode: HopRunMode, startStage: 1 | 2 | 3 = 1): void {
    this.clearActiveEntities();
    this.spawner.reset();
    this.mode = nextMode;
    this.targetDistanceM = nextMode === 'championship' ? HOP_RUN_CHAMPIONSHIP_DISTANCE : 0;
    const startDist =
      nextMode === 'championship' ? (startStage === 3 ? 600 : startStage === 2 ? 300 : 0) : 0;
    this.lane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.jumpBufferTimer = 0;
    this.squashTimer = 0;
    this.laneSwitchTimer = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.mudTimer = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.shakeStrength = 0;
    this.distanceM = startDist;
    this.speedMps = startStage === 3 ? 21.5 : startStage === 2 ? 18.8 : 16.0;
    this.elapsedSec = 0;
    this.hearts = HOP_RUN_MAX_HEARTS;
    this.combo = 0;
    this.score = 0;
    this.nextSpawnDist = startDist + 28;
    this.stats = this.createEmptyStats(this.targetDistanceM);
    this.callouts = [];
    this.liveReactions = [];
    this.judgeCards = [];
    this.revealedJudgeCount = 0;
    this.averageJudgeScore = 0;
    this.ceremonyTimer = 0;
    this.ceremonyFanfarePlayed = false;
    this.isNewBest = false;
    this.reward = null;
    this.rewardSent = false;

    this.assets.finishArchGroup.visible = false;
    this.assets.judgesStandGroup.visible = false;
    this.assets.playerRig.root.visible = true;
    this.assets.playerRig.root.position.set(0, 0, 0);
    this.assets.playerRig.root.rotation.set(0, Math.PI, 0);
    this.assets.playerRig.root.scale.setScalar(1.06);
    this.assets.judgeActors.forEach((j, idx) => {
      j.currentLift = 0;
      j.targetLift = 0;
      j.paddlePivot.rotation.x = Math.PI * 0.48;
      this.assets.updateJudgePaddleScore(idx, 0);
    });

    // Sync initial theme & scenery to starting distance (handles Championship Stage 1/2/3 seamlessly!)
    const initialBlend = sampleHopRunThemeBlend(startDist, nextMode);
    this.currentThemeId = initialBlend.activeId;
    this.currentThemeLabel = initialBlend.activeLabel;
    this.renderer.toneMappingExposure = this.assets.updateTheme(initialBlend, this.globalTime);
    this.assets.updateScenery(0, this.globalTime, 1.0, 0, 0, 0);

    // Pre-populate horizon sightline so player immediately sees 4–5 upcoming obstacles!
    this.ensureSpawnedAhead();
    this.syncEntityTransforms(0);
  }

  public startRun(mode: HopRunMode = this.mode, startStage: 1 | 2 | 3 = 1): void {
    bunnyAudio.unlock();
    this.bestRecord = saveHopRunProgress(mode, mode === 'championship' ? startStage : (this.bestRecord.lastStage ?? 1));
    this.resetWorldEntities(mode, startStage);
    this.phase = 'countdown';
    this.countdownTimer = 2.15;
    this.countdownNum = 3;
    bunnyAudio.playHop(false);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'running') {
      this.phase = 'paused';
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'running';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.emitHud();
  }

  public steer(dir: -1 | 1): void {
    // Allow crisp lane pre-selection in the final beat of countdown so the bunny moves right on "GO!"
    if (this.phase === 'countdown') {
      if (this.countdownTimer > 0.5) return;
    } else if (this.phase !== 'running') {
      return;
    }
    const next = Math.max(0, Math.min(2, this.lane + dir)) as 0 | 1 | 2;
    if (next === this.lane) return;
    this.lane = next;
    this.laneSwitchTimer = 0.18;
    this.lastLaneSwitchTime = this.globalTime;
    if (!this.muted) bunnyAudio.playRunnerLaneSwoosh();
  }

  public requestJump(): void {
    // Buffer a jump pressed right as "GO!" arrives so the very first jump NEVER gets dropped!
    if (this.phase === 'countdown') {
      if (this.countdownTimer <= 0.65) {
        this.jumpBufferTimer = 0.55;
      }
      return;
    }
    if (this.phase !== 'running') return;
    this.jumpBufferTimer = 0.24;
    if (this.isGrounded) {
      this.executeJump();
    }
  }

  private executeJump(): void {
    this.isGrounded = false;
    this.jumpBufferTimer = 0;
    this.playerVy = 12.6;
    this.squashMode = 'takeoff';
    this.squashTimer = 0.18;
    this.lastJumpTime = this.globalTime;
    if (!this.muted) bunnyAudio.playHop(true);
    this.assets.spawnParticles('dust', this.playerX, 0.08, 0, 0xf2dfc0, 6, 2.2, {
      flatRing: true,
      baseScale: 0.72,
    });
  }

  private ensureSpawnedAhead(): void {
    const lookAheadDist = 148;
    while (this.nextSpawnDist < this.distanceM + lookAheadDist) {
      const difficulty =
        this.mode === 'championship'
          ? Math.min(1, this.distanceM / this.targetDistanceM)
          : Math.min(1, this.distanceM / 1200);
      const waveTheme = getHopRunThemeAtDistance(this.nextSpawnDist, this.mode);
      const wave = this.spawner.spawnNextWave(
        this.nextSpawnDist,
        difficulty,
        this.mode === 'championship' ? this.targetDistanceM : null,
        waveTheme,
      );
      for (const o of wave.obstacles) {
        const mesh = this.assets.createObstacleMesh(o.kind);
        this.assets.scene.add(mesh);
        this.obstacles.push({ def: o, mesh });
      }
      for (const c of wave.collectibles) {
        const mesh = this.assets.createCollectibleMesh(c.kind);
        this.assets.scene.add(mesh);
        this.collectibles.push({ def: c, mesh });
      }
      this.nextSpawnDist = wave.nextDist;
    }
  }

  private pushCallout(label: string, tone: HopRunCallout['tone'], pointsText?: string): void {
    const now = Date.now();
    this.callouts = [
      { id: this.nextCalloutId++, label, pointsText, tone, createdAt: now },
      ...this.callouts.slice(0, 2),
    ];
  }

  private pushJudgeReaction(
    event: Parameters<typeof pickLiveJudgeReaction>[0],
    value = 0,
  ): void {
    const r = pickLiveJudgeReaction(event, value);
    this.liveReactions = [r, ...this.liveReactions.filter((x) => x.judgeId !== r.judgeId)].slice(0, 2);
  }

  private bumpCombo(pointsBase: number, reason: 'clean' | 'close_call' | 'collect'): number {
    const prevMult = getMultiplierForCombo(this.combo);
    this.combo += 1;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
    const mult = getMultiplierForCombo(this.combo);
    const pts = pointsBase * mult;
    this.score += pts;
    if (mult > prevMult) {
      this.pushCallout(`COMBO x${mult}!`, 'gold');
      this.pushJudgeReaction('combo_up', mult);
    } else if (reason === 'clean') {
      this.pushJudgeReaction('clean', mult);
    }
    return pts;
  }

  private finishToCeremony(finishedCourse: boolean): void {
    this.phase = 'ceremony';
    this.stats.finishedCourse = finishedCourse;
    this.stats.distanceM = Math.round(this.distanceM);
    this.stats.elapsedSec = this.elapsedSec;
    this.stats.avgSpeedMps = this.elapsedSec > 0 ? this.distanceM / this.elapsedSec : this.speedMps;

    if (finishedCourse) {
      this.stats.completionBonus = 450;
      const parSec = 52;
      this.stats.timeBonus = Math.max(0, Math.round((parSec - this.elapsedSec) * 18));
      this.score += this.stats.completionBonus + this.stats.timeBonus;
    }
    this.stats.score = this.score;

    const evaluated = evaluateJudges(this.stats);
    this.judgeCards = evaluated.cards.map((c) => ({ ...c, revealed: false }));
    this.averageJudgeScore = evaluated.average;
    this.medalTier = evaluated.medalTier;
    this.revealedJudgeCount = 0;
    this.ceremonyTimer = 0.65;
    this.ceremonyFanfarePlayed = false;

    const saved = saveHopRunBest(this.stats, this.averageJudgeScore, this.mode);
    this.bestRecord = saved.next;
    this.isNewBest = saved.isNewBest;

    this.reward = buildRewardPayload(
      this.stats,
      this.averageJudgeScore,
      this.medalTier,
      this.mode,
      this.isNewBest,
    );

    if (!this.rewardSent && this.callbacks.onRewardEarned) {
      this.rewardSent = true;
      this.callbacks.onRewardEarned(this.reward);
    }

    // Clear foreground obstacles & show the live 3-Bunny Judges' Stand right in front of the player!
    this.clearActiveEntities();
    this.assets.finishArchGroup.visible = false;
    this.assets.judgesStandGroup.visible = true;
    this.assets.playerRig.root.position.set(0, 0, -4.6);
    this.assets.playerRig.root.rotation.y = Math.PI;
    this.assets.playerRig.root.scale.setScalar(1.06);
    this.assets.judgeActors.forEach((j, idx) => {
      j.currentLift = 0;
      j.targetLift = 0;
      this.assets.updateJudgePaddleScore(idx, this.judgeCards[idx]?.score ?? 0);
    });
    this.assets.spawnParticles('sparkle', 0, 3.2, -11.5, 0xffd84a, 20, 5.2, { baseScale: 1.15 });
    this.assets.spawnParticles('sparkle', -2.4, 3.0, -11.5, 0xff629c, 16, 4.8, { baseScale: 1.05 });
    this.pushJudgeReaction('finish');
    this.emitHud();
  }

  private handleObstacleHit(obs: HopRunObstacleDef, obstacleWorldX: number): void {
    obs.hit = true;
    if (obs.isMud) {
      this.mudTimer = 1.65;
      this.stats.mudHits += 1;
      this.shakeTimer = 0.2;
      this.shakeStrength = 0.14;
      this.assets.spawnParticles('mud', this.playerX, 0.2, 0, 0x57361e, 12, 4.2, { baseScale: 0.8 });
      if (!this.muted) bunnyAudio.playRunnerMudSplash();
      this.pushCallout('MUDDY!', 'amber', 'Slowed!');
      this.pushJudgeReaction('mud');
      return;
    }

    if (this.invulnTimer > 0) return;
    this.hearts = Math.max(0, this.hearts - 1);
    this.stats.stumbles += 1;
    this.combo = 0;
    this.stumbleTimer = 0.45;
    this.invulnTimer = 1.45;
    this.hitStopTimer = 0.085;
    this.shakeTimer = 0.34;
    this.shakeStrength = 0.32;
    this.assets.spawnParticles('dust', obstacleWorldX, 0.75, 0, 0xe8cfb0, 14, 4.2, { baseScale: 1.05 });
    if (!this.muted) bunnyAudio.playRunnerStumble();
    this.pushCallout('STUMBLE!', 'rose', this.hearts > 0 ? 'Combo reset' : 'Out of stamina!');
    this.pushJudgeReaction('stumble');

    if (this.hearts <= 0) {
      this.finishToCeremony(false);
    }
  }

  private syncEntityTransforms(dt: number): void {
    for (const o of this.obstacles) {
      const dz = -(o.def.dist - this.distanceM);
      let ox = laneToX(o.def.lane);
      if (o.def.moveAmp && o.def.moveSpeed) {
        ox += Math.sin(this.globalTime * o.def.moveSpeed + (o.def.movePhase ?? 0)) * o.def.moveAmp;
        const spinner = o.mesh.getObjectByName('spinner');
        if (spinner) {
          spinner.rotation.x -= this.speedMps * dt * 0.85;
        }
      }
      o.mesh.position.set(ox, 0, dz);
    }

    for (const c of this.collectibles) {
      const dz = -(c.def.dist - this.distanceM);
      const cx = laneToX(c.def.lane);
      c.mesh.visible = !c.def.collected;
      c.mesh.position.set(cx, c.def.yOffset + Math.sin(this.globalTime * 4.2 + c.def.id) * 0.14, dz);
      c.mesh.rotation.y = this.globalTime * 2.8 + c.def.id;
    }

    if (this.mode === 'championship' && this.phase !== 'ceremony') {
      const rem = this.targetDistanceM - this.distanceM;
      this.assets.finishArchGroup.visible = rem < 145 && rem > -12;
      this.assets.finishArchGroup.position.set(0, 0, -rem);
    }
  }

  private tick = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);

    const rawDt = (now - this.lastTs) / 1000;
    this.lastTs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.globalTime += dt;

    // Prune expired callouts / live judge bubbles
    const nowMs = Date.now();
    this.callouts = this.callouts.filter((c) => nowMs - c.createdAt < 1150);
    this.liveReactions = this.liveReactions.filter((r) => nowMs - r.createdAt < 2300);

    let stepD = 0;
    if (this.phase === 'ready' || this.phase === 'paused') {
      // Gentle living idle animation on the start line
      this.assets.playerRig.updateAnimation({
        time: this.globalTime,
        dt,
        speed: this.phase === 'ready' ? 2.5 : 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        squeakTimer: 0,
      });
      this.camera.position.set(
        Math.sin(this.globalTime * 0.4) * 0.55,
        4.35,
        8.2,
      );
      this.camera.lookAt(0, 1.85, -24);
    } else if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const nextNum = Math.max(1, Math.ceil(this.countdownTimer / 0.72));
      if (nextNum !== this.countdownNum) {
        this.countdownNum = nextNum;
        if (!this.muted) bunnyAudio.playHop(false);
        this.emitHud();
      }
      this.assets.playerRig.updateAnimation({
        time: this.globalTime,
        dt,
        speed: 6.5,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        squeakTimer: 0,
      });
      this.camera.position.lerp(new THREE.Vector3(0, 4.15, 7.35), 1 - Math.exp(-5 * dt));
      this.camera.lookAt(0, 1.75, -28);
      if (this.countdownTimer <= 0) {
        this.phase = 'running';
        if (!this.muted) bunnyAudio.playRunnerCleanJump(2);
        this.pushCallout('GO!', 'emerald');
        // Execute any jump buffered right on "GO!" immediately on frame 1!
        if (this.jumpBufferTimer > 0 && this.isGrounded) {
          this.executeJump();
        }
        this.emitHud();
      }
    } else if (this.phase === 'running') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
      } else {
        stepD = this.stepRunning(dt);
      }
    } else if (this.phase === 'ceremony') {
      this.stepCeremony(dt);
    }

    // Smoothly blend Sunny Fairground -> Blossom Orchard -> Starlight Finale (& cycle in Endless)
    const themeBlend = sampleHopRunThemeBlend(this.distanceM, this.mode);
    this.renderer.toneMappingExposure = this.assets.updateTheme(themeBlend, this.globalTime);

    // Update all instanced scenery (cheering crowd, flags, fences, bunting, trees, lanterns, clouds, balloons, speed lines)
    const excite = this.phase === 'ceremony' ? 1.8 : this.combo >= 8 ? 1.45 : 1.0;
    const speedGlow = this.phase === 'running' ? Math.max(0, Math.min(1, (this.combo - 5) / 10)) : 0;
    this.assets.updateScenery(stepD, this.globalTime, excite, speedGlow, this.speedMps, dt);
    this.assets.updateParticles(dt, this.globalTime);

    this.renderer.render(this.assets.scene, this.camera);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.065) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  };

  private stepRunning(dt: number): number {
    this.elapsedSec += dt;
    if (this.combo >= 3) this.stats.comboUptimeSec += dt;
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.mudTimer > 0) this.mudTimer = Math.max(0, this.mudTimer - dt);
    if (this.laneSwitchTimer > 0) this.laneSwitchTimer = Math.max(0, this.laneSwitchTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // Smoothly escalating speed phases
    const progressRatio =
      this.mode === 'championship'
        ? Math.min(1, this.distanceM / this.targetDistanceM)
        : Math.min(1, this.distanceM / 1500);
    const baseTargetSpeed = 16.2 + progressRatio * 10.5;
    const mudMult = this.mudTimer > 0 ? 0.62 : 1.0;
    const stumbleMult = this.stumbleTimer > 0 ? 0.72 : 1.0;
    const desiredSpeed = baseTargetSpeed * mudMult * stumbleMult;
    this.speedMps += (desiredSpeed - this.speedMps) * (1 - Math.exp(-5 * dt));

    const prevDist = this.distanceM;
    const stepD = this.speedMps * dt;
    this.distanceM += stepD;
    if (this.mode === 'championship') {
      if (prevDist < 300 && this.distanceM >= 300) {
        this.bestRecord = saveHopRunProgress('championship', 2);
      } else if (prevDist < 600 && this.distanceM >= 600) {
        this.bestRecord = saveHopRunProgress('championship', 3);
      }
    }

    // Celebrate entering a new themed section (Championship 3 sections & Endless cycling)
    const nextThemeId = getHopRunThemeAtDistance(this.distanceM, this.mode);
    if (nextThemeId !== this.currentThemeId) {
      this.currentThemeId = nextThemeId;
      const pal = HOP_RUN_THEMES[nextThemeId];
      this.currentThemeLabel = pal.label;
      this.pushCallout(pal.calloutTitle, pal.calloutTone);
    }

    const baseTickPts = Math.round(stepD * 1.6);
    this.score += baseTickPts;
    this.stats.basePoints += baseTickPts;

    // Scroll road & meadow textures smoothly toward the camera
    this.assets.roadTex.offset.y += (stepD / 196) * this.assets.roadTex.repeat.y;
    this.assets.grassTex.offset.y += (stepD / 280) * this.assets.grassTex.repeat.y;

    // Crisp horizontal lane steering
    const targetX = laneToX(this.lane);
    this.playerX += (targetX - this.playerX) * (1 - Math.exp(-20.0 * dt));

    // Jump gravity + input buffering + landing squash & dust puffs
    if (!this.isGrounded) {
      this.playerVy -= 33.5 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.isGrounded = true;
        this.squashMode = 'land';
        this.squashTimer = 0.16;
        // Soft ring of small rounded landing dust puffs!
        this.assets.spawnParticles('dust', this.playerX, 0.09, 0, 0xf5e2c2, 10, 2.6, {
          flatRing: true,
          baseScale: 0.92,
        });
        if (!this.muted) bunnyAudio.playLand('grass', false);
        if (this.jumpBufferTimer > 0) {
          this.executeJump();
        }
      }
    }

    // Player squash-and-stretch + lean into lane switches
    let sx = 1.06;
    let sy = 1.06;
    let sz = 1.06;
    if (this.squashTimer > 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dt);
      const t = this.squashTimer / 0.16;
      if (this.squashMode === 'takeoff') {
        sy *= 1 + 0.18 * t;
        sx *= 1 - 0.1 * t;
        sz *= 1 - 0.1 * t;
      } else {
        sy *= 1 - 0.2 * t;
        sx *= 1 + 0.14 * t;
        sz *= 1 + 0.14 * t;
      }
    }
    const leanZ = Math.max(-0.24, Math.min(0.24, (this.playerX - targetX) * 0.12));
    this.assets.playerRig.root.position.set(this.playerX, this.playerY, 0);
    this.assets.playerRig.root.rotation.set(
      this.stumbleTimer > 0 ? Math.sin(this.globalTime * 28) * 0.14 : -0.06,
      Math.PI,
      leanZ,
    );
    this.assets.playerRig.root.scale.set(sx, sy, sz);
    this.assets.playerRig.contactShadow.position.y = -this.playerY + 0.03;
    this.assets.playerRig.contactShadow.scale.setScalar(Math.max(0.45, 1.05 - this.playerY * 0.22));
    this.assets.playerRig.updateAnimation({
      time: this.globalTime,
      dt,
      speed: this.speedMps * 0.72,
      isSprinting: this.combo >= 8,
      isGrounded: this.isGrounded,
      verticalVelocity: this.playerVy,
      squeakTimer: 0,
    });

    // Spawn ahead & check collisions, clean jumps, close calls, and collectibles
    this.ensureSpawnedAhead();
    this.syncEntityTransforms(dt);

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const entry = this.obstacles[i];
      const o = entry.def;
      const ox = entry.mesh.position.x;
      const relZ = o.dist - this.distanceM;
      const dx = Math.abs(this.playerX - ox);
      const hitZ = o.halfDepth + 0.42;

      // Track last-second dodge eligibility
      if (relZ > 0 && relZ < 6.0 && dx < o.halfWidth + 0.55) {
        o.nearMissEligible = true;
      }

      if (!o.hit && Math.abs(relZ) <= hitZ && dx < o.halfWidth + 0.34) {
        if (o.jumpable && this.playerY >= o.height - 0.14) {
          // Safely airborne above obstacle!
          if (!o.cleared) {
            o.cleared = true;
            const pts = this.bumpCombo(o.isMud ? 80 : 120, 'clean');
            this.stats.cleanJumpCount += 1;
            this.stats.cleanJumpPoints += pts;
            if (!this.muted) bunnyAudio.playRunnerCleanJump(this.combo);
            // Joyful golden sparkle burst for clean jumps!
            this.assets.spawnParticles('sparkle', this.playerX, this.playerY + 0.55, 0, 0xffd84a, 16, 4.4, {
              baseScale: 1.08,
            });
            this.pushCallout(o.isMud ? 'HOPPED MUD!' : 'CLEAN!', 'emerald', `+${pts}`);
          }
        } else {
          this.handleObstacleHit(o, ox);
          if (this.phase !== 'running') return stepD;
        }
      } else if (
        !o.hit &&
        !o.nearMissed &&
        !o.cleared &&
        o.nearMissEligible &&
        relZ < -hitZ &&
        relZ > -2.6 &&
        this.globalTime - this.lastLaneSwitchTime < 0.72
      ) {
        // Close Call / Last-Second Dodge bonus!
        o.nearMissed = true;
        const pts = this.bumpCombo(200, 'close_call');
        this.stats.closeCallCount += 1;
        this.stats.closeCallPoints += pts;
        if (!this.muted) bunnyAudio.playRunnerCloseCall();
        this.pushCallout('CLOSE CALL!', 'teal', `+${pts}`);
        this.pushJudgeReaction('close_call');
      } else if (
        !o.hit &&
        !o.cleared &&
        !o.nearMissed &&
        relZ < -hitZ &&
        prevDist < o.dist + hitZ &&
        this.globalTime - this.lastJumpTime < 0.7 &&
        o.jumpable
      ) {
        // Reward slightly early clear jumps too if still in air arc
        o.cleared = true;
      }

      if (relZ < -16) {
        this.assets.scene.remove(entry.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const entry = this.collectibles[i];
      const c = entry.def;
      const relZ = c.dist - this.distanceM;
      if (!c.collected && Math.abs(relZ) <= 1.25) {
        const cx = laneToX(c.lane);
        const dx = Math.abs(this.playerX - cx);
        const dy = Math.abs(this.playerY + 0.72 - c.yOffset);
        if (dx < 1.15 && dy < 1.35) {
          c.collected = true;
          entry.mesh.visible = false;
          const isRibbon = c.kind === 'ribbon';
          const pts = this.bumpCombo(isRibbon ? 150 : 60, 'collect');
          this.stats.collectiblesCount += 1;
          this.stats.collectiblePoints += pts;
          if (isRibbon) {
            this.stats.ribbonsCollected += 1;
            this.pushCallout('RIBBON!', 'gold', `+${pts}`);
            this.pushJudgeReaction('ribbon');
          } else {
            this.stats.goldenCarrotsCollected += 1;
          }
          this.assets.spawnParticles(
            'sparkle',
            cx,
            c.yOffset,
            0,
            isRibbon ? 0xff629c : 0xffd236,
            isRibbon ? 12 : 8,
            3.8,
            { baseScale: 0.92 },
          );
          if (!this.muted) bunnyAudio.playCloverCollect();
        }
      }
      if (relZ < -12) {
        this.assets.scene.remove(entry.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Dynamic behind-the-bunny POV camera with gentle sway + shake on bumps
    let sxOff = 0;
    let syOff = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const amp = (this.shakeTimer / 0.34) * this.shakeStrength;
      sxOff = (Math.random() - 0.5) * 2 * amp;
      syOff = (Math.random() - 0.5) * 2 * amp;
    }
    const camX = this.playerX * 0.62 + sxOff;
    const camY = 4.2 + Math.min(0.6, this.playerY * 0.25) + syOff;
    this.camera.position.lerp(new THREE.Vector3(camX, camY, 7.6), 1 - Math.exp(-9 * dt));
    this.camera.lookAt(this.playerX * 0.42, 1.55 + this.playerY * 0.18, -26);

    // Check Championship Finish Line!
    if (this.mode === 'championship' && this.distanceM >= this.targetDistanceM) {
      this.finishToCeremony(true);
    }
    return stepD;
  }

  private stepCeremony(dt: number): void {
    this.ceremonyTimer -= dt;
    if (this.ceremonyTimer <= 0 && this.revealedJudgeCount < this.judgeCards.length) {
      const idx = this.revealedJudgeCount;
      this.judgeCards[idx].revealed = true;
      this.assets.judgeActors[idx].targetLift = 1;
      if (!this.muted) bunnyAudio.playPaddleFlip(this.judgeCards[idx].score);
      this.revealedJudgeCount += 1;
      this.ceremonyTimer = this.revealedJudgeCount < 3 ? 0.95 : 0.7;
      this.emitHud();
    } else if (
      this.revealedJudgeCount >= 3 &&
      !this.ceremonyFanfarePlayed &&
      this.ceremonyTimer <= 0
    ) {
      this.ceremonyFanfarePlayed = true;
      if (!this.muted) bunnyAudio.playMedalFanfare(this.medalTier);
      this.assets.spawnParticles('sparkle', -3.0, 4.2, -13.0, 0xffd84a, 18, 4.8, { baseScale: 1.1 });
      this.assets.spawnParticles('sparkle', 3.0, 4.2, -13.0, 0xff629c, 18, 4.8, { baseScale: 1.1 });
      this.emitHud();
    }

    // Animate 3D judges cheering & smoothly raising their physical scorecard paddles!
    this.assets.judgeActors.forEach((j, idx) => {
      j.currentLift += (j.targetLift - j.currentLift) * (1 - Math.exp(-8 * dt));
      j.paddlePivot.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.48, 0, j.currentLift);
      j.rig.updateAnimation({
        time: this.globalTime + idx * 0.7,
        dt,
        speed: j.targetLift > 0 ? 4.2 : 1.0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        squeakTimer: 0,
      });
    });

    this.assets.playerRig.updateAnimation({
      time: this.globalTime,
      dt,
      speed: 2.2,
      isSprinting: false,
      isGrounded: true,
      verticalVelocity: 0,
      squeakTimer: 0,
    });

    // Sweep camera gracefully to face the Judges' Stand & player's bunny,
    // pulling back on narrow/portrait screens so all 3 judges & their score cards stay fully visible!
    const halfTanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const halfTanH = Math.max(0.2, halfTanV * this.camera.aspect);
    const isPortrait = this.camera.aspect < 0.85;
    const requiredHalfWidth = isPortrait ? 5.65 : 5.25;
    const targetDist = Math.max(12.3, Math.min(28, requiredHalfWidth / halfTanH));
    const targetZ = -14.5 + targetDist;
    const sweepAmp = isPortrait ? 0.22 : 1.15;
    const sweepX = Math.sin(this.globalTime * 0.45) * sweepAmp;
    const targetY = isPortrait ? 3.85 : 3.65;
    // In portrait, aim slightly lower so the stand sits in the open upper-middle band above the bottom score panel
    const lookY = isPortrait ? 0.15 : 2.75;
    this.camera.position.lerp(new THREE.Vector3(sweepX, targetY, targetZ), 1 - Math.exp(-3.4 * dt));
    this.camera.lookAt(0, lookY, -14.5);
  }

  private emitHud(): void {
    const progress =
      this.mode === 'championship' && this.targetDistanceM > 0
        ? Math.min(1, this.distanceM / this.targetDistanceM)
        : 0;
    this.callbacks.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      countdownNum: this.countdownNum,
      distanceM: Math.round(this.distanceM),
      targetDistanceM: this.targetDistanceM,
      progress,
      speedMps: this.speedMps,
      speedPct: Math.max(0, Math.min(1, (this.speedMps - 15) / 12)),
      score: this.score,
      combo: this.combo,
      multiplier: getMultiplierForCombo(this.combo),
      hearts: this.hearts,
      maxHearts: HOP_RUN_MAX_HEARTS,
      mudTimer: this.mudTimer,
      callouts: this.callouts,
      liveReactions: this.liveReactions,
      judgeCards: this.judgeCards,
      revealedJudgeCount: this.revealedJudgeCount,
      averageJudgeScore: this.averageJudgeScore,
      medalTier: this.medalTier,
      stats: { ...this.stats, distanceM: Math.round(this.distanceM), score: this.score },
      bestRecord: this.bestRecord,
      isNewBest: this.isNewBest,
      reward: this.reward,
      muted: this.muted,
      themeId: this.currentThemeId,
      themeLabel: this.currentThemeLabel,
    });
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.isPhone = this.detectPhoneViewport(w, h);
    this.applyPixelRatio();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private handleResize = (): void => {
    this.resize();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      if (!e.repeat) this.steer(-1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      if (!e.repeat) this.steer(1);
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      if (e.repeat) return;
      if (this.phase === 'ready') {
        this.startRun(this.mode);
      } else {
        this.requestJump();
      }
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (this.phase === 'running' && !this.isGrounded) {
        e.preventDefault();
        this.playerVy = Math.min(this.playerVy, -19.5);
      }
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'running' || this.phase === 'paused') {
        e.preventDefault();
        this.togglePause();
      }
    }
  };

  private beginGesture(id: number, clientX: number, clientY: number): void {
    this.activeGestures.set(id, {
      startX: clientX,
      startY: clientY,
      startTime: performance.now(),
      handled: false,
    });
  }

  private moveGesture(id: number, clientX: number, clientY: number): void {
    const g = this.activeGestures.get(id);
    if (!g || g.handled) return;
    if (this.phase !== 'running' && !(this.phase === 'countdown' && this.countdownTimer <= 0.65)) {
      return;
    }

    const dx = clientX - g.startX;
    const dy = clientY - g.startY;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    const dist = Math.hypot(dx, dy);

    // Crisp angular-cone separation so upward jump flicks NEVER misfire as sideways lane switches
    // and sideways swipes NEVER misfire as jumps!
    if (dy <= -20 && ady >= adx * 1.15) {
      g.handled = true;
      this.requestJump();
      return;
    }
    if (adx >= 24 && adx >= ady * 1.35) {
      g.handled = true;
      this.steer(dx > 0 ? 1 : -1);
      return;
    }
    // Downward flick while airborne triggers a snappy fast-fall without misfiring a lane switch
    if (dy >= 28 && ady >= adx * 1.35) {
      g.handled = true;
      if (this.phase === 'running' && !this.isGrounded) {
        this.playerVy = Math.min(this.playerVy, -19.5);
      }
      return;
    }

    // Only resolve the diagonal dead-band once the gesture has travelled far enough to be unambiguous
    if (dist >= 42) {
      g.handled = true;
      if (dy < -16 && ady >= adx * 0.92) {
        this.requestJump();
      } else if (adx >= 26 && adx > ady * 1.05) {
        this.steer(dx > 0 ? 1 : -1);
      } else if (dy > 26 && this.phase === 'running' && !this.isGrounded) {
        this.playerVy = Math.min(this.playerVy, -19.5);
      }
    }
  }

  private endGesture(id: number, clientX: number, clientY: number): void {
    const g = this.activeGestures.get(id);
    this.activeGestures.delete(id);
    if (!g || g.handled) return;
    if (this.phase !== 'running' && !(this.phase === 'countdown' && this.countdownTimer <= 0.65)) {
      return;
    }

    const dx = clientX - g.startX;
    const dy = clientY - g.startY;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    const dist = Math.hypot(dx, dy);
    const elapsedMs = performance.now() - g.startTime;

    // Catch very fast short flicks on release
    if (dy <= -14 && ady >= adx * 1.15) {
      this.requestJump();
    } else if (adx >= 20 && adx >= ady * 1.35) {
      this.steer(dx > 0 ? 1 : -1);
    } else if (dist < 18 && elapsedMs < 280) {
      // A clean tap anywhere on the play canvas ALWAYS jumps (never randomly steers left/right!)
      this.requestJump();
    }
  }

  private handleTouchStart = (e: TouchEvent): void => {
    if (e.target !== this.renderer.domElement) return;
    // Always preventDefault on canvas touchstart to block iOS Safari edge swipe-back & scrolling
    e.preventDefault();
    this.lastTouchTimestamp = performance.now();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      this.beginGesture(t.identifier, t.clientX, t.clientY);
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.activeGestures.size === 0) return;
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      this.moveGesture(t.identifier, t.clientX, t.clientY);
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (this.activeGestures.size === 0) return;
    e.preventDefault();
    this.lastTouchTimestamp = performance.now();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      this.endGesture(t.identifier, t.clientX, t.clientY);
    }
  };

  private handleTouchCancel = (e: TouchEvent): void => {
    // NEVER trigger phantom steer/jump when OS cancels a touch
    for (let i = 0; i < e.changedTouches.length; i++) {
      this.activeGestures.delete(e.changedTouches[i].identifier);
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (performance.now() - this.lastTouchTimestamp < 500) return;
    if (e.target !== this.renderer.domElement) return;
    this.beginGesture(e.pointerId, e.clientX, e.clientY);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.moveGesture(e.pointerId, e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.endGesture(e.pointerId, e.clientX, e.clientY);
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.activeGestures.delete(e.pointerId);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    const dom = this.renderer.domElement;
    dom.removeEventListener('touchstart', this.handleTouchStart);
    dom.removeEventListener('touchmove', this.handleTouchMove);
    dom.removeEventListener('touchend', this.handleTouchEnd);
    dom.removeEventListener('touchcancel', this.handleTouchCancel);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerCancel);
    this.activeGestures.clear();
    this.clearActiveEntities();
    this.envRT?.dispose();
    this.assets.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
