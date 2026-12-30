import * as THREE from 'three';
import { BunnyAppearance, FUR_PALETTES, SCARF_PALETTES } from '../types';
import { BABY_BUNNIES } from '../worldData';
import { createBlobShadowTexture, createBunnyGeometries } from './art';

/** Batched drawing helpers shared by the road and the map. */

export class Batch {
  public readonly mesh: THREE.InstancedMesh;
  private used = 0;
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();

  constructor(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    private readonly max: number,
    colored = false,
  ) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    if (colored) {
      this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
    }
  }

  public begin(): void {
    this.used = 0;
  }

  public add(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    color?: string | number,
    glow = 1,
  ): void {
    if (this.used >= this.max) return;
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(rx, ry, rz);
    this.dummy.scale.set(sx, sy, sz);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(this.used, this.dummy.matrix);
    if (this.mesh.instanceColor) {
      this.color.set(color ?? 0xffffff);
      if (glow !== 1) this.color.multiplyScalar(glow);
      this.mesh.setColorAt(this.used, this.color);
    }
    this.used++;
  }

  /** Same as add, but facing the camera. */
  public addFacing(facing: THREE.Quaternion, x: number, y: number, z: number, sx: number, sy: number, color?: string | number): void {
    if (this.used >= this.max) return;
    this.dummy.position.set(x, y, z);
    this.dummy.quaternion.copy(facing);
    this.dummy.scale.set(sx, sy, 1);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(this.used, this.dummy.matrix);
    if (this.mesh.instanceColor) this.mesh.setColorAt(this.used, this.color.set(color ?? 0xffffff));
    this.used++;
  }

  public end(): void {
    this.mesh.count = this.used;
    if (!this.used) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

export interface BunnyLook {
  fur: string;
  belly: string;
  ear: string;
  scarf: string;
}

/** Rescued bunnies join first, then every other color. */
export function getRecruitLooks(rescuedBabies: string[]): BunnyLook[] {
  const looks: BunnyLook[] = [];
  const add = (fur: keyof typeof FUR_PALETTES, scarf: keyof typeof SCARF_PALETTES) => {
    const f = FUR_PALETTES[fur];
    looks.push({ fur: f.primary, belly: f.belly, ear: f.innerEar, scarf: SCARF_PALETTES[scarf].hex });
  };
  for (const id of rescuedBabies) {
    const baby = BABY_BUNNIES.find((b) => b.id === id);
    if (baby) add(baby.furColor, baby.scarfColor);
  }
  const furs = Object.keys(FUR_PALETTES) as Array<keyof typeof FUR_PALETTES>;
  const scarves = Object.keys(SCARF_PALETTES) as Array<keyof typeof SCARF_PALETTES>;
  for (let i = 0; i < 24; i++) add(furs[(i * 5) % furs.length], scarves[(i * 3 + 1) % scarves.length]);
  return looks;
}

export function getPlayerLook(a: BunnyAppearance): BunnyLook {
  const f = FUR_PALETTES[a.furColor];
  return { fur: f.primary, belly: f.belly, ear: f.innerEar, scarf: SCARF_PALETTES[a.scarfColor].hex };
}

/** Draws any number of plush bunnies in six draw calls. */
export class BunnyBatch {
  private readonly parts: { fur: Batch; belly: Batch; ear: Batch; scarf: Batch; face: Batch };
  public readonly shadows: Batch;

  constructor(parent: THREE.Object3D, max: number) {
    const g = createBunnyGeometries();
    const plush = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
    this.parts = {
      fur: new Batch(g.fur, plush(), max, true),
      belly: new Batch(g.belly, plush(), max, true),
      ear: new Batch(g.innerEar, plush(), max, true),
      scarf: new Batch(g.scarf, plush(), max, true),
      face: new Batch(g.face, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), max),
    };
    this.shadows = createShadowBatch(max + 120);
    for (const b of Object.values(this.parts)) parent.add(b.mesh);
    parent.add(this.shadows.mesh);
  }

  public begin(): void {
    for (const b of Object.values(this.parts)) b.begin();
    this.shadows.begin();
  }

  public add(look: BunnyLook, x: number, y: number, z: number, scale: number, turn: number, squash = 1, tilt = 0, glow = 1): void {
    const wide = scale * (1 + (1 - squash) * 0.5);
    const tall = scale * squash;
    const p = this.parts;
    p.fur.add(x, y, z, wide, tall, wide, 0, turn, tilt, look.fur, glow);
    p.belly.add(x, y, z, wide, tall, wide, 0, turn, tilt, look.belly, glow);
    p.ear.add(x, y, z, wide, tall, wide, 0, turn, tilt, look.ear, glow);
    p.scarf.add(x, y, z, wide, tall, wide, 0, turn, tilt, look.scarf, glow);
    p.face.add(x, y, z, wide, tall, wide, 0, turn, tilt);
  }

  public end(): void {
    for (const b of Object.values(this.parts)) b.end();
    this.shadows.end();
  }
}

export function createShadowBatch(max: number): Batch {
  const mat = new THREE.MeshBasicMaterial({
    map: createBlobShadowTexture(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const batch = new Batch(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, max);
  batch.mesh.renderOrder = -1;
  return batch;
}

export function addActorLights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0xa8a070, 1.75));
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.5);
  sun.position.set(-14, 24, 12);
  scene.add(sun);
}
