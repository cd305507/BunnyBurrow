import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BrigadeUpgrades, BunnyAppearance } from '../types';
import {
  BRIDGE_HALF_WIDTH,
  BrigadeSceneAssets,
  buildBrigadeScene,
  simToWorldX,
  simToWorldZ,
} from './sceneBuilder';
import { BrigadeSimulation } from './simulation';
import {
  BossKind,
  BrigadeHudSnapshot,
  PLAYER_Z,
  ProjectedFloatCallout,
  STAGE_CHAPTERS,
  getBossMeta,
  getStageDifficultyLabel,
} from './types';

export interface BrigadeEngineOptions {
  container: HTMLElement;
  rescuedBabies: string[];
  playerAppearance: BunnyAppearance;
  upgrades: BrigadeUpgrades;
  sunflowerBonus: boolean;
  muted: boolean;
  onFinishRun: (scoreEarned: number, xpEarned: number, bonusCarrots: number) => void;
  onHudUpdate: (snapshot: BrigadeHudSnapshot) => void;
  onRequestExit: () => void;
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const info = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(info);
    }
  } catch {
    // Ignore WebGL probe issues
  }
  return false;
}

const _projVec = new THREE.Vector3();
const _edgeVec = new THREE.Vector3();

export class BrigadeEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private assets: BrigadeSceneAssets;
  private sim: BrigadeSimulation;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private isPhone: boolean;

  private onHudUpdate: (snapshot: BrigadeHudSnapshot) => void;
  private onRequestExit: () => void;
  private muted: boolean;

  private disposed = false;
  private contextLost = false;
  private rafId = 0;
  private timeoutId = 0;
  private lastTs = 0;
  private timeSec = 0;
  private hudEmitAccum = 0;

  // Input state: keyboard + mouse hover/drag + touch drag
  private keys = new Set<string>();
  private touchActive = false;
  private activeTouchId: number | null = null;
  private touchAnchorClientX = 0;
  private touchAnchorU = 0;
  private mouseSteerActive = false;
  private lastMouseClientX: number | null = null;
  private edgeNdcX = 0.68;

  private resizeObserver: ResizeObserver | null = null;

  constructor(options: BrigadeEngineOptions) {
    this.container = options.container;
    this.onHudUpdate = options.onHudUpdate;
    this.onRequestExit = options.onRequestExit;
    this.muted = options.muted;

    const w = Math.max(300, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.isPhone = Math.min(w, h) < 600;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.isSoftwareGl = detectSoftwareWebGL(this.renderer);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;

    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isPhone ? 1.5 : 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(54, w / h, 0.25, 165);

    this.assets = buildBrigadeScene(
      options.playerAppearance,
      this.renderer.capabilities.getMaxAnisotropy(),
      this.isSoftwareGl,
      this.isPhone,
    );

    // Subtle procedural studio environment calibrated so PBR highlights shine without washing out colors
    if (!this.isSoftwareGl) {
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        const room = new RoomEnvironment();
        this.envRT = pmrem.fromScene(room, 0.04);
        this.assets.scene.environment = this.envRT.texture;
        this.assets.scene.environmentIntensity = 0.2;
        room.dispose();
        pmrem.dispose();
      } catch {
        this.envRT = null;
      }
    }

    this.sim = new BrigadeSimulation({
      rescuedBabies: options.rescuedBabies,
      playerAppearance: options.playerAppearance,
      upgrades: options.upgrades,
      sunflowerBonus: options.sunflowerBonus,
      onFinishRun: options.onFinishRun,
      onStateChange: () => {
        this.emitHudSnapshot();
      },
    });

    // Position camera & sync initial frame before compile
    this.updateCameraPose(w / h, h);
    this.syncVisuals(0.016);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.assets.scene, this.camera);
    }

    this.bindEvents();
    this.emitHudSnapshot();
    this.lastTs = performance.now();
    this.scheduleNextFrame();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointermove', this.handleWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', this.handleWindowPointerUp);
    window.addEventListener('pointercancel', this.handleWindowPointerUp);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(300, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.isPhone = Math.min(w, h) < 600;
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isPhone ? 1.5 : 2));
    }
    this.camera.aspect = w / h;
    this.updateCameraPose(w / h, h);
    this.renderer.setSize(w, h, false);
  };

  private mapClientXToU(clientX: number, isTouch: boolean): number {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 1) return 0;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    // Slightly gentler span on touch so players don't have to scrape screen bezels
    const span = isTouch ? Math.min(this.edgeNdcX, 0.74) : Math.max(0.42, this.edgeNdcX);
    return Math.max(-0.74, Math.min(0.74, (ndcX / span) * 0.74));
  }

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    if (this.sim.phase !== 'playing') return;
    if (e.pointerType === 'touch') {
      this.touchActive = true;
      this.activeTouchId = e.pointerId;
      this.mouseSteerActive = false;
      // Anchor relative to the squad's current lane so touching the other side never jumps!
      this.touchAnchorClientX = e.clientX;
      this.touchAnchorU = this.sim.herdU;
      this.sim.setTargetU(this.sim.herdU);
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointers
      }
    } else {
      // Mouse / pen click-drag glides smoothly toward cursor
      this.mouseSteerActive = true;
      this.lastMouseClientX = e.clientX;
      this.sim.setTargetU(this.mapClientXToU(e.clientX, false));
    }
  };

  private handleWindowPointerMove = (e: PointerEvent): void => {
    if (this.sim.phase !== 'playing') return;
    if (e.pointerType === 'touch') {
      if (!this.touchActive) return;
      if (this.activeTouchId !== null && e.pointerId !== this.activeTouchId) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width <= 1) return;
      // Relative horizontal swipe calibrated to the visible bridge width
      const halfBridgePx = Math.max(90, rect.width * Math.min(this.edgeNdcX, 0.72) * 0.48);
      const deltaU = ((e.clientX - this.touchAnchorClientX) / halfBridgePx) * 0.74;
      const rawTarget = this.touchAnchorU + deltaU;
      const clampedTarget = Math.max(-0.74, Math.min(0.74, rawTarget));
      if (clampedTarget !== rawTarget) {
        // Re-anchor cleanly at the bridge rail so dragging back responds right away
        this.touchAnchorClientX = e.clientX;
        this.touchAnchorU = clampedTarget;
      }
      this.sim.setTargetU(clampedTarget);
      return;
    }

    // Mouse / pen hover & drag steering (only takes over when pointer actually moves)
    if (this.lastMouseClientX !== null && Math.abs(e.clientX - this.lastMouseClientX) < 1.5) {
      return;
    }
    this.lastMouseClientX = e.clientX;
    this.mouseSteerActive = true;
    this.sim.setTargetU(this.mapClientXToU(e.clientX, false));
  };

  private handleWindowPointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      if (this.activeTouchId === null || e.pointerId === this.activeTouchId) {
        this.touchActive = false;
        this.activeTouchId = null;
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      this.keys.add(code);
      this.mouseSteerActive = false;
      if (this.sim.phase === 'playing') {
        e.preventDefault();
      }
      return;
    }

    if (code === 'KeyP') {
      if (this.sim.phase === 'playing') {
        e.preventDefault();
        this.sim.pauseRun();
      } else if (this.sim.phase === 'paused') {
        e.preventDefault();
        this.sim.resumeSavedRun();
      }
      return;
    }

    if (code === 'Escape') {
      e.preventDefault();
      if (this.sim.phase === 'playing') {
        this.sim.pauseRun();
      } else {
        this.sim.saveIfPlaying();
        this.onRequestExit();
      }
      return;
    }

    if (code === 'KeyF') {
      if (this.sim.phase === 'playing') {
        e.preventDefault();
        this.sim.triggerFever();
      }
      return;
    }

    if (code === 'Space' || code === 'Enter') {
      if (this.sim.phase === 'playing' && code === 'Space') {
        e.preventDefault();
        this.sim.triggerFever();
      } else if (this.sim.phase === 'ready') {
        e.preventDefault();
        if (this.sim.pausedSnapshot) {
          this.sim.resumeSavedRun();
        } else {
          this.sim.startRunAt(this.sim.savedLastStage > 1 ? this.sim.savedLastStage : 1);
        }
      } else if (this.sim.phase === 'paused') {
        e.preventDefault();
        this.sim.resumeSavedRun();
      } else if (this.sim.phase === 'ended') {
        e.preventDefault();
        this.sim.startRun();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  /**
   * Low chase camera behind the bunny squad looking far down the sunlit bridge.
   * Adapts FOV and camera pullback across Desktop, iPhone Portrait, and iPhone Landscape
   * so both stone parapets, the full bunny squad, and incoming gates/bosses read effortlessly.
   */
  private updateCameraPose(aspect: number, viewportHeight: number): void {
    const isPortrait = aspect < 0.85;
    const isShortLandscape = viewportHeight <= 500 && aspect >= 1.25;

    let fov: number;
    let camY: number;
    let camZ: number;
    let lookY: number;
    let lookZ: number;

    if (isPortrait) {
      // Narrow upright phone: elevated clear view over the squad looking far down the bridge
      const t = THREE.MathUtils.clamp((0.85 - aspect) / 0.42, 0, 1);
      fov = THREE.MathUtils.lerp(58, 66, t);
      camY = THREE.MathUtils.lerp(5.85, 7.05, t);
      camZ = THREE.MathUtils.lerp(11.4, 14.2, t);
      lookY = 1.35;
      lookZ = -25;
    } else if (isShortLandscape) {
      // Wide short iPhone landscape: elevated chase angle so you see cleanly past bunny ears
      fov = 49;
      camY = 4.65;
      camZ = 10.0;
      lookY = 1.55;
      lookZ = -28;
    } else {
      // Desktop & Tablet: elevated storybook chase angle seeing far past the squad
      fov = aspect > 1.75 ? 50 : 54;
      camY = 5.25;
      camZ = 10.6;
      lookY = 1.55;
      lookZ = -28;
    }

    // Dynamic Fever Surge FOV kick for thrilling overdrive speed feel!
    const targetFov = fov + (this.sim.feverTimer > 0 ? 4.5 : 0);
    const nextFov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 0.14);
    if (Math.abs(this.camera.fov - nextFov) > 0.03) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    } else {
      this.camera.updateProjectionMatrix();
    }

    const herdWorldX = simToWorldX(this.sim.herdU);
    const shakeAmt = this.sim.shake;
    const shakeX = shakeAmt > 0 ? Math.sin(this.timeSec * 52) * shakeAmt * 0.45 : 0;
    const shakeY = shakeAmt > 0 ? Math.cos(this.timeSec * 44) * shakeAmt * 0.3 : 0;

    // Subtle lateral follow + gentle banking roll when weaving across lanes
    const camX = herdWorldX * 0.24 + shakeX;
    this.camera.position.set(camX, camY + shakeY, camZ);
    this.camera.lookAt(herdWorldX * 0.12, lookY, lookZ);
    const bankRoll = THREE.MathUtils.clamp(-this.sim.herdVelU * 0.018, -0.042, 0.042);
    this.camera.rotateZ(bankRoll);
    this.camera.updateMatrixWorld();

    // Measure projected NDC X of the bridge playable right edge at the leader line
    const leaderZ = simToWorldZ(PLAYER_Z - 0.025);
    _edgeVec.set(BRIDGE_HALF_WIDTH * 0.74, 0.5, leaderZ).project(this.camera);
    this.edgeNdcX = THREE.MathUtils.clamp(Math.abs(_edgeVec.x), 0.35, 0.94);
  }

  private syncVisuals(dt: number): void {
    this.assets.syncFromSimulation({
      dt,
      timeSec: this.timeSec,
      scroll: this.sim.scroll,
      stage: this.sim.stage,
      phase: this.sim.phase,
      herdU: this.sim.herdU,
      herdVelU: this.sim.herdVelU,
      shieldCharges: this.sim.shieldCharges,
      feverActive: this.sim.feverTimer > 0,
      members: this.sim.members,
      gates: this.sim.gates,
      pickups: this.sim.pickups,
      enemies: this.sim.enemies,
      bossDefeatAnim: this.sim.bossDefeatAnim,
      bossWarningZone: this.sim.bossWarningZone,
      bossHazards: this.sim.bossHazards,
      shots: this.sim.shots,
      pendingBursts: this.sim.pendingBursts,
    });
  }

  private buildProjectedFloats(): ProjectedFloatCallout[] {
    const out: ProjectedFloatCallout[] = [];
    for (let i = 0; i < this.sim.floats.length; i++) {
      const fl = this.sim.floats[i];
      _projVec.set(simToWorldX(fl.u), fl.yOffset, simToWorldZ(fl.z));
      _projVec.project(this.camera);
      if (_projVec.z > 1 || _projVec.z < -1) continue;
      const sx = (_projVec.x + 1) * 0.5;
      const sy = (1 - _projVec.y) * 0.5;
      if (sx < -0.1 || sx > 1.1 || sy < -0.1 || sy > 1.1) continue;
      out.push({
        id: fl.id,
        screenX: sx,
        screenY: sy,
        text: fl.text,
        color: fl.color,
        alpha: Math.max(0, Math.min(1, 1 - fl.age / fl.maxAge)),
        scale: fl.scale,
      });
    }
    return out;
  }

  private emitHudSnapshot(): void {
    const boss = this.sim.getActiveBoss();
    const bossKind = boss ? (boss.kind as BossKind) : null;
    const bossMeta = bossKind ? getBossMeta(bossKind) : null;
    const chapter = STAGE_CHAPTERS[(this.sim.stage - 1) % STAGE_CHAPTERS.length];
    this.onHudUpdate({
      phase: this.sim.phase,
      stageNum: this.sim.stage,
      difficultyLabel: getStageDifficultyLabel(this.sim.stage),
      chapterName: chapter.name,
      squadCount: this.sim.squad,
      carrotsEarned: this.sim.carrots,
      xpEarned: this.sim.xp,
      stageProgress: Math.min(1, this.sim.stageDist / 100),
      bossActive: Boolean(boss),
      bossHpRatio: boss ? Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp))) : 0,
      bossName: bossMeta ? bossMeta.name : 'Boss',
      bossKind,
      bossWarningText: this.sim.bossWarningText,
      bossShelled: Boolean(boss?.bossShelled),
      fireBoostActive: this.sim.fireBoostTimer > 0,
      spreadActive: this.sim.spreadBoostTimer > 0,
      shieldCharges: this.sim.shieldCharges,
      combo: this.sim.combo,
      comboMult: this.sim.getComboMult(),
      feverCharge: Math.round(this.sim.feverCharge),
      feverActive: this.sim.feverTimer > 0,
      feverTimeRatio: Math.max(0, Math.min(1, this.sim.feverTimer / this.sim.feverDuration)),
      bannerText: this.sim.bannerText,
      endReason: this.sim.endReason,
      finalStats: { ...this.sim.finalStats },
      pausedSnapshot: this.sim.pausedSnapshot,
      savedLastStage: this.sim.savedLastStage,
      muted: this.muted,
      floatCallouts: this.buildProjectedFloats(),
    });
  }

  private afterDraw(fn: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        const deadline = performance.now() + 80;
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (
            status === gl.ALREADY_SIGNALED ||
            status === gl.CONDITION_SATISFIED ||
            performance.now() >= deadline
          ) {
            gl.deleteSync(sync);
            fn();
          } else {
            this.timeoutId = window.setTimeout(poll, 4);
          }
        };
        this.timeoutId = window.setTimeout(poll, 4);
        return;
      }
    }
    this.timeoutId = window.setTimeout(fn, 16);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick(performance.now());
      });
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number): void => {
    if (this.disposed) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    if (this.sim.phase !== 'paused') {
      this.timeSec += rawDt;
    }

    const leftHeld = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const rightHeld = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const turboKey = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    this.sim.step(rawDt, this.timeSec, {
      leftHeld,
      rightHeld,
      turboKey,
      pointerSteerActive: this.touchActive || this.mouseSteerActive,
    });

    const w = Math.max(300, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.updateCameraPose(w / h, h);
    this.syncVisuals(rawDt);

    if (!this.contextLost) {
      this.renderer.render(this.assets.scene, this.camera);
    }

    // Emit smooth HUD & projected floating callout updates (~20Hz during play, slower on idle)
    this.hudEmitAccum += rawDt;
    const emitInterval =
      this.sim.phase === 'playing'
        ? this.sim.floats.length > 0
          ? 0.045
          : 0.085
        : 0.25;
    if (this.hudEmitAccum >= emitInterval) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }

    this.scheduleNextFrame();
  };

  // --- Public Control API for BunnyBrigadeOverlay ---

  public startRun(): void {
    this.touchActive = false;
    this.mouseSteerActive = false;
    this.lastMouseClientX = null;
    this.sim.startRun();
  }

  public startRunAt(stage: number): void {
    this.touchActive = false;
    this.mouseSteerActive = false;
    this.lastMouseClientX = null;
    this.sim.startRunAt(stage);
  }

  public pauseRun(): void {
    this.touchActive = false;
    this.sim.pauseRun();
  }

  public resumeSavedRun(): void {
    this.touchActive = false;
    this.mouseSteerActive = false;
    this.lastMouseClientX = null;
    this.sim.resumeSavedRun();
  }

  public cashOutPausedRun(): void {
    this.touchActive = false;
    this.sim.cashOutPausedRun();
  }

  public returnToReady(): void {
    this.touchActive = false;
    this.sim.returnToReady();
  }

  public saveIfPlaying(): void {
    this.sim.saveIfPlaying();
  }

  public updateProps(
    upgrades: BrigadeUpgrades,
    rescuedBabies: string[],
    sunflowerBonus: boolean,
  ): void {
    this.sim.updateConfig(upgrades, rescuedBabies, sunflowerBonus);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.emitHudSnapshot();
  }

  public triggerFever(): boolean {
    return this.sim.triggerFever();
  }

  public getStartingSquad(): number {
    return this.sim.getStartingSquad();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.timeoutId);
    this.resizeObserver?.disconnect();

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointermove', this.handleWindowPointerMove);
    window.removeEventListener('pointerup', this.handleWindowPointerUp);
    window.removeEventListener('pointercancel', this.handleWindowPointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.envRT?.dispose();
    this.assets.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
