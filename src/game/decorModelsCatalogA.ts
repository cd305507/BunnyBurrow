import * as THREE from 'three';
import { DecorFunAnim } from './decorCatalog';
import {
  BucketKind,
  DecorModelTemplate,
  DynamicRig,
  GeoBatch,
  getDecorSharedMaterials,
} from './decorModels';

// ============================================================================
// 50 NEW 3D FURNITURE MODELS — PART A (Seating · Beds · Tables · Lights · Plants)
// Vertex-color merged via GeoBatch · Zero added lights · Distinct multi-part silhouettes
// ============================================================================

function makeAnimatedTemplate(
  id: string,
  staticBatch: GeoBatch | null,
  dynBatchFactory: () => GeoBatch,
  anim: DecorFunAnim,
  pivotY = 0,
): DecorModelTemplate {
  const staticGeos = staticBatch
    ? staticBatch.build()
    : { matte: null, glossy: null, emissive: null };
  return {
    key: `${id}__v0`,
    staticGeos,
    hasDynamic: true,
    defaultFunAnim: anim,
    buildDynamic(): DynamicRig {
      const group = new THREE.Group();
      const pivot = new THREE.Group();
      pivot.position.y = pivotY;
      const geos = dynBatchFactory().build();
      const tracked: THREE.BufferGeometry[] = [];
      const mats = getDecorSharedMaterials();
      (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((k) => {
        const g = geos[k];
        if (!g) return;
        tracked.push(g);
        const m = new THREE.Mesh(g, mats[k]);
        m.castShadow = k !== 'emissive';
        m.receiveShadow = k !== 'emissive';
        pivot.add(m);
      });
      group.add(pivot);
      return {
        group,
        update(time, _dt, funTimer, funDuration) {
          const active = funTimer > 0 && funDuration > 0;
          const p = active ? 1 - funTimer / funDuration : 0;
          if (anim === 'squish') {
            const s = active ? Math.sin(p * Math.PI * 3) * 0.24 : Math.sin(time * 2.1) * 0.025;
            pivot.scale.set(1 + s * 0.7, 1 - s, 1 + s * 0.7);
          } else if (anim === 'spin_bounce') {
            pivot.rotation.y = active ? p * Math.PI * 4 : Math.sin(time * 1.4) * 0.08;
            pivot.position.y = pivotY + (active ? Math.abs(Math.sin(p * Math.PI * 3)) * 0.28 : 0);
          } else if (anim === 'wiggle_wave') {
            const amp = active ? 0.22 : 0.04;
            const freq = active ? 14 : 2.2;
            pivot.rotation.z = Math.sin(time * freq) * amp;
            pivot.position.y = pivotY + (active ? Math.abs(Math.sin(time * freq)) * 0.08 : 0);
          } else if (anim === 'ufo_hover') {
            pivot.position.y = pivotY + Math.sin(time * (active ? 8 : 2.2)) * (active ? 0.22 : 0.07) + (active ? 0.16 : 0.04);
            pivot.rotation.y = active ? p * Math.PI * 2 : Math.sin(time * 0.9) * 0.06;
          } else if (anim === 'shy_hide') {
            const duck = active ? Math.sin(p * Math.PI) * 0.28 : 0;
            pivot.scale.set(1 + duck * 0.25, 1 - duck * 0.65, 1 + duck * 0.25);
          } else {
            // sparkle_sway / gentle shimmer
            pivot.rotation.y = Math.sin(time * (active ? 7 : 1.6)) * (active ? 0.35 : 0.06);
            pivot.scale.setScalar(1 + (active ? Math.sin(p * Math.PI * 4) * 0.08 : 0));
          }
        },
        dispose() {
          for (const g of tracked) g.dispose();
        },
      };
    },
  };
}

function staticTpl(id: string, b: GeoBatch): DecorModelTemplate {
  return { key: `${id}__v0`, staticGeos: b.build(), hasDynamic: false };
}

// ============================================================================
// 1. SEATING (10 items)
// ============================================================================

function buildRockingChair(): DecorModelTemplate {
  const b = new GeoBatch();
  const oak = 0xb8763e;
  const oakD = 0x8a5226;
  const pad = 0xf5dfbd;
  // Curved wooden rockers
  for (const sx of [-0.42, 0.42]) {
    b.torus('matte', 0.95, 0.04, oakD, sx, 0.98, 0, 0, Math.PI / 2, 0, 0.55, 0.32, 1, 14);
    b.cyl('matte', 0.036, 0.036, 0.48, oak, sx, 0.32, -0.28, 8);
    b.cyl('matte', 0.036, 0.036, 0.48, oak, sx, 0.32, 0.28, 8);
    // Curved armrests
    b.capsule('matte', 0.04, 0.52, oak, sx, 0.72, 0.02, Math.PI / 2, 0, 0);
    b.cyl('matte', 0.03, 0.03, 0.24, oak, sx, 0.58, 0.24, 8);
  }
  // Seat & plush quilted pad
  b.box('matte', 0.86, 0.08, 0.74, oak, 0, 0.48, 0);
  b.sphere('matte', 0.38, pad, 0, 0.56, 0.02, 1.05, 0.24, 0.88, 12);
  // Slatted spindle backrest
  b.cyl('matte', 0.04, 0.04, 0.72, oakD, -0.38, 0.84, -0.34, 8, -0.14);
  b.cyl('matte', 0.04, 0.04, 0.72, oakD, 0.38, 0.84, -0.34, 8, -0.14);
  b.capsule('matte', 0.065, 0.74, oak, 0, 1.16, -0.4, 0, 0, Math.PI / 2);
  for (let i = -2; i <= 2; i++) {
    b.cyl('matte', 0.022, 0.022, 0.62, oak, i * 0.14, 0.82, -0.36, 6, -0.14);
  }
  return staticTpl('rocking_chair', b);
}

function buildWindowBench(): DecorModelTemplate {
  const b = new GeoBatch();
  const wood = 0x8d623b;
  const woodL = 0xb58352;
  const sage = 0x7eb28a;
  const cream = 0xf8eed9;
  b.box('matte', 2.05, 0.46, 0.78, wood, 0, 0.26, 0);
  b.box('matte', 1.88, 0.34, 0.05, woodL, 0, 0.26, 0.38);
  b.box('matte', 2.12, 0.07, 0.84, woodL, 0, 0.52, 0);
  // Tufted bench cushion
  b.sphere('matte', 0.88, sage, 0, 0.62, 0, 1.15, 0.14, 0.44, 14);
  // Two rolled bolster pillows
  b.capsule('matte', 0.12, 0.44, cream, -0.86, 0.72, 0, Math.PI / 2, 0, 0);
  b.capsule('matte', 0.12, 0.44, cream, 0.86, 0.72, 0, Math.PI / 2, 0, 0);
  b.sphere('matte', 0.18, 0xe89b79, 0, 0.76, -0.14, 1.25, 0.85, 0.55, 10);
  return staticTpl('window_bench', b);
}

function buildToadstoolOttoman(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.26, 0.34, 0.36, 0xf6ead4, 0, 0.18, 0, 16);
  b.sphere('matte', 0.54, 0xd44c44, 0, 0.42, 0, 1.04, 0.56, 1.04, 18);
  b.cyl('matte', 0.48, 0.48, 0.05, 0xead8be, 0, 0.34, 0, 16);
  // Cream polka dots on mushroom cap
  const spots: Array<[number, number, number]> = [
    [0, 0.71, 0],
    [0.3, 0.62, 0.18],
    [-0.32, 0.6, 0.14],
    [0.12, 0.62, -0.32],
    [-0.22, 0.61, -0.26],
    [0.36, 0.52, -0.14],
    [-0.08, 0.58, 0.36],
  ];
  for (const [x, y, z] of spots) {
    b.sphere('matte', 0.085, 0xfff5e2, x, y, z, 1, 0.45, 1, 10);
  }
  return staticTpl('toadstool_ottoman', b);
}

function buildLodgeChaise(): DecorModelTemplate {
  const b = new GeoBatch();
  const velvet = 0x8f3045;
  const velvetD = 0x6b1f31;
  const gold = 0xe2b857;
  // Turned brass legs
  for (const [x, z] of [[-0.92, -0.36], [0.92, -0.36], [-0.92, 0.36], [0.92, 0.36]]) {
    b.cyl('glossy', 0.05, 0.03, 0.28, gold, x, 0.14, z, 10);
  }
  b.box('matte', 2.02, 0.14, 0.86, 0x5c361e, 0, 0.32, 0);
  // Plush lounge cushion
  b.sphere('matte', 0.94, velvet, 0, 0.48, 0, 1.06, 0.18, 0.46, 14);
  // Swooping high back on left side
  b.capsule('matte', 0.24, 0.72, velvetD, -0.82, 0.78, -0.18, 0, 0, 0.32, 1, 1, 0.75);
  b.capsule('matte', 0.22, 0.92, velvet, -0.36, 0.76, -0.34, 0, 0, Math.PI / 2, 1, 0.85, 0.55);
  // Rolled armrest bolster
  b.capsule('matte', 0.14, 0.62, gold, -0.94, 0.68, 0, Math.PI / 2, 0, 0);
  b.sphere('matte', 0.16, 0xf7e7c8, -0.58, 0.68, -0.05, 1, 0.75, 0.6, 10);
  return staticTpl('lodge_chaise', b);
}

function buildPeacockChair(): DecorModelTemplate {
  const b = new GeoBatch();
  const rattan = 0xdfb777;
  const rattanD = 0xb88b48;
  const cushion = 0xe896b3;
  // Hourglass woven base
  b.cyl('matte', 0.42, 0.5, 0.44, rattanD, 0, 0.22, 0, 16);
  b.torus('matte', 0.46, 0.04, rattan, 0, 0.44, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  b.sphere('matte', 0.44, cushion, 0, 0.52, 0.04, 1, 0.28, 0.95, 14);
  // Dramatic fan peacock backrest with radial spokes
  b.torus('matte', 0.68, 0.055, rattan, 0, 1.04, -0.26, 0, 0, 0, 1.02, 1.12, 0.5, 22);
  b.torus('matte', 0.46, 0.035, rattanD, 0, 1.02, -0.26, 0, 0, 0, 1, 1.08, 0.5, 18);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.28;
    b.cyl('matte', 0.02, 0.02, 0.72, rattan, Math.sin(a) * 0.34, 1.04 + Math.cos(a) * 0.18, -0.26, 6, 0, 0, -a);
  }
  // Curved rattan arms
  b.torus('matte', 0.24, 0.04, rattan, -0.44, 0.66, 0.06, 0, Math.PI / 2, 0, 1, 0.8, 1, 12);
  b.torus('matte', 0.24, 0.04, rattan, 0.44, 0.66, 0.06, 0, Math.PI / 2, 0, 1, 0.8, 1, 12);
  return staticTpl('peacock_chair', b);
}

function buildBistroStool(): DecorModelTemplate {
  const b = new GeoBatch();
  const brass = 0xd9aa4e;
  const berry = 0xd15a6e;
  const cream = 0xfff3de;
  b.cyl('glossy', 0.28, 0.34, 0.07, brass, 0, 0.035, 0, 16);
  b.cyl('glossy', 0.055, 0.065, 0.72, brass, 0, 0.38, 0, 12);
  b.torus('glossy', 0.26, 0.026, brass, 0, 0.28, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  b.cyl('matte', 0.36, 0.34, 0.14, berry, 0, 0.78, 0, 18);
  b.torus('matte', 0.35, 0.032, cream, 0, 0.78, 0, Math.PI / 2, 0, 0, 1, 1, 1, 18);
  b.sphere('matte', 0.34, berry, 0, 0.84, 0, 1, 0.24, 1, 14);
  return staticTpl('bistro_stool', b);
}

function buildPumpkinPouf(): DecorModelTemplate {
  return makeAnimatedTemplate('pumpkin_pouf', null, () => {
    const b = new GeoBatch();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const col = i % 2 === 0 ? 0xe8782c : 0xd96620;
      b.sphere('matte', 0.34, col, Math.sin(a) * 0.22, 0.3, Math.cos(a) * 0.22, 0.85, 0.85, 0.85, 12);
    }
    b.cyl('matte', 0.05, 0.08, 0.2, 0x5a9449, 0, 0.58, 0, 8, 0.18, 0, 0.12);
    b.torus('matte', 0.1, 0.025, 0x70ad59, 0.1, 0.62, 0.05, 0.5, 0.4, 0, 1, 1, 1, 10);
    return b;
  }, 'squish', 0);
}

function buildSpringCarrotChair(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.42, 0.48, 0.1, 0x5b6978, 0, 0.05, 0, 16);
  return makeAnimatedTemplate('spring_carrot_chair', base, () => {
    const b = new GeoBatch();
    for (let i = 0; i < 4; i++) {
      b.torus('glossy', 0.18, 0.035, 0xcad3dc, 0, 0.16 + i * 0.12, 0, Math.PI / 2, 0, 0.15, 1, 1, 1, 14);
    }
    b.sphere('matte', 0.46, 0xf07c29, 0, 0.72, 0, 1.15, 0.52, 0.95, 14);
    b.cone('matte', 0.32, 0.52, 0xe86c1c, 0, 0.72, 0.44, 12, Math.PI / 2);
    for (const dx of [-0.14, 0, 0.14]) {
      b.capsule('matte', 0.06, 0.28, 0x56a856, dx, 1.02, -0.34, -0.25, 0, dx * 1.4);
    }
    return b;
  }, 'spin_bounce', 0);
}

function buildRoyalLitterSofa(): DecorModelTemplate {
  const base = new GeoBatch();
  const gold = 0xe8bc54;
  base.torus('glossy', 0.58, 0.055, gold, 0, 0.06, 0, Math.PI / 2, 0, 0, 1, 1, 1, 20);
  base.cyl('glossy', 0.055, 0.065, 1.85, gold, 0, 0.96, -0.58, 10);
  base.torus('glossy', 0.42, 0.045, gold, 0, 1.72, -0.18, 0, Math.PI / 2, 0, 1, 1, 1, 14);
  return makeAnimatedTemplate('royal_litter_sofa', base, () => {
    const b = new GeoBatch();
    b.torus('glossy', 0.64, 0.05, 0xf2c95c, 0, 0.92, 0.04, 0, 0, 0, 1.05, 1.12, 0.65, 22);
    for (const [x, y, z, r] of [
      [0, 0.58, 0.04, 0.36],
      [-0.3, 0.62, 0.02, 0.28],
      [0.3, 0.62, 0.02, 0.28],
      [-0.18, 0.78, -0.16, 0.26],
      [0.18, 0.78, -0.16, 0.26],
    ]) {
      b.sphere('matte', r, 0xf2f8ff, x, y, z, 1.1, 0.78, 0.95, 12);
    }
    b.sphere('matte', 0.16, 0xf7b2c4, 0.16, 0.78, 0.08, 1, 0.85, 0.7, 10);
    return b;
  }, 'wiggle_wave', 0);
}

function buildGiantTeacupChair(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.96, 0.72, 0.12, 0xfbf8f1, 0, 0.06, 0, 22);
  base.torus('glossy', 0.95, 0.032, 0xf2c557, 0, 0.11, 0, Math.PI / 2, 0, 0, 1, 1, 1, 22);
  return makeAnimatedTemplate('giant_teacup_chair', base, () => {
    const b = new GeoBatch();
    b.cyl('glossy', 0.76, 0.5, 0.72, 0x7cc2db, 0, 0.48, 0, 20);
    b.torus('glossy', 0.76, 0.045, 0xf2c557, 0, 0.84, 0, Math.PI / 2, 0, 0, 1, 1, 1, 20);
    // Giant curved cup handle
    b.torus('glossy', 0.26, 0.065, 0xf2c557, 0.78, 0.54, 0, 0, 0, 0, 1, 1.1, 1, 14);
    // Plush tea cushion inside
    b.sphere('matte', 0.62, 0xf7dfb8, 0, 0.62, 0, 1, 0.28, 1, 14);
    // Silver teaspoon armrest
    b.cyl('glossy', 0.035, 0.035, 0.92, 0xdce4ed, -0.58, 0.78, 0.14, 8, 0, 0, 0.35);
    return b;
  }, 'spin_bounce', 0);
}

// ============================================================================
// 2. BEDS (10 items)
// ============================================================================

function buildBunkBed(): DecorModelTemplate {
  const b = new GeoBatch();
  const pine = 0xb37944;
  const pineD = 0x875428;
  for (const sx of [-0.88, 0.88]) {
    for (const sz of [-1.14, 1.14]) {
      b.cyl('matte', 0.065, 0.065, 2.02, pineD, sx, 1.01, sz, 8);
    }
  }
  // Bottom & top bunk platforms + mattresses + quilts
  for (const [y, quilt] of [[0.38, 0x5d9b73], [1.34, 0xd96b59]] as Array<[number, number]>) {
    b.box('matte', 1.82, 0.14, 2.34, pine, 0, y, 0);
    b.box('matte', 1.68, 0.18, 2.18, 0xfcf5e6, 0, y + 0.16, 0);
    b.box('matte', 1.72, 0.14, 1.48, quilt, 0, y + 0.2, 0.34);
    b.sphere('matte', 0.26, 0xfff8eb, 0, y + 0.3, -0.78, 1.8, 0.52, 0.85, 10);
  }
  // Side ladder
  b.cyl('matte', 0.035, 0.035, 1.65, pineD, 0.96, 0.84, 0.55, 8);
  b.cyl('matte', 0.035, 0.035, 1.65, pineD, 0.96, 0.84, 0.95, 8);
  for (let r = 0; r < 5; r++) {
    b.cyl('matte', 0.025, 0.025, 0.42, pine, 0.96, 0.26 + r * 0.3, 0.75, 6, Math.PI / 2);
  }
  // Safety rail on top bunk
  b.box('matte', 0.06, 0.24, 1.45, pine, 0.88, 1.66, -0.22);
  return staticTpl('bunk_bed', b);
}

function buildDaybedTrundle(): DecorModelTemplate {
  const b = new GeoBatch();
  const cream = 0xf4e6cc;
  const blush = 0xe396a8;
  b.box('matte', 2.04, 0.36, 1.12, cream, 0, 0.22, 0);
  b.sphere('matte', 0.94, 0xfffaf0, 0, 0.48, 0, 1.06, 0.18, 0.54, 14);
  b.box('matte', 1.96, 0.16, 1.04, blush, 0, 0.54, 0.04);
  // Scalloped back + side arms
  for (let i = -3; i <= 3; i++) {
    b.sphere('matte', 0.24, cream, i * 0.28, 0.82, -0.54, 0.95, 1.15, 0.32, 10);
  }
  b.box('matte', 0.1, 0.62, 1.12, cream, -1.0, 0.58, 0);
  b.box('matte', 0.1, 0.62, 1.12, cream, 1.0, 0.58, 0);
  // Pastel scatter pillows
  for (const [x, col] of [[-0.58, 0xa8d5ba], [0, 0xf7d88b], [0.58, 0xc9b8e8]] as Array<[number, number]>) {
    b.sphere('matte', 0.22, col, x, 0.72, -0.26, 1.1, 0.95, 0.55, 10);
  }
  return staticTpl('daybed_trundle', b);
}

function buildChaletSleighBed(): DecorModelTemplate {
  const b = new GeoBatch();
  const walnut = 0x6c4226;
  const tartan = 0xb8423f;
  const pine = 0x3b6e4c;
  b.box('matte', 2.06, 0.34, 2.42, walnut, 0, 0.24, 0);
  // Sweeping curved sleigh headboard & footboard
  b.capsule('matte', 0.26, 1.62, walnut, 0, 1.02, -1.24, 0, 0, Math.PI / 2, 1, 1.1, 0.48);
  b.capsule('matte', 0.22, 1.62, walnut, 0, 0.7, 1.24, 0, 0, Math.PI / 2, 1, 0.95, 0.48);
  // Antler crest on headboard
  b.torus('matte', 0.34, 0.04, 0xd9c7a9, 0, 1.22, -1.24, 0, 0, 0, 1.4, 0.65, 0.5, 14);
  b.box('matte', 1.88, 0.24, 2.18, 0xfff5e4, 0, 0.52, 0);
  b.box('matte', 1.94, 0.22, 1.56, tartan, 0, 0.58, 0.3);
  b.box('matte', 1.96, 0.08, 0.34, pine, 0, 0.68, 0.72);
  b.sphere('matte', 0.34, 0xfaf0dd, -0.46, 0.76, -0.78, 1.2, 0.52, 0.74, 10);
  b.sphere('matte', 0.34, 0xfaf0dd, 0.46, 0.76, -0.78, 1.2, 0.52, 0.74, 10);
  return staticTpl('chalet_sleigh_bed', b);
}

function buildTreehouseHammock(): DecorModelTemplate {
  const b = new GeoBatch();
  const wood = 0x9c6838;
  const rope = 0xf5e7c8;
  // Curved arched wooden hammock stand
  b.box('matte', 0.22, 0.12, 2.48, wood, 0, 0.06, 0);
  b.box('matte', 1.32, 0.1, 0.16, wood, 0, 0.06, -1.16);
  b.box('matte', 1.32, 0.1, 0.16, wood, 0, 0.06, 1.16);
  b.cyl('matte', 0.075, 0.09, 1.18, wood, 0, 0.6, -1.18, 10, -0.32);
  b.cyl('matte', 0.075, 0.09, 1.18, wood, 0, 0.6, 1.18, 10, 0.32);
  // Draped hammock cradle
  b.sphere('matte', 0.85, rope, 0, 0.62, 0, 0.84, 0.24, 1.35, 16);
  b.box('matte', 1.16, 0.06, 0.08, wood, 0, 0.94, -1.04);
  b.box('matte', 1.16, 0.06, 0.08, wood, 0, 0.94, 1.04);
  // Starlight quilt & cushion
  b.sphere('matte', 0.54, 0x5c8ab5, 0, 0.68, 0.18, 1.1, 0.24, 1.15, 12);
  b.sphere('matte', 0.26, 0xffe484, 0, 0.78, -0.68, 1.35, 0.55, 0.85, 10);
  return staticTpl('treehouse_hammock', b);
}

function buildLilypadWaterbed(): DecorModelTemplate {
  return makeAnimatedTemplate('lilypad_waterbed', null, () => {
    const b = new GeoBatch();
    b.cyl('matte', 1.38, 1.32, 0.22, 0x4fa362, 0, 0.12, 0, 24);
    b.torus('matte', 1.34, 0.09, 0x3b854d, 0, 0.22, 0, Math.PI / 2, 0, 0, 1, 1, 1, 24);
    // Shimmering water-pad center
    b.cyl('glossy', 1.18, 1.18, 0.08, 0x76c98a, 0, 0.24, 0, 20);
    // Pink water-lily pillow
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.sphere('matte', 0.24, 0xf598ba, Math.sin(a) * 0.24, 0.4, -0.65 + Math.cos(a) * 0.24, 0.9, 0.55, 1.3, 10, 0, a);
    }
    b.sphere('emissive', 0.16, 0xffe066, 0, 0.44, -0.65, 1, 0.65, 1, 10);
    return b;
  }, 'squish', 0);
}

function buildLoafBreadBed(): DecorModelTemplate {
  return makeAnimatedTemplate('loaf_bread_bed', null, () => {
    const b = new GeoBatch();
    // Golden brioche crust
    b.capsule('matte', 0.68, 1.28, 0xd99543, 0, 0.44, 0, Math.PI / 2, 0, 0, 1.22, 0.85, 1);
    // Soft pale crumb top slices
    for (let i = -2; i <= 2; i++) {
      b.box('matte', 1.48, 0.14, 0.36, 0xfaecc8, 0, 0.68, i * 0.42);
    }
    // Giant melting butter pat blanket
    b.box('glossy', 0.96, 0.14, 0.88, 0xffe67a, 0, 0.78, 0.15, 0, 0.14, 0);
    // Cinnamon roll pillow
    b.cyl('matte', 0.3, 0.3, 0.16, 0xc47a35, 0, 0.82, -0.76, 14);
    b.torus('matte', 0.18, 0.045, 0xfff8eb, 0, 0.9, -0.76, Math.PI / 2, 0, 0, 1, 1, 1, 14);
    return b;
  }, 'squish', 0);
}

function buildFloralGazeboBed(): DecorModelTemplate {
  const b = new GeoBatch();
  const cream = 0xf2e8d8;
  const rose = 0xe37ba1;
  const leaf = 0x5ca35d;
  for (const sx of [-0.96, 0.96]) {
    for (const sz of [-1.18, 1.18]) {
      b.cyl('matte', 0.055, 0.055, 1.98, cream, sx, 0.99, sz, 8);
    }
    b.torus('matte', 1.18, 0.045, cream, sx, 1.96, 0, 0, Math.PI / 2, 0, 1, 0.28, 1, 14);
  }
  b.torus('matte', 0.96, 0.05, cream, 0, 1.96, -1.18, 0, 0, 0, 1, 0.35, 1, 14);
  b.torus('matte', 0.96, 0.05, cream, 0, 1.96, 1.18, 0, 0, 0, 1, 0.35, 1, 14);
  // Roses along the arch
  for (let i = -3; i <= 3; i++) {
    b.sphere('matte', 0.14, leaf, i * 0.3, 2.08 + Math.cos(i * 0.45) * 0.16, -1.16, 1.1, 0.8, 0.8, 8);
    b.sphere('matte', 0.11, i % 2 === 0 ? rose : 0xffb8cf, i * 0.3, 2.12 + Math.cos(i * 0.45) * 0.16, -1.1, 1, 1, 1, 8);
  }
  b.box('matte', 1.96, 0.32, 2.34, cream, 0, 0.28, 0);
  b.box('matte', 1.84, 0.24, 2.2, 0xfffaf2, 0, 0.52, 0);
  b.box('matte', 1.88, 0.22, 1.52, rose, 0, 0.58, 0.32);
  b.sphere('matte', 0.32, 0xfff8fc, -0.45, 0.74, -0.78, 1.2, 0.5, 0.72, 10);
  b.sphere('matte', 0.32, 0xfff8fc, 0.45, 0.74, -0.78, 1.2, 0.5, 0.72, 10);
  return staticTpl('floral_gazebo_bed', b);
}

function buildPirateBoatBed(): DecorModelTemplate {
  return makeAnimatedTemplate('pirate_boat_bed', null, () => {
    const b = new GeoBatch();
    // Painted skiff hull
    b.sphere('matte', 1.12, 0x4f7ea8, 0, 0.38, 0, 0.84, 0.42, 1.32, 16);
    b.torus('matte', 1.05, 0.08, 0x8a552e, 0, 0.62, 0, Math.PI / 2, 0, 0, 0.82, 1.24, 1, 20);
    // Striped cozy quilt inside
    b.sphere('matte', 0.86, 0xfaf2e1, 0, 0.54, 0, 0.82, 0.24, 1.18, 14);
    b.box('matte', 1.24, 0.14, 1.18, 0xd6684f, 0, 0.64, 0.24);
    b.sphere('matte', 0.3, 0xffe49e, 0, 0.76, -0.72, 1.45, 0.5, 0.75, 10);
    // Cute side oars
    b.cyl('matte', 0.03, 0.03, 1.35, 0xc48b52, -0.92, 0.56, 0.1, 8, Math.PI / 2, 0.12);
    b.cyl('matte', 0.03, 0.03, 1.35, 0xc48b52, 0.92, 0.56, 0.1, 8, Math.PI / 2, -0.12);
    return b;
  }, 'wiggle_wave', 0);
}

function buildNestEggBed(): DecorModelTemplate {
  return makeAnimatedTemplate('nest_egg_bed', null, () => {
    const b = new GeoBatch();
    const twig = 0x8c6137;
    const twigL = 0xb07c48;
    b.torus('matte', 1.18, 0.26, twig, 0, 0.32, 0, Math.PI / 2, 0, 0, 1, 1, 1, 20);
    b.torus('matte', 1.26, 0.16, twigL, 0, 0.5, 0, Math.PI / 2, 0, 0.08, 1, 1, 1, 18);
    b.cyl('matte', 1.08, 1.08, 0.34, 0xf5e9d3, 0, 0.22, 0, 18);
    // Plump robin-egg pillows
    for (const [x, z, col] of [
      [-0.4, -0.35, 0x8fd1d9],
      [0.42, -0.3, 0xffe39e],
      [0, 0.25, 0xf5b8c8],
      [-0.35, 0.35, 0xfff8eb],
    ] as Array<[number, number, number]>) {
      b.sphere('matte', 0.38, col, x, 0.52, z, 1.15, 0.65, 0.95, 12);
    }
    return b;
  }, 'shy_hide', 0);
}

function buildMoonCradleBed(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 1.38, 1.46, 0.14, 0x3b407d, 0, 0.07, 0, 22);
  return makeAnimatedTemplate('moon_cradle_bed', base, () => {
    const b = new GeoBatch();
    // Giant glowing crescent arch
    b.torus('emissive', 1.08, 0.18, 0xf5c74c, 0, 1.16, -0.45, 0, 0, 0.35, 1.15, 1.0, 0.65, 22);
    // Fluffy starlight cloud mattress
    for (const [x, z, r] of [
      [0, 0.08, 0.72],
      [-0.62, 0.12, 0.52],
      [0.62, 0.12, 0.52],
      [0, -0.45, 0.55],
    ]) {
      b.sphere('matte', r, 0x4e549e, x, 0.44, z, 1.2, 0.45, 1.15, 14);
    }
    b.sphere('matte', 0.48, 0xf5f0ff, 0, 0.62, -0.25, 1.4, 0.42, 0.95, 12);
    // Dangling golden star charm
    b.sphere('emissive', 0.14, 0xffe882, 0.72, 1.62, -0.35, 1, 1, 0.5, 8);
    b.sphere('emissive', 0.11, 0xffe882, -0.68, 1.48, -0.35, 1, 1, 0.5, 8);
    return b;
  }, 'sparkle_sway', 0);
}

// ============================================================================
// 3. TABLES (10 items — flat stackable tops!)
// ============================================================================

function buildButcherBlock(): DecorModelTemplate {
  const b = new GeoBatch();
  const cream = 0xf4ebd9;
  const maple = 0xd49d62;
  const mapleD = 0xb57b42;
  for (const sx of [-0.66, 0.66]) {
    for (const sz of [-0.46, 0.46]) {
      b.box('matte', 0.11, 0.82, 0.11, cream, sx, 0.41, sz);
    }
  }
  b.box('matte', 1.36, 0.07, 0.94, cream, 0, 0.24, 0);
  // Thick striped chopping top
  for (let i = -3; i <= 3; i++) {
    b.box('matte', 0.22, 0.16, 1.12, i % 2 === 0 ? maple : mapleD, i * 0.22, 0.88, 0);
  }
  b.cyl('glossy', 0.025, 0.025, 0.88, 0x9fa8b0, 0.82, 0.74, 0, 8, Math.PI / 2);
  return staticTpl('butcher_block', b);
}

function buildWritingDesk(): DecorModelTemplate {
  const b = new GeoBatch();
  const oak = 0x9c6334;
  const oakL = 0xc9945d;
  const brass = 0xe3b852;
  b.box('matte', 0.42, 0.82, 0.82, oak, -0.66, 0.41, 0);
  b.box('matte', 0.42, 0.82, 0.82, oak, 0.66, 0.41, 0);
  for (const sx of [-0.66, 0.66]) {
    for (const dy of [0.24, 0.52]) {
      b.sphere('glossy', 0.04, brass, sx, dy, 0.43, 1, 1, 1, 8);
    }
  }
  b.box('matte', 1.84, 0.09, 0.92, oakL, 0, 0.84, 0);
  // Back letter hutch cubbies
  b.box('matte', 1.78, 0.38, 0.26, oak, 0, 1.07, -0.33);
  b.box('matte', 1.82, 0.06, 0.3, oakL, 0, 1.27, -0.33);
  return staticTpl('writing_desk', b);
}

function buildCellarBarrelTable(): DecorModelTemplate {
  const b = new GeoBatch();
  const oak = 0x8a552e;
  const iron = 0x4f555c;
  b.cyl('matte', 0.48, 0.46, 0.9, oak, 0, 0.45, 0, 16);
  b.sphere('matte', 0.56, oak, 0, 0.45, 0, 1.04, 0.78, 1.04, 16);
  for (const hy of [0.2, 0.46, 0.72]) {
    b.torus('glossy', 0.54, 0.032, iron, 0, hy, 0, Math.PI / 2, 0, 0, 1, 1, 1, 18);
  }
  b.cyl('matte', 0.84, 0.82, 0.09, 0xb57b47, 0, 0.94, 0, 22);
  return staticTpl('cellar_barrel_table', b);
}

function buildPottingBench(): DecorModelTemplate {
  const b = new GeoBatch();
  const cedar = 0xb87f4b;
  const cedarD = 0x8f5b2e;
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [-0.42, 0.42]) {
      b.box('matte', 0.09, 0.88, 0.09, cedarD, sx, 0.44, sz);
    }
    b.box('matte', 0.08, 0.58, 0.08, cedarD, sx, 1.18, -0.42);
  }
  b.box('matte', 1.64, 0.07, 0.88, cedar, 0, 0.24, 0);
  b.box('matte', 1.72, 0.09, 0.94, cedar, 0, 0.88, 0);
  b.box('matte', 1.72, 0.07, 0.26, cedar, 0, 1.42, -0.38);
  // Cute terracotta pots on top shelf
  for (const px of [-0.46, 0, 0.46]) {
    b.cyl('matte', 0.09, 0.06, 0.14, 0xc9764f, px, 1.52, -0.38, 10);
    b.sphere('matte', 0.1, 0x63a364, px, 1.62, -0.38, 1.1, 0.8, 1.1, 8);
  }
  return staticTpl('potting_bench', b);
}

function buildBakeryCounter(): DecorModelTemplate {
  const b = new GeoBatch();
  const marble = 0xf5efe6;
  const cream = 0xe8dfd1;
  const brass = 0xd9a84a;
  b.box('matte', 1.98, 0.9, 0.84, cream, 0, 0.45, 0);
  b.box('glossy', 2.08, 0.1, 0.94, marble, 0, 0.95, 0);
  // Brass front trim frames
  b.box('glossy', 1.88, 0.05, 0.05, brass, 0, 0.82, 0.43);
  b.box('glossy', 1.88, 0.05, 0.05, brass, 0, 0.12, 0.43);
  b.box('glossy', 0.05, 0.72, 0.05, brass, -0.62, 0.47, 0.43);
  b.box('glossy', 0.05, 0.72, 0.05, brass, 0.62, 0.47, 0.43);
  return staticTpl('bakery_counter', b);
}

function buildKoiCoffeeTable(): DecorModelTemplate {
  const b = new GeoBatch();
  const oak = 0x7d4f2b;
  // Curved legs
  for (const [x, z] of [[-0.68, -0.38], [0.68, -0.38], [-0.68, 0.38], [0.68, 0.38]]) {
    b.cyl('matte', 0.055, 0.04, 0.46, oak, x, 0.23, z, 10);
  }
  // Pond basin underneath
  b.cyl('matte', 0.95, 0.9, 0.14, oak, 0, 0.4, 0, 20, 0, 0, 0, 1.05, 0.68);
  b.cyl('glossy', 0.86, 0.86, 0.05, 0x5dbcd2, 0, 0.46, 0, 20, 0, 0, 0, 1.05, 0.68);
  // Tiny swimming orange koi + lily pads
  b.capsule('glossy', 0.06, 0.2, 0xf27830, -0.25, 0.49, 0.08, 0, 0.6, Math.PI / 2);
  b.capsule('glossy', 0.055, 0.18, 0xfff5e4, 0.3, 0.49, -0.1, 0, -0.9, Math.PI / 2);
  b.cyl('matte', 0.14, 0.14, 0.02, 0x52a362, 0.06, 0.49, 0.22, 10);
  // Gleaming glass rim & tabletop
  b.torus('glossy', 0.96, 0.05, oak, 0, 0.54, 0, Math.PI / 2, 0, 0, 1.06, 0.68, 1, 22);
  b.cyl('glossy', 0.92, 0.92, 0.03, 0xd8f3f7, 0, 0.55, 0, 20, 0, 0, 0, 1.05, 0.68);
  return staticTpl('koi_coffee_table', b);
}

function buildCraftDraftingTable(): DecorModelTemplate {
  const b = new GeoBatch();
  const oak = 0xc48d56;
  const steel = 0x5089c4;
  // A-frame studio trestle legs
  for (const sx of [-0.74, 0.74]) {
    b.cyl('matte', 0.05, 0.05, 0.94, oak, sx, 0.45, -0.28, 8, 0.18);
    b.cyl('matte', 0.05, 0.05, 0.94, oak, sx, 0.45, 0.28, 8, -0.18);
    b.box('matte', 0.08, 0.08, 0.76, steel, sx, 0.26, 0);
  }
  b.box('matte', 1.48, 0.07, 0.08, steel, 0, 0.26, 0);
  // Crisp drafting board surface + ruler ledge + paint cup
  b.box('matte', 1.74, 0.08, 1.06, 0xf2dfc2, 0, 0.92, 0);
  b.box('glossy', 1.74, 0.06, 0.06, steel, 0, 0.96, 0.51);
  b.cyl('glossy', 0.07, 0.06, 0.14, 0xe85d75, 0.72, 1.03, -0.34, 10);
  return staticTpl('craft_drafting_table', b);
}

function buildCheckeredBistro(): DecorModelTemplate {
  const b = new GeoBatch();
  const iron = 0x3b424a;
  b.cyl('glossy', 0.34, 0.42, 0.08, iron, 0, 0.04, 0, 14);
  b.cyl('glossy', 0.055, 0.065, 0.82, iron, 0, 0.45, 0, 10);
  b.cyl('matte', 0.76, 0.8, 0.12, 0xfff7e8, 0, 0.84, 0, 20);
  // Gingham red checkerboard patches on top
  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      if ((r + c) % 2 === 0) {
        b.box('matte', 0.32, 0.025, 0.32, 0xe3645b, r * 0.34, 0.905, c * 0.34);
      }
    }
  }
  return staticTpl('checkered_bistro', b);
}

function buildWaffleBreakfastTable(): DecorModelTemplate {
  const base = new GeoBatch();
  for (const [x, z] of [[-0.64, -0.64], [0.64, -0.64], [-0.64, 0.64], [0.64, 0.64]]) {
    base.cyl('matte', 0.065, 0.055, 0.76, 0xa86c34, x, 0.38, z, 10);
  }
  return makeAnimatedTemplate('waffle_breakfast_table', base, () => {
    const b = new GeoBatch();
    b.box('matte', 1.62, 0.16, 1.62, 0xe3a54b, 0, 0.8, 0);
    // Waffle grid ridges
    for (let i = -2; i <= 2; i++) {
      b.box('matte', 1.58, 0.04, 0.06, 0xc7832c, 0, 0.89, i * 0.32);
      b.box('matte', 0.06, 0.04, 1.58, 0xc7832c, i * 0.32, 0.89, 0);
    }
    // Whipped cream corners + strawberries
    for (const [x, z] of [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]]) {
      b.sphere('matte', 0.12, 0xfff8eb, x, 0.92, z, 1, 0.7, 1, 8);
      b.sphere('glossy', 0.06, 0xd9384a, x, 0.99, z, 1, 1.1, 1, 8);
    }
    return b;
  }, 'squish', 0);
}

function buildFloatingMagicTable(): DecorModelTemplate {
  const base = new GeoBatch();
  // Glowing amethyst crystal cluster hovering beneath the table
  base.cone('emissive', 0.22, 0.56, 0xa87aff, 0, 0.28, 0, 6);
  base.cone('emissive', 0.14, 0.38, 0x7d56c9, 0.2, 0.19, 0.12, 6, 0.2, 0, -0.3);
  base.cone('emissive', 0.14, 0.34, 0xd6b5ff, -0.18, 0.17, -0.14, 6, -0.2, 0, 0.28);
  return makeAnimatedTemplate('floating_magic_table', base, () => {
    const b = new GeoBatch();
    b.cyl('matte', 1.06, 0.98, 0.14, 0x5c3e6b, 0, 0.88, 0, 20);
    b.torus('emissive', 1.04, 0.04, 0xf5cb5c, 0, 0.9, 0, Math.PI / 2, 0, 0, 1, 1, 1, 22);
    return b;
  }, 'ufo_hover', 0);
}

// ============================================================================
// 4. LIGHTS (10 items — emissive glow, ZERO extra scene lights!)
// ============================================================================

function buildStainedGlassLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('glossy', 0.18, 0.22, 0.06, 0x5c462e, 0, 0.03, 0, 14);
  b.cyl('glossy', 0.045, 0.055, 0.48, 0x735838, 0, 0.28, 0, 10);
  // Jewel-toned domed shade
  b.sphere('emissive', 0.32, 0x63b888, 0, 0.54, 0, 1, 0.68, 1, 16);
  b.torus('emissive', 0.31, 0.045, 0xf5b849, 0, 0.48, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  b.sphere('glossy', 0.06, 0x5c462e, 0, 0.77, 0, 1, 1.2, 1, 8);
  return staticTpl('stained_glass_lamp', b);
}

function buildDriftwoodLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  const wood = 0xc7b398;
  b.cyl('matte', 0.28, 0.34, 0.08, 0xa89276, 0, 0.04, 0, 14);
  b.cyl('matte', 0.075, 0.1, 0.65, wood, -0.05, 0.36, 0, 10, 0, 0, -0.14);
  b.cyl('matte', 0.06, 0.08, 0.65, wood, 0.05, 0.94, 0.02, 10, 0, 0, 0.16);
  b.cyl('matte', 0.05, 0.06, 0.38, wood, 0, 1.38, 0, 10);
  b.cyl('emissive', 0.34, 0.4, 0.42, 0xfff0cc, 0, 1.56, 0, 18);
  return staticTpl('driftwood_lamp', b);
}

function buildSnowglobeLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('glossy', 0.24, 0.28, 0.14, 0x8f5b2e, 0, 0.07, 0, 16);
  b.torus('glossy', 0.24, 0.025, 0xd9a74c, 0, 0.14, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  // Tiny snowy pine cabin inside
  b.box('matte', 0.16, 0.14, 0.14, 0x7d4c27, 0, 0.24, 0);
  b.cone('matte', 0.14, 0.12, 0xf2f7fc, 0, 0.35, 0, 4);
  b.sphere('emissive', 0.28, 0xc8eefc, 0, 0.38, 0, 1, 1, 1, 16);
  return staticTpl('snowglobe_lamp', b);
}

function buildWateringCanLamp(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.22, 0.28, 0.08, 0x4f5e54, 0, 0.04, 0, 14);
  base.cyl('glossy', 0.04, 0.045, 1.44, 0x4f5e54, -0.18, 0.74, 0, 10);
  base.cyl('glossy', 0.035, 0.035, 0.38, 0x4f5e54, 0, 1.44, 0, 8, 0, 0, Math.PI / 2);
  return makeAnimatedTemplate('watering_can_lamp', base, () => {
    const b = new GeoBatch();
    // Tilted copper watering can
    b.cyl('glossy', 0.16, 0.19, 0.28, 0xd47e42, 0.14, 1.24, 0, 14, 0, 0, -0.55);
    b.cyl('glossy', 0.03, 0.04, 0.32, 0xd47e42, 0.34, 1.16, 0, 8, 0, 0, -0.95);
    // Cascade of glowing firefly droplets
    for (let i = 0; i < 9; i++) {
      const fx = 0.44 + (i % 3) * 0.07 - 0.07;
      const fy = 1.02 - i * 0.1;
      const fz = ((i % 2) - 0.5) * 0.1;
      b.sphere('emissive', 0.04, 0xffe878, fx, fy, fz, 1, 1, 1, 8);
    }
    return b;
  }, 'sparkle_sway', 0);
}

function buildMossyLanternPost(): DecorModelTemplate {
  const b = new GeoBatch();
  const iron = 0x46524b;
  b.cyl('matte', 0.26, 0.32, 0.12, 0x7d827a, 0, 0.06, 0, 14);
  b.cyl('glossy', 0.05, 0.07, 1.82, iron, -0.1, 0.96, 0, 10);
  b.torus('glossy', 0.22, 0.038, iron, 0.12, 1.84, 0, 0, 0, 0, 1, 1, 1, 14);
  // Hanging amber lantern
  b.cone('glossy', 0.22, 0.14, iron, 0.3, 1.72, 0, 6);
  b.cyl('emissive', 0.14, 0.12, 0.26, 0xffd166, 0.3, 1.54, 0, 8);
  // Climbing ivy leaves
  for (let i = 0; i < 5; i++) {
    b.sphere('matte', 0.09, 0x5ca35d, -0.1 + Math.sin(i * 1.4) * 0.09, 0.35 + i * 0.3, Math.cos(i * 1.4) * 0.09, 1.2, 0.7, 0.8, 8);
  }
  return staticTpl('mossy_lantern_post', b);
}

function buildBakeryNeonLamp(): DecorModelTemplate {
  const base = new GeoBatch();
  base.box('matte', 0.54, 0.08, 0.26, 0x8a522a, 0, 0.04, 0);
  return makeAnimatedTemplate('bakery_neon_lamp', base, () => {
    const b = new GeoBatch();
    // Glowing golden pretzel silhouette
    b.torus('emissive', 0.22, 0.045, 0xffb940, 0, 0.38, 0, 0, 0, 0, 1.18, 0.95, 1, 18);
    b.cyl('emissive', 0.038, 0.038, 0.42, 0xffd470, 0, 0.38, 0.02, 8, 0, 0, 0.65);
    b.cyl('emissive', 0.038, 0.038, 0.42, 0xffd470, 0, 0.38, -0.02, 8, 0, 0, -0.65);
    return b;
  }, 'sparkle_sway', 0);
}

function buildSaltCrystalLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.18, 0.2, 0.08, 0x7d4e2d, 0, 0.04, 0, 14);
  b.cone('emissive', 0.19, 0.46, 0xf5989d, 0, 0.31, 0, 6);
  b.cone('emissive', 0.13, 0.34, 0xffb5a7, 0.09, 0.25, 0.06, 6, 0.1, 0, -0.18);
  b.cone('emissive', 0.11, 0.28, 0xf7a8b8, -0.08, 0.22, -0.06, 6, -0.12, 0, 0.15);
  return staticTpl('salt_crystal_lamp', b);
}

function buildLavaBubbleLamp(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cone('glossy', 0.2, 0.24, 0x9aa4b0, 0, 0.12, 0, 14);
  base.cyl('glossy', 0.14, 0.18, 0.48, 0x5ce1e6, 0, 0.48, 0, 14);
  base.cone('glossy', 0.14, 0.14, 0x9aa4b0, 0, 0.78, 0, 14);
  return makeAnimatedTemplate('lava_bubble_lamp', base, () => {
    const b = new GeoBatch();
    b.sphere('emissive', 0.09, 0xff6699, 0.03, 0.38, 0.02, 1, 1.15, 1, 10);
    b.sphere('emissive', 0.075, 0xffb347, -0.04, 0.56, -0.02, 1, 1.2, 1, 10);
    return b;
  }, 'wiggle_wave', 0);
}

function buildPaperStarLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  const birch = 0xc48f56;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    b.cyl('matte', 0.028, 0.032, 0.56, birch, Math.sin(a) * 0.22, 0.26, Math.cos(a) * 0.22, 8, Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22);
  }
  b.sphere('emissive', 0.34, 0xfff2cc, 0, 0.96, 0, 0.95, 1.55, 0.95, 14);
  for (let i = 0; i < 5; i++) {
    b.torus('matte', 0.31 - Math.abs(i - 2) * 0.04, 0.015, 0xd4b684, 0, 0.62 + i * 0.17, 0, Math.PI / 2, 0, 0, 1, 1, 1, 14);
  }
  return staticTpl('paper_star_lamp', b);
}

function buildMiniLighthouseLamp(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 0.42, 0.48, 0.14, 0x7e8790, 0, 0.07, 0, 16);
  const bands = [0xd94848, 0xfaf7f0, 0xd94848, 0xfaf7f0, 0xd94848];
  for (let i = 0; i < bands.length; i++) {
    base.cyl('matte', 0.34 - i * 0.03, 0.37 - i * 0.03, 0.28, bands[i], 0, 0.28 + i * 0.28, 0, 16);
  }
  base.cyl('glossy', 0.28, 0.24, 0.06, 0x3b444f, 0, 1.56, 0, 14);
  base.cone('matte', 0.26, 0.22, 0xd94848, 0, 1.92, 0, 14);
  return makeAnimatedTemplate('mini_lighthouse_lamp', base, () => {
    const b = new GeoBatch();
    b.cyl('emissive', 0.18, 0.18, 0.24, 0xfff599, 0, 1.7, 0, 14);
    b.cone('emissive', 0.12, 0.44, 0xfff599, 0.34, 1.7, 0, 10, 0, 0, -Math.PI / 2);
    return b;
  }, 'spin_bounce', 0);
}

// ============================================================================
// 5. PLANTS (10 items)
// ============================================================================

function buildFiddleLeafTree(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.32, 0.24, 0.46, 0xf4ebda, 0, 0.23, 0, 16);
  b.cyl('matte', 0.06, 0.08, 0.88, 0x7a502f, 0, 0.78, 0, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const y = 1.05 + (i % 3) * 0.24;
    b.sphere('glossy', 0.24, i % 2 === 0 ? 0x4f9959 : 0x3e8248, Math.sin(a) * 0.28, y, Math.cos(a) * 0.28, 1.15, 0.28, 1.45, 10, 0.3, a);
  }
  return staticTpl('fiddle_leaf_tree', b);
}

function buildBonsaiCherry(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('glossy', 0.72, 0.16, 0.52, 0x7eb5a8, 0, 0.08, 0);
  b.box('matte', 0.64, 0.05, 0.44, 0x5c7d48, 0, 0.17, 0);
  // Gnarled bonsai trunk
  b.cyl('matte', 0.055, 0.08, 0.34, 0x5e3c26, -0.08, 0.32, 0, 8, 0, 0, -0.35);
  b.cyl('matte', 0.04, 0.055, 0.32, 0x5e3c26, 0.06, 0.5, 0, 8, 0, 0, 0.38);
  // Clouds of pink sakura blossoms
  for (const [x, y, z, r] of [
    [-0.18, 0.56, 0.04, 0.2],
    [0.14, 0.64, -0.02, 0.22],
    [0.02, 0.72, 0.06, 0.18],
    [-0.04, 0.52, -0.14, 0.15],
  ]) {
    b.sphere('matte', r, 0xf59ebe, x, y, z, 1.25, 0.72, 1.05, 10);
  }
  return staticTpl('bonsai_cherry', b);
}

function buildGlassTerrarium(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('glossy', 0.32, 0.36, 0.08, 0xd9b252, 0, 0.04, 0, 16);
  b.cyl('matte', 0.29, 0.29, 0.08, 0x593d28, 0, 0.11, 0, 14);
  b.sphere('matte', 0.18, 0x5cb36d, -0.06, 0.24, 0.02, 1.1, 0.85, 1.1, 10);
  b.sphere('emissive', 0.08, 0x8ef5a8, 0.1, 0.22, -0.04, 1, 1, 1, 8);
  // Brass dome ribs
  for (let i = 0; i < 4; i++) {
    b.torus('glossy', 0.32, 0.016, 0xd9b252, 0, 0.32, 0, 0, (i / 4) * Math.PI, 0, 1, 1.12, 1, 16);
  }
  b.sphere('glossy', 0.05, 0xd9b252, 0, 0.68, 0, 1, 1, 1, 8);
  return staticTpl('glass_terrarium', b);
}

function buildCitrusLemonTree(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.34, 0.25, 0.44, 0xc97249, 0, 0.22, 0, 16);
  b.cyl('matte', 0.065, 0.08, 0.68, 0x784e2c, 0, 0.72, 0, 10);
  b.sphere('matte', 0.46, 0x458c4d, 0, 1.24, 0, 1.08, 0.92, 1.08, 14);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    b.sphere('glossy', 0.09, 0xf5d242, Math.sin(a) * 0.44, 1.12 + (i % 3) * 0.14, Math.cos(a) * 0.44, 0.85, 1.15, 0.85, 8);
  }
  return staticTpl('citrus_lemon_tree', b);
}

function buildAlpineSpruceTub(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.34, 0.28, 0.42, 0x7d4d2a, 0, 0.21, 0, 14);
  b.torus('glossy', 0.33, 0.025, 0x4a5058, 0, 0.32, 0, Math.PI / 2, 0, 0, 1, 1, 1, 14);
  // 3 tiered frosted spruce cones
  for (let i = 0; i < 3; i++) {
    b.cone('matte', 0.48 - i * 0.1, 0.56, 0x3f7c54, 0, 0.72 + i * 0.36, 0, 12);
    b.cone('matte', 0.42 - i * 0.09, 0.22, 0xeaf4fa, 0, 0.88 + i * 0.36, 0, 12);
  }
  return staticTpl('alpine_spruce_tub', b);
}

function buildLotusBowlPond(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('glossy', 0.48, 0.34, 0.28, 0x4b7eb5, 0, 0.14, 0, 18);
  b.cyl('glossy', 0.44, 0.44, 0.04, 0x7cd4e6, 0, 0.27, 0, 16);
  b.cyl('matte', 0.18, 0.18, 0.02, 0x52a362, -0.14, 0.29, 0.08, 12);
  b.cyl('matte', 0.14, 0.14, 0.02, 0x52a362, 0.18, 0.29, -0.1, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.sphere('matte', 0.1, 0xf594b8, Math.sin(a) * 0.1, 0.36, Math.cos(a) * 0.1, 0.85, 0.7, 1.35, 8, 0, a);
  }
  b.sphere('emissive', 0.06, 0xffe066, 0, 0.38, 0, 1, 1, 1, 8);
  return staticTpl('lotus_bowl_pond', b);
}

function buildHangingHerbRack(): DecorModelTemplate {
  const b = new GeoBatch();
  const cedar = 0xc48952;
  b.cyl('matte', 0.05, 0.06, 1.24, cedar, -0.36, 0.62, 0, 8);
  b.cyl('matte', 0.05, 0.06, 1.24, cedar, 0.36, 0.62, 0, 8);
  for (let t = 0; t < 3; t++) {
    const y = 0.32 + t * 0.38;
    b.box('matte', 0.86, 0.12, 0.3, cedar, 0, y, 0);
    for (const px of [-0.24, 0, 0.24]) {
      b.sphere('matte', 0.14, t % 2 === 0 ? 0x63a867 : 0x4b9454, px, y + 0.14, 0, 1.1, 0.9, 1.0, 8);
    }
  }
  return staticTpl('hanging_herb_rack', b);
}

function buildCactusBand(): DecorModelTemplate {
  return makeAnimatedTemplate('cactus_band', null, () => {
    const b = new GeoBatch();
    const specs: Array<[number, number, number]> = [[-0.24, 0.38, 0xe85a4f], [0, 0.48, 0xf5c445], [0.24, 0.34, 0x4ca6d9]];
    for (const [x, h, hat] of specs) {
      b.cyl('matte', 0.11, 0.08, 0.16, 0xc97249, x, 0.08, 0, 10);
      b.capsule('matte', 0.08, h - 0.16, 0x5ca85e, x, 0.16 + h * 0.42, 0);
      // Tiny colorful sombrero
      b.cyl('matte', 0.15, 0.15, 0.03, hat, x, 0.18 + h * 0.85, 0, 12);
      b.cone('matte', 0.08, 0.1, hat, x, 0.24 + h * 0.85, 0, 10);
    }
    return b;
  }, 'wiggle_wave', 0);
}

function buildSingingSunflower(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 0.34, 0.26, 0.42, 0xc97249, 0, 0.21, 0, 14);
  return makeAnimatedTemplate('singing_sunflower', base, () => {
    const b = new GeoBatch();
    b.cyl('matte', 0.06, 0.075, 0.88, 0x4f8f47, 0, 0.8, 0, 10);
    b.sphere('matte', 0.26, 0x5c361a, 0, 1.28, 0.04, 1, 1, 0.45, 14);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      b.sphere('matte', 0.12, 0xffd036, Math.sin(a) * 0.34, 1.28 + Math.cos(a) * 0.34, 0.02, 0.75, 1.35, 0.35, 8, 0, 0, -a);
    }
    // Cool black sunglasses
    b.box('glossy', 0.15, 0.09, 0.06, 0x1a1e24, -0.09, 1.32, 0.18);
    b.box('glossy', 0.15, 0.09, 0.06, 0x1a1e24, 0.09, 1.32, 0.18);
    return b;
  }, 'wiggle_wave', 0);
}

function buildCrystalMoonTree(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.36, 0.44, 0.22, 0x3b446e, 0, 0.11, 0, 16);
  return makeAnimatedTemplate('crystal_moon_tree', base, () => {
    const b = new GeoBatch();
    b.cyl('glossy', 0.07, 0.11, 0.92, 0xc9d4e3, 0, 0.64, 0, 10, 0, 0, 0.08);
    b.cyl('glossy', 0.045, 0.065, 0.56, 0xc9d4e3, -0.22, 1.08, 0, 8, 0, 0, 0.55);
    b.cyl('glossy', 0.045, 0.065, 0.56, 0xc9d4e3, 0.22, 1.12, 0, 8, 0, 0, -0.52);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const col = i % 2 === 0 ? 0x7cc7ff : 0xf5d266;
      b.cone('emissive', 0.14, 0.34, col, Math.sin(a) * 0.44, 1.38 + (i % 3) * 0.14, Math.cos(a) * 0.38, 6, 0.2, a);
    }
    return b;
  }, 'sparkle_sway', 0);
}

export function buildCatalog100ModelA(itemId: string): DecorModelTemplate | null {
  switch (itemId) {
    // Seating
    case 'rocking_chair': return buildRockingChair();
    case 'window_bench': return buildWindowBench();
    case 'toadstool_ottoman': return buildToadstoolOttoman();
    case 'lodge_chaise': return buildLodgeChaise();
    case 'peacock_chair': return buildPeacockChair();
    case 'bistro_stool': return buildBistroStool();
    case 'pumpkin_pouf': return buildPumpkinPouf();
    case 'spring_carrot_chair': return buildSpringCarrotChair();
    case 'royal_litter_sofa': return buildRoyalLitterSofa();
    case 'giant_teacup_chair': return buildGiantTeacupChair();
    // Beds
    case 'bunk_bed': return buildBunkBed();
    case 'daybed_trundle': return buildDaybedTrundle();
    case 'chalet_sleigh_bed': return buildChaletSleighBed();
    case 'treehouse_hammock': return buildTreehouseHammock();
    case 'lilypad_waterbed': return buildLilypadWaterbed();
    case 'loaf_bread_bed': return buildLoafBreadBed();
    case 'floral_gazebo_bed': return buildFloralGazeboBed();
    case 'pirate_boat_bed': return buildPirateBoatBed();
    case 'nest_egg_bed': return buildNestEggBed();
    case 'moon_cradle_bed': return buildMoonCradleBed();
    // Tables
    case 'butcher_block': return buildButcherBlock();
    case 'writing_desk': return buildWritingDesk();
    case 'cellar_barrel_table': return buildCellarBarrelTable();
    case 'potting_bench': return buildPottingBench();
    case 'bakery_counter': return buildBakeryCounter();
    case 'koi_coffee_table': return buildKoiCoffeeTable();
    case 'craft_drafting_table': return buildCraftDraftingTable();
    case 'checkered_bistro': return buildCheckeredBistro();
    case 'waffle_breakfast_table': return buildWaffleBreakfastTable();
    case 'floating_magic_table': return buildFloatingMagicTable();
    // Lights
    case 'stained_glass_lamp': return buildStainedGlassLamp();
    case 'driftwood_lamp': return buildDriftwoodLamp();
    case 'snowglobe_lamp': return buildSnowglobeLamp();
    case 'watering_can_lamp': return buildWateringCanLamp();
    case 'mossy_lantern_post': return buildMossyLanternPost();
    case 'bakery_neon_lamp': return buildBakeryNeonLamp();
    case 'salt_crystal_lamp': return buildSaltCrystalLamp();
    case 'lava_bubble_lamp': return buildLavaBubbleLamp();
    case 'paper_star_lamp': return buildPaperStarLamp();
    case 'mini_lighthouse_lamp': return buildMiniLighthouseLamp();
    // Plants
    case 'fiddle_leaf_tree': return buildFiddleLeafTree();
    case 'bonsai_cherry': return buildBonsaiCherry();
    case 'glass_terrarium': return buildGlassTerrarium();
    case 'citrus_lemon_tree': return buildCitrusLemonTree();
    case 'alpine_spruce_tub': return buildAlpineSpruceTub();
    case 'lotus_bowl_pond': return buildLotusBowlPond();
    case 'hanging_herb_rack': return buildHangingHerbRack();
    case 'cactus_band': return buildCactusBand();
    case 'singing_sunflower': return buildSingingSunflower();
    case 'crystal_moon_tree': return buildCrystalMoonTree();
    default: return null;
  }
}
