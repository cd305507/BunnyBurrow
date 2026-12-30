import * as THREE from 'three';
import { Batch, addActorLights } from './actors';
import {
  LeafPile,
  Part,
  Scatter,
  createBlobShadowTexture,
  createCarrotGeometry,
  createFlowerGeometry,
  createMushroomGeometry,
  createStarGeometry,
  createStoneGeometry,
  disposeTree,
  mergeParts,
  seededRandom,
} from './art';
import { createBrigadeBossManager } from './bossModels';
import { Grove } from './trees';
import { LEVELS_PER_WORLD, LIGHTS, WORLDS, World, pickLeafColor } from './worlds';

type Spot = readonly [x: number, y: number];

interface MapLayout {
  /** World units from the top to the bottom of the screen. */
  tall: number;
  stops: ReadonlyArray<Spot>;
  river: ReadonlyArray<Spot>;
}

/** Screen fractions, so each device gets its own hand-placed map. */
const PORTRAIT: MapLayout = {
  tall: 30,
  stops: [
    [0.24, 0.79],
    [0.6, 0.76],
    [0.82, 0.675],
    [0.5, 0.615],
    [0.19, 0.555],
    [0.42, 0.465],
    [0.77, 0.415],
    [0.52, 0.325],
    [0.2, 0.26],
    [0.55, 0.185],
  ],
  river: [
    [-0.1, 0.86],
    [0.12, 0.88],
    [0.3, 0.935],
    [0.55, 0.94],
    [0.78, 0.97],
    [1.1, 0.95],
  ],
};

const WIDE: MapLayout = {
  tall: 19,
  stops: [
    [0.09, 0.74],
    [0.21, 0.82],
    [0.33, 0.7],
    [0.26, 0.48],
    [0.15, 0.36],
    [0.33, 0.25],
    [0.47, 0.37],
    [0.56, 0.58],
    [0.69, 0.47],
    [0.81, 0.33],
  ],
  river: [
    [0.42, 1.1],
    [0.52, 0.93],
    [0.68, 0.8],
    [0.84, 0.74],
    [1.1, 0.62],
  ],
};

const PITCH = THREE.MathUtils.degToRad(52);

export interface MapPoints {
  stops: Array<{ x: number; y: number }>;
}

function smoothPath(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<Spot>, w: number, h: number): void {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x * w, y * h, 0)), false, 'centripetal');
  curve.getPoints(pts.length * 14).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

/** The level map: a still painted meadow, plus a golden carrot floating over the next level. */
export class MapScene {
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -80, 160);
  private layout: MapLayout = PORTRAIT;
  private aspect = 0.5;
  private readonly goldenCarrot: THREE.Mesh;
  private readonly glow: THREE.Mesh;
  private readonly stars: Batch;
  private cleared = 0;
  private world: World = WORLDS[0];

  constructor() {
    addActorLights(this.scene);
    this.goldenCarrot = new THREE.Mesh(
      createCarrotGeometry(true, 0xffc21f),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: 0x7a4a00, emissiveIntensity: 0.5 }),
    );
    this.glow = new THREE.Mesh(
      new THREE.RingGeometry(1.12, 1.42, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.8, toneMapped: false }),
    );
    this.stars = new Batch(createStarGeometry(), new THREE.MeshBasicMaterial({ color: 0xfff4b0, toneMapped: false }), 8);
    this.scene.add(this.goldenCarrot, this.glow, this.stars.mesh);
  }

  public setProgress(cleared: number): void {
    this.cleared = cleared;
  }

  /** Every other world runs the other way across a tall screen. */
  public setWorld(index: number): void {
    this.world = WORLDS[index];
    this.chooseLayout();
  }

  private chooseLayout(): void {
    const tall = this.aspect < 0.85;
    this.layout = tall ? PORTRAIT : WIDE;
    if (!tall || this.world.num % 2 === 1) return;
    const flip = ([x, y]: Spot): Spot => [1 - x, y];
    this.layout = { ...PORTRAIT, stops: PORTRAIT.stops.map(flip), river: PORTRAIT.river.map(flip) };
  }

  /** Level number of the first stop on this page, minus one. */
  private get before(): number {
    return (this.world.num - 1) * LEVELS_PER_WORLD;
  }

  /** 1 when the road leaves to the right, -1 when it is flipped. */
  private get side(): number {
    return this.aspect < 0.85 && this.world.num % 2 === 0 ? -1 : 1;
  }

  public resize(width: number, height: number): void {
    this.aspect = width / height;
    this.chooseLayout();
    const tall = this.aspect < 0.85 ? this.layout.tall * Math.max(1, 0.46 / this.aspect) : this.layout.tall;
    this.camera.top = tall / 2;
    this.camera.bottom = -tall / 2;
    this.camera.right = (tall / 2) * this.aspect;
    this.camera.left = -this.camera.right;
    this.camera.position.set(0, Math.sin(PITCH) * 40, Math.cos(PITCH) * 40);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  /** Where a screen fraction lands on the ground. */
  private ground(spot: Spot): THREE.Vector3 {
    const p = new THREE.Vector3(spot[0] * 2 - 1, 1 - spot[1] * 2, 0).unproject(this.camera);
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    return p.addScaledVector(dir, -p.y / dir.y);
  }

  public getPoints(): MapPoints {
    const lift = (spot: Spot) => ({ x: spot[0], y: spot[1] });
    return { stops: this.layout.stops.map(lift) };
  }

  /** Builds the still picture for the current screen and progress. */
  public buildBackground(softwareGl: boolean): THREE.Scene {
    const scene = new THREE.Scene();
    const random = seededRandom(77 + this.world.num * 13);
    const light = LIGHTS[this.world.time];
    scene.add(new THREE.HemisphereLight(light.hemiSky, light.hemiGround, light.hemi + 0.1));
    const sun = new THREE.DirectionalLight(light.sun, light.sunPower * 0.9);
    sun.position.set(-18, 32, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const reach = Math.max(this.camera.right, this.camera.top) * 1.7;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 100 });
    sun.shadow.bias = -0.001;
    sun.shadow.normalBias = 0.05;
    scene.add(sun);

    // Ground: painted in screen space, so shore, river and path land exactly where they should
    const pad = 0.12;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(this.aspect > 1 ? 1600 : 1000);
    canvas.height = Math.round(canvas.width / this.aspect);
    this.paintGround(canvas, pad, random);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const corners = ([[-pad, -pad], [1 + pad, -pad], [-pad, 1 + pad], [1 + pad, 1 + pad]] as Spot[]).map((c) => this.ground(c));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap((c) => c.toArray()), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    geo.setIndex([0, 2, 1, 1, 2, 3]);
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color().setScalar(this.world.place.shine), map: tex, roughness: 0.95 }));
    ground.receiveShadow = true;
    scene.add(ground);

    this.plantMeadow(scene, random);
    this.placeStops(scene, softwareGl);

    return scene;
  }

  private bossSpot(): Spot {
    const last = this.layout.stops[LEVELS_PER_WORLD - 1];
    return this.aspect < 0.85 ? [last[0] + 0.24 * this.side, last[1] + 0.045] : [last[0] + 0.055, last[1] + 0.14];
  }

  private paintGround(canvas: HTMLCanvasElement, pad: number, random: () => number): void {
    const ctx = canvas.getContext('2d')!;
    const { layout } = this;
    const fullW = canvas.width;
    const fullH = canvas.height;
    const w = fullW / (1 + pad * 2);
    const h = fullH / (1 + pad * 2);
    const unit = h / layout.tall;
    const { place } = this.world;
    const [, pale, dark] = place.ground;
    ctx.fillStyle = place.ground[0];
    ctx.fillRect(0, 0, fullW, fullH);
    for (let i = 0; i < 130; i++) {
      const x = random() * fullW;
      const y = random() * fullH;
      const r = unit * (1.5 + random() * 3.5);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, [pale + '70', dark + '50', pale + '40'][i % 3]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 6000; i++) {
      const x = random() * fullW;
      const y = random() * fullH;
      ctx.strokeStyle = random() > 0.5 ? pale + '80' : dark + '59';
      ctx.lineWidth = unit * 0.035;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * unit * 0.12, y - unit * (0.12 + random() * 0.16));
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(pad * w, pad * h);
    ctx.lineJoin = ctx.lineCap = 'round';

    // River: sand, foam, then water
    const river = (width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = unit * width;
      ctx.beginPath();
      smoothPath(ctx, layout.river, w, h);
      ctx.stroke();
    };
    river(2.3, place.river[0]);
    river(1.75, place.river[1]);
    river(1.5, place.river[2]);
    river(0.7, place.river[3]);
    // Path through all ten stops, then off into the trees
    const last = layout.stops[layout.stops.length - 1];
    const trail: Spot[] = [...layout.stops, [last[0] + this.side * (this.aspect < 0.85 ? 0.2 : 0.07), last[1] - 0.1], [last[0] + this.side * (this.aspect < 0.85 ? 0.28 : 0.16), last[1] - 0.24]];
    const path = (width: number, color: string, dash?: number[]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = unit * width;
      ctx.setLineDash(dash ?? []);
      ctx.beginPath();
      smoothPath(ctx, trail, w, h);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    path(1.45, dark + '8c');
    path(1.2, place.path[0]);
    path(0.95, place.path[1]);
    path(0.12, 'rgba(206,166,98,0.6)', [unit * 0.05, unit * 0.55]);
    ctx.restore();
  }

  /** True when a screen spot is clear of water, path, stops and the Play button. */
  private isFree(x: number, y: number, room: number): boolean {
    const { layout } = this;
    const toUnits = (a: Spot, b: Spot) => Math.hypot((a[0] - b[0]) * this.camera.right * 2, (a[1] - b[1]) * this.camera.top * 2);
    const here: Spot = [x, y];
    const pts = layout.stops;
    for (let i = 0; i < pts.length - 1; i++) {
      for (let t = 0; t <= 1; t += 0.125) {
        const p: Spot = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
        if (toUnits(here, p) < room + 0.9) return false;
      }
    }
    for (const s of layout.stops) if (toUnits(here, s) < room + 1.9) return false;
    if (toUnits(here, this.bossSpot()) < room + 2) return false;
    for (let i = 0; i < layout.river.length - 1; i++) {
      for (let t = 0; t <= 1; t += 0.1) {
        const [a, b] = [layout.river[i], layout.river[i + 1]];
        if (toUnits(here, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) < room + 1.1) return false;
      }
    }
    return true;
  }

  private plantMeadow(scene: THREE.Scene, random: () => number): void {
    const leaves = new LeafPile(random);
    const flowers = new Scatter(createFlowerGeometry());
    const mushrooms = new Scatter(createMushroomGeometry());
    const rocks = new Scatter(createStoneGeometry());
    const { place } = this.world;
    const grove = new Grove(place, leaves, random);
    const grass = new THREE.Color(place.ground[0]).getHSL({ h: 0, s: 0, l: 0 });
    const area = this.camera.right * this.camera.top * 4;
    const placed: Array<[number, number, number]> = [];
    const isApart = (p: THREE.Vector3, r: number) => placed.every(([x, z, q]) => Math.hypot(p.x - x, p.z - z) > (r + q) * 0.75);
    for (let i = 0; i < area * 1.4; i++) {
      const x = -0.04 + random() * 1.08;
      const y = -0.02 + random() * 1.12;
      const r = 0.75 + random() * 0.55;
      if (!this.isFree(x, y, r) || !this.isFree(x, y - (r * 2) / (this.camera.top * 2), r * 0.6)) continue;
      const p = this.ground([x, y]);
      if (!isApart(p, r)) continue;
      placed.push([p.x, p.z, r]);
      if (random() > 0.3) {
        grove.add(p.x, p.z, r * 0.62, 0.8);
      } else if (place.bushes === 'rock') {
        rocks.add(p.x, 0.1, p.z, r * 1.5, random() * 6, place.rocks);
      } else {
        const c = pickLeafColor(place, random);
        leaves.clump(p.x, 0.3 * r, p.z, r * 0.85, 0.85, Math.round(210 * r), 0.3, c.hue, c.saturation, c.light);
      }
    }
    for (let i = 0; i < area * 1.1; i++) {
      const x = random();
      const y = random();
      if (!this.isFree(x, y, 0.1)) continue;
      const p = this.ground([x, y]);
      const pick = random();
      if (pick < 0.55) {
        if (random() > place.blooms) continue;
        const hex = place.flowers[Math.floor(random() * place.flowers.length)];
        for (let k = 0; k < 4; k++) flowers.add(p.x + random() * 0.8, 0, p.z + random() * 0.8, 0.75 + random() * 0.4, random() * 6, hex);
      } else if (pick < 0.68) {
        if (random() < place.mushrooms) mushrooms.add(p.x, 0, p.z, 0.8 + random() * 0.6, random() * 6);
      } else if (pick < 0.8) rocks.add(p.x, 0.05, p.z, 0.5 + random() * 0.7, random() * 6, place.rocks);
      else leaves.tuft(p.x, p.z, 0.5, 9, grass.h, grass.l * 0.9, grass.s * 0.9);
    }
    scene.add(leaves.build(), flowers.build(), mushrooms.build(), rocks.build(), ...grove.build());
  }

  private placeStops(scene: THREE.Scene, softwareGl: boolean): void {
    const plinth = (top: number, rim: number): Part[] => [
      [new THREE.CylinderGeometry(1.28, 1.42, 0.3, 36).translate(0, 0.15, 0), 0xb9ad9b],
      [new THREE.CylinderGeometry(1.1, 1.2, 0.26, 36).translate(0, 0.42, 0), rim],
      [new THREE.CylinderGeometry(0.92, 0.92, 0.06, 36).translate(0, 0.57, 0), top],
      ...Array.from({ length: 8 }, (_, i): Part => {
        const a = (i / 8) * Math.PI * 2;
        return [new THREE.SphereGeometry(0.13, 10, 8).translate(Math.cos(a) * 1.14, 0.5, Math.sin(a) * 1.14), 0xfff3d6];
      }),
    ];
    const pile: Part[] = [];
    for (const [x, y, z, turn] of [
      [-0.36, 0.72, 0.1, 0.4],
      [0.3, 0.72, 0.22, -0.5],
      [0, 0.72, -0.32, 1.3],
      [0.02, 0.98, 0.05, 2.1],
      [-0.12, 0.72, 0.42, 1.6],
    ]) {
      const place = (g: THREE.BufferGeometry) => g.rotateY(turn).translate(x, y, z);
      pile.push([place(new THREE.ConeGeometry(0.19, 0.86, 12).rotateX(Math.PI / 2)), 0xff7d1f]);
      pile.push([place(new THREE.SphereGeometry(0.17, 8, 6).scale(1, 0.8, 1.2).translate(0, 0.04, -0.5)), 0x46c654]);
    }
    const lock: Part[] = [
      [new THREE.BoxGeometry(0.72, 0.6, 0.3).translate(0, 1.05, 0), 0xffd257],
      [new THREE.TorusGeometry(0.24, 0.075, 8, 18, Math.PI).translate(0, 1.36, 0), 0xe8edf2],
      [new THREE.CylinderGeometry(0.08, 0.08, 0.32, 10).rotateX(Math.PI / 2).translate(0, 1.08, 0.02), 0x7a4a16],
      [new THREE.BoxGeometry(0.07, 0.2, 0.32).translate(0, 0.98, 0.02), 0x7a4a16],
    ];
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    const shapes = {
      done: mergeParts([...plinth(0xffe7ad, 0x7ed957), ...pile]),
      next: mergeParts(plinth(0xfff6cf, 0xffb52e)),
      locked: mergeParts([...plinth(0xcfc6b8, 0x9db4c4), ...lock]),
    };
    this.layout.stops.forEach((spot, i) => {
      const level = this.before + i + 1;
      const state = level <= this.cleared ? 'done' : level === this.cleared + 1 ? 'next' : 'locked';
      const stop = new THREE.Mesh(shapes[state], material);
      stop.position.copy(this.ground(spot));
      stop.scale.setScalar(i === LEVELS_PER_WORLD - 1 ? 1.35 : 1);
      stop.castShadow = stop.receiveShadow = true;
      scene.add(stop);
    });
    if (this.cleared < this.before + LEVELS_PER_WORLD) {
      // The world's big boss waits just behind the last stop
      const spot = this.ground(this.bossSpot());
      const shadow = new THREE.MeshBasicMaterial({ map: createBlobShadowTexture(), transparent: true, depthWrite: false });
      const boss = createBrigadeBossManager(scene, shadow, softwareGl);
      boss.sync({ timeSec: 0.35, scale: 0.62, active: [{ kind: this.world.bosses[1], x: spot.x, z: spot.z, health: 1, flashing: false }], falling: [] });
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial && o.material.color.getHex() !== 0xffffff) o.visible = false;
      });
    }
  }

  public update(time: number): void {
    const { layout } = this;
    const next = this.cleared + 1 - this.before;

    // Next stop
    const open = next >= 1 && next <= LEVELS_PER_WORLD;
    this.goldenCarrot.visible = this.glow.visible = open;
    this.stars.begin();
    if (open) {
      const at = this.ground(layout.stops[next - 1]);
      const size = next === LEVELS_PER_WORLD ? 1.35 : 1;
      this.goldenCarrot.position.set(at.x, 2.1 * size + Math.sin(time * 2.4) * 0.16, at.z);
      this.goldenCarrot.rotation.set(-Math.PI / 2 - 0.15, 0, Math.sin(time * 1.6) * 0.5);
      this.goldenCarrot.scale.setScalar(2.5);
      const pulse = 1 + Math.sin(time * 3) * 0.05;
      this.glow.position.set(at.x, 0.32, at.z);
      this.glow.scale.setScalar(pulse * 1.08 * size);
      for (let i = 0; i < 5; i++) {
        const a = time * 0.9 + (i / 5) * 6.28;
        const twinkle = 0.1 + Math.abs(Math.sin(time * 3 + i * 2)) * 0.12;
        this.stars.addFacing(this.camera.quaternion, at.x + Math.cos(a) * 1.15, 1.5 + Math.sin(a * 2) * 0.5, at.z + Math.sin(a) * 0.6, twinkle, twinkle);
      }
    }
    this.stars.end();
  }

  public dispose(): void {
    disposeTree(this.scene);
  }
}
