import * as THREE from 'three';
import { BunnyAppearance } from '../types';
import { Batch, BunnyBatch, BunnyLook, addActorLights, getPlayerLook } from './actors';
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
import { BOAT_WINS, LEVEL_COUNT } from './levels';

type Spot = readonly [x: number, y: number];

interface MapLayout {
  /** World units from the top to the bottom of the screen. */
  tall: number;
  stops: ReadonlyArray<Spot>;
  boat: Spot;
  boatScale: number;
  /** Edge of the water, from the top of the bay to the bottom. The left side is water. */
  shore: ReadonlyArray<Spot>;
  river: ReadonlyArray<Spot>;
}

/** Screen fractions, so each device gets its own hand-placed map. */
const PORTRAIT: MapLayout = {
  tall: 31,
  stops: [
    [0.3, 0.79],
    [0.64, 0.765],
    [0.82, 0.675],
    [0.55, 0.61],
    [0.76, 0.515],
    [0.5, 0.445],
    [0.8, 0.375],
    [0.48, 0.31],
    [0.2, 0.245],
    [0.6, 0.185],
  ],
  boat: [0.16, 0.555],
  boatScale: 1,
  shore: [
    [-0.1, 0.4],
    [0.13, 0.415],
    [0.27, 0.46],
    [0.33, 0.53],
    [0.31, 0.6],
    [0.2, 0.655],
    [-0.1, 0.675],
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
    [0.29, 0.74],
    [0.42, 0.8],
    [0.51, 0.64],
    [0.385, 0.5],
    [0.33, 0.29],
    [0.47, 0.25],
    [0.6, 0.38],
    [0.69, 0.57],
    [0.79, 0.56],
    [0.86, 0.37],
  ],
  boat: [0.12, 0.6],
  boatScale: 0.9,
  shore: [
    [-0.1, 0.24],
    [0.08, 0.27],
    [0.19, 0.38],
    [0.235, 0.55],
    [0.21, 0.74],
    [0.13, 0.9],
    [0.08, 1.1],
  ],
  river: [
    [0.52, 1.1],
    [0.6, 0.93],
    [0.74, 0.8],
    [0.88, 0.76],
    [1.1, 0.66],
  ],
};

const PITCH = THREE.MathUtils.degToRad(52);

export interface MapPoints {
  stops: Array<{ x: number; y: number }>;
  boat: { x: number; y: number };
}

function smoothPath(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<Spot>, w: number, h: number): void {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x * w, y * h, 0)), false, 'centripetal');
  curve.getPoints(pts.length * 14).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

function createBoat(): { hull: THREE.BufferGeometry; sail: THREE.BufferGeometry } {
  const hull: Part[] = [];
  const wood = [0xd98a48, 0xc67a3a, 0xe29a58];
  for (let i = 0; i < 3; i++) {
    hull.push([
      new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, Math.PI / 2 + i * 0.3, 0.32)
        .scale(2.35, 1.15, 0.95)
        .translate(0, 0.95, 0),
      wood[i],
    ]);
  }
  hull.push([new THREE.SphereGeometry(1, 24, 6, 0, Math.PI * 2, Math.PI * 0.76, Math.PI * 0.24).scale(2.35, 1.15, 0.95).translate(0, 0.95, 0), 0xa95f2c]);
  hull.push([new THREE.CylinderGeometry(1, 1, 0.08, 28).scale(2.2, 1, 0.86).translate(0, 0.6, 0), 0xe8b272]);
  hull.push([new THREE.TorusGeometry(1, 0.09, 8, 36).rotateX(Math.PI / 2).scale(2.36, 1.6, 0.96).translate(0, 1.08, 0), 0xfff0cf]);
  hull.push([new THREE.CylinderGeometry(0.07, 0.1, 3.4, 10).translate(-0.35, 2.4, 0), 0x9a5f2c]);
  hull.push([new THREE.SphereGeometry(0.15, 10, 8).translate(-0.35, 4.15, 0), 0xffcf3f]);
  // Carrot figurehead
  hull.push([new THREE.ConeGeometry(0.26, 1.1, 12).rotateZ(-Math.PI / 2 + 0.45).translate(2.6, 1.55, 0), 0xff7d1f]);
  for (const a of [-0.3, 0.1, 0.5]) {
    hull.push([new THREE.CapsuleGeometry(0.07, 0.34, 4, 6).rotateZ(1.1 + a).translate(2.02, 1.5 + a * 0.5, 0), 0x46c654]);
  }
  const sail: Part[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.PlaneGeometry(2.3, 0.36, 10, 1).translate(0, 3.45 - i * 0.36, 0);
    const p = g.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      p.setZ(k, 0.55 * (1 - Math.pow(p.getX(k) / 1.15, 2)) * Math.sin(((3.65 - p.getY(k)) / 2.2) * Math.PI));
    }
    g.computeVertexNormals();
    sail.push([g.translate(-0.35, 0, 0.12), i % 2 ? 0xfffaf0 : 0xff8a3c]);
  }
  return { hull: mergeParts(hull), sail: mergeParts(sail) };
}

const createCrate = () =>
  mergeParts([
    [new THREE.BoxGeometry(0.62, 0.4, 0.5).translate(0, 0.2, 0), 0xc98a4a],
    [new THREE.BoxGeometry(0.68, 0.08, 0.56).translate(0, 0.38, 0), 0xe5ad6b],
    [new THREE.BoxGeometry(0.68, 0.08, 0.56).translate(0, 0.06, 0), 0xe5ad6b],
    ...[-0.18, 0, 0.18].map(
      (x, i): Part => [new THREE.ConeGeometry(0.1, 0.4, 8).rotateX(Math.PI).rotateZ((i - 1) * 0.3).translate(x, 0.5, 0), 0xff7d1f],
    ),
    ...[-0.18, 0, 0.18].map((x): Part => [new THREE.SphereGeometry(0.1, 7, 5).translate(x * 1.3, 0.76, 0), 0x46c654]),
  ]);

/** The level map: a still painted meadow plus a boat, a porter and a floating golden carrot. */
export class MapScene {
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -80, 160);
  private layout: MapLayout = PORTRAIT;
  private aspect = 0.5;
  private readonly boat = new THREE.Group();
  private readonly crates: Batch;
  private readonly bunny: BunnyBatch;
  private readonly look: BunnyLook;
  private readonly goldenCarrot: THREE.Mesh;
  private readonly glow: THREE.Mesh;
  private readonly stars: Batch;
  private cleared = 0;
  private boatClaimed = false;
  /** Seconds into the "carry a crate to the boat" scene, or null. */
  private carry: { from: number; time: number; sails: boolean; onDone: () => void } | null = null;

  constructor(appearance: BunnyAppearance) {
    addActorLights(this.scene);
    this.look = getPlayerLook(appearance);
    const toy = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
    const { hull, sail } = createBoat();
    this.boat.add(new THREE.Mesh(hull, toy()), new THREE.Mesh(sail, toy()));
    this.crates = new Batch(createCrate(), toy(), 12);
    this.boat.add(this.crates.mesh);
    this.scene.add(this.boat);
    this.bunny = new BunnyBatch(this.scene, 2);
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

  public setProgress(cleared: number, boatClaimed: boolean): void {
    this.cleared = cleared;
    this.boatClaimed = boatClaimed;
  }

  public playDelivery(level: number, sails: boolean, onDone: () => void): void {
    this.carry = { from: level, time: 0, sails, onDone };
  }

  public get isDelivering(): boolean {
    return this.carry !== null;
  }

  public resize(width: number, height: number): void {
    this.aspect = width / height;
    this.layout = this.aspect < 0.85 ? PORTRAIT : WIDE;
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
    return { stops: this.layout.stops.map(lift), boat: lift(this.layout.boat) };
  }

  /** Builds the still picture for the current screen and progress. */
  public buildBackground(softwareGl: boolean): THREE.Scene {
    const scene = new THREE.Scene();
    const random = seededRandom(77);
    const { layout } = this;
    scene.add(new THREE.HemisphereLight(0xe6f4ff, 0x86a55c, 1.6));
    const sun = new THREE.DirectionalLight(0xfff0d0, 2.8);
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
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    ground.receiveShadow = true;
    scene.add(ground);

    this.plantMeadow(scene, random);
    this.placeStops(scene, softwareGl);

    // Dock
    const boat = this.ground(layout.boat);
    const first = this.ground(layout.stops[0]);
    const dock = new THREE.Mesh(
      mergeParts([
        ...Array.from({ length: 9 }, (_, i): Part => [new THREE.BoxGeometry(0.42, 0.12, 1.3).translate(i * 0.46, 0.34, 0), i % 2 ? 0xd59a5e : 0xc4874b]),
        ...[0, 1.8, 3.6].flatMap((x): Part[] => [
          [new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8).translate(x, 0.2, 0.66), 0x8a5a34],
          [new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8).translate(x, 0.2, -0.66), 0x8a5a34],
        ]),
      ]),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    );
    const start = this.dockSpot();
    dock.position.copy(start);
    dock.rotation.y = -Math.atan2(first.z - boat.z, first.x - boat.x);
    dock.scale.setScalar(0.85);
    dock.castShadow = dock.receiveShadow = true;
    scene.add(dock);
    return scene;
  }

  private gooseSpot(): Spot {
    const last = this.layout.stops[LEVEL_COUNT - 1];
    return this.aspect < 0.85 ? [last[0] + 0.24, last[1] + 0.045] : [last[0] + 0.055, last[1] + 0.14];
  }

  private dockSpot(): THREE.Vector3 {
    const boat = this.ground(this.layout.boat);
    const first = this.ground(this.layout.stops[0]);
    return boat.lerp(first, 1.15 / boat.distanceTo(first));
  }

  private paintGround(canvas: HTMLCanvasElement, pad: number, random: () => number): void {
    const ctx = canvas.getContext('2d')!;
    const { layout } = this;
    const fullW = canvas.width;
    const fullH = canvas.height;
    const w = fullW / (1 + pad * 2);
    const h = fullH / (1 + pad * 2);
    const unit = h / layout.tall;
    ctx.fillStyle = '#7cc447';
    ctx.fillRect(0, 0, fullW, fullH);
    for (let i = 0; i < 130; i++) {
      const x = random() * fullW;
      const y = random() * fullH;
      const r = unit * (1.5 + random() * 3.5);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, ['rgba(178,222,92,0.42)', 'rgba(74,160,62,0.34)', 'rgba(236,222,120,0.26)'][i % 3]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 6000; i++) {
      const x = random() * fullW;
      const y = random() * fullH;
      ctx.strokeStyle = random() > 0.5 ? 'rgba(206,238,124,0.5)' : 'rgba(58,136,54,0.35)';
      ctx.lineWidth = unit * 0.035;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * unit * 0.12, y - unit * (0.12 + random() * 0.16));
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(pad * w, pad * h);
    ctx.lineJoin = ctx.lineCap = 'round';

    // River and bay: sand, foam, then water getting deeper
    const river = (width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = unit * width;
      ctx.beginPath();
      smoothPath(ctx, layout.river, w, h);
      ctx.stroke();
    };
    river(2.3, '#efdca0');
    river(1.75, '#d9f7f2');
    river(1.5, '#3cc3d8');
    river(0.7, '#66dbe6');
    const bay = (grow: number, color: string) => {
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineWidth = Math.abs(grow) * unit * 2;
      ctx.beginPath();
      smoothPath(ctx, layout.shore, w, h);
      ctx.lineTo(-0.3 * w, layout.shore[layout.shore.length - 1][1] * h);
      ctx.lineTo(-0.3 * w, layout.shore[0][1] * h);
      ctx.closePath();
      ctx.fill();
      if (grow > 0) ctx.stroke();
    };
    bay(0.65, '#f3e2a8');
    bay(0.18, '#e4fbf6');
    bay(0, '#3cc3d8');
    ctx.save();
    ctx.beginPath();
    smoothPath(ctx, layout.shore, w, h);
    ctx.lineTo(-0.3 * w, layout.shore[layout.shore.length - 1][1] * h);
    ctx.lineTo(-0.3 * w, layout.shore[0][1] * h);
    ctx.closePath();
    ctx.clip();
    const deep = ctx.createRadialGradient(-0.05 * w, layout.boat[1] * h, 0, -0.05 * w, layout.boat[1] * h, unit * 7);
    deep.addColorStop(0, 'rgba(18,110,190,0.95)');
    deep.addColorStop(1, 'rgba(30,150,205,0)');
    ctx.fillStyle = deep;
    ctx.fillRect(-0.3 * w, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = unit * 0.07;
    for (let i = 0; i < 46; i++) {
      const x = random() * 0.36 * w - 0.06 * w;
      const y = layout.shore[0][1] * h + random() * (layout.shore[layout.shore.length - 1][1] - layout.shore[0][1]) * h;
      ctx.beginPath();
      ctx.arc(x, y, unit * (0.25 + random() * 0.3), Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
    ctx.restore();

    // Path from the dock, through all ten stops, then off into the mist
    const last = layout.stops[layout.stops.length - 1];
    const trail: Spot[] = [layout.boat, ...layout.stops, [last[0] + (this.aspect < 0.85 ? 0.2 : 0.07), last[1] - 0.1], [last[0] + (this.aspect < 0.85 ? 0.28 : 0.16), last[1] - 0.24]];
    const path = (width: number, color: string, dash?: number[]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = unit * width;
      ctx.setLineDash(dash ?? []);
      ctx.beginPath();
      smoothPath(ctx, trail, w, h);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    ctx.save();
    // Keep the path off the water
    ctx.beginPath();
    ctx.rect(-pad * w, -pad * h, fullW, fullH);
    smoothPath(ctx, layout.shore, w, h);
    ctx.lineTo(-0.3 * w, layout.shore[layout.shore.length - 1][1] * h);
    ctx.lineTo(-0.3 * w, layout.shore[0][1] * h);
    ctx.closePath();
    ctx.clip('evenodd');
    path(1.45, 'rgba(94,140,52,0.55)');
    path(1.2, '#e2c27c');
    path(0.95, '#f3dda2');
    path(0.12, 'rgba(206,166,98,0.6)', [unit * 0.05, unit * 0.55]);
    ctx.restore();
    ctx.restore();
  }

  /** True when a screen spot is clear of water, path, stops and the Play button. */
  private isFree(x: number, y: number, room: number): boolean {
    const { layout } = this;
    const toUnits = (a: Spot, b: Spot) => Math.hypot((a[0] - b[0]) * this.camera.right * 2, (a[1] - b[1]) * this.camera.top * 2);
    const here: Spot = [x, y];
    const pts: Spot[] = [layout.boat, ...layout.stops];
    for (let i = 0; i < pts.length - 1; i++) {
      for (let t = 0; t <= 1; t += 0.125) {
        const p: Spot = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
        if (toUnits(here, p) < room + 0.9) return false;
      }
    }
    for (const s of layout.stops) if (toUnits(here, s) < room + 1.9) return false;
    if (toUnits(here, this.gooseSpot()) < room + 2) return false;
    for (let i = 0; i < layout.river.length - 1; i++) {
      for (let t = 0; t <= 1; t += 0.1) {
        const [a, b] = [layout.river[i], layout.river[i + 1]];
        if (toUnits(here, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) < room + 1.1) return false;
      }
    }
    const [top, bottom] = [layout.shore[0][1], layout.shore[layout.shore.length - 1][1]];
    if (y > top - 0.02 && y < bottom + 0.02) {
      let edge = 0;
      for (const s of layout.shore) edge = Math.max(edge, Math.abs(s[1] - y) < 0.16 ? s[0] : 0);
      if (x < edge + (room + 0.7) / (this.camera.right * 2)) return false;
    }
    return true;
  }

  private plantMeadow(scene: THREE.Scene, random: () => number): void {
    const leaves = new LeafPile(random);
    const flowers = new Scatter(createFlowerGeometry());
    const mushrooms = new Scatter(createMushroomGeometry());
    const rocks = new Scatter(createStoneGeometry());
    const trunks = new Scatter(mergeParts([[new THREE.CylinderGeometry(0.16, 0.26, 1.3, 8).translate(0, 0.65, 0), 0x8a5a34]]));
    const area = this.camera.right * this.camera.top * 4;
    const hues = [0.27, 0.3, 0.33, 0.25, 0.36];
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
      const pink = random() > 0.86;
      const hue = pink ? 0.93 : hues[Math.floor(random() * hues.length)];
      if (random() > 0.3) {
        trunks.add(p.x, 0, p.z, r, random() * 6);
        for (const [dx, dy, dz, s] of [
          [0, 2.15, 0, 1],
          [-0.62, 1.55, 0.2, 0.75],
          [0.62, 1.6, 0.15, 0.78],
        ]) {
          leaves.clump(p.x + dx * r, dy * r, p.z + dz * r, s * r, 0.92, Math.round(230 * s * s * r * r + 60), 0.33, hue, pink ? 0.75 : 0.6, pink ? 0.7 : 0.37);
        }
      } else {
        leaves.clump(p.x, 0.3 * r, p.z, r * 0.85, 0.85, Math.round(210 * r), 0.3, hue, 0.6, 0.36);
      }
    }
    for (let i = 0; i < area * 1.1; i++) {
      const x = random();
      const y = random();
      if (!this.isFree(x, y, 0.1)) continue;
      const p = this.ground([x, y]);
      const pick = random();
      if (pick < 0.55) {
        const hex = [0xffffff, 0xff8fb6, 0xffd84d, 0xb79bff][Math.floor(random() * 4)];
        for (let k = 0; k < 4; k++) flowers.add(p.x + random() * 0.8, 0, p.z + random() * 0.8, 0.75 + random() * 0.4, random() * 6, hex);
      } else if (pick < 0.68) mushrooms.add(p.x, 0, p.z, 0.8 + random() * 0.6, random() * 6);
      else if (pick < 0.8) rocks.add(p.x, 0.05, p.z, 0.5 + random() * 0.7, random() * 6, 0xdad6cc);
      else leaves.tuft(p.x, p.z, 0.5, 9, 0.27, 0.38);
    }
    scene.add(leaves.build(), flowers.build(), mushrooms.build(), rocks.build(), trunks.build());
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
      const level = i + 1;
      const state = level <= this.cleared ? 'done' : level === this.cleared + 1 ? 'next' : 'locked';
      const stop = new THREE.Mesh(shapes[state], material);
      stop.position.copy(this.ground(spot));
      stop.scale.setScalar(level === LEVEL_COUNT ? 1.35 : 1);
      stop.castShadow = stop.receiveShadow = true;
      scene.add(stop);
    });
    if (this.cleared < LEVEL_COUNT) {
      // The goose waits just behind the last stop
      const spot = this.ground(this.gooseSpot());
      const shadow = new THREE.MeshBasicMaterial({ map: createBlobShadowTexture(), transparent: true, depthWrite: false });
      const boss = createBrigadeBossManager(scene, shadow, softwareGl);
      boss.sync({ timeSec: 0.35, scale: 0.62, active: { kind: 'goose', x: spot.x, z: spot.z, health: 1, flashing: false }, falling: null });
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial && o.material.color.getHex() !== 0xffffff) o.visible = false;
      });
    }
  }

  public update(dt: number, time: number): void {
    const { layout } = this;
    const boatAt = this.ground(layout.boat);
    const next = this.cleared + 1;
    let crates = this.boatClaimed ? 0 : Math.min(this.cleared, BOAT_WINS);
    let drift = 0;

    this.bunny.begin();
    if (this.carry) {
      const c = this.carry;
      c.time += dt;
      const walk = 2.1;
      crates = Math.min(BOAT_WINS, c.from) - (c.time < walk ? 1 : 0);
      if (c.from > BOAT_WINS) crates = 0;
      if (c.time < walk) {
        // From the finished stop, back along the path, down to the dock
        const at = this.porterSpot(c.from, c.time / walk);
        const ahead = this.porterSpot(c.from, c.time / walk + 0.02);
        const hop = Math.abs(Math.sin(c.time * 13)) * 0.35;
        const turn = Math.atan2(ahead.x - at.x, ahead.z - at.z);
        this.bunny.add(this.look, at.x, 0.6 + hop, at.z, 1.15, turn);
        this.bunny.shadows.add(at.x, 0.62, at.z, 1.4, 1, 1.2);
      } else if (c.sails) {
        const t = c.time - walk;
        if (t > 0.8 && t < 2.4) drift = Math.pow((t - 0.8) / 1.6, 2);
        else if (t >= 2.4) {
          drift = Math.pow(Math.max(0, 1 - (t - 2.4) / 1.4), 2);
          crates = 0;
        }
      }
      if (c.time > walk + (c.sails ? 4 : 0.45)) {
        this.carry = null;
        c.onDone();
      }
    }

    // Boat
    this.boat.position.set(boatAt.x - drift * 14, Math.sin(time * 1.7) * 0.08 - 0.15, boatAt.z + drift * 2);
    this.boat.rotation.set(Math.sin(time * 1.3) * 0.04, 0.35, Math.sin(time * 1.7) * 0.03);
    this.boat.scale.setScalar(layout.boatScale);
    this.crates.begin();
    for (let i = 0; i < crates; i++) {
      this.crates.add(0.35 + (i % 3) * 0.6 - (i > 2 ? 0.1 : 0), i > 2 ? 1.08 : 0.64, i > 2 ? -0.05 : 0.12, 0.92, 0.92, 0.92, 0, i * 0.2);
    }
    const c = this.carry;
    if (c && c.time < 2.1) {
      // The crate rides above the porter, in boat space so it shares the same drawing
      const p = this.boat.worldToLocal(this.porterSpot(c.from, c.time / 2.1).setY(2.3 + Math.abs(Math.sin(c.time * 13)) * 0.35));
      this.crates.add(p.x, p.y, p.z, 1.05, 1.05, 1.05);
    }
    this.crates.end();

    // Next stop
    const open = next <= LEVEL_COUNT;
    this.goldenCarrot.visible = this.glow.visible = open;
    this.stars.begin();
    if (open) {
      const at = this.ground(layout.stops[next - 1]);
      const size = next === LEVEL_COUNT ? 1.35 : 1;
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
    this.bunny.end();
  }

  private porterSpot(from: number, t: number): THREE.Vector3 {
    const route = [...this.layout.stops.slice(0, from).map((s) => this.ground(s)).reverse(), this.dockSpot()];
    return new THREE.CatmullRomCurve3(route, false, 'centripetal').getPointAt(Math.min(1, t));
  }

  public dispose(): void {
    disposeTree(this.scene);
  }
}
