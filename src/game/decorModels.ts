import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DecorFunAnim } from './decorCatalog';
import { buildExtraDecorTemplate } from './decorModelsExtra';
import { buildCatalog100ModelA } from './decorModelsCatalogA';
import { buildCatalog100ModelB } from './decorModelsCatalogB';

// ============================================================================
// Vertex-Color Merged 3D Furniture Builders (Zero New Lights · 1-2 Draw Calls)
// Every static part is merged by material bucket (matte / glossy / emissive)
// so repeats batch effortlessly via THREE.InstancedMesh.
// ============================================================================

export interface DecorSharedMaterials {
  matte: THREE.MeshStandardMaterial;
  glossy: THREE.MeshStandardMaterial;
  emissive: THREE.MeshStandardMaterial;
  ghost: THREE.MeshBasicMaterial;
}

let cachedMaterials: DecorSharedMaterials | null = null;

export function getDecorSharedMaterials(): DecorSharedMaterials {
  if (cachedMaterials) return cachedMaterials;
  cachedMaterials = {
    matte: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.05,
    }),
    glossy: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.18,
      metalness: 0.42,
    }),
    emissive: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.3,
      metalness: 0.04,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      toneMapped: false,
    }),
    ghost: new THREE.MeshBasicMaterial({
      color: 0x52c47d,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  };
  return cachedMaterials;
}

export type BucketKind = 'matte' | 'glossy' | 'emissive';

const _tmpMatrix = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function prepColoredGeo(
  raw: THREE.BufferGeometry,
  hex: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
  applyDepthShade = true,
): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  raw.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();

  _tmpEuler.set(rx, ry, rz, 'YXZ');
  _tmpQuat.setFromEuler(_tmpEuler);
  _tmpPos.set(x, y, z);
  _tmpScale.set(sx, sy, sz);
  _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
  g.applyMatrix4(_tmpMatrix);
  // Recompute normals after non-uniform scale so lighting & baked shading stay crisp
  g.computeVertexNormals();

  const posAttr = g.attributes.position;
  const normAttr = g.attributes.normal;
  const count = posAttr.count;
  _tmpColor.setHex(hex);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    let shade = 1.0;
    if (applyDepthShade && normAttr) {
      const ny = normAttr.getY(i);
      const nx = normAttr.getX(i);
      const nz = normAttr.getZ(i);
      const vy = posAttr.getY(i);
      // Warm sculptural top-key shading + directional side contrast + gentle ground-contact AO
      const hemi = 0.9 + ny * 0.14 + (nx * 0.045 + nz * 0.035);
      const groundAo = vy >= -0.02 && vy < 0.22 ? 0.86 + (vy + 0.02) * 0.58 : 1.0;
      shade = Math.max(0.68, Math.min(1.12, hemi * groundAo));
    }
    colors[i * 3] = Math.min(1, _tmpColor.r * shade);
    colors[i * 3 + 1] = Math.min(1, _tmpColor.g * shade);
    colors[i * 3 + 2] = Math.min(1, _tmpColor.b * shade);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export class GeoBatch {
  private buckets: Record<BucketKind, THREE.BufferGeometry[]> = {
    matte: [],
    glossy: [],
    emissive: [],
  };

  public add(
    bucket: BucketKind,
    raw: THREE.BufferGeometry,
    hex: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ): void {
    this.buckets[bucket].push(
      prepColoredGeo(raw, hex, x, y, z, rx, ry, rz, sx, sy, sz, bucket !== 'emissive'),
    );
  }

  public box(
    bucket: BucketKind,
    w: number,
    h: number,
    d: number,
    hex: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ): void {
    this.add(bucket, new THREE.BoxGeometry(w, h, d), hex, x, y, z, rx, ry, rz);
  }

  public sphere(
    bucket: BucketKind,
    r: number,
    hex: number,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
    seg = 12,
    rx = 0,
    ry = 0,
    rz = 0,
  ): void {
    this.add(
      bucket,
      new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.72))),
      hex,
      x,
      y,
      z,
      rx,
      ry,
      rz,
      sx,
      sy,
      sz,
    );
  }

  public cyl(
    bucket: BucketKind,
    rt: number,
    rb: number,
    h: number,
    hex: number,
    x: number,
    y: number,
    z: number,
    seg = 12,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sz = 1,
  ): void {
    this.add(bucket, new THREE.CylinderGeometry(rt, rb, h, seg), hex, x, y, z, rx, ry, rz, sx, 1, sz);
  }

  public cone(
    bucket: BucketKind,
    r: number,
    h: number,
    hex: number,
    x: number,
    y: number,
    z: number,
    seg = 12,
    rx = 0,
    ry = 0,
    rz = 0,
  ): void {
    this.add(bucket, new THREE.ConeGeometry(r, h, seg), hex, x, y, z, rx, ry, rz);
  }

  public torus(
    bucket: BucketKind,
    r: number,
    tube: number,
    hex: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    seg = 14,
  ): void {
    this.add(
      bucket,
      new THREE.TorusGeometry(r, tube, 8, seg),
      hex,
      x,
      y,
      z,
      rx,
      ry,
      rz,
      sx,
      sy,
      sz,
    );
  }

  public capsule(
    bucket: BucketKind,
    r: number,
    len: number,
    hex: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ): void {
    this.add(bucket, new THREE.CapsuleGeometry(r, len, 5, 10), hex, x, y, z, rx, ry, rz, sx, sy, sz);
  }

  public build(): StaticGeoSet {
    const out: StaticGeoSet = { matte: null, glossy: null, emissive: null };
    (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((k) => {
      const list = this.buckets[k];
      if (list.length === 0) return;
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (merged) {
        merged.computeBoundingSphere();
        merged.computeBoundingBox();
        out[k] = merged;
      }
    });
    return out;
  }
}

export interface StaticGeoSet {
  matte: THREE.BufferGeometry | null;
  glossy: THREE.BufferGeometry | null;
  emissive: THREE.BufferGeometry | null;
}

export interface DynamicRig {
  group: THREE.Group;
  update: (time: number, dt: number, funTimer: number, funDuration: number) => void;
  dispose: () => void;
}

export interface DecorModelTemplate {
  key: string;
  staticGeos: StaticGeoSet;
  hasDynamic: boolean;
  defaultFunAnim?: DecorFunAnim;
  /** Optional builder for animated sub-parts (duck captain, pancake stack, marshmallow burst, rocket flames). */
  buildDynamic?: () => DynamicRig;
}

// ============================================================================
// 1. PLUSH SOFA — 3 DISTINCT UPGRADE SILHOUETTES (Lv0 / Lv1 / Lv2)
// ============================================================================

function buildPlushSofaLv0(): StaticGeoSet {
  const b = new GeoBatch();
  const sage = 0x76a678;
  const sageDark = 0x5c8a5e;
  const cream = 0xf8e7c9;
  const peach = 0xe89b79;
  const oak = 0x8f5d38;

  // 4 rounded oak feet
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.cyl('matte', 0.08, 0.06, 0.2, oak, sx * 1.02, 0.1, sz * 0.42, 10);
    }
  }
  // Curved oak skirt base
  b.capsule('matte', 0.13, 2.08, oak, 0, 0.22, 0, 0, 0, Math.PI / 2, 1, 1, 3.6);
  // Two plump seat cushions
  for (const sx of [-0.52, 0.52]) {
    b.sphere('matte', 0.52, sage, sx, 0.44, 0.05, 1.06, 0.38, 0.88, 12);
    // Tufted button center
    b.sphere('glossy', 0.045, cream, sx, 0.62, 0.08, 1, 0.5, 1, 8);
  }
  // Plump rounded backrest with scalloped tufts
  b.capsule('matte', 0.34, 1.72, sageDark, 0, 0.86, -0.34, 0, 0, Math.PI / 2, 1, 1.12, 0.82);
  for (const sx of [-0.62, 0, 0.62]) {
    b.sphere('matte', 0.34, sage, sx, 0.86, -0.26, 0.96, 0.96, 0.48, 12);
    b.sphere('glossy', 0.04, cream, sx, 0.86, -0.09, 1, 1, 0.5, 8);
  }
  // Rolled armrests left & right
  for (const sx of [-1, 1]) {
    b.capsule('matte', 0.24, 0.68, sageDark, sx * 1.12, 0.62, 0.02, Math.PI / 2, 0, 0, 0.95, 1, 1);
    b.sphere('glossy', 0.11, cream, sx * 1.12, 0.62, 0.47, 1, 1, 0.5, 10);
  }
  // Two cozy throw pillows tilted gently
  b.sphere('matte', 0.24, peach, -0.82, 0.72, -0.06, 0.92, 0.92, 0.42, 10, 0.22, 0.35, 0.18);
  b.sphere('matte', 0.22, cream, 0.82, 0.7, -0.04, 0.95, 0.88, 0.4, 10, 0.18, -0.32, -0.15);
  return b.build();
}

function buildVelvetCrownThroneLv1(): StaticGeoSet {
  const b = new GeoBatch();
  const crimson = 0x9e2f4b;
  const crimsonDeep = 0x721c33;
  const gold = 0xe3b448;
  const cream = 0xfdf0cf;

  // Stepped gilded dais base
  b.cyl('glossy', 1.24, 1.32, 0.14, gold, 0, 0.07, 0, 16, 0, 0, 0, 1.05, 0.72);
  b.box('matte', 2.08, 0.22, 1.05, crimsonDeep, 0, 0.24, 0);
  // Gold lion-paw legs
  for (const sx of [-0.96, 0.96]) {
    b.sphere('glossy', 0.13, gold, sx, 0.14, 0.52, 1.1, 0.75, 1.2, 10);
  }
  // Thick royal velvet cushion
  b.sphere('matte', 0.68, crimson, 0, 0.5, 0.06, 1.46, 0.34, 0.78, 14);
  b.torus('glossy', 0.16, 0.025, gold, -0.45, 0.64, 0.12, Math.PI / 2, 0, 0, 1.4, 1.4, 1);
  // Tall arched royal throne backrest
  b.capsule('matte', 0.74, 0.95, crimsonDeep, 0, 1.18, -0.4, 0, 0, 0, 1.35, 1, 0.32);
  b.capsule('matte', 0.64, 0.85, crimson, 0, 1.16, -0.34, 0, 0, 0, 1.28, 1, 0.25);
  // Gold scalloped arch frame
  b.torus('glossy', 0.95, 0.075, gold, 0, 1.56, -0.38, 0, 0, 0, 1.05, 1.02, 1, 20);
  // Royal crown atop the crest!
  b.cyl('glossy', 0.42, 0.34, 0.22, gold, 0, 2.34, -0.36, 14);
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.48;
    const cx = Math.sin(a) * 0.36;
    const cz = -0.36 + Math.cos(a) * 0.18;
    b.cone('glossy', 0.09, 0.26, gold, cx, 2.54, cz, 8);
    b.sphere('emissive', 0.055, i === 0 ? 0xff4b6e : 0x6ce0ff, cx, 2.68, cz, 1, 1, 1, 8);
  }
  // Carved golden scrolled armrests
  for (const sx of [-1, 1]) {
    b.capsule('matte', 0.17, 0.78, crimsonDeep, sx * 1.06, 0.72, 0.05, Math.PI / 2, 0, 0);
    b.sphere('glossy', 0.14, gold, sx * 1.06, 0.72, 0.52, 1, 1, 0.9, 10);
    b.cyl('glossy', 0.09, 0.11, 0.44, gold, sx * 1.06, 0.46, 0.42, 10);
  }
  // Plush royal pillow
  b.sphere('matte', 0.24, cream, -0.58, 0.76, -0.05, 1, 0.9, 0.45, 10, 0.15, 0.25, 0.15);
  return b.build();
}

function buildRocketThroneLv2(): StaticGeoSet {
  const b = new GeoBatch();
  const gold = 0xf0be44;
  const teal = 0x2e6f95;
  const red = 0xe34a3b;
  const cream = 0xfff3d4;
  const steel = 0x6f7c8c;

  // Sleek launch-pad hover skirt
  b.cyl('glossy', 1.28, 1.38, 0.16, steel, 0, 0.08, 0, 18, 0, 0, 0, 1.06, 0.74);
  b.cyl('emissive', 1.08, 1.18, 0.06, 0x5ee0ff, 0, 0.02, 0, 16, 0, 0, 0, 1.04, 0.7);
  // Racing seat cushion
  b.capsule('matte', 0.48, 1.24, teal, 0, 0.5, 0.08, 0, 0, Math.PI / 2, 0.8, 0.52, 1.08);
  // Tall winged cockpit back
  b.capsule('glossy', 0.62, 1.28, red, 0, 1.36, -0.34, 0.14, 0, 0, 1.2, 1, 0.36);
  b.capsule('matte', 0.5, 1.05, cream, 0, 1.24, -0.22, 0.14, 0, 0, 1.08, 1, 0.26);
  // Golden racing wings sweeping out left & right!
  for (const sx of [-1, 1]) {
    b.box('glossy', 0.92, 0.16, 0.42, gold, sx * 1.12, 1.56, -0.45, 0.2, sx * -0.25, sx * 0.32);
    b.box('glossy', 0.62, 0.12, 0.28, red, sx * 1.28, 1.78, -0.52, 0.2, sx * -0.25, sx * 0.45);
    // Giant side rocket booster pods!
    b.cyl('glossy', 0.26, 0.22, 1.16, steel, sx * 1.16, 0.88, -0.24, 14, -0.42, 0, 0);
    b.cone('glossy', 0.26, 0.44, red, sx * 1.16, 1.52, -0.5, 14, -0.42, 0, 0);
    b.torus('glossy', 0.25, 0.035, gold, sx * 1.16, 0.9, -0.25, Math.PI / 2 - 0.42, 0, 0);
    b.cyl('matte', 0.2, 0.3, 0.26, 0x3b4450, sx * 1.16, 0.32, -0.02, 12, -0.42, 0, 0);
  }
  // Golden halo antenna crest + glowing beacon
  b.cyl('glossy', 0.03, 0.05, 0.56, gold, 0, 2.48, -0.52, 8);
  b.sphere('emissive', 0.11, 0xffd24a, 0, 2.78, -0.52, 1, 1, 1, 10);
  // Armrest throttle sticks
  for (const sx of [-1, 1]) {
    b.cyl('glossy', 0.05, 0.05, 0.36, steel, sx * 0.84, 0.8, 0.32, 8, 0.3, 0, 0);
    b.sphere('glossy', 0.09, red, sx * 0.84, 0.98, 0.4, 1, 1, 1, 8);
  }
  return b.build();
}

function createRocketFlameDynamic(): DynamicRig {
  const group = new THREE.Group();
  const matOuter = new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.88 });
  const matInner = new THREE.MeshBasicMaterial({ color: 0xfff099 });
  const coneGeo = new THREE.ConeGeometry(0.19, 0.72, 10);
  const innerGeo = new THREE.ConeGeometry(0.1, 0.42, 8);

  const flames: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const f = new THREE.Group();
    f.position.set(sx * 1.16, 0.24, 0.04);
    f.rotation.x = Math.PI - 0.42;
    const outer = new THREE.Mesh(coneGeo, matOuter);
    outer.position.y = 0.26;
    const inner = new THREE.Mesh(innerGeo, matInner);
    inner.position.y = 0.18;
    f.add(outer, inner);
    group.add(f);
    flames.push(f);
  }

  return {
    group,
    update(time, _dt, funTimer, funDuration) {
      const boost = funTimer > 0 ? 1 + Math.sin((funTimer / funDuration) * Math.PI) * 1.4 : 0;
      const flicker = 0.75 + Math.sin(time * 24) * 0.18 + Math.cos(time * 17) * 0.12;
      flames.forEach((f, idx) => {
        const s = (0.45 + boost * 1.15) * flicker;
        f.scale.set(0.85 + boost * 0.25, s, 0.85 + boost * 0.25);
        f.visible = s > 0.15;
        f.rotation.z = Math.sin(time * 20 + idx * 1.7) * 0.06;
      });
    },
    dispose() {
      coneGeo.dispose();
      innerGeo.dispose();
      matOuter.dispose();
      matInner.dispose();
    },
  };
}

// ============================================================================
// 2. TURNED-OAK TEA TABLE (stackable parent!)
// ============================================================================

function buildTeaTable(): StaticGeoSet {
  const b = new GeoBatch();
  const oak = 0xbb7d46;
  const oakDark = 0x8a562a;
  const trim = 0xd9a772;
  const runner = 0xf7e7cb;
  const flower = 0xe87b64;

  // Beveled round tabletop (top surface at y = 0.94)
  b.cyl('matte', 0.96, 1.0, 0.09, oak, 0, 0.895, 0, 24);
  b.torus('matte', 0.97, 0.045, oakDark, 0, 0.895, 0, Math.PI / 2, 0, 0, 1, 1, 1, 24);
  b.cyl('matte', 0.82, 0.82, 0.018, trim, 0, 0.941, 0, 20);
  // Lacy woven cream runner band across center
  b.box('matte', 0.56, 0.016, 1.78, runner, 0, 0.944, 0);
  // Embroidered floral stitches near ends
  for (const sz of [-0.72, 0.72]) {
    b.sphere('matte', 0.045, flower, 0, 0.955, sz, 1, 0.35, 1, 8);
    b.sphere('matte', 0.032, 0x6ea665, 0.08, 0.952, sz, 1, 0.3, 1, 8);
    b.sphere('matte', 0.032, 0x6ea665, -0.08, 0.952, sz, 1, 0.3, 1, 8);
  }
  // Turned central pedestal column
  b.cyl('matte', 0.16, 0.18, 0.18, oakDark, 0, 0.78, 0, 14);
  b.sphere('matte', 0.22, oak, 0, 0.58, 0, 1, 0.78, 1, 14);
  b.cyl('matte', 0.11, 0.16, 0.36, oakDark, 0, 0.34, 0, 14);
  b.sphere('matte', 0.18, oak, 0, 0.16, 0, 1, 0.65, 1, 14);
  // Three gracefully arched feet
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const fx = Math.sin(a) * 0.42;
    const fz = Math.cos(a) * 0.42;
    b.capsule('matte', 0.075, 0.52, oakDark, fx * 0.76, 0.16, fz * 0.76, 0, a, 0.95, 1, 1, 1);
    b.sphere('matte', 0.085, trim, fx * 1.15, 0.06, fz * 1.15, 1.1, 0.75, 1.1, 10);
  }
  return b.build();
}

// ============================================================================
// 3. BUTTERED CARROT TEAPOT (stacks on tea_table or any surface!)
// ============================================================================

function buildCarrotTeapot(): StaticGeoSet {
  const b = new GeoBatch();
  const glaze = 0xf4c55b;
  const terra = 0xd86b3a;
  const leaf = 0x5ea157;
  const cream = 0xfff5de;

  // Glazed plump carrot-pot belly
  b.cyl('glossy', 0.15, 0.17, 0.04, cream, 0, 0.02, 0, 14);
  b.sphere('glossy', 0.22, glaze, 0, 0.2, 0, 1.06, 0.92, 1.06, 16);
  // Decorative orange stripe band
  b.torus('glossy', 0.222, 0.022, terra, 0, 0.21, 0, Math.PI / 2, 0, 0, 1, 1, 1, 18);
  // Fluted lid + adorable green leaf finial
  b.sphere('glossy', 0.145, cream, 0, 0.37, 0, 1, 0.52, 1, 14);
  b.cyl('matte', 0.022, 0.028, 0.07, leaf, 0, 0.45, 0, 8);
  b.sphere('matte', 0.055, leaf, 0.045, 0.48, 0, 1.2, 0.32, 0.7, 8, 0, 0, 0.45);
  b.sphere('matte', 0.045, leaf, -0.04, 0.47, 0.02, 1.1, 0.32, 0.65, 8, 0, 0.3, -0.4);
  // Curved spout (+X side)
  b.cyl('glossy', 0.036, 0.068, 0.24, terra, 0.24, 0.26, 0, 10, 0, 0, -0.78);
  b.sphere('glossy', 0.036, cream, 0.34, 0.34, 0, 1, 1, 1, 8);
  // C-shaped handle (-X side)
  b.torus('glossy', 0.125, 0.028, terra, -0.23, 0.23, 0, 0, 0, 0, 0.92, 1.1, 1, 14);
  return b.build();
}

// ============================================================================
// 4. CARVED CANOPY BED (Fancy)
// ============================================================================

function buildCanopyBed(): StaticGeoSet {
  const b = new GeoBatch();
  const rosewood = 0x6e3a32;
  const gold = 0xe3b853;
  const silk = 0xf8eed9;
  const velvet = 0xb84c63;
  const blush = 0xefc2c9;

  // Bed base rail frame
  b.box('matte', 2.08, 0.34, 2.66, rosewood, 0, 0.36, 0);
  // Quilted thick mattress + folded velvet duvet
  b.sphere('matte', 0.98, silk, 0, 0.66, 0.02, 1.0, 0.28, 1.28, 14);
  b.sphere('matte', 1.0, velvet, 0, 0.72, 0.44, 1.02, 0.26, 0.92, 14);
  b.box('matte', 2.02, 0.14, 0.36, blush, 0, 0.88, -0.34);
  // Gold embroidered border stripe across duvet
  b.box('glossy', 1.98, 0.04, 0.08, gold, 0, 0.92, 0.84);
  // Three plush pillows
  b.sphere('matte', 0.36, silk, -0.52, 0.96, -0.84, 1.18, 0.56, 0.72, 12, 0.2, 0.12, 0);
  b.sphere('matte', 0.36, silk, 0.52, 0.96, -0.84, 1.18, 0.56, 0.72, 12, 0.2, -0.12, 0);
  b.sphere('matte', 0.24, velvet, 0, 0.98, -0.62, 1.15, 0.72, 0.55, 10, 0.28, 0, 0);
  // Carved headboard
  b.capsule('matte', 0.42, 1.18, rosewood, 0, 1.16, -1.3, 0, 0, Math.PI / 2, 1, 1.32, 0.28);
  b.torus('glossy', 0.2, 0.032, gold, 0, 1.48, -1.24, 0, 0, 0, 1.1, 1, 1, 12);
  // Four tall turned canopy posts + golden finials
  for (const sx of [-1.04, 1.04]) {
    for (const sz of [-1.32, 1.32]) {
      b.cyl('matte', 0.068, 0.095, 2.58, rosewood, sx, 1.3, sz, 10);
      b.sphere('glossy', 0.095, gold, sx, 0.56, sz, 1.15, 0.8, 1.15, 8);
      b.sphere('glossy', 0.092, gold, sx, 2.02, sz, 1.15, 0.8, 1.15, 8);
      b.cone('glossy', 0.08, 0.24, gold, sx, 2.72, sz, 10);
      // Gathered silk drape corners!
      b.cyl('matte', 0.14, 0.22, 1.9, silk, sx * 0.91, 1.54, sz * 0.93, 10, 0, 0, 0, 0.85, 0.85);
      b.torus('glossy', 0.15, 0.028, gold, sx * 0.91, 1.05, sz * 0.93, Math.PI / 2, 0, 0);
    }
  }
  // Upper canopy frame rails & billowing velvet valances
  b.box('matte', 2.22, 0.14, 0.14, rosewood, 0, 2.54, -1.32);
  b.box('matte', 2.22, 0.14, 0.14, rosewood, 0, 2.54, 1.32);
  b.box('matte', 0.14, 0.14, 2.76, rosewood, -1.04, 2.54, 0);
  b.box('matte', 0.14, 0.14, 2.76, rosewood, 1.04, 2.54, 0);
  // Draped warm velvet-trimmed canopy roof (richer silhouette than a flat slab!)
  b.sphere('matte', 1.15, velvet, 0, 2.62, 0, 0.98, 0.24, 1.24, 14);
  b.sphere('glossy', 0.12, gold, 0, 2.92, 0, 1, 0.8, 1, 10);
  for (let i = -2; i <= 2; i++) {
    b.sphere('matte', 0.34, velvet, i * 0.42, 2.4, 1.32, 0.85, 0.62, 0.32, 10);
    b.sphere('matte', 0.34, velvet, i * 0.42, 2.4, -1.32, 0.85, 0.62, 0.32, 10);
  }
  return b.build();
}

// ============================================================================
// 5. CARROT CRYSTAL CHANDELIER (Fancy · Ceiling Mount!)
// Local origin (0,0,0) sits at ceiling plate; hangs down to y = -1.35
// ============================================================================

function buildCarrotChandelier(): StaticGeoSet {
  const b = new GeoBatch();
  const brass = 0xdba942;
  const brassDark = 0x9c6e1e;
  const carrotGlow = 0xffa63d;
  const crystalWarm = 0xffe49e;
  const flame = 0xfff3ad;
  const leaf = 0x5d9f56;

  // Sculpted ceiling medallion & chain links
  b.cyl('glossy', 0.34, 0.22, 0.1, brass, 0, -0.05, 0, 18);
  b.torus('glossy', 0.26, 0.04, brassDark, 0, -0.09, 0, Math.PI / 2, 0, 0, 1, 1, 1, 18);
  for (let k = 0; k < 5; k++) {
    b.torus('glossy', 0.055, 0.018, brass, 0, -0.18 - k * 0.11, 0, 0, (k % 2) * (Math.PI / 2), 0, 0.72, 1.15, 1, 10);
  }
  // Ornate central turned crystal & brass spindle hub
  b.sphere('glossy', 0.18, brass, 0, -0.76, 0, 1, 0.85, 1, 14);
  b.cyl('glossy', 0.11, 0.16, 0.22, brassDark, 0, -0.94, 0, 14);
  b.torus('glossy', 0.36, 0.032, brass, 0, -0.72, 0, Math.PI / 2, 0, 0, 1, 1, 1, 18);
  // Wide outer scrolled brass crown ring (generous readable silhouette!)
  b.torus('glossy', 0.88, 0.048, brass, 0, -0.96, 0, Math.PI / 2, 0, 0, 1, 1, 1, 28);
  b.torus('glossy', 0.88, 0.025, brassDark, 0, -1.03, 0, Math.PI / 2, 0, 0, 1, 1, 1, 24);

  // 6 glowing crystal carrot drops + scrolled arms + crystal bead swags + candles!
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rx = Math.sin(a) * 0.88;
    const rz = Math.cos(a) * 0.88;
    // Curved upward/outward brass arm
    b.cyl('glossy', 0.026, 0.03, 0.88, brass, rx * 0.5, -0.88, rz * 0.5, 8, Math.cos(a) * 1.44, 0, -Math.sin(a) * 1.44);
    b.sphere('glossy', 0.055, brassDark, rx * 0.52, -0.92, rz * 0.52, 1, 1, 1, 8);
    // Scalloped brass drip bobeche & cream candle
    b.cyl('glossy', 0.12, 0.06, 0.05, brass, rx, -0.89, rz, 12);
    b.cyl('matte', 0.05, 0.05, 0.26, 0xfff8e6, rx, -0.74, rz, 10);
    b.sphere('emissive', 0.068, flame, rx, -0.56, rz, 0.72, 1.45, 0.72, 8);
    // Faceted glowing carrot crystal prism hanging below each arm!
    b.cone('emissive', 0.105, 0.44, carrotGlow, rx, -1.24, rz, 6, Math.PI, 0, 0);
    b.sphere('glossy', 0.062, leaf, rx, -1.01, rz, 1.3, 0.55, 1.3, 8);
    // Sparkling crystal bead swag draping to the next arm!
    const nextA = ((i + 1) / 6) * Math.PI * 2;
    for (let s = 1; s <= 3; s++) {
      const f = s / 4;
      const sa = a + (nextA - a) * f;
      const sag = Math.sin(f * Math.PI) * 0.22;
      b.sphere('emissive', 0.042, crystalWarm, Math.sin(sa) * 0.82, -1.04 - sag, Math.cos(sa) * 0.82, 1, 1.15, 1, 6);
    }
  }
  // Grand central faceted carrot crystal finial pendant
  b.cone('emissive', 0.18, 0.68, carrotGlow, 0, -1.36, 0, 8, Math.PI, 0, 0);
  b.torus('glossy', 0.17, 0.03, brass, 0, -1.06, 0, Math.PI / 2, 0, 0, 1, 1, 1, 14);
  b.sphere('emissive', 0.085, crystalWarm, 0, -1.72, 0, 0.9, 1.25, 0.9, 8);
  return b.build();
}

// ============================================================================
// 6. PANCAKE-STACK BED (Silly · Squish & Syrup Bounce!)
// ============================================================================

function buildPancakeBedBase(): StaticGeoSet {
  const b = new GeoBatch();
  // Giant porcelain breakfast plate beneath the pancakes!
  b.cyl('glossy', 1.62, 1.42, 0.12, 0xfaf6f0, 0, 0.06, 0, 28);
  b.torus('glossy', 1.54, 0.065, 0x6ea3cf, 0, 0.13, 0, Math.PI / 2, 0, 0, 1, 1, 1, 28);
  return b.build();
}

function createPancakeStackDynamic(): DynamicRig {
  const group = new THREE.Group();
  const b = new GeoBatch();
  const cakeLight = 0xeab468;
  const cakeMid = 0xdd9f50;
  const cakeEdge = 0xc57f33;
  const syrup = 0x7b3a12;
  const butter = 0xffe86e;
  const berry = 0xc63653;

  // 4 fluffy stacked flapjacks (slightly offset for charm!)
  const layers = [
    { y: 0.25, rx: 1.26, rz: 1.38, ox: 0.0, oz: 0.0 },
    { y: 0.47, rx: 1.22, rz: 1.32, ox: 0.06, oz: -0.04 },
    { y: 0.69, rx: 1.18, rz: 1.28, ox: -0.05, oz: 0.05 },
    { y: 0.91, rx: 1.15, rz: 1.24, ox: 0.02, oz: -0.02 },
  ];
  layers.forEach((l, i) => {
    b.cyl('matte', l.rx, l.rx * 0.98, 0.19, i % 2 === 0 ? cakeLight : cakeMid, l.ox, l.y, l.oz, 24, 0, 0, 0, 1, l.rz / l.rx);
    b.torus('matte', l.rx * 0.98, 0.095, cakeEdge, l.ox, l.y, l.oz, Math.PI / 2, 0, 0, 1, l.rz / l.rx, 1, 24);
  });

  // Glossy pooled maple syrup glaze + adorable oozing drips!
  b.cyl('glossy', 0.92, 0.96, 0.045, syrup, 0.02, 1.015, -0.02, 22, 0, 0, 0, 1, 1.08);
  const dripAngles = [0.2, 1.1, 1.9, 2.7, 3.6, 4.5, 5.4];
  dripAngles.forEach((a, idx) => {
    const r = 1.16;
    const dx = Math.sin(a) * r;
    const dz = Math.cos(a) * r * 1.07;
    const len = 0.24 + (idx % 3) * 0.18;
    b.capsule('glossy', 0.085, len, syrup, dx, 0.96 - len * 0.55, dz, 0, 0, 0, 1, 1, 0.72);
    b.sphere('glossy', 0.095, syrup, dx, 0.94 - len, dz, 1, 0.9, 0.78, 10);
  });

  // Giant tilted pat of butter pillow!
  b.box('matte', 0.78, 0.24, 0.56, butter, 0.02, 1.14, -0.58, 0.08, 0.16, -0.06);
  // Two plump blueberries tucked beside the butter
  b.sphere('glossy', 0.12, 0x3b4978, -0.52, 1.08, -0.45, 1, 0.85, 1, 10);
  b.sphere('glossy', 0.11, berry, 0.56, 1.08, -0.32, 1.1, 0.9, 1.1, 10);
  // Cozy folded cream napkin tucked along one side
  b.box('matte', 0.36, 0.08, 0.82, 0xfcf2db, 0.82, 0.19, 0.82, 0, -0.45, 0);

  const geos = b.build();
  const mats = getDecorSharedMaterials();
  const stackPivot = new THREE.Group();
  stackPivot.position.set(0, 0.12, 0);
  group.add(stackPivot);

  (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((k) => {
    const geo = geos[k];
    if (!geo) return;
    const m = new THREE.Mesh(geo, mats[k]);
    m.position.y = -0.12;
    m.castShadow = true;
    m.receiveShadow = true;
    stackPivot.add(m);
  });

  return {
    group,
    update(_time, _dt, funTimer, funDuration) {
      if (funTimer > 0 && funDuration > 0) {
        const t = 1 - funTimer / funDuration;
        // Classic damped jelly pancake squish-boing!
        const decay = Math.exp(-t * 4.5);
        const wave = Math.sin(t * Math.PI * 6) * decay;
        const sy = 1 - wave * 0.32;
        const sxz = 1 + wave * 0.22;
        stackPivot.scale.set(sxz, Math.max(0.55, sy), sxz);
        stackPivot.rotation.z = Math.sin(t * Math.PI * 4) * decay * 0.07;
      } else {
        stackPivot.scale.set(1, 1, 1);
        stackPivot.rotation.z = 0;
      }
    },
    dispose() {
      geos.matte?.dispose();
      geos.glossy?.dispose();
      geos.emissive?.dispose();
    },
  };
}

// ============================================================================
// 7. SOUP BATHTUB & CAPTAIN DUCK (Ridiculous · Duck Salute!)
// ============================================================================

function buildSoupBathtubBase(): StaticGeoSet {
  const b = new GeoBatch();
  const porcelain = 0xfaf5ee;
  const brass = 0xdcae47;
  const broth = 0xf0852b;
  const carrotChunk = 0xe86122;
  const pea = 0x5ea64e;
  const noodle = 0xf6de8e;

  // 4 gleaming brass claw feet
  for (const sx of [-0.74, 0.74]) {
    for (const sz of [-0.46, 0.46]) {
      b.sphere('glossy', 0.14, brass, sx, 0.1, sz, 1.15, 0.72, 1.15, 10);
      b.cyl('glossy', 0.08, 0.09, 0.18, brass, sx, 0.19, sz, 10);
    }
  }
  // Curved clawfoot porcelain tub outer hull (flattened top so broth shines brilliantly!)
  b.cyl('glossy', 0.62, 0.46, 0.64, porcelain, 0, 0.56, 0, 24, 0, 0, 0, 1.72, 0.98);
  // Rolled rim lip
  b.torus('glossy', 0.62, 0.088, porcelain, 0, 0.88, 0, Math.PI / 2, 0, 0, 1.72, 0.98, 1, 26);
  // Warm brimming bright orange carrot soup surface (clearly above hull top!)
  b.cyl('glossy', 0.59, 0.58, 0.06, broth, 0, 0.89, 0, 24, 0, 0, 0, 1.7, 0.96);
  // Floating carrot coins, bright green peas & curly noodles!
  const coins = [
    [-0.58, 0.14],
    [-0.32, -0.22],
    [0.48, 0.24],
    [0.62, -0.14],
    [0.05, 0.3],
    [-0.12, -0.28],
  ];
  coins.forEach(([x, z]) => b.cyl('matte', 0.085, 0.085, 0.036, carrotChunk, x, 0.935, z, 10));
  const peas = [
    [-0.44, 0.02],
    [-0.18, 0.22],
    [0.34, -0.26],
    [0.72, 0.06],
    [0.18, -0.16],
    [-0.68, -0.18],
  ];
  peas.forEach(([x, z]) => b.sphere('glossy', 0.048, pea, x, 0.935, z, 1, 0.85, 1, 8));
  b.torus('matte', 0.14, 0.026, noodle, -0.46, 0.935, -0.14, Math.PI / 2, 0, 0.5, 1.2, 0.7, 1, 14);
  b.torus('matte', 0.12, 0.026, noodle, 0.56, 0.935, 0.05, Math.PI / 2, 0, -0.8, 1.3, 0.7, 1, 14);
  // Brass faucet gooseneck & ladle resting on the edge!
  b.cyl('glossy', 0.045, 0.05, 0.42, brass, -1.04, 1.06, 0, 10);
  b.torus('glossy', 0.14, 0.042, brass, -0.92, 1.24, 0, 0, 0, Math.PI / 2, 1, 1, 1, 12);
  b.cyl('glossy', 0.035, 0.035, 0.22, brass, -0.88, 1.06, -0.22, 8);
  b.cyl('glossy', 0.035, 0.035, 0.22, brass, -0.88, 1.06, 0.22, 8);
  return b.build();
}

function createDuckCaptainDynamic(): DynamicRig {
  const group = new THREE.Group();
  const b = new GeoBatch();
  const yellow = 0xffe042;
  const beak = 0xf27024;
  const navy = 0x1e3357;
  const gold = 0xf2c249;
  const white = 0xffffff;
  const dark = 0x1c1c1c;

  // Plump rubber duck body
  b.sphere('glossy', 0.24, yellow, 0, 0.15, 0, 1.02, 0.82, 1.24, 14);
  // Tail flick
  b.cone('glossy', 0.12, 0.2, yellow, 0, 0.22, -0.28, 10, -0.85, 0, 0);
  // Wings
  for (const sx of [-1, 1]) {
    b.sphere('glossy', 0.11, 0xf2cd2c, sx * 0.22, 0.18, -0.02, 0.45, 0.72, 1.2, 10, 0, sx * -0.15, sx * 0.22);
  }
  // Head + serious eyes + bright bill
  b.sphere('glossy', 0.17, yellow, 0, 0.39, 0.13, 1, 0.96, 1.02, 14);
  b.sphere('glossy', 0.085, beak, 0, 0.36, 0.31, 1.28, 0.55, 1.15, 10);
  for (const sx of [-0.075, 0.075]) {
    b.sphere('glossy', 0.028, dark, sx, 0.42, 0.26, 1, 1, 1, 8);
    // Tiny determined captain eyebrows!
    b.box('matte', 0.06, 0.016, 0.018, 0x473619, sx, 0.46, 0.26, 0, 0, sx > 0 ? -0.32 : 0.32);
  }
  // Crisp Captain's Peaked Sailor Hat!
  b.cyl('matte', 0.19, 0.15, 0.08, white, 0, 0.54, 0.12, 14);
  b.cyl('matte', 0.155, 0.155, 0.045, navy, 0, 0.505, 0.12, 14);
  b.box('glossy', 0.22, 0.028, 0.16, navy, 0, 0.495, 0.25, 0.18, 0, 0);
  b.sphere('glossy', 0.036, gold, 0, 0.54, 0.28, 1, 1, 0.6, 8);
  // Tiny red bowtie!
  b.cone('matte', 0.045, 0.07, 0xd63c3c, -0.04, 0.28, 0.24, 6, 0, 0, Math.PI / 2);
  b.cone('matte', 0.045, 0.07, 0xd63c3c, 0.04, 0.28, 0.24, 6, 0, 0, -Math.PI / 2);

  const geos = b.build();
  const mats = getDecorSharedMaterials();
  const duckPivot = new THREE.Group();
  duckPivot.position.set(0.16, 0.84, 0.02);
  duckPivot.rotation.y = -0.55;
  group.add(duckPivot);

  (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((k) => {
    const geo = geos[k];
    if (!geo) return;
    const m = new THREE.Mesh(geo, mats[k]);
    m.castShadow = true;
    duckPivot.add(m);
  });

  // Floating soup bubble rings (expand upward during salute!)
  const bubbleGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xffe8c2, transparent: true, opacity: 0.72 });
  const bubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const bm = new THREE.Mesh(bubbleGeo, bubbleMat);
    bm.position.set(-0.3 + i * 0.22, 0.9, (i % 2 === 0 ? 1 : -1) * 0.22);
    group.add(bm);
    bubbles.push(bm);
  }

  return {
    group,
    update(time, _dt, funTimer, funDuration) {
      const bob = Math.sin(time * 2.4) * 0.025;
      const sway = Math.cos(time * 1.9) * 0.06;
      if (funTimer > 0 && funDuration > 0) {
        const t = 1 - funTimer / funDuration;
        // Hop out of the broth, spin salute & splash back down!
        const hop = Math.sin(t * Math.PI) * 0.42;
        duckPivot.position.y = 0.84 + hop;
        duckPivot.rotation.y = -0.55 + Math.sin(t * Math.PI * 2) * 0.65;
        duckPivot.rotation.x = Math.sin(t * Math.PI * 4) * 0.22;
        duckPivot.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.16);
      } else {
        duckPivot.position.y = 0.84 + bob;
        duckPivot.rotation.y = -0.55 + sway * 1.5;
        duckPivot.rotation.x = sway * 0.6;
        duckPivot.scale.setScalar(1);
      }

      bubbles.forEach((bm, idx) => {
        const speed = funTimer > 0 ? 2.4 : 0.65;
        const p = (time * speed + idx * 0.27) % 1;
        bm.position.y = 0.88 + p * (funTimer > 0 ? 0.68 : 0.26);
        const s = (1 - p) * (funTimer > 0 ? 1.5 : 0.85);
        bm.scale.setScalar(Math.max(0.01, s));
      });
    },
    dispose() {
      geos.matte?.dispose();
      geos.glossy?.dispose();
      geos.emissive?.dispose();
      bubbleGeo.dispose();
      bubbleMat.dispose();
    },
  };
}

// ============================================================================
// 8. MARSHMALLOW VOLCANO HEARTH (Unhinged · Found Only · Erupts Marshmallows!)
// ============================================================================

function buildVolcanoBase(): StaticGeoSet {
  const b = new GeoBatch();
  const stone = 0x675750;
  const stoneLight = 0x867268;
  const stoneDark = 0x4b3d37;
  const lava = 0xff702b;
  const lavaGlow = 0xffc645;
  const frosting = 0xfff3e6;

  // Rounded hearthstone base apron
  b.cyl('matte', 1.48, 1.56, 0.22, stoneLight, 0, 0.11, 0, 18, 0, 0, 0, 1.05, 0.92);
  // Sculpted chunky volcano cone silhouette
  b.cyl('matte', 0.56, 1.32, 1.85, stone, 0, 1.12, 0, 14, 0, 0, 0, 1.04, 0.92);
  // Stepped chunky rock ridges around the flank
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const rx = Math.sin(a) * 0.96;
    const rz = Math.cos(a) * 0.84;
    b.sphere('matte', 0.38, i % 2 === 0 ? stoneDark : stoneLight, rx, 0.62 + (i % 2) * 0.18, rz, 1.1, 1.25, 0.9, 9);
  }
  // Glowing cozy hearth opening at the front (+Z)
  b.cyl('emissive', 0.42, 0.44, 0.46, lava, 0, 0.48, 0.72, 12, Math.PI / 2, 0, 0, 1.05, 0.48);
  b.sphere('emissive', 0.28, lavaGlow, 0, 0.44, 0.88, 1.1, 0.82, 0.32, 10);
  // Glowing hot marshmallow crater rim & drippy glaze streaks!
  b.torus('matte', 0.55, 0.13, stoneDark, 0, 2.04, 0, Math.PI / 2, 0, 0, 1.04, 0.92, 1, 16);
  b.cyl('emissive', 0.46, 0.46, 0.08, lava, 0, 2.04, 0, 14, 0, 0, 0, 1.04, 0.92);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.1;
    const dx = Math.sin(a) * 0.68;
    const dz = Math.cos(a) * 0.6;
    b.capsule('glossy', 0.095, 0.48 + (i % 2) * 0.22, i % 2 === 0 ? frosting : lavaGlow, dx, 1.66, dz, 0.24 * Math.cos(a), 0, -0.24 * Math.sin(a));
  }
  // Cute wooden roasting stick leaning against the side!
  b.cyl('matte', 0.025, 0.03, 1.1, 0x8f5b34, 1.04, 0.65, 0.42, 8, -0.22, 0, 0.42);
  b.cyl('matte', 0.085, 0.085, 0.12, frosting, 0.8, 1.16, 0.54, 10, -0.22, 0, 0.42);
  return b.build();
}

function createMarshmallowEruptDynamic(): DynamicRig {
  const group = new THREE.Group();
  const mallGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10);
  const mallWhite = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.72 });
  const mallToasted = new THREE.MeshStandardMaterial({ color: 0xf0be86, roughness: 0.76 });

  interface Puff {
    mesh: THREE.Mesh;
    vx: number;
    vz: number;
    speed: number;
    phase: number;
    rotSpeed: number;
  }
  const puffs: Puff[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const m = new THREE.Mesh(mallGeo, i % 3 === 0 ? mallToasted : mallWhite);
    m.position.set(0, 2.08, 0);
    m.castShadow = true;
    group.add(m);
    puffs.push({
      mesh: m,
      vx: Math.sin(a) * (0.55 + (i % 3) * 0.22),
      vz: Math.cos(a) * (0.55 + (i % 3) * 0.22),
      speed: 0.55 + (i % 4) * 0.12,
      phase: i * 0.11,
      rotSpeed: 2.2 + (i % 3) * 1.1,
    });
  }

  return {
    group,
    update(time, _dt, funTimer, funDuration) {
      const erupting = funTimer > 0 && funDuration > 0;
      puffs.forEach((p, i) => {
        if (erupting) {
          const t = Math.min(1, 1 - funTimer / funDuration + (i % 3) * 0.08);
          const height = Math.max(0, 2.1 + t * 2.7 - t * t * 3.1);
          p.mesh.position.set(p.vx * t * 2.2, height, p.vz * t * 2.2);
          p.mesh.rotation.set(time * p.rotSpeed, time * p.rotSpeed * 0.7, i);
          p.mesh.scale.setScalar(1.18 + Math.sin(t * Math.PI) * 0.45);
          p.mesh.visible = height > 0.12;
        } else {
          // Gentle cozy simmer — 3 marshmallows float & bob out of the crater
          const cycle = (time * p.speed + p.phase) % 1;
          const visible = i < 4;
          p.mesh.visible = visible;
          if (visible) {
            p.mesh.position.set(p.vx * 0.35 * cycle, 2.08 + cycle * 0.72, p.vz * 0.35 * cycle);
            p.mesh.rotation.set(time * 0.8 + i, time * 1.1, 0);
            p.mesh.scale.setScalar(Math.sin(cycle * Math.PI) * 0.95);
          }
        }
      });
    },
    dispose() {
      mallGeo.dispose();
      mallWhite.dispose();
      mallToasted.dispose();
    },
  };
}

// ============================================================================
// TEMPLATE CACHE (Builds each unique model geometry exactly ONCE!)
// ============================================================================

const templateCache = new Map<string, DecorModelTemplate>();

export function getDecorModelTemplate(itemId: string, variant = 0): DecorModelTemplate {
  const safeVariant = itemId === 'plush_sofa' ? Math.max(0, Math.min(2, variant)) : 0;
  const key = `${itemId}__v${safeVariant}`;
  const existing = templateCache.get(key);
  if (existing) return existing;

  let tpl: DecorModelTemplate;
  switch (itemId) {
    case 'plush_sofa':
      if (safeVariant === 1) {
        tpl = { key, staticGeos: buildVelvetCrownThroneLv1(), hasDynamic: false };
      } else if (safeVariant === 2) {
        tpl = {
          key,
          staticGeos: buildRocketThroneLv2(),
          hasDynamic: true,
          defaultFunAnim: 'rocket_boost',
          buildDynamic: createRocketFlameDynamic,
        };
      } else {
        tpl = { key, staticGeos: buildPlushSofaLv0(), hasDynamic: false };
      }
      break;
    case 'tea_table':
      tpl = { key, staticGeos: buildTeaTable(), hasDynamic: false };
      break;
    case 'carrot_teapot':
      tpl = { key, staticGeos: buildCarrotTeapot(), hasDynamic: false };
      break;
    case 'canopy_bed':
      tpl = { key, staticGeos: buildCanopyBed(), hasDynamic: false };
      break;
    case 'carrot_chandelier':
      tpl = { key, staticGeos: buildCarrotChandelier(), hasDynamic: false };
      break;
    case 'pancake_bed':
      tpl = {
        key,
        staticGeos: buildPancakeBedBase(),
        hasDynamic: true,
        defaultFunAnim: 'squish',
        buildDynamic: createPancakeStackDynamic,
      };
      break;
    case 'soup_bathtub':
      tpl = {
        key,
        staticGeos: buildSoupBathtubBase(),
        hasDynamic: true,
        defaultFunAnim: 'duck_salute',
        buildDynamic: createDuckCaptainDynamic,
      };
      break;
    case 'volcano_fireplace':
      tpl = {
        key,
        staticGeos: buildVolcanoBase(),
        hasDynamic: true,
        defaultFunAnim: 'marshmallow_erupt',
        buildDynamic: createMarshmallowEruptDynamic,
      };
      break;
    default: {
      const extra =
        buildExtraDecorTemplate(itemId) ??
        buildCatalog100ModelA(itemId) ??
        buildCatalog100ModelB(itemId);
      tpl = extra ?? { key, staticGeos: buildCarrotTeapot(), hasDynamic: false };
      break;
    }
  }

  templateCache.set(key, tpl);
  return tpl;
}

/** Instantiates a standalone preview/selected mesh group using shared materials (zero extra lights!). */
export function buildStandaloneDecorGroup(itemId: string, variant = 0, colorHex = 0xffffff): {
  group: THREE.Group;
  dynamic: DynamicRig | null;
  dispose: () => void;
} {
  const tpl = getDecorModelTemplate(itemId, variant);
  const shared = getDecorSharedMaterials();
  const group = new THREE.Group();
  const tintMaterials: THREE.MeshStandardMaterial[] = [];

  (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((bucket) => {
    const geo = tpl.staticGeos[bucket];
    if (!geo) return;
    let mat = shared[bucket];
    if (bucket !== 'emissive' && colorHex !== 0xffffff) {
      mat = shared[bucket].clone();
      mat.color.setHex(colorHex);
      tintMaterials.push(mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = bucket !== 'emissive';
    mesh.receiveShadow = bucket !== 'emissive';
    group.add(mesh);
  });

  const dynamic = tpl.buildDynamic ? tpl.buildDynamic() : null;
  if (dynamic) {
    group.add(dynamic.group);
  }

  return {
    group,
    dynamic,
    dispose() {
      dynamic?.dispose();
      for (const m of tintMaterials) m.dispose();
    },
  };
}
