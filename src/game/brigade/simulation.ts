import { CarrotTool, RoadLevel, WalkerKind } from './levels';
import { BossKind, MAX_SQUAD, PLAYER_Z } from './types';

/**
 * Rules for one Bunny Brigade road level. No drawing in here: the scene reads these arrays and
 * the `events` queue. Always advance it with fixed STEP-sized steps so every device plays the same.
 */
export const STEP = 1 / 60;

const TRAVEL_SECONDS = 8.5;
const ROAD_SPEED = PLAYER_Z / TRAVEL_SECONDS;
const MAX_U = 0.74;
const STEER_SPEED = 2;
const CARROT_SPEED = 0.75;
const HIT_DEPTH = 0.03;
/** Carrots drop to the ground here, so crowds have to come close before they can be beaten. */
export const CARROT_REACH_Z = 0.24;
const CONTACT_Z = PLAYER_Z - 0.03;
const BONK_SECONDS = 0.6;
/** Only this many normal critters can bonk at once. The rest crowd behind, so a squad never vanishes in one blow. */
const MAX_BONKERS = 10;
const BARREL_HALF = 0.26;
const GATE_HALF = 0.27;
const HEARTS = 3;
const GATE_BASE_HITS = 2;
const GATE_SQUAD_HITS = 0.5;
const SPLASH_RADIUS = 0.13;
const SPLASH_DEPTH = 0.06;

/** Per critter kind: health times, size, walking speed, and hearts taken per bonk. */
const WALKERS: Record<WalkerKind, { health: number; radius: number; speed: number; bonk: number }> = {
  normal: { health: 1, radius: 0.06, speed: 1, bonk: 1 },
  tough: { health: 7, radius: 0.1, speed: 0.8, bonk: 3 },
  zoomer: { health: 0.7, radius: 0.06, speed: 1.65, bonk: 1 },
  hopper: { health: 1.2, radius: 0.07, speed: 0.9, bonk: 1 },
  tower: { health: 3, radius: 0.08, speed: 0.85, bonk: 2 },
};

export type CritterKind = WalkerKind | 'boss';

export interface Critter {
  id: number;
  kind: CritterKind;
  u: number;
  z: number;
  hp: number;
  maxHp: number;
  radius: number;
  bonkIn: number;
  flash: number;
  phase: number;
  boss?: BossKind;
  /** Health of one plain gnome in the same wave, for when a tower splits. */
  plain?: number;
  /** A snail tucked in its shell barely feels carrots. */
  tucked?: boolean;
}

export interface RoadBarrel {
  id: number;
  u: number;
  z: number;
  hits: number;
  prize: number | CarrotTool;
  touched: boolean;
  flash: number;
}

export interface RoadGate {
  id: number;
  u: number;
  z: number;
  value: number;
  /** Hits saved up toward the next +1 on a blue gate. */
  charge: number;
  flash: number;
  /** Golden gate: doubles the squad. */
  double: boolean;
  home: number;
  sway: boolean;
}

export interface Carrot {
  u: number;
  z: number;
  vu: number;
  damage: number;
  melon: boolean;
}

export interface SquadBunny {
  id: number;
  hearts: number;
  /** Where it stands, relative to the squad. Drawing eases toward this. */
  du: number;
  dz: number;
  joinedAt: number;
  fromU: number;
}

export type RoadEvent =
  | { type: 'hit'; id: number; u: number; z: number; big: boolean }
  | { type: 'poof'; u: number; z: number; kind: CritterKind; boss?: BossKind }
  | { type: 'splash'; u: number; z: number }
  | { type: 'burst'; u: number; z: number; prize: number | CarrotTool }
  | { type: 'gain'; count: number; u: number }
  | { type: 'loss'; count: number; u: number }
  | { type: 'bonk'; u: number }
  | { type: 'flip'; u: number; z: number }
  | { type: 'shoot' };

export interface RoadSimOptions {
  volley?: number;
  power?: number;
  extraBunnies?: number;
  /** Takes this share off every critter's health, for players who keep losing a level. Red gates then take half the squad at most. */
  softer?: number;
  random?: () => number;
}

/** Slot offsets for a squad of n: 3 across, then 4, then 5. Slot 0 is the middle of the front row. */
export function getFormation(n: number): Array<{ du: number; dz: number }> {
  const out: Array<{ du: number; dz: number }> = [];
  const across = n <= 6 ? 3 : n <= 12 ? 4 : 5;
  for (let row = 0; out.length < n; row++) {
    const width = Math.min(across, n - out.length);
    const slots = Array.from({ length: width }, (_, k) => ({
      du: (k - (width - 1) / 2) * 0.14,
      dz: row * 0.035,
    }));
    slots.sort((a, b) => Math.abs(a.du) - Math.abs(b.du));
    out.push(...slots);
  }
  return out;
}

/** Carrots needed to add 1 to a blue gate. */
export function hitsPerBunny(squad: number): number {
  return GATE_BASE_HITS + Math.floor(squad * GATE_SQUAD_HITS);
}

export class RoadSimulation {
  public readonly level: RoadLevel;
  public time = 0;
  public left: number;
  public squadU = 0;
  public targetU = 0;
  public tool: CarrotTool = 'toss';
  public outcome: 'win' | 'lose' | null = null;

  public bunnies: SquadBunny[] = [];
  public critters: Critter[] = [];
  public barrels: RoadBarrel[] = [];
  public gates: RoadGate[] = [];
  public carrots: Carrot[] = [];
  public events: RoadEvent[] = [];

  private nextSpawn = 0;
  private nextId = 1;
  private shootIn = 0.25;
  private readonly rateMult: number;
  private readonly critterDamage: number;
  private readonly healthMult: number;
  private readonly random: () => number;

  constructor(level: RoadLevel, options: RoadSimOptions = {}) {
    this.level = level;
    this.left = level.total;
    this.rateMult = 1 - 0.03 * (options.volley ?? 0);
    this.critterDamage = 1 + 0.06 * (options.power ?? 0);
    this.healthMult = 1 - (options.softer ?? 0);
    this.random = options.random ?? Math.random;
    this.addBunnies(level.startBunnies + (options.extraBunnies ?? 0), 0);
    for (const b of this.bunnies) b.joinedAt = -1;
    this.events.length = 0;
  }

  public setTarget(u: number): void {
    this.targetU = Math.max(-MAX_U, Math.min(MAX_U, u));
  }

  public step(): void {
    if (this.outcome) return;
    const dt = STEP;
    this.time += dt;
    this.spawnDue();

    // Keep the whole front row on the road, however wide it gets
    const limit = Math.min(MAX_U, 0.82 - this.halfWidth());
    this.targetU = Math.max(-limit, Math.min(limit, this.targetU));
    const move = this.targetU - this.squadU;
    this.squadU += Math.max(-STEER_SPEED * dt, Math.min(STEER_SPEED * dt, move));

    this.shoot(dt);
    this.moveRoad(dt);
    this.moveCarrots(dt);
    this.meetBarrelsAndGates();
    this.bonkSquad(dt);

    if (this.bunnies.length === 0) this.outcome = 'lose';
    else if (this.left <= 0 && this.nextSpawn >= this.level.spawns.length) this.outcome = 'win';
  }

  private halfWidth(): number {
    let half = 0;
    for (const b of this.bunnies) half = Math.max(half, b.du);
    return half;
  }

  private spawnDue(): void {
    const { spawns, critterHealth } = this.level;
    while (this.nextSpawn < spawns.length && spawns[this.nextSpawn].at <= this.time) {
      const s = spawns[this.nextSpawn++];
      if (s.what === 'critters') {
        const { health, radius } = WALKERS[s.kind];
        const plain = critterHealth * (s.soft ?? 1) * this.healthMult;
        for (let i = 0; i < s.count; i++) {
          this.addCritter(
            s.kind,
            s.u + ((i % 4) - 1.5) * 0.07 + (this.random() - 0.5) * 0.03,
            -Math.floor(i / 4) * 0.03,
            plain * health,
            radius,
          ).plain = plain;
        }
      } else if (s.what === 'boss') {
        this.addCritter('boss', 0, 0, s.health * this.healthMult, 0.2).boss = s.boss;
      } else if (s.what === 'barrel') {
        this.barrels.push({
          id: this.nextId++,
          u: s.u,
          z: 0,
          hits: s.hits,
          prize: s.prize,
          touched: false,
          flash: 0,
        });
      } else {
        this.gates.push({
          id: this.nextId++,
          u: s.u,
          z: 0,
          value: s.what === 'gate' ? s.value : 1,
          charge: 0,
          flash: 0,
          double: s.what === 'double',
          home: s.u,
          sway: Boolean(s.sway),
        });
      }
    }
  }

  private addCritter(kind: CritterKind, u: number, z: number, hp: number, radius: number): Critter {
    const critter: Critter = {
      id: this.nextId++,
      kind,
      u,
      z,
      hp,
      maxHp: hp,
      radius,
      bonkIn: this.random() * 0.3,
      flash: 0,
      phase: this.random() * 6.28,
    };
    this.critters.push(critter);
    return critter;
  }

  private shoot(dt: number): void {
    this.shootIn -= dt;
    if (this.shootIn > 0) return;
    this.shootIn += (this.tool === 'blast' ? 0.17 : this.tool === 'melon' ? 0.8 : 0.5) * this.rateMult;
    this.events.push({ type: 'shoot' });
    for (const b of this.bunnies) {
      for (const vu of this.tool === 'pop' ? [-0.12, 0, 0.12] : [0]) {
        this.carrots.push({ u: this.squadU + b.du, z: CONTACT_Z + b.dz, vu, damage: this.critterDamage, melon: this.tool === 'melon' });
      }
    }
  }

  private moveRoad(dt: number): void {
    for (const c of this.critters) {
      if (c.flash > 0) c.flash -= dt;
      const isBoss = c.kind === 'boss';
      if (c.z < CONTACT_Z) c.z += ROAD_SPEED * (c.kind === 'boss' ? this.bossSpeed(c) : WALKERS[c.kind].speed) * dt;
      c.tucked = isBoss && c.boss === 'snail' && c.z > 0.2 && (this.time + c.phase) % 5 > 3.4;
      if (c.kind === 'hopper' && c.z < 0.74) c.u += Math.cos(this.time * 2.6 + c.phase * 0.35) * 0.75 * dt;
      if (isBoss && c.boss === 'owl' && c.z < 0.7) c.u = Math.sin(this.time * 1.1) * 0.42;
      const reach = (c.z >= CONTACT_Z ? 0.9 : c.z > 0.45 && c.kind !== 'hopper' ? 0.22 : 0) * dt;
      c.u += Math.max(-reach, Math.min(reach, this.squadU - c.u));
      c.u = Math.max(-0.92, Math.min(0.92, c.u));
    }
    for (const b of this.barrels) {
      b.z += ROAD_SPEED * dt;
      if (b.flash > 0) b.flash -= dt;
    }
    for (const g of this.gates) {
      g.z += ROAD_SPEED * dt;
      // Slides out and back, and always arrives in the lane it started from
      if (g.sway) g.u = Math.max(-0.5, Math.min(0.5, g.home + Math.sin((PLAYER_Z - g.z) * 8) * 0.5));
      if (g.flash > 0) g.flash -= dt;
    }
  }

  /** Past the first world, badgers wait and then charge. */
  private bossSpeed(c: Critter): number {
    if (c.boss !== 'badger' || this.level.num <= 10) return 0.45;
    return (this.time + c.phase) % 4 > 3.1 ? 1.5 : 0.2;
  }

  private moveCarrots(dt: number): void {
    let kept = 0;
    for (const s of this.carrots) {
      s.z -= CARROT_SPEED * dt;
      s.u += s.vu * dt;
      if (s.z < CARROT_REACH_Z || this.hitSomething(s)) continue;
      this.carrots[kept++] = s;
    }
    this.carrots.length = kept;
    if (this.critters.some((c) => c.hp <= 0)) this.critters = this.critters.filter((c) => c.hp > 0);
    if (this.barrels.some((b) => b.hits <= 0)) this.barrels = this.barrels.filter((b) => b.hits > 0);
  }

  /** The nearest thing in this carrot's path takes the hit. */
  private hitSomething(s: Carrot): boolean {
    let nearZ = -1;
    let critter: Critter | null = null;
    let barrel: RoadBarrel | null = null;
    let gate: RoadGate | null = null;
    for (const c of this.critters) {
      if (c.hp > 0 && c.z > nearZ && Math.abs(c.z - s.z) < HIT_DEPTH && Math.abs(c.u - s.u) < c.radius) {
        critter = c;
        nearZ = c.z;
      }
    }
    for (const b of this.barrels) {
      if (b.hits > 0 && b.z > nearZ && Math.abs(b.z - s.z) < HIT_DEPTH && Math.abs(b.u - s.u) < BARREL_HALF) {
        barrel = b;
        critter = null;
        nearZ = b.z;
      }
    }
    for (const g of this.gates) {
      if (!g.double && g.z > nearZ && Math.abs(g.z - s.z) < HIT_DEPTH && Math.abs(g.u - s.u) < GATE_HALF) {
        gate = g;
        barrel = null;
        critter = null;
        nearZ = g.z;
      }
    }

    if (critter) {
      this.hurt(critter, s.damage, s.u);
      if (s.melon) {
        this.events.push({ type: 'splash', u: s.u, z: critter.z });
        for (const c of [...this.critters]) {
          if (c === critter || c.hp <= 0) continue;
          if (Math.abs(c.u - s.u) < SPLASH_RADIUS + c.radius && Math.abs(c.z - critter.z) < SPLASH_DEPTH) this.hurt(c, s.damage, c.u);
        }
      }
      return true;
    }
    if (barrel) {
      barrel.hits -= s.melon ? 2 : 1;
      barrel.flash = 0.12;
      this.events.push({ type: 'hit', id: barrel.id, u: s.u, z: barrel.z, big: true });
      if (barrel.hits <= 0) this.openBarrel(barrel);
      return true;
    }
    if (gate) {
      gate.flash = 0.12;
      if (gate.value > 0) {
        // Blue gates climb for as long as they are shot. Bigger squads need more hits per bunny.
        gate.charge += s.melon ? 2 : 1;
        if (gate.charge >= hitsPerBunny(this.bunnies.length)) {
          gate.charge -= hitsPerBunny(this.bunnies.length);
          gate.value++;
        }
        return true;
      }
      gate.value++;
      if (gate.value === 0) {
        gate.value = 1;
        this.events.push({ type: 'flip', u: gate.u, z: gate.z });
      }
      return true;
    }
    return false;
  }

  private hurt(c: Critter, damage: number, u: number): void {
    c.hp -= c.tucked ? damage * 0.25 : damage;
    c.flash = 0.1;
    this.events.push({ type: 'hit', id: c.id, u, z: c.z, big: c.kind !== 'normal' });
    if (c.hp > 0) return;
    this.left--;
    this.events.push({ type: 'poof', u: c.u, z: c.z, kind: c.kind, boss: c.boss });
    if (c.kind !== 'tower') return;
    // The three gnomes tumble apart and keep coming
    for (const side of [-1, 0, 1]) {
      this.addCritter('normal', c.u + side * 0.11, Math.max(0, c.z - 0.05 - Math.abs(side) * 0.015), c.plain ?? this.level.critterHealth, 0.06);
    }
  }

  private openBarrel(barrel: RoadBarrel): void {
    this.events.push({ type: 'burst', u: barrel.u, z: barrel.z, prize: barrel.prize });
    if (typeof barrel.prize === 'number') this.addBunnies(barrel.prize, barrel.u);
    else this.tool = barrel.prize;
  }

  private meetBarrelsAndGates(): void {
    for (const b of this.barrels) {
      if (b.touched || b.z < PLAYER_Z - 0.02) continue;
      b.touched = true;
      let hurt = false;
      for (const bunny of this.bunnies) {
        if (Math.abs(this.squadU + bunny.du - b.u) >= BARREL_HALF) continue;
        bunny.hearts--;
        hurt = true;
      }
      if (hurt) this.removeTired(b.u);
    }
    this.barrels = this.barrels.filter((b) => b.z < 1.12);

    this.gates = this.gates.filter((g) => {
      if (g.z < PLAYER_Z - 0.02) return true;
      if (g.z < 1 && Math.abs(g.u - this.squadU) < GATE_HALF) {
        if (g.double) this.addBunnies(this.bunnies.length, g.u);
        else if (g.value > 0) this.addBunnies(g.value, g.u);
        else this.dropBunnies(this.healthMult < 1 ? Math.min(-g.value, Math.floor(this.bunnies.length / 2)) : -g.value);
        return false;
      }
      return g.z < 1.12;
    });
  }

  private bonkSquad(dt: number): void {
    if (this.bunnies.length === 0) return;
    const half = this.halfWidth() + 0.05;
    let damage = 0;
    let bonkers = 0;
    let bonkU = this.squadU;
    for (const c of this.critters) {
      if (c.z < CONTACT_Z || Math.abs(c.u - this.squadU) >= half + c.radius) continue;
      if (c.kind !== 'tough' && c.kind !== 'boss' && ++bonkers > MAX_BONKERS) continue;
      c.bonkIn -= dt;
      if (c.bonkIn > 0) continue;
      c.bonkIn = BONK_SECONDS;
      damage += c.kind === 'boss' ? 9 : WALKERS[c.kind].bonk;
      bonkU = c.u;
    }
    if (damage === 0) return;
    this.events.push({ type: 'bonk', u: bonkU });
    // The leader (bunny 0) is always the last to go.
    for (let i = 1; i <= this.bunnies.length && damage > 0; i++) {
      const b = this.bunnies[i % this.bunnies.length];
      const taken = Math.min(b.hearts, damage);
      b.hearts -= taken;
      damage -= taken;
    }
    this.removeTired(bonkU);
  }

  private removeTired(u: number): void {
    const leader = this.bunnies[0];
    if (leader.hearts <= 0) {
      const helper = this.bunnies.find((b) => b.hearts > 0);
      if (helper) {
        leader.hearts = helper.hearts;
        helper.hearts = 0;
      }
    }
    const before = this.bunnies.length;
    this.bunnies = this.bunnies.filter((b) => b.hearts > 0);
    const lost = before - this.bunnies.length;
    if (lost > 0) {
      this.events.push({ type: 'loss', count: lost, u });
      this.lineUp();
    }
  }

  private addBunnies(count: number, fromU: number): void {
    const add = Math.min(count, MAX_SQUAD - this.bunnies.length);
    for (let i = 0; i < add; i++) {
      this.bunnies.push({
        id: this.nextId++,
        hearts: HEARTS,
        du: 0,
        dz: 0,
        joinedAt: this.time,
        fromU,
      });
    }
    this.lineUp();
    this.events.push({ type: 'gain', count: add, u: fromU });
  }

  private dropBunnies(count: number): void {
    const lost = Math.min(count, this.bunnies.length);
    this.bunnies.length -= lost;
    this.events.push({ type: 'loss', count: lost, u: this.squadU });
    this.lineUp();
  }

  private lineUp(): void {
    const slots = getFormation(this.bunnies.length);
    this.bunnies.forEach((b, i) => {
      b.du = slots[i].du;
      b.dz = slots[i].dz;
    });
  }
}

export type { BossKind };
