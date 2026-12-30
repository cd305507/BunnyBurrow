import * as THREE from 'three';
import { createBunnyRig } from '../bunnyModel';
import { BunnyAppearance } from '../types';
import { Batch, BunnyBatch, BunnyLook, addActorLights, getRecruitLooks } from './actors';
import {
  NumberTexture,
  createBarrelGeometry,
  createBlobShadowTexture,
  createCarrotGeometry,
  createGateFrameGeometry,
  createGnomeGeometry,
  createMelonGeometry,
  createStarGeometry,
  createToolGeometry,
  createToughGeometry,
  disposeTree,
} from './art';
import { ActiveBoss, BrigadeBossManager, FallingBoss, createBrigadeBossManager } from './bossModels';
import { CarrotTool } from './levels';
import { ROAD_HALF, ROAD_LENGTH } from './roadScenery';
import { Place } from './worlds';
import { CARROT_REACH_Z, Critter, CritterKind, RoadSimulation } from './simulation';
import { BossKind, PLAYER_Z } from './types';

export const toWorldX = (u: number) => u * ROAD_HALF;
export const toWorldZ = (z: number) => ((z - PLAYER_Z) / PLAYER_Z) * ROAD_LENGTH;

const BUNNY_SCALE = 1.02;
/** Barrels are the main choice on the road, so they are about twice a bunny's width. */
const BARREL_SCALE = 1.8;
/** World depth per unit of z inside the squad. Rows stand closer than road distance so big squads fit. */
const ROW_DEPTH = 38;
const CRITTER_SCALE: Record<CritterKind, number> = { normal: 0.6, tough: 0.86, zoomer: 0.6, hopper: 0.66, tower: 0.6, boss: 1.15 };
const TOOLS: CarrotTool[] = ['toss', 'pop', 'blast', 'melon'];
const TOOL_NAMES: Record<CarrotTool, string> = { toss: 'Slingshot!', pop: 'Popper!', blast: 'Blaster!', melon: 'Melon Popper!' };
/** Height of one gnome in a tower. */
const TOWER_STEP = 1.55;

interface Mover {
  x: number;
  z: number;
  look: BunnyLook;
  hopFrom: number;
}

interface Spark {
  kind: 'star' | 'plank' | 'confetti';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  size: number;
  age: number;
  life: number;
  color: number;
}

interface Leaving {
  look: BunnyLook | null;
  kind: CritterKind;
  x: number;
  z: number;
  dir: number;
  age: number;
}

interface FloatText {
  sprite: THREE.Mesh;
  number: NumberTexture;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  size: number;
}

/** Everything on the road that moves. The road itself is a still picture behind this scene. */
export class RoadScene {
  public readonly scene = new THREE.Scene();
  private readonly looks: BunnyLook[];
  private readonly bunnies: BunnyBatch;
  private readonly leader: ReturnType<typeof createBunnyRig>;
  private readonly tools = {} as Record<CarrotTool, Batch>;
  private readonly gnomes: Batch;
  private readonly zoomers: Batch;
  private readonly hoppers: Batch;
  private readonly toughs: Batch;
  private readonly barrelBatch: Batch;
  private readonly carrotBatch: Batch;
  private readonly melonBatch: Batch;
  private readonly trailBatch: Batch;
  private readonly starBatch: Batch;
  private readonly plankBatch: Batch;
  private readonly barBack: Batch;
  private readonly barFill: Batch;
  private readonly glowBatch: Batch;
  private readonly bosses: BrigadeBossManager;
  private readonly barrelNumbers: Array<{ mesh: THREE.Mesh; number: NumberTexture }> = [];
  private readonly gateSlots: Array<{
    root: THREE.Group;
    frame: THREE.MeshStandardMaterial;
    panel: THREE.MeshBasicMaterial;
    label: THREE.Mesh;
    number: NumberTexture;
  }> = [];
  private readonly floats: FloatText[] = [];
  private readonly movers = new Map<number, Mover>();
  private readonly shownBarrel = new Map<number, number>();
  private readonly hitTextAt = new Map<number, number>();
  private readonly sparks: Spark[] = [];
  private readonly leaving: Leaving[] = [];
  private readonly planksDown: Array<{ x: number; z: number; age: number; turn: number }> = [];
  private readonly bossFalls: Array<{ kind: BossKind; u: number; z: number; age: number }> = [];
  private costume: Place | null = null;
  private nextLook = 0;
  private bounce = 0;
  private recoil = 0;

  constructor(appearance: BunnyAppearance, rescuedBabies: string[], softwareGl: boolean) {
    const { scene } = this;
    addActorLights(scene);
    this.looks = getRecruitLooks(rescuedBabies);
    this.bunnies = new BunnyBatch(scene, 72);

    const shadowMat = new THREE.MeshBasicMaterial({
      map: createBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.leader = createBunnyRig(appearance, shadowMat);
    scene.add(this.leader.root);

    const toy = (roughness = 0.6) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness });
    const make = (geo: THREE.BufferGeometry, mat: THREE.Material, max: number, colored = false) => {
      const batch = new Batch(geo, mat, max, colored);
      scene.add(batch.mesh);
      return batch;
    };
    for (const tool of TOOLS) this.tools[tool] = make(createToolGeometry(tool), toy(0.4), 48);
    this.gnomes = make(createGnomeGeometry(), toy(0.7), 230, true);
    this.zoomers = make(createGnomeGeometry(0xffc928, 0x3a3f4a, 'wings'), toy(0.6), 60, true);
    this.hoppers = make(createGnomeGeometry(0x55c04a, 0x7a4bb0, 'springs'), toy(0.6), 80, true);
    this.toughs = make(createToughGeometry(), toy(0.6), 30, true);
    this.barrelBatch = make(createBarrelGeometry(), toy(0.65), 8, true);
    this.carrotBatch = make(createCarrotGeometry(true), toy(0.45), 420);
    this.melonBatch = make(createMelonGeometry(), toy(0.4), 120);
    this.trailBatch = make(
      new THREE.ConeGeometry(0.13, 1.5, 7).rotateX(Math.PI / 2).translate(0, 0, 1.05),
      new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }),
      420,
    );
    this.starBatch = make(
      createStarGeometry(),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
      260,
      true,
    );
    this.plankBatch = make(
      new THREE.BoxGeometry(0.2, 0.07, 1.1),
      new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      120,
      true,
    );
    const flat = () => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false });
    this.barBack = make(new THREE.PlaneGeometry(1, 1), flat(), 120, true);
    this.barFill = make(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), flat(), 120, true);
    this.barBack.mesh.renderOrder = 8;
    this.barFill.mesh.renderOrder = 9;
    this.glowBatch = make(
      new THREE.RingGeometry(0.55, 0.78, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: 0.85, toneMapped: false }),
      6,
    );
    this.bosses = createBrigadeBossManager(scene, shadowMat, softwareGl);

    for (let i = 0; i < 6; i++) {
      const number = new NumberTexture();
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.07),
        new THREE.MeshBasicMaterial({ map: number.texture, transparent: true, depthTest: false, toneMapped: false }),
      );
      mesh.renderOrder = 5;
      mesh.visible = false;
      scene.add(mesh);
      this.barrelNumbers.push({ mesh, number });
    }

    const frameGeo = createGateFrameGeometry(2.5, 2);
    const panelGeo = new THREE.PlaneGeometry(2.26, 1.82).translate(0, 1.04, 0);
    for (let i = 0; i < 6; i++) {
      const root = new THREE.Group();
      const frame = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
      const panel = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      const number = new NumberTexture(320, 160);
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 1.25),
        new THREE.MeshBasicMaterial({ map: number.texture, transparent: true, depthWrite: false, toneMapped: false }),
      );
      label.position.set(0, 1.12, 0.16);
      label.renderOrder = 4;
      root.add(new THREE.Mesh(frameGeo, frame), new THREE.Mesh(panelGeo, panel), label);
      root.visible = false;
      scene.add(root);
      this.gateSlots.push({ root, frame, panel, label, number });
    }

    for (let i = 0; i < 18; i++) {
      const number = new NumberTexture(192, 108);
      const sprite = new THREE.Mesh(
        new THREE.PlaneGeometry(1.78, 1),
        new THREE.MeshBasicMaterial({ map: number.texture, transparent: true, depthTest: false, toneMapped: false }),
      );
      sprite.renderOrder = 12;
      sprite.visible = false;
      scene.add(sprite);
      this.floats.push({ sprite, number, age: 1, life: 0, x: 0, y: 0, z: 0, size: 1 });
    }
  }

  /** Dresses the little critters for a new world. */
  public setPlace(place: Place): void {
    if (this.costume === place) return;
    this.costume = place;
    this.gnomes.mesh.geometry.dispose();
    this.gnomes.mesh.geometry = createGnomeGeometry(place.hat, place.coat);
  }

  public reset(): void {
    this.movers.clear();
    this.shownBarrel.clear();
    this.hitTextAt.clear();
    this.sparks.length = 0;
    this.leaving.length = 0;
    this.planksDown.length = 0;
    this.bossFalls.length = 0;
    this.nextLook = 0;
    this.bounce = 0;
    for (const f of this.floats) f.sprite.visible = false;
  }

  public celebrate(): void {
    const colors = [0xff5a6e, 0xffc93c, 0x3fb6f0, 0x59cf5f, 0xb58cff, 0xffffff];
    for (let i = 0; i < 90; i++) {
      this.addSpark('confetti', (Math.random() - 0.5) * 9, 5 + Math.random() * 6, -10 + Math.random() * 12, colors[i % 6], {
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 4,
        vz: (Math.random() - 0.5) * 3,
        life: 2.2 + Math.random(),
        size: 0.16 + Math.random() * 0.1,
      });
    }
  }

  private addSpark(
    kind: Spark['kind'],
    x: number,
    y: number,
    z: number,
    color: number,
    o: { vx: number; vy: number; vz: number; life: number; size: number },
  ): void {
    if (this.sparks.length > 320) this.sparks.shift();
    this.sparks.push({ kind, x, y, z, color, spin: (Math.random() - 0.5) * 14, age: 0, ...o });
  }

  private stars(x: number, y: number, z: number, count: number, size: number, color = 0xffe14f): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 6.28 + Math.random();
      const speed = 2 + Math.random() * 3;
      this.addSpark('star', x, y, z, i % 3 ? color : 0xffffff, {
        vx: Math.cos(a) * speed,
        vy: 1.5 + Math.random() * 3.5,
        vz: Math.sin(a) * speed * 0.6,
        life: 0.32 + Math.random() * 0.22,
        size: size * (0.7 + Math.random() * 0.6),
      });
    }
  }

  private float(text: string, x: number, y: number, z: number, size: number, fill = '#ffffff', outline?: string, life = 0.55): void {
    const slot = this.floats.reduce((a, b) => (b.life - b.age < a.life - a.age ? b : a));
    slot.number.set(text, fill, outline);
    Object.assign(slot, { x, y, z, size, life, age: 0 });
  }

  /** Turns what just happened in the rules into sparks, planks, numbers and bounces. */
  public react(sim: RoadSimulation): void {
    for (const e of sim.events) {
      if (e.type === 'hit') {
        const x = toWorldX(e.u);
        const z = toWorldZ(e.z);
        this.stars(x, 0.9, z + 0.4, 2, 0.15);
        if (sim.time - (this.hitTextAt.get(e.id) ?? -1) >= (e.big ? 0.3 : 0.15)) {
          this.hitTextAt.set(e.id, sim.time);
          this.float('-1', x + 0.3, 2.1, z, 0.75);
        }
      } else if (e.type === 'poof') {
        const x = toWorldX(e.u);
        const z = toWorldZ(e.z);
        this.stars(x, 0.8, z, e.kind === 'normal' ? 6 : 22, e.kind === 'normal' ? 0.22 : 0.4);
        if (e.kind === 'boss' && e.boss) {
          this.bossFalls.push({ kind: e.boss, u: e.u, z: e.z, age: 0 });
        } else if (e.kind !== 'tower') {
          this.leaving.push({ look: null, kind: e.kind, x, z, dir: Math.random() > 0.5 ? 1 : -1, age: 0 });
        }
      } else if (e.type === 'splash') {
        this.stars(toWorldX(e.u), 0.7, toWorldZ(e.z), 7, 0.26, 0xff6f7d);
      } else if (e.type === 'burst') {
        const x = toWorldX(e.u);
        const z = toWorldZ(e.z);
        for (let i = 0; i < 14; i++) {
          this.addSpark('plank', x + (Math.random() - 0.5), 0.6, z, [0xc98645, 0xb97538, 0xe0a764][i % 3], {
            vx: (Math.random() - 0.5) * 7,
            vy: 3 + Math.random() * 5,
            vz: (Math.random() - 0.5) * 6,
            life: 0.65,
            size: 0.6 + Math.random() * 0.5,
          });
        }
        for (let i = 0; i < 9; i++) {
          this.planksDown.push({ x: x + (Math.random() - 0.5) * 2.2, z: z + (Math.random() - 0.5) * 2, age: 0, turn: Math.random() * 3.1 });
        }
        this.stars(x, 1, z, 12, 0.3);
        if (typeof e.prize !== 'number') {
          this.float(TOOL_NAMES[e.prize], toWorldX(sim.squadU), 3, 0, 1.5, '#fff27a', '#7a3b10', 1.2);
          this.bounce = 1;
        }
      } else if (e.type === 'gain') {
        this.bounce = 1;
        if (e.count > 0) this.float(`+${e.count}`, toWorldX(sim.squadU), 2.9, 0, 1.6, '#ffffff', '#1a6fd0', 0.9);
      } else if (e.type === 'loss') {
        this.float(`-${e.count}`, toWorldX(sim.squadU), 2.9, 0, 1.5, '#ffffff', '#d02f3a', 0.9);
      } else if (e.type === 'bonk') {
        this.stars(toWorldX(e.u), 1, -0.7, 4, 0.24, 0xff9a5c);
      } else if (e.type === 'flip') {
        this.stars(toWorldX(e.u), 1.4, toWorldZ(e.z), 16, 0.35, 0x7fd4ff);
      } else {
        this.recoil = 1;
      }
    }
  }

  public update(sim: RoadSimulation, dt: number, time: number, camera: THREE.Camera): void {
    const facing = camera.quaternion;
    const squadX = toWorldX(sim.squadU);
    const lean = THREE.MathUtils.clamp((sim.targetU - sim.squadU) * -1.6, -0.22, 0.22);
    this.bounce = Math.max(0, this.bounce - dt * 2.6);
    this.recoil = Math.max(0, this.recoil - dt * 9);
    const cheer = Math.sin(this.bounce * Math.PI) * 0.55;

    this.bunnies.begin();
    this.barBack.begin();
    this.barFill.begin();
    for (const tool of TOOLS) this.tools[tool].begin();
    const shadow = this.bunnies.shadows;

    // Squad
    // Rows close up once there are more than five, so the last ones stay above the bar
    const lastRow = sim.bunnies.reduce((far, b) => Math.max(far, b.dz), 0);
    const rowDepth = ROW_DEPTH * Math.min(1, 0.14 / Math.max(0.14, lastRow));
    const alive = new Set<number>();
    sim.bunnies.forEach((b, i) => {
      alive.add(b.id);
      let m = this.movers.get(b.id);
      if (!m) {
        const fresh = b.joinedAt < 0;
        m = {
          x: fresh ? squadX + toWorldX(b.du) : toWorldX(b.fromU),
          z: fresh ? b.dz * rowDepth : 1.5,
          look: this.looks[this.nextLook++ % this.looks.length],
          hopFrom: fresh ? 0 : 1,
        };
        this.movers.set(b.id, m);
      }
      const ease = 1 - Math.exp(-dt * (m.hopFrom > 0 ? 15 : 26));
      m.x += (squadX + toWorldX(b.du) - m.x) * ease;
      m.z += (b.dz * rowDepth - m.z) * ease;
      m.hopFrom = Math.max(0, m.hopFrom - dt * 4);
      const step = Math.sin(time * 13 + i * 1.7);
      const y = Math.abs(step) * 0.13 + Math.sin(m.hopFrom * Math.PI) * 1.5 + cheer;
      const squash = 1 + (Math.abs(step) - 0.5) * 0.09;
      if (i === 0) this.poseLeader(m.x, y, m.z, lean, dt, time);
      else this.bunnies.add(m.look, m.x, y, m.z, BUNNY_SCALE, Math.PI + step * 0.05, squash, lean);
      shadow.add(m.x, 0.02, m.z + 0.05, 1.25 - y * 0.2, 1, 1.05 - y * 0.2);
      this.tools[sim.tool].add(m.x + 0.36, y + 1.02, m.z - 0.3 + this.recoil * 0.13, 1, 1, 1, 0.12 + this.recoil * 0.1);
      if (b.hearts < 3) this.bar(facing, m.x, y + 1.95, m.z, 0.72, b.hearts / 3, 0x59dc5a);
    });
    for (const [id, m] of this.movers) {
      if (alive.has(id)) continue;
      this.movers.delete(id);
      this.leaving.push({ look: m.look, kind: 'normal', x: m.x, z: m.z, dir: m.x >= 0 ? 1 : -1, age: 0 });
      this.stars(m.x, 0.8, m.z, 5, 0.22, 0xffffff);
    }
    this.leader.root.visible = sim.bunnies.length > 0;

    this.drawCritters(sim, time, facing);
    this.drawLeaving(dt, time);
    this.drawBarrels(sim, time, facing);
    this.drawGates(sim);

    // Carrots
    this.carrotBatch.begin();
    this.melonBatch.begin();
    this.trailBatch.begin();
    for (const c of sim.carrots) {
      const x = toWorldX(c.u);
      const z = toWorldZ(c.z);
      // Shrink and dip at the end of its reach
      const near = Math.min(1, (c.z - CARROT_REACH_Z) / 0.05);
      const size = 0.35 + 0.6 * near;
      if (c.melon) {
        this.melonBatch.add(x, 0.4 + 0.75 * near, z, size, size, size, -time * 9, 0, 0);
        continue;
      }
      this.carrotBatch.add(x, 0.3 + 0.75 * near, z, size, size, size, 0, -c.vu * 0.4, time * 12);
      this.trailBatch.add(x, 0.3 + 0.75 * near, z, near, near, near, 0, -c.vu * 0.4);
    }
    this.carrotBatch.end();
    this.melonBatch.end();
    this.trailBatch.end();

    this.drawSparks(dt, facing);
    this.bunnies.end();
    this.barBack.end();
    this.barFill.end();
    for (const tool of TOOLS) this.tools[tool].end();

    for (const f of this.floats) {
      f.age += dt;
      f.sprite.visible = f.age < f.life;
      if (!f.sprite.visible) continue;
      const t = f.age / f.life;
      f.sprite.position.set(f.x, f.y + t * 1.1, f.z);
      f.sprite.quaternion.copy(facing);
      const pop = f.size * (t < 0.18 ? 0.6 + (t / 0.18) * 0.55 : 1.15 - Math.min(0.15, (t - 0.18) * 0.5));
      f.sprite.scale.setScalar(pop);
      (f.sprite.material as THREE.MeshBasicMaterial).opacity = t > 0.65 ? (1 - t) / 0.35 : 1;
    }
  }

  private poseLeader(x: number, y: number, z: number, lean: number, dt: number, time: number): void {
    const { root, contactShadow } = this.leader;
    root.position.set(x, y, z);
    root.rotation.set(0, Math.PI, lean);
    root.scale.setScalar(1.08);
    contactShadow.visible = false;
    this.leader.updateAnimation({
      time,
      dt,
      speed: 9,
      isSprinting: false,
      isGrounded: true,
      verticalVelocity: 0,
      squeakTimer: 0,
    });
  }

  private bar(facing: THREE.Quaternion, x: number, y: number, z: number, width: number, share: number, color: number): void {
    this.barBack.addFacing(facing, x, y, z, width + 0.09, 0.2, 0x3a2620);
    this.barFill.addFacing(facing, x - width / 2, y, z, width * Math.max(0.04, share), 0.12, color);
  }

  private getBatch(kind: CritterKind): Batch {
    return kind === 'tough' ? this.toughs : kind === 'zoomer' ? this.zoomers : kind === 'hopper' ? this.hoppers : this.gnomes;
  }

  private drawCritters(sim: RoadSimulation, time: number, facing: THREE.Quaternion): void {
    for (const batch of [this.gnomes, this.zoomers, this.hoppers, this.toughs]) batch.begin();
    const active: ActiveBoss[] = [];
    for (const c of sim.critters) {
      const x = toWorldX(c.u);
      const z = toWorldZ(c.z);
      if (c.kind === 'boss') {
        if (c.boss) active.push({ kind: c.boss, x, z, health: c.hp / c.maxHp, flashing: c.flash > 0, tucked: c.tucked });
        continue;
      }
      this.drawCritter(c, x, z, time, facing);
    }

    const falling: FallingBoss[] = this.bossFalls.map((f) => ({ kind: f.kind, x: toWorldX(f.u), z: toWorldZ(f.z), t: Math.min(1, f.age / 1.05) }));
    // Bosses get a little bigger as the road goes on
    this.bosses.sync({ timeSec: time, scale: CRITTER_SCALE.boss + Math.min(0.3, sim.level.num / 1000), active, falling });
  }

  private drawCritter(c: Critter, x: number, z: number, time: number, facing: THREE.Quaternion): void {
    const { kind } = c;
    const pace = kind === 'tough' ? 8 : kind === 'zoomer' ? 20 : kind === 'hopper' ? 5.5 : 12;
    const step = Math.sin(time * pace + c.phase);
    // A touch larger when far away, so crowds can be seen coming
    const scale = CRITTER_SCALE[kind] * (1.08 + 0.27 * Math.max(0, 1 - c.z / PLAYER_Z));
    const y = Math.abs(step) * (kind === 'tough' ? 0.12 : kind === 'hopper' ? 0.85 : 0.16) + (kind === 'hopper' ? 0.2 : 0);
    const squash = c.flash > 0 ? 0.86 : 1 + (Math.abs(step) - 0.5) * (kind === 'hopper' ? 0.3 : 0.08);
    const glow = c.flash > 0 ? 2.6 : 1;
    // Zoomers lean into their run
    const lean = kind === 'zoomer' ? 0.42 : 0.12;
    const batch = this.getBatch(kind);
    let top = kind === 'tough' ? 3.1 : 2.9;
    batch.add(x, y, z, scale * (2 - squash), scale * squash, scale, lean, step * 0.14, step * 0.09, 0xffffff, glow);
    if (kind === 'tower') {
      for (const floor of [1, 2]) {
        const sway = Math.sin(time * 4 + c.phase) * 0.12 * floor;
        batch.add(x + sway, y + scale * TOWER_STEP * floor, z + 0.02 * floor, scale * 0.94, scale * squash * 0.94, scale * 0.94, 0.08, step * 0.1, -sway * 0.6, 0xffffff, glow);
      }
      top += TOWER_STEP * 2;
    }
    this.bunnies.shadows.add(x, 0.02, z, scale * 1.9, 1, scale * 1.6);
    if (c.hp < c.maxHp) this.bar(facing, x, y + scale * top, z, kind === 'tough' || kind === 'tower' ? 1.2 : 0.7, c.hp / c.maxHp, 0xff5548);
  }

  private drawLeaving(dt: number, time: number): void {
    for (const f of this.bossFalls) f.age += dt;
    while (this.bossFalls.length && this.bossFalls[0].age > 1.05) this.bossFalls.shift();
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const l = this.leaving[i];
      l.age += dt;
      if (l.look) {
        // A tired bunny hops off to the side
        if (l.age > 1.1) {
          this.leaving.splice(i, 1);
          continue;
        }
        const x = l.x + l.dir * l.age * 6.5;
        this.bunnies.add(l.look, x, Math.abs(Math.sin(l.age * 9)) * 0.7, l.z + l.age * 1.5, BUNNY_SCALE * Math.min(1, (1.1 - l.age) * 4), (l.dir * Math.PI) / 2);
        continue;
      }
      const t = l.age / 0.4;
      if (t >= 1) {
        this.leaving.splice(i, 1);
        continue;
      }
      const s = CRITTER_SCALE[l.kind] * (1 - t * 0.8);
      const batch = this.getBatch(l.kind);
      batch.add(l.x + l.dir * t * 1.6, Math.sin(t * Math.PI) * 1.5, l.z - t * 1.8, s, s, s, -t * 3, time * 3, l.dir * t * 4);
    }
    for (const batch of [this.gnomes, this.zoomers, this.hoppers, this.toughs]) batch.end();
  }

  private drawBarrels(sim: RoadSimulation, time: number, facing: THREE.Quaternion): void {
    this.barrelBatch.begin();
    this.glowBatch.begin();
    sim.barrels.forEach((b, i) => {
      const x = toWorldX(b.u);
      const z = toWorldZ(b.z);
      // Drawn a little larger when far away, so the number and prize can be read early
      const size = BARREL_SCALE * (1 + 0.35 * Math.max(0, 1 - b.z / PLAYER_Z));
      const radius = 0.6 * size;
      const roll = z / radius;
      const pop = size * (b.flash > 0 ? 1.06 : 1);
      this.barrelBatch.add(x, radius, z, pop * 1.12, pop, pop, roll, 0, 0, 0xffffff, b.flash > 0 ? 1.7 : 1);
      this.bunnies.shadows.add(x, 0.02, z + 0.1, 2.1 * size, 1, 1.7 * size);
      const slot = this.barrelNumbers[i];
      if (slot) {
        slot.mesh.visible = true;
        slot.number.set(String(b.hits));
        slot.mesh.position.set(x, radius * 1.05, z + radius);
        slot.mesh.quaternion.copy(facing);
        slot.mesh.rotateZ(Math.sin(roll * 0.5) * 0.09);
        slot.mesh.scale.setScalar(size * 0.66 * (b.flash > 0 ? 1.15 : 1));
      }
      const top = radius * 1.9;
      if (typeof b.prize === 'number') {
        const scale = 0.62 * size;
        for (let k = 0; k < b.prize; k++) {
          const px = x + (k - (b.prize - 1) / 2) * Math.min(0.72 * scale, (1.9 * size) / b.prize);
          const wave = Math.sin(time * 9 + k * 2 + b.id);
          this.bunnies.add(this.looks[(this.nextLook + k) % this.looks.length], px, top + Math.abs(wave) * 0.16, z - 0.1, scale, wave * 0.25, 1, wave * 0.1);
        }
      } else {
        const hop = Math.abs(Math.sin(time * 5 + b.id)) * 0.12;
        this.tools[b.prize].add(x, top + 0.45 + hop, z, 1.35 * size, 1.35 * size, 1.35 * size, 0.5, time * 1.8);
        this.glowBatch.add(x, top + 0.1, z, (0.95 + hop) * size, 1, (0.95 + hop) * size);
      }
    });
    for (let i = sim.barrels.length; i < this.barrelNumbers.length; i++) this.barrelNumbers[i].mesh.visible = false;
    this.barrelBatch.end();
    this.glowBatch.end();
  }

  private drawGates(sim: RoadSimulation): void {
    this.gateSlots.forEach((slot, i) => {
      const g = sim.gates[i];
      slot.root.visible = Boolean(g);
      if (!g) return;
      const good = g.double || g.value > 0;
      slot.root.position.set(toWorldX(g.u), 0, toWorldZ(g.z));
      slot.frame.color.setHex(g.double ? 0xffc83a : good ? 0x35b4ff : 0xff4a58);
      // Glow gently while being shot, instead of flashing white over the number
      slot.panel.color.setHex(g.double ? 0xffa51f : good ? (g.flash > 0 ? 0x5aa8ff : 0x2f86ff) : g.flash > 0 ? 0xff7a84 : 0xff3b4c);
      if (g.double) slot.number.set('x2', '#ffffff', '#9a5200');
      else slot.number.set(good ? `+${g.value}` : `${g.value}`, '#ffffff', good ? '#1457c8' : '#a3122a');
      slot.label.scale.setScalar(g.flash > 0 ? 1.12 : 1);
      this.bunnies.shadows.add(toWorldX(g.u), 0.02, toWorldZ(g.z) + 0.2, 3.3, 1, 1);
    });
  }

  private drawSparks(dt: number, facing: THREE.Quaternion): void {
    this.starBatch.begin();
    this.plankBatch.begin();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.sparks.splice(i, 1);
        continue;
      }
      const slow = s.kind === 'confetti';
      s.vy -= (slow ? 5 : 13) * dt;
      if (slow && s.vy < -2.2) s.vy = -2.2;
      s.x += s.vx * dt;
      s.y = Math.max(0.06, s.y + s.vy * dt);
      s.z += s.vz * dt;
      const fade = Math.min(1, (1 - s.age / s.life) * 2.2);
      if (s.kind === 'star') this.starBatch.addFacing(facing, s.x, s.y, s.z, s.size * fade, s.size * fade, s.color);
      else if (slow) this.plankBatch.add(s.x, s.y, s.z, s.size * 4, 0.5, s.size * 1.5, s.age * s.spin, s.age * 5, 0, s.color);
      else this.plankBatch.add(s.x, s.y, s.z, s.size, s.size, s.size, s.age * s.spin, s.age * 7, s.age * 4, s.color);
    }
    // Broken planks ride the road toward the squad for two seconds
    for (let i = this.planksDown.length - 1; i >= 0; i--) {
      const p = this.planksDown[i];
      p.age += dt;
      if (p.age > 2) {
        this.planksDown.splice(i, 1);
        continue;
      }
      const s = Math.min(1, (2 - p.age) * 3) * 0.8;
      this.plankBatch.add(p.x, 0.05, p.z + p.age * (ROAD_LENGTH / 8.5), s, s, s, 0, p.turn, 0, i % 2 ? 0xc08040 : 0xa86a34);
    }
    this.starBatch.end();
    this.plankBatch.end();
  }

  public dispose(): void {
    for (const s of this.barrelNumbers) s.number.dispose();
    for (const s of this.gateSlots) s.number.dispose();
    for (const s of this.floats) s.number.dispose();
    this.bosses.dispose();
    disposeTree(this.scene);
  }
}
