import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCurvedBunnyEarGeometries } from '../bunnyModel';
import { createGnomeSharedAssets } from './gnomeModel';
import { CarrotTool } from './levels';

/** Shared shapes, colors and painted textures for the Bunny Brigade road and map. */

export type Part = [geo: THREE.BufferGeometry, hex: number];

/** Joins parts into one shape with the colors baked in, so a whole critter is one draw call. */
export function mergeParts(parts: Part[]): THREE.BufferGeometry {
  const color = new THREE.Color();
  const ready = parts.map(([raw, hex]) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal') g.deleteAttribute(key);
    }
    color.setHex(hex);
    const count = g.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    raw.dispose();
    return g;
  });
  const merged = mergeGeometries(ready, false);
  ready.forEach((g) => g.dispose());
  return merged;
}

/** Repeatable random numbers, so the scenery is the same on every visit. */
export function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) =>
  new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z);

// --- Characters -------------------------------------------------------------------------------

export interface BunnyGeometries {
  fur: THREE.BufferGeometry;
  belly: THREE.BufferGeometry;
  innerEar: THREE.BufferGeometry;
  scarf: THREE.BufferGeometry;
  face: THREE.BufferGeometry;
}

/** One plush bunny, split by color so every bunny can have its own fur and scarf. Faces +z. */
export function createBunnyGeometries(): BunnyGeometries {
  const white = 0xffffff;
  const ears = ([-1, 1] as const).map((side) => {
    const e = createCurvedBunnyEarGeometries({
      side,
      length: 0.68,
      maxWidth: 0.15,
      maxDepth: 0.1,
      heightSegs: 8,
      radialSegs: 8,
    });
    for (const g of [e.outerGeo, e.innerGeo]) g.rotateZ(-side * 0.16).translate(side * 0.145, 1.08, 0);
    return e;
  });
  const body = [
    [0.01, 0.06],
    [0.3, 0.1],
    [0.38, 0.3],
    [0.34, 0.54],
    [0.24, 0.74],
    [0.01, 0.8],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return {
    fur: mergeParts([
      [new THREE.LatheGeometry(body, 18), white],
      [ball(0.34, 0, 0.94, 0.02, 1.06, 0.95, 0.98), white],
      [ball(0.15, -0.2, 0.86, 0.17), white],
      [ball(0.15, 0.2, 0.86, 0.17), white],
      [ball(0.14, -0.2, 0.09, 0.12, 0.95, 0.65, 1.45), white],
      [ball(0.14, 0.2, 0.09, 0.12, 0.95, 0.65, 1.45), white],
      [ball(0.11, -0.27, 0.56, 0.2, 0.9, 0.9, 1.5), white],
      [ball(0.11, 0.27, 0.56, 0.2, 0.9, 0.9, 1.5), white],
      [ears[0].outerGeo, white],
      [ears[1].outerGeo, white],
    ]),
    belly: mergeParts([
      [ball(0.19, 0, 0.32, -0.38), white],
      [ball(0.12, 0.09, 0.38, -0.44), white],
      [ball(0.12, -0.08, 0.28, -0.45), white],
      [ball(0.27, 0, 0.4, 0.17, 0.95, 1.1, 0.8), white],
      [ball(0.12, 0, 0.84, 0.31, 1.25, 0.8, 0.8), white],
    ]),
    innerEar: mergeParts([
      [ears[0].innerGeo, white],
      [ears[1].innerGeo, white],
    ]),
    scarf: mergeParts([
      [new THREE.TorusGeometry(0.25, 0.09, 8, 18).rotateX(Math.PI / 2).translate(0, 0.7, 0), white],
      [ball(0.1, -0.12, 0.68, -0.25), white],
      [new THREE.CapsuleGeometry(0.07, 0.24, 5, 8).rotateX(-0.45).rotateZ(0.2).translate(-0.17, 0.52, -0.33), white],
    ]),
    face: mergeParts([
      [ball(0.058, -0.14, 0.99, 0.32, 0.9, 1.25, 0.6), 0x2a1a14],
      [ball(0.058, 0.14, 0.99, 0.32, 0.9, 1.25, 0.6), 0x2a1a14],
      [ball(0.02, -0.12, 1.02, 0.36), 0xffffff],
      [ball(0.02, 0.16, 1.02, 0.36), 0xffffff],
      [ball(0.042, 0, 0.91, 0.39, 1.2, 0.8, 0.7), 0xf0708c],
    ]),
  };
}

/** The storybook gnome as one shape, feet on the ground, facing +z. */
export function createGnomeGeometry(): THREE.BufferGeometry {
  const a = createGnomeSharedAssets();
  const at = (g: THREE.BufferGeometry, x: number, y: number, z = 0) => g.clone().translate(x, y, z);
  const geo = mergeParts([
    [a.tunicGeo.clone(), 0x2f7fd0],
    [a.beltGeo.clone(), 0x5c361e],
    [a.buckleGeo.clone(), 0xffcf4a],
    [a.skinGeo.clone(), 0xffc6a3],
    [a.cheekGeo.clone(), 0xff8a86],
    [a.beardGeo.clone(), 0xfffaf0],
    [a.eyeGeo.clone(), 0x241812],
    [a.catchlightGeo.clone(), 0xffffff],
    [at(a.hatGeo, 0, 1.5), 0xe8352e],
    [at(a.hatTrimGeo, 0, 1.5), 0xfff2dc],
    [at(a.bootGeo, -0.22, 0), 0x6b3e22],
    [at(a.bootGeo, 0.22, 0), 0x6b3e22],
    [at(a.armSleeveGeo, -0.5, 1.02, 0.1), 0x2a70ba],
    [at(a.armSleeveGeo, 0.5, 1.02, 0.1), 0x2a70ba],
    [at(a.armMittenGeo, -0.5, 1.02, 0.14), 0xffe9c4],
    [at(a.armMittenGeo, 0.5, 1.02, 0.14), 0xffe9c4],
  ]);
  a.dispose();
  return geo;
}

/** Tough critter: a stocky mole in a cooking-pot helmet with a pot-lid shield. Faces +z. */
export function createToughGeometry(): THREE.BufferGeometry {
  const fur = 0x7a5440;
  const steel = 0x8fa6b8;
  const gold = 0xffc93c;
  return mergeParts([
    [ball(0.86, 0, 0.92, 0, 1.12, 1.02, 0.94), fur],
    [ball(0.56, 0, 1.76, 0.08), fur],
    [ball(0.5, 0, 0.86, 0.5, 1.1, 1.15, 0.7), 0xe8c6a0],
    [ball(0.3, 0, 1.62, 0.5, 1.15, 0.85, 0.9), 0xf3b7a4],
    [ball(0.13, 0, 1.7, 0.78), 0xf0607a],
    [ball(0.09, -0.22, 1.88, 0.52), 0x241812],
    [ball(0.09, 0.22, 1.88, 0.52), 0x241812],
    [ball(0.03, -0.19, 1.92, 0.6), 0xffffff],
    [ball(0.03, 0.25, 1.92, 0.6), 0xffffff],
    [new THREE.CapsuleGeometry(0.06, 0.2, 4, 6).rotateZ(1.2).translate(-0.22, 2.02, 0.55), 0x3b2418],
    [new THREE.CapsuleGeometry(0.06, 0.2, 4, 6).rotateZ(-1.2).translate(0.22, 2.02, 0.55), 0x3b2418],
    [ball(0.26, -0.32, 0.12, 0.22, 1, 0.6, 1.4), 0xf3b7a4],
    [ball(0.26, 0.32, 0.12, 0.22, 1, 0.6, 1.4), 0xf3b7a4],
    [new THREE.CapsuleGeometry(0.25, 0.5, 5, 10).rotateZ(-0.4).translate(0.88, 0.98, 0.25), fur],
    [new THREE.CylinderGeometry(0.62, 0.66, 0.5, 18).translate(0, 2.26, 0.02), steel],
    [new THREE.TorusGeometry(0.66, 0.07, 8, 20).rotateX(Math.PI / 2).translate(0, 2.04, 0.02), gold],
    [new THREE.CapsuleGeometry(0.08, 0.36, 4, 8).rotateZ(Math.PI / 2).translate(-0.9, 2.3, 0.02), 0x5a3a26],
    [new THREE.CapsuleGeometry(0.08, 0.36, 4, 8).rotateZ(Math.PI / 2).translate(0.9, 2.3, 0.02), 0x5a3a26],
    [new THREE.CylinderGeometry(0.72, 0.72, 0.12, 20).rotateX(Math.PI / 2).translate(-0.5, 0.96, 0.8), steel],
    [new THREE.TorusGeometry(0.7, 0.07, 8, 22).translate(-0.5, 0.96, 0.84), gold],
    [ball(0.16, -0.5, 0.96, 0.92), gold],
  ]);
}

// --- Road pieces ------------------------------------------------------------------------------

/** A barrel lying on its side, rolling around the x axis, centered on its middle. */
export function createBarrelGeometry(): THREE.BufferGeometry {
  const parts: Part[] = [];
  const profile = [
    [0.44, -0.7],
    [0.52, -0.5],
    [0.59, -0.2],
    [0.6, 0],
    [0.59, 0.2],
    [0.52, 0.5],
    [0.44, 0.7],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const staves = 12;
  for (let i = 0; i < staves; i++) {
    const start = (i / staves) * Math.PI * 2;
    const tone = [0xc98645, 0xb97538, 0xd79551][i % 3];
    parts.push([
      new THREE.LatheGeometry(profile, 2, start, (Math.PI * 2) / staves - 0.035).rotateZ(Math.PI / 2),
      tone,
    ]);
  }
  parts.push([new THREE.CylinderGeometry(0.43, 0.5, 1.3, 20).rotateZ(Math.PI / 2), 0x6b3f1e]);
  for (const x of [-0.7, 0.7]) {
    parts.push([new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20).rotateZ(Math.PI / 2).translate(x * 0.94, 0, 0), 0xe0a764]);
  }
  for (const [x, r] of [
    [-0.56, 0.52],
    [-0.24, 0.605],
    [0.24, 0.605],
    [0.56, 0.52],
  ]) {
    parts.push([
      new THREE.CylinderGeometry(r, r, 0.1, 24, 1, true).rotateZ(Math.PI / 2).translate(x, 0, 0),
      0x56606e,
    ]);
    parts.push([new THREE.TorusGeometry(r, 0.022, 6, 24).rotateY(Math.PI / 2).translate(x, 0, 0), 0x7c8896]);
  }
  return mergeParts(parts);
}

/** Garden gate frame: sill, two posts and a top beam. White, so it can be tinted blue or red. */
export function createGateFrameGeometry(width: number, height: number): THREE.BufferGeometry {
  const half = width / 2;
  const parts: Part[] = [
    [new THREE.CapsuleGeometry(0.15, width - 0.1, 6, 12).rotateZ(Math.PI / 2).translate(0, height, 0), 0xffffff],
    [new THREE.CapsuleGeometry(0.12, width - 0.1, 6, 12).rotateZ(Math.PI / 2).translate(0, 0.12, 0), 0xdadada],
  ];
  for (const side of [-1, 1]) {
    parts.push([new THREE.CylinderGeometry(0.11, 0.14, height, 12).translate(side * (half - 0.08), height / 2, 0), 0xf0f0f0]);
    parts.push([ball(0.22, side * (half - 0.04), height + 0.03, 0), 0xffffff]);
    parts.push([ball(0.19, side * (half - 0.06), 0.13, 0), 0xdadada]);
  }
  return mergeParts(parts);
}

const cone = (r: number, len: number, x: number, y: number, z: number) =>
  new THREE.ConeGeometry(r, len, 10).rotateX(-Math.PI / 2).translate(x, y, z);

/** Toy garden gadgets, pointing toward -z, held at the origin. */
export function createToolGeometry(tool: CarrotTool): THREE.BufferGeometry {
  if (tool === 'toss') {
    // A chunky wooden slingshot
    return mergeParts([
      [new THREE.CapsuleGeometry(0.075, 0.42, 5, 8).rotateX(0.35).translate(0, -0.12, 0.02), 0x9a5f2c],
      [new THREE.CapsuleGeometry(0.065, 0.32, 5, 8).rotateZ(0.6).translate(-0.13, 0.22, -0.08), 0xb87738],
      [new THREE.CapsuleGeometry(0.065, 0.32, 5, 8).rotateZ(-0.6).translate(0.13, 0.22, -0.08), 0xb87738],
      [ball(0.09, -0.25, 0.4, -0.08), 0xffd34d],
      [ball(0.09, 0.25, 0.4, -0.08), 0xffd34d],
      [new THREE.CapsuleGeometry(0.03, 0.46, 4, 6).rotateZ(Math.PI / 2).translate(0, 0.38, -0.02), 0xe8483d],
      [cone(0.09, 0.34, 0, 0.4, -0.12), 0xff8a2a],
    ]);
  }
  if (tool === 'pop') {
    // A brass popcorn horn with a striped bell
    const parts: Part[] = [
      [new THREE.CylinderGeometry(0.1, 0.13, 0.5, 12).rotateX(-Math.PI / 2).translate(0, 0.1, 0), 0xffc637],
      [ball(0.19, 0, 0.1, 0.28), 0xe8483d],
      [new THREE.TorusGeometry(0.4, 0.05, 8, 20).translate(0, 0.1, -0.68), 0xffffff],
    ];
    for (let i = 0; i < 10; i++) {
      parts.push([
        new THREE.CylinderGeometry(0.4, 0.1, 0.46, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5)
          .rotateX(-Math.PI / 2)
          .translate(0, 0.1, -0.46),
        i % 2 ? 0xffffff : 0xf0483f,
      ]);
    }
    return mergeParts(parts);
  }
  // Blaster: a stubby turquoise garden sprinkler with orange rings and a leafy tail
  return mergeParts([
    [new THREE.CapsuleGeometry(0.17, 0.52, 6, 14).rotateX(Math.PI / 2).translate(0, 0.12, -0.18), 0x1fc4c9],
    [new THREE.CylinderGeometry(0.13, 0.13, 0.4, 14).rotateX(Math.PI / 2).translate(0, 0.12, -0.62), 0xff8a2a],
    [new THREE.TorusGeometry(0.15, 0.055, 8, 18).translate(0, 0.12, -0.82), 0xffd34d],
    [new THREE.TorusGeometry(0.18, 0.05, 8, 18).translate(0, 0.12, -0.36), 0xffd34d],
    [ball(0.2, 0, 0.34, 0.02), 0xff7a22],
    [new THREE.CapsuleGeometry(0.05, 0.22, 4, 6).rotateZ(0.5).translate(-0.08, 0.6, 0.02), 0x4ccf57],
    [new THREE.CapsuleGeometry(0.05, 0.22, 4, 6).rotateZ(-0.5).translate(0.08, 0.6, 0.02), 0x4ccf57],
    [new THREE.CapsuleGeometry(0.07, 0.16, 4, 8).translate(0, -0.12, 0.02), 0x128f96],
  ]);
}

/** A carrot pointing toward -z. */
export function createCarrotGeometry(leafy: boolean, body = 0xff7d1f): THREE.BufferGeometry {
  const profile = [
    [0.004, -0.46],
    [0.06, -0.34],
    [0.11, -0.14],
    [0.15, 0.08],
    [0.165, 0.24],
    [0.12, 0.33],
    [0.004, 0.35],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const parts: Part[] = [[new THREE.LatheGeometry(profile, 12).rotateX(Math.PI / 2), body]];
  if (leafy) {
    for (const a of [-0.4, 0, 0.4]) {
      parts.push([
        new THREE.CapsuleGeometry(0.045, 0.24, 4, 6).rotateX(Math.PI / 2).rotateY(a).translate(a * 0.18, 0.02, 0.44),
        0x46c654,
      ]);
    }
  }
  return mergeParts(parts);
}

export function createStarGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.45 : 1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(shape);
}

// --- Leaves, flowers and stones for the painted backgrounds -------------------------------------

/** Collects thousands of little leaves and turns them into one drawing. */
export class LeafPile {
  private matrices: number[] = [];
  private colors: number[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private readonly normal = new THREE.Vector3();
  private readonly eye = new THREE.Vector3();

  constructor(private readonly random: () => number) {}

  /** Covers the upper part of a squashed ball with leaves: dark below, bright on top. */
  public clump(
    x: number,
    y: number,
    z: number,
    r: number,
    squash: number,
    count: number,
    leaf: number,
    hue: number,
    sat = 0.62,
    light = 0.34,
  ): void {
    for (let i = 0; i < count; i++) {
      const h = 1 - this.random() * 1.35;
      const a = this.random() * Math.PI * 2;
      const flat = Math.sqrt(Math.max(0, 1 - h * h));
      // The camera only ever looks from the front, so skip the far side
      if (h < 0.35 && Math.sin(a) < -0.45) continue;
      this.normal.set(Math.cos(a) * flat, h, Math.sin(a) * flat);
      const d = r * (0.84 + this.random() * 0.2);
      this.dummy.position.set(x + this.normal.x * d, y + this.normal.y * d * squash, z + this.normal.z * d);
      this.normal.y += 0.35;
      this.normal.x += (this.random() - 0.5) * 0.7;
      this.normal.z += (this.random() - 0.5) * 0.7;
      this.eye.copy(this.dummy.position).add(this.normal);
      this.dummy.lookAt(this.eye);
      this.dummy.rotateZ(this.random() * 6.28);
      this.dummy.scale.setScalar(leaf * (0.7 + this.random() * 0.6));
      this.push(hue + (this.random() - 0.5) * 0.035, sat, light * (0.55 + 0.32 * (h + 0.35)) + this.random() * 0.06);
    }
  }

  /** Upright blades around a point. */
  public tuft(x: number, z: number, size: number, count: number, hue: number, light = 0.36): void {
    for (let i = 0; i < count; i++) {
      const a = this.random() * 6.28;
      const d = this.random() * size * 0.6;
      this.dummy.position.set(x + Math.cos(a) * d, size * 0.3, z + Math.sin(a) * d);
      this.dummy.rotation.set((this.random() - 0.5) * 0.9 - 0.35, a, (this.random() - 0.5) * 0.9);
      this.dummy.scale.set(size * 0.42, size * (0.8 + this.random() * 0.5), size);
      this.push(hue + (this.random() - 0.5) * 0.03, 0.6, light + this.random() * 0.1);
    }
  }

  private push(h: number, s: number, l: number): void {
    this.dummy.updateMatrix();
    this.dummy.matrix.toArray(this.matrices, this.matrices.length);
    this.color.setHSL((h + 1) % 1, s, l).toArray(this.colors, this.colors.length);
  }

  public build(): THREE.InstancedMesh {
    // A folded diamond: two triangles that catch light differently.
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, -0.5, 0, 0.27, 0.02, 0.06, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, -0.27, 0.02, 0.06], 3),
    );
    geo.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute([0, 0, 1, 0.3, 0, 0.95, 0, 0, 1, 0, 0, 1, 0, 0, 1, -0.3, 0, 0.95], 3),
    );
    const count = this.matrices.length / 16;
    const mesh = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide }),
      count,
    );
    mesh.instanceMatrix.array.set(this.matrices);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.colors), 3);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** Places many copies of one shape. */
export class Scatter {
  private matrices: number[] = [];
  private colors: number[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();

  constructor(private readonly geo: THREE.BufferGeometry) {}

  public add(x: number, y: number, z: number, scale: number, turn = 0, hex = 0xffffff, squash = 1): void {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(0, turn, 0);
    this.dummy.scale.set(scale, scale * squash, scale);
    this.dummy.updateMatrix();
    this.dummy.matrix.toArray(this.matrices, this.matrices.length);
    this.color.setHex(hex).toArray(this.colors, this.colors.length);
  }

  public build(): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(
      this.geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
      Math.max(1, this.matrices.length / 16),
    );
    mesh.count = this.matrices.length / 16;
    mesh.instanceMatrix.array.set(this.matrices);
    if (mesh.count) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.colors), 3);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function createFlowerGeometry(): THREE.BufferGeometry {
  const parts: Part[] = [[new THREE.CylinderGeometry(0.025, 0.03, 0.4, 5).translate(0, 0.2, 0), 0x3f9a3a]];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    parts.push([
      new THREE.SphereGeometry(0.11, 7, 5).scale(1, 0.4, 1).translate(Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12),
      0xffffff,
    ]);
  }
  parts.push([new THREE.SphereGeometry(0.075, 7, 5).translate(0, 0.45, 0), 0xffd23e]);
  return mergeParts(parts);
}

export function createMushroomGeometry(): THREE.BufferGeometry {
  const parts: Part[] = [
    [new THREE.CylinderGeometry(0.11, 0.16, 0.4, 10).translate(0, 0.2, 0), 0xfff1da],
    [new THREE.SphereGeometry(0.34, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1).translate(0, 0.36, 0), 0xff5a4a],
    [new THREE.CylinderGeometry(0.33, 0.2, 0.05, 16).translate(0, 0.35, 0), 0xffe3c4],
  ];
  for (const [a, t] of [
    [0.3, 0.6],
    [2.1, 0.75],
    [4, 0.65],
    [5.2, 0.95],
    [1.2, 0.15],
  ]) {
    parts.push([
      new THREE.SphereGeometry(0.075, 7, 5).translate(
        Math.cos(a) * Math.sin(t) * 0.33,
        0.37 + Math.cos(t) * 0.29,
        Math.sin(a) * Math.sin(t) * 0.33,
      ),
      0xfffbe8,
    ]);
  }
  return mergeParts(parts);
}

export function createStoneGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.5, 2);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const bump = 1 + 0.12 * Math.sin(x * 7 + 1) * Math.cos(z * 6) + 0.08 * Math.sin(y * 9);
    p.setXYZ(i, x * bump, y * bump * 0.7, z * bump);
  }
  geo.computeVertexNormals();
  return mergeParts([[geo, 0xffffff]]);
}

// --- Painted textures ---------------------------------------------------------------------------

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

/** Warm flagstones with mossy gaps. Tiles from top to bottom. */
export function createFlagstoneTextures(): { map: THREE.Texture; bump: THREE.Texture } {
  const w = 512;
  const h = 1024;
  const cols = 9;
  const rows = 18;
  const random = seededRandom(41);
  const seeds = Array.from({ length: cols * rows }, (_, i) => ({
    x: ((i % cols) + 0.5 + (random() - 0.5) * 0.85 + (Math.floor(i / cols) % 2) * 0.4) * (w / cols),
    y: (Math.floor(i / cols) + 0.5 + (random() - 0.5) * 0.7) * (h / rows),
    tone: random(),
    warm: random(),
  }));
  const [mapCanvas, mapCtx] = canvasOf(w, h);
  const [bumpCanvas, bumpCtx] = canvasOf(w, h);
  const map = mapCtx.createImageData(w, h);
  const bump = bumpCtx.createImageData(w, h);
  const cw = w / cols;
  const seedX = Float32Array.from(seeds, (s) => s.x);
  const seedY = Float32Array.from(seeds, (s) => s.y);
  const aroundX = new Float32Array(25);
  const aroundY = new Float32Array(25);
  const ids = new Uint16Array(25);
  const chh = h / rows;
  for (let y = 0; y < h; y++) {
    const cy = Math.floor(y / chh);
    for (let x = 0; x < w; x++) {
      const cx = Math.floor(x / cw);
      // Nearest stone first, then the distance to its closest shared edge
      let found = 0;
      let own = 0;
      let nearest = 1e9;
      for (let j = -2; j <= 2; j++) {
        const row = cy + j;
        const wrapped = (row + rows) % rows;
        const shift = (row - wrapped) * chh - y;
        for (let i = -2; i <= 2; i++) {
          const col = cx + i;
          const id = wrapped * cols + ((col + cols) % cols);
          const dx = seedX[id] + (col < 0 ? -w : col >= cols ? w : 0) - x;
          const dy = seedY[id] + shift;
          const d = dx * dx + dy * dy;
          if (d < nearest) {
            nearest = d;
            own = found;
          }
          ids[found] = id;
          aroundX[found] = dx;
          aroundY[found++] = dy;
        }
      }
      let edge = 1e9;
      for (let k = 0; k < found; k++) {
        if (k === own) continue;
        const nx = aroundX[k] - aroundX[own];
        const ny = aroundY[k] - aroundY[own];
        const d = ((aroundX[own] + aroundX[k]) * nx + (aroundY[own] + aroundY[k]) * ny) / (2 * Math.sqrt(nx * nx + ny * ny));
        if (d < edge) edge = d;
      }
      const near = ids[own];
      const s = seeds[near];
      const grain = (random() - 0.5) * 12;
      const inside = Math.min(1, Math.max(0, (edge - 1.1 - s.warm) / 2.4));
      const lift = Math.min(1, edge / 11);
      const patch = Math.sin(x * 0.021 + 2) * Math.sin(y * 0.0184) * 9;
      const light = 158 + s.tone * 44 + lift * 26 + patch + grain;
      const i = (y * w + x) * 4;
      const moss = 142 + patch * 2 + grain;
      map.data[i] = moss * 1.02 * (1 - inside) + (light + 8 + s.warm * 10) * inside;
      map.data[i + 1] = (moss + 2) * (1 - inside) + (light - 6) * inside;
      map.data[i + 2] = moss * 0.62 * (1 - inside) + (light - 34 - s.warm * 14) * inside;
      map.data[i + 3] = 255;
      const height = inside * (150 + lift * 70 + s.tone * 20) + grain;
      bump.data[i] = bump.data[i + 1] = bump.data[i + 2] = height;
      bump.data[i + 3] = 255;
    }
  }
  mapCtx.putImageData(map, 0, 0);
  bumpCtx.putImageData(bump, 0, 0);
  const mapTex = new THREE.CanvasTexture(mapCanvas);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  for (const t of [mapTex, bumpTex]) {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  return { map: mapTex, bump: bumpTex };
}

export function createGrassTexture(): THREE.Texture {
  const [canvas, ctx] = canvasOf(512, 512);
  const random = seededRandom(9);
  ctx.fillStyle = '#5fae3c';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const r = 30 + random() * 70;
    for (const dx of [-512, 0, 512]) {
      for (const dy of [-512, 0, 512]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, i % 2 ? 'rgba(148,205,74,0.30)' : 'rgba(52,132,48,0.30)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
  for (let i = 0; i < 5200; i++) {
    const x = random() * 512;
    const y = random() * 512;
    ctx.strokeStyle = random() > 0.5 ? 'rgba(176,222,98,0.45)' : 'rgba(40,112,44,0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (random() - 0.5) * 5, y - 5 - random() * 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function createBlobShadowTexture(): THREE.Texture {
  const [canvas, ctx] = canvasOf(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(30,26,40,0.62)');
  g.addColorStop(0.55, 'rgba(30,26,40,0.36)');
  g.addColorStop(1, 'rgba(30,26,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** Big outlined words such as "+8" or "20" on a reusable little canvas. */
export class NumberTexture {
  public readonly texture: THREE.CanvasTexture;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private shown = '';

  constructor(width = 256, height = 144) {
    [this.canvas, this.ctx] = canvasOf(width, height);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  public set(text: string, fill = '#ffffff', outline = '#4a2a18'): void {
    const key = text + fill + outline;
    if (key === this.shown) return;
    this.shown = key;
    const { width: w, height: h } = this.canvas;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);
    let size = h * 0.86;
    ctx.font = `400 ${size}px "Lilita One", "Nunito", sans-serif`;
    const wide = ctx.measureText(text).width;
    if (wide > w * 0.84) size *= (w * 0.84) / wide;
    ctx.font = `400 ${size}px "Lilita One", "Nunito", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.2;
    ctx.strokeStyle = outline;
    ctx.strokeText(text, w / 2, h * 0.53);
    ctx.fillStyle = fill;
    ctx.fillText(text, w / 2, h * 0.53);
    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}

/** Frees everything a scene holds on the graphics card. */
export function disposeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) o.dispose();
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
      m.dispose();
    }
  });
}
