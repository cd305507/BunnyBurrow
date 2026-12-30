import * as THREE from 'three';
import { bunnyAudio } from '../audio';
import { BrigadeUpgrades, BunnyAppearance } from '../types';
import { disposeTree } from './art';
import { getRoadLevel } from './levels';
import { MapPoints, MapScene } from './mapScene';
import { RoadScene } from './roadScene';
import { ROAD_HALF, ROAD_LENGTH, buildRoadScenery } from './roadScenery';
import { RoadSimulation, STEP } from './simulation';
import { LEVEL_COUNT, getExtraStartingBunnies, getHelp } from './types';
import { WORLDS, getWorldIndex } from './worlds';

export type BrigadeScreen = 'map' | 'road';

export interface BrigadeHud {
  screen: BrigadeScreen;
  level: number;
  left: number;
  total: number;
  paused: boolean;
  /** Set once the win or lose moment has played out. */
  result: 'win' | 'lose' | null;
}

export interface BrigadeEngineOptions {
  container: HTMLElement;
  appearance: BunnyAppearance;
  rescuedBabies: string[];
  upgrades: BrigadeUpgrades;
  sunflowerBonus: boolean;
  onHud: (hud: BrigadeHud) => void;
  onMapPoints: (points: MapPoints) => void;
}

/** How each screen shape frames the road. Heights are fractions from the bottom (-1) to the top (1). */
interface Framing {
  fov: number;
  roadShare: number;
  squadY: number;
  topY: number;
}

function getFraming(width: number, height: number): Framing {
  const aspect = width / height;
  if (aspect < 0.85) return { fov: 48, roadShare: 0.86, squadY: -0.24, topY: 0.93 };
  if (height <= 520) return { fov: 30, roadShare: 0.46, squadY: -0.4, topY: 0.95 };
  return { fov: 32, roadShare: aspect < 1.2 ? 0.66 : 0.46, squadY: -0.36, topY: 0.95 };
}

/**
 * Places the camera so the squad line and the top of the road land at chosen heights on screen.
 * The camera never moves during play, which is what lets the scenery be a still picture.
 */
function placeRoadCamera(camera: THREE.PerspectiveCamera, width: number, height: number): void {
  const f = getFraming(width, height);
  const aspect = width / height;
  const half = Math.tan(THREE.MathUtils.degToRad(f.fov / 2));
  const depth = (ROAD_HALF * 2) / f.roadShare / (2 * half * aspect);
  const angleTop = Math.atan(f.topY * half);
  const angleSquad = Math.atan(f.squadY * half);
  const reach = depth / Math.cos(angleSquad);
  // Find the tilt that makes the road exactly ROAD_LENGTH long between those two heights
  let low = Math.max(0.01, angleTop);
  let high = Math.PI / 2;
  for (let i = 0; i < 40; i++) {
    const tilt = (low + high) / 2;
    const y = reach * Math.sin(tilt - angleSquad);
    const length = y / Math.tan(tilt - angleTop) - y / Math.tan(tilt - angleSquad);
    if (length > ROAD_LENGTH) low = tilt;
    else high = tilt;
  }
  const down = high - angleSquad;
  camera.fov = f.fov;
  camera.aspect = aspect;
  camera.position.set(0, reach * Math.sin(down), reach * Math.cos(down));
  camera.rotation.set(-high, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function isSoftwareRenderer(renderer: THREE.WebGLRenderer): boolean {
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(name);
}

export class BrigadeEngine {
  private readonly container: HTMLElement;
  private readonly picture: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly roadCamera = new THREE.PerspectiveCamera(48, 1, 1, 260);
  private readonly road: RoadScene;
  private readonly map: MapScene;
  private readonly softwareGl: boolean;
  private readonly options: BrigadeEngineOptions;
  private roadPicture: HTMLCanvasElement | null = null;
  /** World the road picture was painted for. */
  private roadWorld = -1;
  private mapWorld = 0;
  private mapPicture: HTMLCanvasElement | null = null;

  private screen: BrigadeScreen = 'map';
  private sim: RoadSimulation;
  private level = 1;
  private paused = false;
  private result: 'win' | 'lose' | null = null;
  private endTimer = 0;
  private freeze = 0;
  private spare = 0;
  private time = 0;
  private lastFrame = 0;
  private frame = 0;
  private disposed = false;
  private hudKey = '';
  private lastHitSound = 0;
  private width = 1;
  private height = 1;
  private resizeTimer = 0;

  private readonly keys = new Set<string>();
  private touch: { id: number; x: number; u: number } | null = null;
  private readonly observer: ResizeObserver;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(options: BrigadeEngineOptions) {
    this.options = options;
    this.container = options.container;
    this.picture = document.createElement('canvas');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.softwareGl = isSoftwareRenderer(this.renderer);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(0x000000, 0);
    for (const canvas of [this.picture, this.renderer.domElement]) {
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
      this.container.appendChild(canvas);
    }
    this.road = new RoadScene(options.appearance, options.rescuedBabies, this.softwareGl);
    this.map = new MapScene();
    this.map.setProgress(options.upgrades.roadCleared ?? 0);
    this.mapWorld = getWorldIndex((options.upgrades.roadCleared ?? 0) + 1);
    this.map.setWorld(this.mapWorld);
    this.sim = new RoadSimulation(getRoadLevel(1));

    this.measure();
    this.showPicture();
    this.observer = new ResizeObserver(this.handleResize);
    this.observer.observe(this.container);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handleDown);
    window.addEventListener('pointermove', this.handleMove);
    window.addEventListener('pointerup', this.handleUp);
    window.addEventListener('pointercancel', this.handleUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleAway);
    document.addEventListener('visibilitychange', this.handleAway);
    // Big numbers are painted with this font, so make sure it is ready
    void document.fonts?.load('400 48px "Lilita One"');
    this.sendHud();
    this.frame = requestAnimationFrame(this.tick);
  }

  // --- Used by the overlay ---

  public setProgress(upgrades: BrigadeUpgrades): void {
    this.map.setProgress(upgrades.roadCleared ?? 0);
    this.mapPicture = null;
    if (this.screen === 'map') this.showPicture();
  }

  /** Turns the map to another world. */
  public showWorld(index: number): void {
    this.mapWorld = Math.max(0, Math.min(WORLDS.length - 1, index));
    this.map.setWorld(this.mapWorld);
    this.options.onMapPoints(this.map.getPoints());
    this.mapPicture = null;
    if (this.screen === 'map') this.showPicture();
  }

  public startLevel(level: number, upgrades: BrigadeUpgrades, sunflowerBonus: boolean, helpSteps = 0): void {
    const help = getHelp(helpSteps);
    this.level = Math.max(1, Math.min(LEVEL_COUNT, level));
    this.sim = new RoadSimulation(getRoadLevel(this.level), {
      volley: upgrades.volley,
      power: upgrades.power,
      extraBunnies: getExtraStartingBunnies(upgrades.recruits, sunflowerBonus) + help.extraBunnies,
      softer: help.softer,
    });
    this.road.setPlace(WORLDS[getWorldIndex(this.level)].place);
    this.road.reset();
    this.paused = false;
    this.result = null;
    this.endTimer = 0;
    this.freeze = 0;
    this.spare = 0;
    this.touch = null;
    this.screen = 'road';
    bunnyAudio.unlock();
    bunnyAudio.playBrigadeStart();
    this.showPicture();
    this.sendHud();
  }

  public showMap(): void {
    this.screen = 'map';
    this.paused = false;
    this.result = null;
    this.showPicture();
    this.sendHud();
  }

  public setPaused(paused: boolean): void {
    if (this.screen !== 'road' || this.sim.outcome) return;
    this.paused = paused;
    this.touch = null;
    this.keys.clear();
    this.sendHud();
  }

  // --- Pictures ---

  private measure(): void {
    this.width = Math.max(200, this.container.clientWidth);
    this.height = Math.max(200, this.container.clientHeight);
    placeRoadCamera(this.roadCamera, this.width, this.height);
    this.map.resize(this.width, this.height);
    this.options.onMapPoints(this.map.getPoints());
    this.setLiveSize();
  }

  private setLiveSize(): void {
    const phone = Math.min(this.width, this.height) < 600;
    this.renderer.setPixelRatio(this.softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, phone ? 2 : 1.75));
    this.renderer.setSize(this.width, this.height, false);
  }

  /** Renders a detailed scene once and keeps the result as an ordinary picture. */
  private paint(scene: THREE.Scene, camera: THREE.Camera): HTMLCanvasElement {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.render(scene, camera);
    const copy = document.createElement('canvas');
    copy.width = this.renderer.domElement.width;
    copy.height = this.renderer.domElement.height;
    copy.getContext('2d')!.drawImage(this.renderer.domElement, 0, 0);
    disposeTree(scene);
    this.setLiveSize();
    return copy;
  }

  private showPicture(): void {
    let source: HTMLCanvasElement;
    if (this.screen === 'road') {
      const world = getWorldIndex(this.level);
      if (world !== this.roadWorld) this.roadPicture = null;
      this.roadWorld = world;
      source = this.roadPicture ??= this.paint(buildRoadScenery(this.roadCamera, WORLDS[world]), this.roadCamera);
    } else {
      source = this.mapPicture ??= this.paint(this.map.buildBackground(this.softwareGl), this.map.camera);
    }
    this.picture.width = source.width;
    this.picture.height = source.height;
    this.picture.getContext('2d')!.drawImage(source, 0, 0);
    this.lastFrame = 0;
    this.draw(0);
  }

  private handleResize = (): void => {
    if (this.container.clientWidth === this.width && this.container.clientHeight === this.height) return;
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      if (this.disposed) return;
      this.roadPicture = this.mapPicture = null;
      this.measure();
      this.showPicture();
    }, 80);
  };

  // --- Steering ---

  /** Screen pixels for one unit of u at the squad line. */
  private pixelsPerU(): number {
    return (this.width * getFraming(this.width, this.height).roadShare) / 2;
  }

  private handleDown = (e: PointerEvent): void => {
    if (this.screen !== 'road' || this.paused) return;
    this.touch = { id: e.pointerId, x: e.clientX, u: this.sim.targetU };
  };

  private handleMove = (e: PointerEvent): void => {
    if (this.screen !== 'road' || this.paused) return;
    if (e.pointerType === 'mouse' && !this.touch) {
      const rect = this.container.getBoundingClientRect();
      this.sim.setTarget((e.clientX - rect.left - rect.width / 2) / this.pixelsPerU());
      return;
    }
    if (!this.touch || e.pointerId !== this.touch.id) return;
    this.sim.setTarget(this.touch.u + ((e.clientX - this.touch.x) / this.pixelsPerU()) * 1.25);
    // Re-anchor at the road's edge, so turning back responds at once
    this.touch.x = e.clientX;
    this.touch.u = this.sim.targetU;
  };

  private handleUp = (e: PointerEvent): void => {
    if (this.touch?.id === e.pointerId) this.touch = null;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.screen !== 'road') return;
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
      this.keys.add(e.code);
      e.preventDefault();
    } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      e.preventDefault();
      this.setPaused(!this.paused);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleAway = (): void => {
    this.keys.clear();
    if (document.hidden) this.setPaused(true);
  };

  // --- Frame ---

  private tick = (now: number): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
    const dt = this.lastFrame ? Math.min(0.1, (now - this.lastFrame) / 1000) : STEP;
    this.lastFrame = now;
    if (this.screen === 'road') {
      if (this.paused) return;
      this.play(dt);
    }
    this.draw(dt);
  };

  private play(dt: number): void {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    if (left !== right) this.sim.setTarget(this.sim.targetU + (right ? 2.4 : -2.4) * dt);

    if (this.sim.outcome) {
      this.endTimer += dt;
      if (!this.result && this.endTimer > (this.sim.outcome === 'win' ? 1.5 : 0.9)) {
        this.result = this.sim.outcome;
        this.sendHud();
      }
      return;
    }
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.spare += dt;
    while (this.spare >= STEP && !this.sim.outcome && this.freeze <= 0) {
      this.spare -= STEP;
      this.sim.step();
      this.listen();
    }
    if (this.sim.outcome === 'win') {
      bunnyAudio.playBrigadeVictory();
      if (!this.calm) this.road.celebrate();
    } else if (this.sim.outcome === 'lose') {
      bunnyAudio.playBrigadeHit();
    }
    this.sendHud();
  }

  private listen(): void {
    const { events } = this.sim;
    if (!events.length) return;
    for (const e of events) {
      if (e.type === 'burst') {
        bunnyAudio.playBarrelBurst();
        if (!this.calm) this.freeze = 0.05;
      } else if (e.type === 'gain' && e.count > 0) bunnyAudio.playPickup('clover');
      else if (e.type === 'loss') bunnyAudio.playBrigadeHit();
      else if (e.type === 'flip') bunnyAudio.playUnlock();
      else if (e.type === 'poof' && this.time - this.lastHitSound > 0.09) {
        this.lastHitSound = this.time;
        bunnyAudio.playCritterPoof();
      }
    }
    this.road.react(this.sim);
    events.length = 0;
  }

  private draw(dt: number): void {
    // Half a second of slow motion after the last critter
    const slow = this.sim.outcome === 'win' && this.endTimer < 0.5 && !this.calm ? 0.3 : 1;
    const step = this.freeze > 0 ? 0 : dt * slow;
    this.time += step;
    if (this.screen === 'road') {
      this.road.update(this.sim, step, this.time, this.roadCamera);
      this.renderer.render(this.road.scene, this.roadCamera);
    } else {
      this.map.update(this.time);
      this.renderer.render(this.map.scene, this.map.camera);
    }
  }

  private sendHud(): void {
    const hud: BrigadeHud = {
      screen: this.screen,
      level: this.level,
      left: this.sim.left,
      total: this.sim.level.total,
      paused: this.paused,
      result: this.result,
    };
    const key = JSON.stringify(hud);
    if (key === this.hudKey) return;
    this.hudKey = key;
    this.options.onHud(hud);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.resizeTimer);
    this.observer.disconnect();
    window.removeEventListener('pointermove', this.handleMove);
    window.removeEventListener('pointerup', this.handleUp);
    window.removeEventListener('pointercancel', this.handleUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleAway);
    document.removeEventListener('visibilitychange', this.handleAway);
    this.road.dispose();
    this.map.dispose();
    this.renderer.dispose();
    this.picture.remove();
    this.renderer.domElement.remove();
  }
}
