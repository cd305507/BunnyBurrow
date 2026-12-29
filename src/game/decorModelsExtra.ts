import * as THREE from 'three';
import {
  BucketKind,
  DecorModelTemplate,
  DynamicRig,
  GeoBatch,
  getDecorSharedMaterials,
} from './decorModels';

// ============================================================================
// 32 EXTRA ORIGINAL 3D FURNITURE MODELS (Items 9–40)
// Same vertex-color mergeGeometries efficiency · Zero added lights!
// Every Silly / Ridiculous / Unhinged piece includes a custom animated rig.
// ============================================================================

let _activeDynamicGeos: THREE.BufferGeometry[] | null = null;

function mountGeoSet(parent: THREE.Object3D, geos: ReturnType<GeoBatch['build']>): void {
  const mats = getDecorSharedMaterials();
  (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((k) => {
    const g = geos[k];
    if (!g) return;
    if (_activeDynamicGeos) _activeDynamicGeos.push(g);
    const m = new THREE.Mesh(g, mats[k]);
    m.castShadow = k !== 'emissive';
    m.receiveShadow = k !== 'emissive';
    parent.add(m);
  });
}

// ============================================================================
// COZY (9 items)
// ============================================================================

function buildQuiltedBed(): DecorModelTemplate {
  const b = new GeoBatch();
  const oak = 0x8f5d38;
  const oakL = 0xb57c4b;
  const cream = 0xf8eed9;
  const patchColors = [0xd97b66, 0xf2c56b, 0x79aa82, 0x7ca7cc, 0xdf9ea8, 0xc7a3d9];
  // Frame & legs
  for (const sx of [-0.95, 0.95]) {
    for (const sz of [-1.2, 1.2]) {
      b.cyl('matte', 0.08, 0.06, 0.34, oak, sx, 0.17, sz, 10);
    }
  }
  b.box('matte', 2.04, 0.24, 2.54, oakL, 0, 0.38, 0);
  // Arched wooden headboard & low footboard
  b.capsule('matte', 0.32, 1.32, oak, 0, 0.92, -1.24, 0, 0, Math.PI / 2, 1, 1.0, 0.28);
  b.capsule('matte', 0.18, 1.56, oakL, 0, 0.62, 1.24, 0, 0, Math.PI / 2, 1, 0.85, 0.32);
  // Mattress
  b.sphere('matte', 0.96, cream, 0, 0.62, 0, 1.0, 0.22, 1.26, 14);
  // Patchwork quilt squares across lower half
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const col = patchColors[(r * 4 + c) % patchColors.length];
      b.box('matte', 0.48, 0.12, 0.52, col, -0.72 + c * 0.48, 0.78, -0.05 + r * 0.52);
    }
  }
  // Two plump pillows
  b.sphere('matte', 0.34, cream, -0.48, 0.88, -0.84, 1.15, 0.5, 0.68, 10, 0.2, 0.1, 0);
  b.sphere('matte', 0.34, cream, 0.48, 0.88, -0.84, 1.15, 0.5, 0.68, 10, 0.2, -0.1, 0);
  return { key: 'quilted_bed__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildWovenRug(): DecorModelTemplate {
  const b = new GeoBatch();
  // Plush woven underside & sculpted concentric braided wool rings
  b.cyl('matte', 1.66, 1.7, 0.045, 0x9c553b, 0, 0.022, 0, 32);
  b.torus('matte', 1.56, 0.08, 0xd87a58, 0, 0.055, 0, Math.PI / 2, 0, 0, 1, 1, 0.55, 32);
  b.torus('matte', 1.32, 0.085, 0xf4d278, 0, 0.06, 0, Math.PI / 2, 0, 0, 1, 1, 0.55, 28);
  b.torus('matte', 1.06, 0.085, 0x7cb07a, 0, 0.062, 0, Math.PI / 2, 0, 0, 1, 1, 0.55, 26);
  b.torus('matte', 0.78, 0.085, 0xe8a07a, 0, 0.064, 0, Math.PI / 2, 0, 0, 1, 1, 0.55, 24);
  b.cyl('matte', 0.68, 0.7, 0.068, 0xfcf2dc, 0, 0.036, 0, 22);
  // Hand-knotted fringe tassels around the edge
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    b.capsule('matte', 0.032, 0.14, 0xf5e5c4, Math.sin(a) * 1.74, 0.035, Math.cos(a) * 1.74, Math.PI / 2, a, 0, 1, 1, 0.7);
  }
  // Sculpted 3D tufted daisy medallion center
  b.sphere('matte', 0.24, 0xf0b238, 0, 0.08, 0, 1, 0.32, 1, 14);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    b.sphere('matte', 0.145, 0xfff8e6, Math.sin(a) * 0.33, 0.075, Math.cos(a) * 0.33, 0.85, 0.28, 1.4, 10, 0, a, 0);
  }
  return { key: 'woven_rug__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildAcornLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  // Round base saucer
  b.cyl('matte', 0.22, 0.26, 0.06, 0x7a4e2c, 0, 0.03, 0, 14);
  // Glowing amber glass acorn belly
  b.sphere('emissive', 0.24, 0xffd166, 0, 0.3, 0, 1.0, 1.15, 1.0, 14);
  // Textured dark oak acorn cap + curly stem
  b.sphere('matte', 0.28, 0x6e4322, 0, 0.48, 0, 1.05, 0.65, 1.05, 14);
  b.torus('matte', 0.26, 0.04, 0x523118, 0, 0.44, 0, Math.PI / 2, 0, 0, 1, 1, 1, 14);
  b.cyl('matte', 0.03, 0.04, 0.14, 0x523118, 0, 0.66, 0, 8, 0, 0, 0.2);
  return { key: 'acorn_lamp__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildPottedFern(): DecorModelTemplate {
  const b = new GeoBatch();
  // Terracotta pot + rim + soil
  b.cyl('matte', 0.38, 0.26, 0.48, 0xc9764f, 0, 0.24, 0, 16);
  b.torus('matte', 0.39, 0.055, 0xb8623b, 0, 0.47, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  b.cyl('matte', 0.35, 0.35, 0.04, 0x5a3e28, 0, 0.45, 0, 12);
  // Arching lush fern fronds
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const tilt = 0.5 + (i % 2) * 0.28;
    const len = 0.58 + (i % 3) * 0.12;
    const col = i % 2 === 0 ? 0x5ca363 : 0x76ba6c;
    const fx = Math.sin(a) * Math.sin(tilt) * len * 0.55;
    const fz = Math.cos(a) * Math.sin(tilt) * len * 0.55;
    b.capsule('matte', 0.08, len, col, fx, 0.72 + Math.cos(tilt) * 0.16, fz, Math.cos(a) * tilt, a, -Math.sin(a) * tilt, 0.6, 1, 1.35);
  }
  return { key: 'potted_fern__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildBunnyWreath(): DecorModelTemplate {
  const b = new GeoBatch();
  // Leafy ring facing +Z
  b.torus('matte', 0.48, 0.11, 0x528f4b, 0, 0, 0.06, 0, 0, 0, 1, 1, 0.7, 20);
  // Little daisies around the ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dx = Math.sin(a) * 0.48;
    const dy = Math.cos(a) * 0.48;
    b.sphere('matte', 0.095, i % 2 === 0 ? 0xfff8e6 : 0xf7b2c4, dx, dy, 0.15, 1, 1, 0.5, 8);
    b.sphere('glossy', 0.045, 0xf5c542, dx, dy, 0.19, 1, 1, 0.6, 8);
  }
  // Cute bow at the bottom
  b.sphere('matte', 0.11, 0xd66452, -0.14, -0.46, 0.16, 1.2, 0.75, 0.6, 8, 0, 0, 0.35);
  b.sphere('matte', 0.11, 0xd66452, 0.14, -0.46, 0.16, 1.2, 0.75, 0.6, 8, 0, 0, -0.35);
  b.sphere('matte', 0.06, 0xb84839, 0, -0.46, 0.19, 1, 1, 0.7, 8);
  return { key: 'bunny_wreath__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildRoundStool(): DecorModelTemplate {
  const b = new GeoBatch();
  // Chubby cream stem
  b.cyl('matte', 0.24, 0.3, 0.42, 0xf5ead2, 0, 0.21, 0, 14);
  // Plump red toadstool cap
  b.sphere('glossy', 0.52, 0xd65f4b, 0, 0.42, 0, 1.0, 0.42, 1.0, 18);
  // Cute white mushroom spots!
  const spots = [[0, 0.62, 0], [0.28, 0.54, 0.18], [-0.26, 0.55, 0.14], [0.14, 0.53, -0.28], [-0.18, 0.52, -0.24]];
  spots.forEach(([sx, sy, sz], idx) => {
    b.sphere('matte', idx === 0 ? 0.1 : 0.075, 0xfff5e6, sx, sy, sz, 1, 0.45, 1, 8);
  });
  return { key: 'round_stool__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildHerbRack(): DecorModelTemplate {
  const b = new GeoBatch();
  // Oak backboard rail
  b.box('matte', 1.48, 0.16, 0.1, 0x9c6738, 0, 0.22, 0.05);
  const herbCols = [0x5d9e58, 0x7cb56b, 0x4f8558, 0x95b867];
  for (let i = 0; i < 4; i++) {
    const x = -0.52 + i * 0.35;
    b.sphere('glossy', 0.045, 0xe0b14d, x, 0.22, 0.12, 1, 1, 1, 8);
    // Hanging drying bundle
    b.cyl('matte', 0.03, 0.03, 0.18, 0xd9c29c, x, 0.09, 0.11, 6);
    b.cone('matte', 0.11, 0.42, herbCols[i], x, -0.14, 0.11, 8);
    b.torus('matte', 0.04, 0.015, 0xc97b54, x, 0.02, 0.11, Math.PI / 2, 0, 0);
  }
  return { key: 'herb_rack__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildCookieJar(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('glossy', 0.18, 0.2, 0.34, 0xf7e9d0, 0, 0.17, 0, 16);
  b.torus('glossy', 0.195, 0.025, 0xe6843c, 0, 0.22, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  b.sphere('glossy', 0.19, 0xf7e9d0, 0, 0.34, 0, 1, 0.4, 1, 14);
  // Little carrot knob lid!
  b.cone('matte', 0.055, 0.14, 0xe67c32, 0, 0.46, 0, 8, Math.PI, 0, 0);
  b.sphere('matte', 0.042, 0x5da156, 0, 0.53, 0, 1.3, 0.5, 1.3, 8);
  return { key: 'cookie_jar__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildReadingDesk(): DecorModelTemplate {
  const b = new GeoBatch();
  const wood = 0x8d5b34;
  const woodTop = 0xb57b4a;
  const brass = 0xe0b34f;
  // Flat tabletop at y = 0.92
  b.box('matte', 2.02, 0.08, 1.06, woodTop, 0, 0.88, 0);
  // Under-desk apron & two side drawer banks
  b.box('matte', 0.48, 0.56, 0.92, wood, -0.7, 0.56, 0);
  b.box('matte', 0.48, 0.56, 0.92, wood, 0.7, 0.56, 0);
  b.box('matte', 0.94, 0.16, 0.92, wood, 0, 0.76, 0);
  // Four short legs
  for (const sx of [-0.9, 0.9]) {
    for (const sz of [-0.42, 0.42]) {
      b.cyl('matte', 0.055, 0.045, 0.28, wood, sx, 0.14, sz, 8);
    }
  }
  // Brass drawer knobs
  for (const sx of [-0.7, 0.7]) {
    b.sphere('glossy', 0.04, brass, sx, 0.68, 0.48, 1, 1, 0.7, 8);
    b.sphere('glossy', 0.04, brass, sx, 0.44, 0.48, 1, 1, 0.7, 8);
  }
  b.sphere('glossy', 0.04, brass, 0, 0.76, 0.48, 1, 1, 0.7, 8);
  return { key: 'reading_desk__v0', staticGeos: b.build(), hasDynamic: false };
}

// ============================================================================
// FANCY (6 items)
// ============================================================================

function buildVelvetLoveseat(): DecorModelTemplate {
  const b = new GeoBatch();
  const berry = 0xa84768;
  const berryDark = 0x7d2e49;
  const gold = 0xe3b853;
  // Curved brass legs
  for (const sx of [-0.92, 0.92]) {
    for (const sz of [-0.38, 0.38]) {
      b.cyl('glossy', 0.06, 0.04, 0.26, gold, sx, 0.13, sz, 10);
    }
  }
  b.box('matte', 2.02, 0.2, 0.96, berryDark, 0, 0.3, 0);
  b.sphere('matte', 0.95, berry, 0, 0.5, 0.06, 1.06, 0.28, 0.52, 16);
  // Scalloped clamshell backrest!
  for (let i = -2; i <= 2; i++) {
    const h = 0.88 - Math.abs(i) * 0.09;
    b.capsule('matte', 0.24, h * 0.62, berry, i * 0.36, 0.76, -0.34, 0.12, 0, i * -0.06, 1, 1, 0.56);
    b.sphere('glossy', 0.055, gold, i * 0.36, 0.78 + h * 0.42, -0.34, 1, 0.7, 0.7, 8);
  }
  // Curved gold-tipped arms
  for (const sx of [-1, 1]) {
    b.capsule('matte', 0.17, 0.58, berryDark, sx * 1.02, 0.66, 0.02, Math.PI / 2, 0, 0);
    b.sphere('glossy', 0.1, gold, sx * 1.02, 0.66, 0.38, 1, 1, 0.7, 10);
  }
  return { key: 'velvet_loveseat__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildMarbleCoffeeTable(): DecorModelTemplate {
  const b = new GeoBatch();
  const marble = 0xf5efe6;
  const vein = 0xdad1c5;
  const gold = 0xd8ab4a;
  // Oval marble slab top at y = 0.68
  b.cyl('glossy', 1.12, 1.12, 0.08, marble, 0, 0.64, 0, 26, 0, 0, 0, 1.1, 0.72);
  b.torus('glossy', 1.11, 0.036, gold, 0, 0.64, 0, Math.PI / 2, 0, 0, 1.1, 0.72, 1, 26);
  b.box('glossy', 1.25, 0.014, 0.05, vein, -0.1, 0.682, 0.1, 0, 0.38, 0);
  // Four sleek brass hairpin legs + bottom hoop
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    b.cyl('glossy', 0.04, 0.035, 0.62, gold, Math.sin(a) * 0.85, 0.31, Math.cos(a) * 0.55, 8);
  }
  b.torus('glossy', 0.62, 0.028, gold, 0, 0.18, 0, Math.PI / 2, 0, 0, 1.18, 0.78, 1, 22);
  return { key: 'marble_coffee_table__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildBrassFloorLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  const gold = 0xdba942;
  const glow = 0xfff0ad;
  b.cyl('glossy', 0.34, 0.42, 0.1, gold, 0, 0.05, 0, 18);
  b.cyl('glossy', 0.042, 0.055, 2.02, gold, 0, 1.06, 0, 10);
  // Three curved lily arms + glowing frosted tulip shades!
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const tx = Math.sin(a) * 0.36;
    const tz = Math.cos(a) * 0.36;
    b.cyl('glossy', 0.022, 0.025, 0.44, gold, tx * 0.5, 1.98, tz * 0.5, 8, Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9);
    b.cone('emissive', 0.18, 0.28, glow, tx, 2.02, tz, 12, Math.PI, 0, 0);
    b.sphere('glossy', 0.055, gold, tx, 2.16, tz, 1, 1, 1, 8);
  }
  b.sphere('glossy', 0.08, gold, 0, 2.12, 0, 1, 1, 1, 10);
  return { key: 'brass_floor_lamp__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildGildedMirror(): DecorModelTemplate {
  const b = new GeoBatch();
  const gold = 0xdfb147;
  const glass = 0xb8e0f5;
  b.torus('glossy', 0.56, 0.085, gold, 0, 0, 0.08, 0, 0, 0, 0.85, 1.25, 0.7, 24);
  b.cyl('glossy', 0.52, 0.52, 0.04, glass, 0, 0, 0.06, 22, Math.PI / 2, 0, 0, 0.85, 1.25);
  // Little royal crest atop mirror frame
  b.sphere('glossy', 0.14, gold, 0, 0.78, 0.09, 1.3, 0.85, 0.6, 10);
  b.sphere('emissive', 0.055, 0xfff3b8, 0, 0.82, 0.14, 1, 1, 0.5, 8);
  return { key: 'gilded_mirror__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildPersianRug(): DecorModelTemplate {
  const b = new GeoBatch();
  const burg = 0x8d2b43;
  const gold = 0xe3b853;
  const cream = 0xf8eed9;
  const teal = 0x3b6e78;
  b.box('matte', 3.4, 0.045, 2.4, burg, 0, 0.022, 0);
  b.box('matte', 2.95, 0.052, 1.98, gold, 0, 0.026, 0);
  b.box('matte', 2.65, 0.058, 1.68, burg, 0, 0.029, 0);
  b.cyl('matte', 0.68, 0.68, 0.064, teal, 0, 0.032, 0, 20, 0, 0, 0, 1.35, 0.92);
  b.cyl('matte', 0.36, 0.36, 0.068, gold, 0, 0.034, 0, 16);
  // Cream fringes along both ends
  for (let i = -5; i <= 5; i++) {
    b.box('matte', 0.16, 0.025, 0.08, cream, -1.78, 0.015, i * 0.21);
    b.box('matte', 0.16, 0.025, 0.08, cream, 1.78, 0.015, i * 0.21);
  }
  return { key: 'persian_rug__v0', staticGeos: b.build(), hasDynamic: false };
}

function buildRoseTopiary(): DecorModelTemplate {
  const b = new GeoBatch();
  const urn = 0xf3ead8;
  const leaf = 0x4f8f54;
  const rose = 0xe86f8c;
  // Fluted classical urn
  b.cyl('matte', 0.38, 0.22, 0.44, urn, 0, 0.22, 0, 16);
  b.cyl('matte', 0.26, 0.34, 0.16, urn, 0, 0.46, 0, 16);
  b.torus('matte', 0.4, 0.05, 0xd8cdb8, 0, 0.56, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  // Slender woody trunk
  b.cyl('matte', 0.065, 0.08, 0.68, 0x7a4e2c, 0, 0.88, 0, 10);
  // Heart-shaped leafy bush!
  b.sphere('matte', 0.36, leaf, -0.26, 1.48, 0, 1, 1, 0.72, 12);
  b.sphere('matte', 0.36, leaf, 0.26, 1.48, 0, 1, 1, 0.72, 12);
  b.cone('matte', 0.48, 0.54, leaf, 0, 1.18, 0, 12, Math.PI, 0, 0);
  // Dotted pink roses!
  const roses = [[-0.32, 1.56, 0.24], [0.28, 1.52, 0.25], [0, 1.38, 0.28], [-0.14, 1.24, 0.24], [0.18, 1.62, -0.2], [-0.24, 1.45, -0.22]];
  roses.forEach(([x, y, z]) => b.sphere('matte', 0.08, rose, x, y, z, 1, 0.9, 0.9, 8));
  return { key: 'rose_topiary__v0', staticGeos: b.build(), hasDynamic: false };
}

// ============================================================================
// SILLY (7 items — ALL animated!)
// ============================================================================

function buildBurpingChair(): DecorModelTemplate {
  const base = new GeoBatch();
  for (const sx of [-0.52, 0.52]) {
    for (const sz of [-0.42, 0.42]) {
      base.cyl('matte', 0.065, 0.055, 0.22, 0x7a4b2a, sx, 0.11, sz, 8);
    }
  }
  base.box('matte', 1.22, 0.16, 1.0, 0x9c5534, 0, 0.28, 0);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const b = new GeoBatch();
    b.sphere('matte', 0.56, 0xe37b4b, 0, 0.48, 0.06, 1.04, 0.34, 0.86, 14);
    b.capsule('matte', 0.36, 0.72, 0xd4673a, 0, 0.88, -0.34, 0, 0, Math.PI / 2, 1, 1.05, 0.72);
    // Suspicious pink whoopee-cushion rim peeking out!
    b.sphere('glossy', 0.22, 0xf8d26a, 0.12, 0.66, 0.22, 1.2, 0.3, 0.9, 10);
    // Googly eyes on backrest!
    for (const sx of [-0.22, 0.22]) {
      b.sphere('glossy', 0.08, 0xffffff, sx, 0.94, -0.06, 1, 1, 0.6, 8);
      b.sphere('glossy', 0.04, 0x1a1a1a, sx, 0.94, -0.01, 1, 1, 0.6, 8);
    }
    const pivot = new THREE.Group();
    mountGeoSet(pivot, b.build());
    group.add(pivot);

    // Little green burp puff spheres!
    const puffGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const puffMat = new THREE.MeshBasicMaterial({ color: 0x9be58a, transparent: true, opacity: 0.75 });
    const puffs = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(puffGeo, puffMat);
      m.visible = false;
      group.add(m);
      return m;
    });

    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          const swell = Math.sin(t * Math.PI * 5) * Math.exp(-t * 3.8);
          pivot.scale.set(1 + swell * 0.26, Math.max(0.75, 1 - swell * 0.2), 1 + swell * 0.26);
          puffs.forEach((p, i) => {
            p.visible = true;
            p.position.set((i - 1) * 0.26 * t, 0.68 + t * 1.1 + i * 0.12, 0.35 + t * 0.95);
            p.scale.setScalar(Math.max(0.01, (1 - t) * 1.45));
          });
        } else {
          pivot.scale.set(1, 1, 1);
          puffs.forEach((p) => (p.visible = false));
        }
      },
      dispose() {
        puffGeo.dispose();
        puffMat.dispose();
      },
    };
  };
  return { key: 'burping_chair__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'burp_bounce', buildDynamic: dynBuild };
}

function buildShyLamp(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 0.24, 0.28, 0.08, 0xe8b0be, 0, 0.04, 0, 14);
  base.cyl('glossy', 0.045, 0.055, 0.56, 0xe0b34f, 0, 0.34, 0, 10);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0);
    const b = new GeoBatch();
    // Cute glowing blushing face bulb
    b.sphere('emissive', 0.18, 0xfff3d6, 0, 0, 0, 1, 1, 1, 12);
    b.sphere('matte', 0.05, 0xff8ea6, -0.1, -0.02, 0.14, 1, 0.6, 0.5, 8);
    b.sphere('matte', 0.05, 0xff8ea6, 0.1, -0.02, 0.14, 1, 0.6, 0.5, 8);
    mountGeoSet(head, b.build());
    // Pivoting lampshade that tips DOWN to hide its face!
    const shadePivot = new THREE.Group();
    shadePivot.position.set(0, 0.12, 0);
    const sb = new GeoBatch();
    sb.cyl('matte', 0.2, 0.34, 0.32, 0xffb0c4, 0, 0.08, 0, 16);
    mountGeoSet(shadePivot, sb.build());
    head.add(shadePivot);
    group.add(head);
    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          const shy = Math.sin(t * Math.PI);
          shadePivot.position.y = 0.12 - shy * 0.22;
          shadePivot.rotation.x = shy * 0.42;
          head.rotation.z = Math.sin(t * Math.PI * 6) * 0.08;
        } else {
          shadePivot.position.y = 0.12 + Math.sin(time * 2) * 0.01;
          shadePivot.rotation.x = 0;
          head.rotation.z = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'shy_lamp__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'shy_hide', buildDynamic: dynBuild };
}

function buildCheeseTable(): DecorModelTemplate {
  const b = new GeoBatch();
  const cheese = 0xf5c747;
  const hole = 0x9e630d;
  // Thick round Swiss cheese pedestal base + flat top at y = 0.88
  b.cyl('matte', 0.92, 0.84, 0.72, cheese, 0, 0.36, 0, 20);
  b.cyl('matte', 1.05, 1.02, 0.16, 0xffd559, 0, 0.8, 0, 22);
  // Iconic dark recessed cheese holes tucked neatly along the rim wall!
  const holes = [
    [0.74, 0.36, 0.42, 0.52],
    [-0.70, 0.46, 0.48, -0.58],
    [0.10, 0.28, 0.83, 0.12],
    [-0.22, 0.54, -0.80, -0.26],
    [0.64, 0.48, -0.56, 0.86],
  ];
  holes.forEach(([x, y, z, ry]) =>
    b.cyl('matte', 0.13, 0.13, 0.06, hole, x, y, z, 10, Math.PI / 2, ry, 0),
  );

  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const mouse = new THREE.Group();
    mouse.position.set(0.12, 0.32, 0.72);
    const mb = new GeoBatch();
    mb.sphere('matte', 0.14, 0x9aa3ad, 0, 0.08, 0, 0.95, 1.0, 1.1, 10);
    mb.sphere('matte', 0.07, 0xffb3c1, -0.09, 0.2, 0, 1, 1, 0.5, 8);
    mb.sphere('matte', 0.07, 0xffb3c1, 0.09, 0.2, 0, 1, 1, 0.5, 8);
    mb.sphere('glossy', 0.03, 0xff708d, 0, 0.08, 0.14, 1, 1, 1, 6);
    mountGeoSet(mouse, mb.build());
    group.add(mouse);
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          const out = Math.sin(t * Math.PI);
          mouse.position.z = 0.72 + out * 0.46;
          mouse.position.y = 0.32 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.08;
        } else {
          mouse.position.z = 0.72;
          mouse.position.y = 0.32;
        }
      },
      dispose() {},
    };
  };
  return { key: 'cheese_table__v0', staticGeos: b.build(), hasDynamic: true, defaultFunAnim: 'mouse_peek', buildDynamic: dynBuild };
}

function buildPickleRug(): DecorModelTemplate {
  const base = new GeoBatch();
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const b = new GeoBatch();
    const rimDark = 0x3b6e2c;
    const bodyMid = 0x5ea342;
    const bodyLight = 0x80c456;
    const ribShade = 0x4b8736;
    const bumpCol = 0x99db65;
    const cheekCol = 0xff8ea3;
    const creamStitch = 0xf4ebd0;

    // Thick plush gently curved pickle silhouette built from overlapping tufted segments!
    const segs: Array<[number, number, number]> = [
      [-1.08, 0.18, 0.62],
      [-0.68, 0.06, 0.76],
      [-0.22, -0.02, 0.84],
      [0.24, -0.03, 0.85],
      [0.68, 0.05, 0.78],
      [1.06, 0.17, 0.62],
    ];
    for (const [sx, sz, sr] of segs) {
      // Dark olive braided backing edge
      b.cyl('matte', sr + 0.1, sr + 0.13, 0.065, rimDark, sx, 0.032, sz, 18);
      // Cream stitched piping trim peeking around rim
      b.torus('matte', sr + 0.04, 0.038, creamStitch, sx, 0.068, sz, Math.PI / 2, 0, 0, 1, 1, 0.55, 16);
      // Plush raised velvet-tuft pickle pile
      b.sphere('matte', sr, bodyMid, sx, 0.075, sz, 1.0, 0.16, 1.0, 14);
      // Lighter sun-dappled center ridge tuft
      b.sphere('matte', sr * 0.72, bodyLight, sx, 0.11, sz - 0.03, 1.0, 0.14, 0.82, 12);
    }

    // Lengthwise sculpted pickle texture ribs for genuine 3D tactile depth
    for (let i = -2; i <= 2; i++) {
      b.capsule('matte', 0.055, 1.55, ribShade, 0, 0.135, i * 0.24, 0, 0, Math.PI / 2, 0.7, 1, 1);
    }

    // Cute curly dark-green stem & little dill leaf on the left tip!
    b.capsule('matte', 0.085, 0.34, 0x3b6324, -1.58, 0.11, 0.26, 0, -0.35, Math.PI / 2, 0.8, 1, 0.85);
    b.sphere('matte', 0.13, 0x62ab3e, -1.78, 0.13, 0.34, 1.3, 0.45, 0.85, 10, 0, 0.4, 0);

    // Sculpted glossy pickle bumps / warts scattered organically around the body
    const bumps: Array<[number, number, number]> = [
      [-1.12, 0.42, 0.12], [-0.88, -0.26, 0.14], [-0.52, 0.46, 0.13],
      [-0.36, -0.44, 0.15], [0.02, 0.5, 0.13], [0.46, -0.52, 0.12],
      [0.95, 0.48, 0.11], [-0.08, -0.48, 0.11], [-0.74, 0.26, 0.1],
    ];
    for (const [bx, bz, br] of bumps) {
      b.sphere('matte', br, rimDark, bx, 0.14, bz, 1.05, 0.42, 1.05, 10);
      b.sphere('glossy', br * 0.76, bumpCol, bx, 0.165, bz, 1, 0.45, 1, 8);
    }

    // Expressive cartoon face on the right/front half — huge goofy smiling pickle!
    // Raised playful eyebrows
    b.capsule('matte', 0.04, 0.18, 0x2a521e, 0.46, 0.21, -0.28, 0, 0.3, Math.PI / 2, 0.65, 1, 1);
    b.capsule('matte', 0.04, 0.18, 0x2a521e, 0.46, 0.21, 0.28, 0, -0.3, Math.PI / 2, 0.65, 1, 1);
    // Big glossy googly cartoon eyes with pupils & bright white sparkle catchlights
    for (const ez of [-0.26, 0.26]) {
      b.sphere('glossy', 0.165, 0xffffff, 0.62, 0.19, ez, 1.12, 0.45, 0.95, 12);
      b.sphere('glossy', 0.082, 0x161c14, 0.67, 0.245, ez * 0.92, 1.0, 0.42, 0.95, 10);
      b.sphere('emissive', 0.032, 0xffffff, 0.63, 0.275, ez * 0.92 - 0.03, 1, 0.45, 1, 6);
    }
    // Rosy plush cheeks
    b.sphere('matte', 0.14, cheekCol, 0.84, 0.175, -0.44, 1.05, 0.32, 0.85, 10);
    b.sphere('matte', 0.14, cheekCol, 0.84, 0.175, 0.44, 1.05, 0.32, 0.85, 10);

    // Big sculpted goofy curved SMILE (dark mouth pocket + bright white teeth + cute pink tongue!)
    for (let i = -3; i <= 3; i++) {
      const f = i / 3;
      const mx = 0.96 - (1 - f * f) * 0.12 + 0.12;
      const mz = f * 0.34;
      b.sphere('matte', 0.085, 0x45121c, mx, 0.18, mz, 0.95, 0.38, 1.05, 8);
    }
    // Smile rim & cheeky grin corners
    b.torus('matte', 0.3, 0.042, 0x2c5720, 0.86, 0.185, 0, Math.PI / 2, 0, -Math.PI / 2, 0.72, 1.18, 0.55, 14);
    // Cute goofy buck teeth peeking at top of grin
    b.box('glossy', 0.09, 0.04, 0.11, 0xfffdf5, 0.95, 0.21, -0.06);
    b.box('glossy', 0.09, 0.04, 0.11, 0xfffdf5, 0.95, 0.21, 0.06);
    // Happy pink tongue sticking out the side of the smile!
    b.sphere('glossy', 0.115, 0xff6b8b, 1.06, 0.205, 0.08, 1.15, 0.38, 0.95, 10);

    mountGeoSet(group, b.build());
    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          group.rotation.y = Math.sin(t * Math.PI * 6) * 0.26 * (1 - t);
          group.position.y = Math.abs(Math.sin(t * Math.PI * 4)) * 0.22;
          const sq = 1 + Math.sin(t * Math.PI * 8) * 0.06;
          group.scale.set(sq, 1 / sq, sq);
        } else {
          // Subtle cheerful breathing bounce so it feels alive
          group.rotation.y = Math.sin(time * 1.4) * 0.015;
          group.position.y = 0;
          group.scale.set(1, 1, 1);
        }
      },
      dispose() {},
    };
  };
  return { key: 'pickle_rug__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'wiggle_wave', buildDynamic: dynBuild };
}

function buildSneezyPlant(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 0.38, 0.28, 0.5, 0xc96c4f, 0, 0.25, 0, 14);
  base.cyl('matte', 0.09, 0.11, 0.58, 0x4b8a47, 0, 0.72, 0, 10);
  // Cute side leaves so it reads clearly as a potted flytrap!
  base.sphere('matte', 0.24, 0x5ea856, -0.26, 0.54, 0.04, 1.25, 0.24, 0.72, 10, 0, 0, 0.35);
  base.sphere('matte', 0.24, 0x5ea856, 0.26, 0.54, -0.04, 1.25, 0.24, 0.72, 10, 0, 0, -0.35);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const head = new THREE.Group();
    head.position.set(0, 1.04, 0);
    const b = new GeoBatch();
    b.sphere('matte', 0.36, 0x5ea856, 0, 0.14, 0, 1.04, 0.82, 1.18, 12);
    // Bold bright pink-red smiling jaw peeking forward
    b.sphere('matte', 0.27, 0xe35d73, 0, 0.13, 0.22, 0.92, 0.42, 0.82, 10);
    // Silly white cartoon teeth along upper lip
    for (let i = -1; i <= 1; i++) {
      b.cone('matte', 0.055, 0.13, 0xffffff, i * 0.12, 0.26, 0.38, 6, Math.PI, 0, 0);
    }
    // Googly eyes on top of head!
    for (const sx of [-0.15, 0.15]) {
      b.sphere('glossy', 0.085, 0xffffff, sx, 0.38, 0.18, 1, 1, 0.75, 8);
      b.sphere('glossy', 0.042, 0x1a1a1a, sx, 0.38, 0.25, 1, 1, 0.6, 6);
    }
    // Little sneezing polka dots
    b.sphere('matte', 0.075, 0x9ce079, -0.28, 0.22, -0.06, 1, 1, 0.7, 8);
    b.sphere('matte', 0.075, 0x9ce079, 0.28, 0.22, -0.06, 1, 1, 0.7, 8);
    mountGeoSet(head, b.build());
    group.add(head);
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          // Wind back then forward AH-CHOMP!
          head.rotation.x = t < 0.35 ? -t * 1.8 : Math.sin((t - 0.35) * Math.PI * 3) * 0.65;
          head.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.28);
        } else {
          head.rotation.x = 0;
          head.scale.setScalar(1);
        }
      },
      dispose() {},
    };
  };
  return { key: 'sneezy_plant__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'sneeze_chomp', buildDynamic: dynBuild };
}

function buildCuckooClock(): DecorModelTemplate {
  const base = new GeoBatch();
  base.box('matte', 0.72, 0.88, 0.34, 0x9c5a32, 0, 0, 0.17);
  base.cone('matte', 0.56, 0.42, 0x703b1d, 0, 0.62, 0.17, 4, 0, Math.PI / 4, 0);
  // Clock face
  base.cyl('matte', 0.24, 0.24, 0.04, 0xfff5de, 0, -0.06, 0.35, 16, Math.PI / 2, 0, 0);
  base.box('matte', 0.03, 0.16, 0.02, 0x2a2018, 0, 0.0, 0.38, 0, 0, 0.4);
  base.box('matte', 0.13, 0.03, 0.02, 0x2a2018, 0.05, -0.06, 0.38);
  // Hanging pinecone weights
  base.cyl('glossy', 0.04, 0.06, 0.22, 0xdba942, -0.18, -0.58, 0.16, 8);
  base.cyl('glossy', 0.04, 0.06, 0.22, 0xdba942, 0.18, -0.62, 0.16, 8);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const bird = new THREE.Group();
    bird.position.set(0, 0.3, 0.25);
    const bb = new GeoBatch();
    bb.sphere('glossy', 0.11, 0xf5d273, 0, 0, 0, 1, 0.9, 1.2, 10);
    bb.cone('matte', 0.05, 0.12, 0xe86a2a, 0, 0, 0.16, 6, Math.PI / 2, 0, 0);
    mountGeoSet(bird, bb.build());
    group.add(bird);
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          bird.position.z = 0.25 + Math.sin(t * Math.PI) * 0.42;
          bird.rotation.z = Math.sin(t * Math.PI * 6) * 0.32;
        } else {
          bird.position.z = 0.25;
          bird.rotation.z = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'cuckoo_clock__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'cuckoo_pop', buildDynamic: dynBuild };
}

function buildToasterCrown(): DecorModelTemplate {
  const base = new GeoBatch();
  base.box('glossy', 0.46, 0.34, 0.32, 0xcad4de, 0, 0.17, 0);
  // Tiny royal crown emblem
  base.cone('glossy', 0.08, 0.12, 0xf0be44, 0, 0.2, 0.18, 6);
  base.box('matte', 0.34, 0.04, 0.06, 0x2a2d33, 0, 0.34, -0.07);
  base.box('matte', 0.34, 0.04, 0.06, 0x2a2d33, 0, 0.34, 0.07);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const toast = new THREE.Group();
    const tb = new GeoBatch();
    tb.box('matte', 0.28, 0.22, 0.035, 0xe6b157, 0, 0.28, -0.07);
    tb.box('matte', 0.28, 0.22, 0.035, 0xdfa446, 0, 0.28, 0.07);
    mountGeoSet(toast, tb.build());
    group.add(toast);
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          toast.position.y = Math.max(0, Math.sin(t * Math.PI) * 0.95);
          toast.rotation.z = Math.sin(t * Math.PI * 2) * 0.18;
        } else {
          toast.position.y = 0;
          toast.rotation.z = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'toaster_crown__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'toast_launch', buildDynamic: dynBuild };
}

// ============================================================================
// RIDICULOUS (6 items — ALL animated!)
// ============================================================================

function buildSnowmanFridge(): DecorModelTemplate {
  const base = new GeoBatch();
  // Pastel aqua retro fridge body
  base.box('glossy', 1.24, 2.28, 0.96, 0x89d4dc, 0, 1.14, 0);
  // Dark chilled inside alcove visible from front!
  base.box('matte', 0.98, 1.38, 0.18, 0xd8f2f5, 0, 0.96, 0.44);
  base.box('glossy', 1.28, 0.1, 1.0, 0x72bec7, 0, 2.28, 0);
  // Little freezer door & chrome handle
  base.box('glossy', 1.18, 0.48, 0.08, 0x9de0e7, 0, 1.98, 0.5);
  base.capsule('glossy', 0.04, 0.28, 0xffffff, -0.34, 1.98, 0.58, 0, 0, Math.PI / 2);

  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const sm = new THREE.Group();
    sm.position.set(0, 0.34, 0.52);
    const sb = new GeoBatch();
    sb.sphere('matte', 0.32, 0xffffff, 0, 0.28, 0, 1, 0.92, 1, 12);
    sb.sphere('matte', 0.24, 0xffffff, 0, 0.72, 0, 1, 0.95, 1, 12);
    sb.sphere('matte', 0.18, 0xffffff, 0, 1.06, 0, 1, 1, 1, 12);
    // Cute carrot nose & red scarf!
    sb.cone('matte', 0.045, 0.2, 0xf27629, 0, 1.06, 0.24, 8, Math.PI / 2, 0, 0);
    sb.torus('matte', 0.18, 0.045, 0xd94148, 0, 0.91, 0, Math.PI / 2, 0, 0);
    sb.sphere('glossy', 0.028, 0x1a1a1a, -0.06, 1.1, 0.16, 1, 1, 1, 6);
    sb.sphere('glossy', 0.028, 0x1a1a1a, 0.06, 1.1, 0.16, 1, 1, 1, 6);
    mountGeoSet(sm, sb.build());
    group.add(sm);
    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          sm.position.z = 0.52 + Math.sin(t * Math.PI) * 0.48;
          sm.rotation.z = Math.sin(t * Math.PI * 6) * 0.18;
        } else {
          sm.position.z = 0.52 + Math.sin(time * 1.4) * 0.03;
          sm.rotation.z = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'snowman_fridge__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'snowman_wave', buildDynamic: dynBuild };
}

function buildWanderingSofa(): DecorModelTemplate {
  const base = new GeoBatch();
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const b = new GeoBatch();
    // Fluffy marshmallow cloud sofa
    for (const sx of [-0.62, 0, 0.62]) {
      b.sphere('matte', 0.48, 0xe8f4ff, sx, 0.54, 0.06, 1, 0.58, 0.92, 12);
      b.sphere('matte', 0.44, 0xd4e8ff, sx, 0.94, -0.32, 0.96, 0.85, 0.56, 12);
    }
    // Four hilarious red sneaky sneakers!
    for (const sx of [-0.88, 0.88]) {
      for (const sz of [-0.34, 0.34]) {
        b.capsule('matte', 0.12, 0.22, 0xff6e54, sx, 0.14, sz + 0.08, Math.PI / 2, 0, 0);
        b.box('matte', 0.24, 0.06, 0.44, 0xffffff, sx, 0.04, sz + 0.06);
      }
    }
    mountGeoSet(group, b.build());
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          // Sneaks sideways in a bouncy arc then scuttles right back!
          group.position.x = Math.sin(t * Math.PI) * 1.15;
          group.position.y = Math.abs(Math.sin(t * Math.PI * 6)) * 0.16;
          group.rotation.z = Math.sin(t * Math.PI * 6) * 0.08;
        } else {
          group.position.x = 0;
          group.position.y = 0;
          group.rotation.z = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'wandering_sofa__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'sofa_scurry', buildDynamic: dynBuild };
}

function buildGiantDonutBed(): DecorModelTemplate {
  const base = new GeoBatch();
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const b = new GeoBatch();
    // Golden fried donut base + lush pink strawberry frosting crowning the top!
    b.torus('matte', 1.05, 0.48, 0xe6a857, 0, 0.44, 0, Math.PI / 2, 0, 0, 1, 1, 0.82, 28);
    b.torus('glossy', 1.05, 0.45, 0xff7fb2, 0, 0.71, 0, Math.PI / 2, 0, 0, 1, 1, 0.50, 26);
    // Cozy round pillow tucked in the center hole!
    b.sphere('matte', 0.68, 0xfff5e0, 0, 0.34, 0, 1, 0.38, 1, 14);
    // Rainbow sprinkles resting clearly on top of frosting!
    const spCols = [0xffe04d, 0x5cc4ff, 0x76e08b, 0xffffff, 0xff5e7e];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 0.88 + (i % 2) * 0.28;
      b.capsule('glossy', 0.048, 0.16, spCols[i % spCols.length], Math.sin(a) * r, 0.94, Math.cos(a) * r, Math.PI / 2, a * 1.7, 0);
    }
    mountGeoSet(group, b.build());
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          group.rotation.y = t * Math.PI * 2;
          group.position.y = Math.sin(t * Math.PI) * 0.35;
        } else {
          group.rotation.y = 0;
          group.position.y = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'giant_donut_bed__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'spin_bounce', buildDynamic: dynBuild };
}

function buildCloudSwing(): DecorModelTemplate {
  const base = new GeoBatch();
  // Ceiling hanging mount (y = 0 sits at ceiling)
  base.cyl('glossy', 0.16, 0.12, 0.08, 0xdba942, 0, -0.04, 0, 12);
  base.cyl('glossy', 0.028, 0.028, 0.56, 0xdba942, 0, -0.32, 0, 8);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const b = new GeoBatch();
    // Fluffy sky-grey stormcloud puffs
    const puffs = [[0, -0.72, 0, 0.44], [-0.46, -0.76, 0.1, 0.36], [0.46, -0.76, -0.08, 0.36], [-0.18, -0.7, -0.32, 0.34], [0.22, -0.7, 0.32, 0.32]];
    puffs.forEach(([x, y, z, r]) => b.sphere('matte', r, 0xdbe8f5, x, y, z, 1.1, 0.78, 1, 10));
    // Glowing raindrops & tiny lightning bolt!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.cone('emissive', 0.06, 0.18, 0x7cd8ff, Math.sin(a) * 0.48, -1.16 - (i % 2) * 0.14, Math.cos(a) * 0.38, 6);
    }
    b.cone('emissive', 0.08, 0.36, 0xffe052, 0, -1.16, 0, 5, Math.PI, 0, 0.25);
    mountGeoSet(group, b.build());
    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        group.rotation.y = Math.sin(time * 0.65) * 0.18;
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          group.position.y = Math.sin(t * Math.PI * 6) * 0.08;
        } else {
          group.position.y = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'cloud_swing__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'sparkle_sway', buildDynamic: dynBuild };
}

function buildPizzaTable(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 0.2, 0.28, 0.74, 0x8a562a, 0, 0.37, 0, 14);
  base.cyl('matte', 0.62, 0.68, 0.08, 0x704322, 0, 0.04, 0, 16);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const b = new GeoBatch();
    // Golden crust + melted cheese + pepperoni! (top surface y = 0.86)
    b.torus('matte', 1.06, 0.11, 0xd99438, 0, 0.79, 0, Math.PI / 2, 0, 0, 1, 1, 0.72, 26);
    b.cyl('glossy', 1.02, 1.02, 0.11, 0xf5be4f, 0, 0.805, 0, 26);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.62 : 0.34;
      b.cyl('matte', 0.16, 0.16, 0.026, 0xd64731, Math.sin(a) * r, 0.862, Math.cos(a) * r, 10);
    }
    mountGeoSet(group, b.build());
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          group.rotation.y = t * Math.PI * 6;
        } else {
          group.rotation.y = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'pizza_table__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'spin_bounce', buildDynamic: dynBuild };
}

function buildDiscoDuckFountain(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 1.18, 1.24, 0.34, 0xd9d2c5, 0, 0.17, 0, 22);
  base.cyl('glossy', 1.04, 1.02, 0.08, 0x7fd6e8, 0, 0.36, 0, 22);
  base.cyl('matte', 0.24, 0.32, 0.68, 0xc9c0b0, 0, 0.68, 0, 14);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const top = new THREE.Group();
    top.position.set(0, 1.08, 0);
    const b = new GeoBatch();
    b.sphere('glossy', 0.28, 0xffe04d, 0, 0.16, 0, 1, 0.85, 1.2, 12);
    b.sphere('glossy', 0.18, 0xffe04d, 0, 0.42, 0.14, 1, 1, 1, 10);
    b.sphere('glossy', 0.08, 0xf27024, 0, 0.38, 0.32, 1.2, 0.5, 1.1, 8);
    // Tiny sparkling disco crown ball
    b.sphere('emissive', 0.14, 0xb8f0ff, 0, 0.68, 0.08, 1, 1, 1, 8);
    mountGeoSet(top, b.build());
    group.add(top);
    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        const speed = funTimer > 0 && funDuration > 0 ? 7.5 : 1.1;
        top.rotation.y = time * speed;
        top.position.y = 1.08 + Math.sin(time * (funTimer > 0 ? 9 : 2.5)) * 0.06;
      },
      dispose() {},
    };
  };
  return { key: 'gnome_hot_tub__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'duck_salute', buildDynamic: dynBuild };
}

// ============================================================================
// TOTALLY UNHINGED (4 items — ALL animated!)
// ============================================================================

function buildUfoBed(): DecorModelTemplate {
  const base = new GeoBatch();
  // Round futuristic landing pad mattress on the floor
  base.cyl('matte', 1.38, 1.48, 0.24, 0x3f4c63, 0, 0.12, 0, 24);
  base.cyl('matte', 1.18, 1.2, 0.18, 0x9effd6, 0, 0.26, 0, 22);
  base.sphere('matte', 0.38, 0xffffff, 0, 0.42, -0.52, 1.25, 0.42, 0.72, 10);

  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const saucer = new THREE.Group();
    saucer.position.set(0, 2.08, 0);
    const b = new GeoBatch();
    b.cyl('glossy', 0.48, 1.42, 0.3, 0x7a8a9e, 0, 0, 0, 24);
    b.sphere('glossy', 0.56, 0x72f5c5, 0, 0.22, 0, 1, 0.65, 1, 16);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.sphere('emissive', 0.08, i % 2 === 0 ? 0x63ffbe : 0xffe066, Math.sin(a) * 1.18, -0.05, Math.cos(a) * 1.18, 1, 0.65, 1, 8);
    }
    mountGeoSet(saucer, b.build());
    group.add(saucer);

    // Translucent tractor beam cone!
    const beamGeo = new THREE.CylinderGeometry(0.45, 1.18, 1.82, 18, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x63ffbe,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 1.12;
    group.add(beam);

    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        const boost = funTimer > 0 && funDuration > 0 ? Math.sin((1 - funTimer / funDuration) * Math.PI) : 0;
        saucer.rotation.y = time * (0.9 + boost * 4.5);
        saucer.position.y = 2.08 + Math.sin(time * 2.1) * 0.08 + boost * 0.22;
        beamMat.opacity = 0.18 + Math.sin(time * 5) * 0.06 + boost * 0.26;
      },
      dispose() {
        beamGeo.dispose();
        beamMat.dispose();
      },
    };
  };
  return { key: 'ufo_bed__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'ufo_hover', buildDynamic: dynBuild };
}

function buildDinoSweater(): DecorModelTemplate {
  const base = new GeoBatch();
  // Round museum display plinth
  base.cyl('matte', 1.15, 1.24, 0.22, 0x705844, 0, 0.11, 0, 20);
  const bone = 0xf5ecd9;
  const sweater = 0xe85b6c;
  const stripe = 0xffdf78;
  // Legs standing on plinth
  base.cyl('matte', 0.1, 0.12, 0.72, bone, -0.28, 0.56, 0, 8);
  base.cyl('matte', 0.1, 0.12, 0.72, bone, 0.28, 0.56, 0, 8);
  // Cozy chunky knitted sweater torso!
  base.capsule('matte', 0.42, 0.68, sweater, 0, 1.22, 0, 0.42, 0, 0, 1.0, 1.0, 0.9);
  base.torus('matte', 0.41, 0.08, stripe, 0, 1.06, -0.04, Math.PI / 2 + 0.42, 0, 0);
  base.torus('matte', 0.37, 0.07, stripe, 0, 1.38, 0.09, Math.PI / 2 + 0.42, 0, 0);
  // Curved bone neck & proud tail
  base.cyl('matte', 0.11, 0.13, 0.52, bone, 0, 1.72, 0.28, 8, 0.35, 0, 0);
  base.cone('matte', 0.18, 0.98, bone, 0, 0.95, -0.78, 8, -1.85, 0, 0);

  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const head = new THREE.Group();
    head.position.set(0, 1.98, 0.38);
    const hb = new GeoBatch();
    hb.box('matte', 0.38, 0.26, 0.58, bone, 0, 0.08, 0.16);
    hb.box('matte', 0.32, 0.1, 0.44, bone, 0, -0.1, 0.18);
    hb.sphere('glossy', 0.055, 0x2a2420, -0.14, 0.12, 0.22, 1, 1, 1, 6);
    hb.sphere('glossy', 0.055, 0x2a2420, 0.14, 0.12, 0.22, 1, 1, 1, 6);
    mountGeoSet(head, hb.build());
    group.add(head);
    return {
      group,
      update(_time, _dt, funTimer, funDuration) {
        if (funTimer > 0 && funDuration > 0) {
          const t = 1 - funTimer / funDuration;
          head.rotation.x = Math.sin(t * Math.PI * 10) * 0.18;
          head.rotation.y = Math.sin(t * Math.PI * 2) * 0.22;
        } else {
          head.rotation.x = 0;
          head.rotation.y = 0;
        }
      },
      dispose() {},
    };
  };
  return { key: 'dino_sweater__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'dino_chatter', buildDynamic: dynBuild };
}

function buildMoonAquarium(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.2, 0.16, 0.08, 0xdba942, 0, -0.04, 0, 12);
  base.cyl('glossy', 0.03, 0.03, 0.42, 0xdba942, 0, -0.25, 0, 8);
  // Dark cosmic ceiling dome frame
  base.torus('glossy', 0.88, 0.06, 0xdba942, 0, -0.78, 0, Math.PI / 2, 0, 0, 1, 1, 1, 22);
  const dynBuild = (): DynamicRig => {
    const tankGeo = new THREE.SphereGeometry(0.84, 18, 14);
    const tankMat = new THREE.MeshBasicMaterial({ color: 0x3b60d9, transparent: true, opacity: 0.26, depthWrite: false });
    const group = new THREE.Group();
    const dome = new THREE.Mesh(tankGeo, tankMat);
    dome.position.y = -0.86;
    group.add(dome);
    const jellies = new THREE.Group();
    jellies.position.y = -0.86;
    const jb = new GeoBatch();
    const jPos = [[-0.28, 0.16, 0.12, 0x94fff0], [0.26, -0.08, -0.18, 0xffa6e8], [0, -0.22, 0.24, 0xa8d8ff]];
    jPos.forEach(([x, y, z, col]) => {
      jb.sphere('emissive', 0.16, col as number, x as number, y as number, z as number, 1, 0.65, 1, 10);
      jb.cyl('emissive', 0.025, 0.015, 0.28, col as number, x as number, (y as number) - 0.18, z as number, 6);
    });
    mountGeoSet(jellies, jb.build());
    group.add(jellies);
    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        const boost = funTimer > 0 && funDuration > 0 ? 3.5 : 0.7;
        jellies.rotation.y = time * boost;
        jellies.position.y = -0.86 + Math.sin(time * 2.4) * 0.08;
      },
      dispose() {
        tankGeo.dispose();
        tankMat.dispose();
      },
    };
  };
  return { key: 'moon_aquarium__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'sparkle_sway', buildDynamic: dynBuild };
}

function buildCheeseThrone(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 1.12, 1.24, 0.16, 0x6b5239, 0, 0.08, 0, 18);
  base.box('matte', 0.96, 0.42, 0.86, 0xe3a84f, 0, 0.36, 0);
  base.sphere('matte', 0.48, 0xff6f3d, 0, 0.6, 0.08, 1.0, 0.3, 0.92, 12);
  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const wheel = new THREE.Group();
    wheel.position.set(0, 1.16, -0.34);
    const wb = new GeoBatch();
    wb.torus('glossy', 0.94, 0.09, 0xf2c249, 0, 0, 0, 0, 0, 0, 1, 1, 1, 24);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      wb.cyl('glossy', 0.032, 0.032, 1.84, 0xe3a84f, 0, 0, 0, 6, 0, 0, a);
    }
    wb.sphere('emissive', 0.16, 0xff6f3d, 0, 0, 0, 1, 1, 1, 10);
    mountGeoSet(wheel, wb.build());
    group.add(wheel);
    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        const sp = funTimer > 0 && funDuration > 0 ? 11 : 0.45;
        wheel.rotation.z = time * sp;
      },
      dispose() {},
    };
  };
  return { key: 'cheese_throne__v0', staticGeos: base.build(), hasDynamic: true, defaultFunAnim: 'rocket_boost', buildDynamic: dynBuild };
}

function wrapDynamicDisposal(tpl: DecorModelTemplate): DecorModelTemplate {
  if (!tpl.buildDynamic) return tpl;
  const origBuild = tpl.buildDynamic;
  return {
    ...tpl,
    buildDynamic: () => {
      const tracked: THREE.BufferGeometry[] = [];
      const prev = _activeDynamicGeos;
      _activeDynamicGeos = tracked;
      let rig: DynamicRig;
      try {
        rig = origBuild();
      } finally {
        _activeDynamicGeos = prev;
      }
      const origDispose = rig.dispose;
      return {
        ...rig,
        dispose() {
          origDispose();
          for (const g of tracked) g.dispose();
          tracked.length = 0;
        },
      };
    },
  };
}

function buildBathDuckLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('glossy', new THREE.CylinderGeometry(0.24, 0.28, 0.09, 14), 0xe6b84c, 0, 0.045, 0);
  b.add('emissive', new THREE.SphereGeometry(0.21, 14, 10), 0xffe26a, 0, 0.25, 0, 0, 0, 0, 1.0, 0.85, 1.18);
  b.add('emissive', new THREE.SphereGeometry(0.14, 12, 10), 0xffea82, 0, 0.44, 0.12);
  b.add('glossy', new THREE.ConeGeometry(0.06, 0.13, 8), 0xff8c2b, 0, 0.43, 0.27, Math.PI / 2, 0, 0);
  b.add('glossy', new THREE.SphereGeometry(0.024, 6, 6), 0x222222, -0.055, 0.48, 0.22);
  b.add('glossy', new THREE.SphereGeometry(0.024, 6, 6), 0x222222, 0.055, 0.48, 0.22);
  b.add('glossy', new THREE.CylinderGeometry(0.07, 0.05, 0.07, 6), 0xf4c430, 0, 0.58, 0.12);
  return { key: 'bath_duck_lamp_0', staticGeos: b.build(), hasDynamic: false };
}

function buildBathTowelWarmer(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.BoxGeometry(0.92, 0.1, 0.56), 0xd8a872, 0, 0.08, 0);
  for (const sx of [-0.4, 0.4]) {
    for (const sz of [-0.22, 0.22]) {
      b.add('glossy', new THREE.CylinderGeometry(0.036, 0.042, 0.88, 8), 0xdfb255, sx, 0.46, sz);
    }
  }
  b.add('glossy', new THREE.BoxGeometry(0.98, 0.09, 0.62), 0xf7f5ee, 0, 0.91, 0);
  b.add('matte', new THREE.BoxGeometry(0.86, 0.06, 0.5), 0x7ad8cf, 0, 0.5, 0);
  const tCols = [0x7ad8cf, 0xf7a992, 0xfff0c2, 0xc8a9f2];
  for (let i = 0; i < 4; i++) {
    b.add('matte', new THREE.CylinderGeometry(0.09, 0.09, 0.44, 10), tCols[i], -0.28 + i * 0.19, 0.62, 0, Math.PI / 2, 0, 0);
  }
  b.add('glossy', new THREE.CylinderGeometry(0.08, 0.09, 0.2, 10), 0xc8a9f2, -0.22, 1.04, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.07, 0.08, 0.16, 10), 0x82e2d8, 0.18, 1.02, 0);
  return { key: 'bath_towel_warmer_0', staticGeos: b.build(), hasDynamic: false };
}

function buildBathBubbleFountain(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('glossy', new THREE.CylinderGeometry(0.76, 0.62, 0.34, 18), 0x72d4cc, 0, 0.18, 0);
  b.add('glossy', new THREE.TorusGeometry(0.74, 0.075, 8, 18), 0xf6fbfa, 0, 0.35, 0, Math.PI / 2, 0, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.24, 0.34, 0.48, 12), 0xe6b84c, 0, 0.56, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.46, 0.32, 0.22, 16), 0x82e2d8, 0, 0.84, 0);
  const bSpots: Array<[number, number, number, number]> = [
    [-0.36, 0.48, 0.24, 0.14], [0.35, 0.46, -0.2, 0.15], [0.18, 0.5, 0.36, 0.13],
    [-0.22, 0.96, 0.14, 0.14], [0.24, 0.95, -0.14, 0.13], [0, 1.02, -0.22, 0.12],
  ];
  for (const [bx, by, bz, br] of bSpots) {
    b.add('emissive', new THREE.SphereGeometry(br, 10, 8), 0xe8fbff, bx, by, bz);
  }
  b.add('glossy', new THREE.SphereGeometry(0.18, 12, 10), 0xffd844, 0, 1.12, 0, 0, 0, 0, 1.0, 0.85, 1.18);
  b.add('glossy', new THREE.SphereGeometry(0.12, 10, 8), 0xffde59, 0, 1.3, 0.11);
  b.add('glossy', new THREE.ConeGeometry(0.05, 0.11, 8), 0xff8c2b, 0, 1.29, 0.24, Math.PI / 2, 0, 0);
  return { key: 'bath_bubble_fountain_0', staticGeos: b.build(), hasDynamic: false };
}

function buildBathRoyalClawfootTub(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('glossy', new THREE.CylinderGeometry(1.05, 0.88, 0.72, 18), 0xf9fbfb, 0, 0.48, 0, 0, 0, 0, 1.25, 1.0, 0.76);
  b.add('glossy', new THREE.TorusGeometry(0.98, 0.085, 10, 22), 0xffffff, 0, 0.84, 0, Math.PI / 2, 0, 0, 1.28, 0.78, 1.0);
  b.add('glossy', new THREE.TorusGeometry(0.98, 0.032, 8, 22), 0xe5b84c, 0, 0.9, 0, Math.PI / 2, 0, 0, 1.28, 0.78, 1.0);
  for (const sx of [-0.95, 0.95]) {
    for (const sz of [-0.52, 0.52]) {
      b.add('glossy', new THREE.SphereGeometry(0.13, 10, 8), 0xe5b84c, sx, 0.12, sz, 0, 0, 0, 1.1, 0.85, 1.1);
    }
  }
  b.add('glossy', new THREE.CylinderGeometry(0.045, 0.06, 0.52, 10), 0xe5b84c, -1.24, 1.06, 0);
  b.add('glossy', new THREE.TorusGeometry(0.16, 0.042, 8, 14, Math.PI), 0xe5b84c, -1.08, 1.3, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.92, 0.92, 0.06, 16), 0x62d5dc, 0, 0.8, 0, 0, 0, 0, 1.22, 1.0, 0.72);
  const foam: Array<[number, number, number, number]> = [
    [-0.65, 0.9, 0.15, 0.24], [-0.25, 0.95, -0.18, 0.28], [0.22, 0.94, 0.22, 0.26],
    [0.68, 0.91, -0.12, 0.24], [0.0, 0.98, 0.02, 0.3], [0.48, 0.92, 0.3, 0.2], [-0.48, 0.9, -0.28, 0.2],
  ];
  for (const [fx, fy, fz, fr] of foam) {
    b.add('emissive', new THREE.SphereGeometry(fr, 10, 8), 0xf0fdff, fx, fy, fz);
  }
  b.add('glossy', new THREE.SphereGeometry(0.19, 12, 10), 0xffd740, 0.18, 1.22, 0, 0, 0, 0, 1.0, 0.84, 1.2);
  b.add('glossy', new THREE.SphereGeometry(0.13, 10, 8), 0xffe055, 0.18, 1.4, 0.12);
  b.add('glossy', new THREE.ConeGeometry(0.055, 0.12, 8), 0xff8c2b, 0.18, 1.38, 0.26, Math.PI / 2, 0, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.075, 0.055, 0.075, 6), 0xffc425, 0.18, 1.54, 0.12);
  return { key: 'bath_royal_clawfoot_tub_0', staticGeos: b.build(), hasDynamic: false };
}

function buildObsStarGlobe(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.CylinderGeometry(0.24, 0.3, 0.14, 14), 0x4b2e1b, 0, 0.07, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.06, 0.08, 0.28, 10), 0xe6b84c, 0, 0.26, 0);
  b.add('glossy', new THREE.TorusGeometry(0.32, 0.03, 8, 20), 0xf0c85c, 0, 0.62, 0, 0, 0.3, 0.25);
  b.add('glossy', new THREE.SphereGeometry(0.26, 14, 12), 0x1b2b5e, 0, 0.62, 0);
  b.add('emissive', new THREE.TorusGeometry(0.27, 0.015, 6, 18), 0xffe47a, 0, 0.62, 0, Math.PI * 0.35, 0.2, 0);
  b.add('emissive', new THREE.SphereGeometry(0.04, 8, 6), 0xfff3b0, 0.14, 0.72, 0.18);
  return { key: 'obs_star_globe_0', staticGeos: b.build(), hasDynamic: false };
}

function buildObsZodiacRug(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.CylinderGeometry(1.15, 1.15, 0.04, 24), 0x1c2552, 0, 0.02, 0);
  b.add('glossy', new THREE.TorusGeometry(1.04, 0.035, 6, 28), 0xe6b84c, 0, 0.045, 0, Math.PI / 2, 0, 0);
  b.add('emissive', new THREE.TorusGeometry(0.62, 0.02, 6, 24), 0xffe37a, 0, 0.046, 0, Math.PI / 2, 0, 0);
  b.add('emissive', new THREE.CylinderGeometry(0.22, 0.22, 0.02, 8), 0xffd54f, 0, 0.048, 0);
  return { key: 'obs_zodiac_rug_0', staticGeos: b.build(), hasDynamic: false };
}

function buildObsShootingStarLamp(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('glossy', new THREE.CylinderGeometry(0.26, 0.32, 0.12, 14), 0x26356b, 0, 0.06, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.045, 0.055, 1.35, 10), 0xe6b84c, 0, 0.74, 0);
  b.add('glossy', new THREE.TorusGeometry(0.24, 0.04, 8, 16, Math.PI * 1.1), 0xf0c85c, 0.18, 1.44, 0, 0, 0, -0.4);
  b.add('emissive', new THREE.OctahedronGeometry(0.2, 0), 0xffe67a, 0.38, 1.24, 0);
  b.add('emissive', new THREE.SphereGeometry(0.08, 8, 6), 0x8ef2ff, 0.24, 1.38, 0.06);
  return { key: 'obs_shooting_star_lamp_0', staticGeos: b.build(), hasDynamic: false };
}

function buildObsRoyalOrrery(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.CylinderGeometry(0.45, 0.54, 0.24, 16), 0x3b2416, 0, 0.12, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.1, 0.14, 0.56, 12), 0xe6b84c, 0, 0.46, 0);
  b.add('emissive', new THREE.SphereGeometry(0.2, 14, 10), 0xffd54f, 0, 0.92, 0);
  for (const [r, hex, ang] of [[0.38, 0xff8a65, 0.4], [0.56, 0x64b5f6, 2.3], [0.74, 0xce93d8, 4.4]] as const) {
    b.add('glossy', new THREE.TorusGeometry(r, 0.018, 6, 24), 0xdfb255, 0, 0.92, 0, Math.PI / 2, 0, 0);
    b.add('glossy', new THREE.SphereGeometry(0.095, 10, 8), hex, Math.cos(ang) * r, 0.92, Math.sin(ang) * r);
  }
  return { key: 'obs_royal_orrery_0', staticGeos: b.build(), hasDynamic: false };
}

function buildAtticHatStand(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.CylinderGeometry(0.3, 0.36, 0.1, 12), 0x6b3f22, 0, 0.05, 0);
  b.add('matte', new THREE.CylinderGeometry(0.055, 0.075, 1.48, 10), 0x7b4b28, 0, 0.8, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12), 0x2c2238, 0, 1.66, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14), 0x2c2238, 0, 1.54, 0);
  b.add('matte', new THREE.TorusGeometry(0.19, 0.028, 6, 14), 0xd84366, 0, 1.58, 0, Math.PI / 2, 0, 0);
  b.add('matte', new THREE.ConeGeometry(0.16, 0.28, 10), 0x6d479c, 0.26, 1.24, 0, 0, 0, -0.45);
  return { key: 'attic_hat_stand_0', staticGeos: b.build(), hasDynamic: false };
}

function buildAtticSteamerTrunk(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.BoxGeometry(1.16, 0.56, 0.68), 0x7a4236, 0, 0.28, 0);
  b.add('matte', new THREE.CylinderGeometry(0.34, 0.34, 1.16, 12, 1, false, 0, Math.PI), 0x8c4d3f, 0, 0.56, 0, 0, 0, Math.PI / 2);
  for (const sx of [-0.42, 0.42]) {
    b.add('glossy', new THREE.BoxGeometry(0.09, 0.66, 0.72), 0xe6b84c, sx, 0.44, 0);
  }
  b.add('glossy', new THREE.BoxGeometry(0.16, 0.18, 0.08), 0xf4c856, 0, 0.56, 0.35);
  return { key: 'attic_steamer_trunk_0', staticGeos: b.build(), hasDynamic: false };
}

function buildAtticFunhouseMirror(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('glossy', new THREE.BoxGeometry(0.96, 0.14, 0.46), 0x8b522c, 0, 0.07, 0);
  b.add('glossy', new THREE.BoxGeometry(0.92, 1.72, 0.14), 0xe5b84c, 0, 0.98, 0);
  b.add('emissive', new THREE.BoxGeometry(0.72, 1.48, 0.16), 0xdff6ff, 0, 0.98, 0.02);
  b.add('glossy', new THREE.TorusGeometry(0.32, 0.06, 8, 16, Math.PI), 0xf4c856, 0, 1.84, 0);
  return { key: 'attic_funhouse_mirror_0', staticGeos: b.build(), hasDynamic: false };
}

function buildAtticVelvetVanity(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.BoxGeometry(1.22, 0.78, 0.62), 0x6f3956, 0, 0.39, 0);
  b.add('glossy', new THREE.BoxGeometry(1.3, 0.1, 0.68), 0xf7efe4, 0, 0.81, 0);
  b.add('glossy', new THREE.TorusGeometry(0.42, 0.06, 8, 18), 0xe8bc52, 0, 1.38, -0.22);
  b.add('emissive', new THREE.CircleGeometry(0.38, 16), 0xe6f8ff, 0, 1.38, -0.2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.add('emissive', new THREE.SphereGeometry(0.045, 7, 6), 0xfff3b0, Math.cos(a) * 0.46, 1.38 + Math.sin(a) * 0.46, -0.18);
  }
  return { key: 'attic_velvet_vanity_0', staticGeos: b.build(), hasDynamic: false };
}

function buildToyRockingBunny(): DecorModelTemplate {
  const b = new GeoBatch();
  for (const sz of [-0.22, 0.22]) {
    b.add('matte', new THREE.TorusGeometry(0.55, 0.045, 8, 16, Math.PI * 0.7), 0xc77d42, 0, 0.56, sz, 0, 0, Math.PI * 1.15);
  }
  b.add('matte', new THREE.SphereGeometry(0.3, 12, 10), 0xf2dfc4, 0, 0.46, 0, 0, 0, 0, 1.3, 0.9, 0.85);
  b.add('matte', new THREE.SphereGeometry(0.2, 12, 10), 0xf6e8d2, 0.34, 0.72, 0);
  b.add('matte', new THREE.CylinderGeometry(0.045, 0.055, 0.32, 8), 0xf2dfc4, 0.32, 1.0, -0.07, -0.15, 0, 0.12);
  b.add('matte', new THREE.CylinderGeometry(0.045, 0.055, 0.32, 8), 0xf2dfc4, 0.32, 1.0, 0.07, 0.15, 0, 0.12);
  b.add('matte', new THREE.BoxGeometry(0.26, 0.1, 0.28), 0xd94e4e, -0.02, 0.7, 0);
  return { key: 'toy_rocking_bunny_0', staticGeos: b.build(), hasDynamic: false };
}

function buildToyClockworkShelf(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.BoxGeometry(1.16, 1.48, 0.46), 0x8b5630, 0, 0.74, 0);
  b.add('matte', new THREE.BoxGeometry(1.04, 0.08, 0.44), 0xc98a50, 0, 0.5, 0.03);
  b.add('matte', new THREE.BoxGeometry(1.04, 0.08, 0.44), 0xc98a50, 0, 1.0, 0.03);
  b.add('glossy', new THREE.TorusGeometry(0.18, 0.045, 6, 14), 0xf0c248, -0.28, 1.24, 0.14);
  b.add('glossy', new THREE.BoxGeometry(0.22, 0.22, 0.22), 0x4ea8de, 0.24, 1.15, 0.12);
  b.add('glossy', new THREE.CylinderGeometry(0.12, 0.14, 0.24, 10), 0xe85d5d, -0.18, 0.66, 0.12);
  b.add('glossy', new THREE.SphereGeometry(0.13, 10, 8), 0x70c76b, 0.26, 0.66, 0.12);
  return { key: 'toy_clockwork_shelf_0', staticGeos: b.build(), hasDynamic: false };
}

function buildToyJackInBox(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('glossy', new THREE.BoxGeometry(0.56, 0.56, 0.56), 0xd94848, 0, 0.28, 0);
  b.add('glossy', new THREE.BoxGeometry(0.58, 0.1, 0.58), 0xffd54f, 0, 0.28, 0);
  b.add('glossy', new THREE.CylinderGeometry(0.04, 0.04, 0.34, 8), 0xcfd8dc, 0, 0.72, 0);
  b.add('matte', new THREE.SphereGeometry(0.2, 12, 10), 0xfff0dc, 0, 0.98, 0);
  b.add('glossy', new THREE.ConeGeometry(0.16, 0.32, 10), 0x4b7bec, 0, 1.26, 0);
  b.add('emissive', new THREE.SphereGeometry(0.06, 8, 6), 0xffe066, 0, 1.44, 0);
  return { key: 'toy_jack_in_box_0', staticGeos: b.build(), hasDynamic: false };
}

function buildToyTrainTable(): DecorModelTemplate {
  const b = new GeoBatch();
  b.add('matte', new THREE.BoxGeometry(1.48, 0.12, 1.04), 0x5aa85e, 0, 0.62, 0);
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.42, 0.42]) {
      b.add('matte', new THREE.CylinderGeometry(0.06, 0.07, 0.6, 8), 0x8b5630, sx, 0.3, sz);
    }
  }
  b.add('matte', new THREE.TorusGeometry(0.42, 0.04, 6, 20), 0x6f4322, 0, 0.69, 0, Math.PI / 2, 0, 0, 1.45, 0.95, 1.0);
  b.add('glossy', new THREE.BoxGeometry(0.26, 0.16, 0.14), 0xe64949, 0.34, 0.78, 0.28);
  b.add('glossy', new THREE.CylinderGeometry(0.035, 0.045, 0.12, 8), 0x2f3542, 0.42, 0.9, 0.28);
  b.add('glossy', new THREE.BoxGeometry(0.2, 0.13, 0.13), 0x4ea8de, 0.06, 0.76, 0.34);
  b.add('glossy', new THREE.BoxGeometry(0.2, 0.13, 0.13), 0xffd54f, -0.2, 0.76, 0.32);
  return { key: 'toy_train_table_0', staticGeos: b.build(), hasDynamic: false };
}

export function buildExtraDecorTemplate(itemId: string): DecorModelTemplate | null {
  let tpl: DecorModelTemplate | null = null;
  switch (itemId) {
    case 'quilted_bed': tpl = buildQuiltedBed(); break;
    case 'woven_rug': tpl = buildWovenRug(); break;
    case 'acorn_lamp': tpl = buildAcornLamp(); break;
    case 'potted_fern': tpl = buildPottedFern(); break;
    case 'bunny_wreath': tpl = buildBunnyWreath(); break;
    case 'round_stool': tpl = buildRoundStool(); break;
    case 'herb_rack': tpl = buildHerbRack(); break;
    case 'cookie_jar': tpl = buildCookieJar(); break;
    case 'reading_desk': tpl = buildReadingDesk(); break;
    case 'velvet_loveseat': tpl = buildVelvetLoveseat(); break;
    case 'marble_coffee_table': tpl = buildMarbleCoffeeTable(); break;
    case 'brass_floor_lamp': tpl = buildBrassFloorLamp(); break;
    case 'gilded_mirror': tpl = buildGildedMirror(); break;
    case 'persian_rug': tpl = buildPersianRug(); break;
    case 'rose_topiary': tpl = buildRoseTopiary(); break;
    case 'burping_chair': tpl = buildBurpingChair(); break;
    case 'shy_lamp': tpl = buildShyLamp(); break;
    case 'cheese_table': tpl = buildCheeseTable(); break;
    case 'pickle_rug': tpl = buildPickleRug(); break;
    case 'sneezy_plant': tpl = buildSneezyPlant(); break;
    case 'cuckoo_clock': tpl = buildCuckooClock(); break;
    case 'toaster_crown': tpl = buildToasterCrown(); break;
    case 'snowman_fridge': tpl = buildSnowmanFridge(); break;
    case 'wandering_sofa': tpl = buildWanderingSofa(); break;
    case 'giant_donut_bed': tpl = buildGiantDonutBed(); break;
    case 'cloud_swing': tpl = buildCloudSwing(); break;
    case 'pizza_table': tpl = buildPizzaTable(); break;
    case 'gnome_hot_tub': tpl = buildDiscoDuckFountain(); break;
    case 'ufo_bed': tpl = buildUfoBed(); break;
    case 'dino_sweater': tpl = buildDinoSweater(); break;
    case 'moon_aquarium': tpl = buildMoonAquarium(); break;
    case 'cheese_throne': tpl = buildCheeseThrone(); break;
    case 'bath_duck_lamp': tpl = buildBathDuckLamp(); break;
    case 'bath_towel_warmer': tpl = buildBathTowelWarmer(); break;
    case 'bath_bubble_fountain': tpl = buildBathBubbleFountain(); break;
    case 'bath_royal_clawfoot_tub': tpl = buildBathRoyalClawfootTub(); break;
    case 'obs_star_globe': tpl = buildObsStarGlobe(); break;
    case 'obs_zodiac_rug': tpl = buildObsZodiacRug(); break;
    case 'obs_shooting_star_lamp': tpl = buildObsShootingStarLamp(); break;
    case 'obs_royal_orrery': tpl = buildObsRoyalOrrery(); break;
    case 'attic_hat_stand': tpl = buildAtticHatStand(); break;
    case 'attic_steamer_trunk': tpl = buildAtticSteamerTrunk(); break;
    case 'attic_funhouse_mirror': tpl = buildAtticFunhouseMirror(); break;
    case 'attic_velvet_vanity': tpl = buildAtticVelvetVanity(); break;
    case 'toy_rocking_bunny': tpl = buildToyRockingBunny(); break;
    case 'toy_clockwork_shelf': tpl = buildToyClockworkShelf(); break;
    case 'toy_jack_in_box': tpl = buildToyJackInBox(); break;
    case 'toy_train_table': tpl = buildToyTrainTable(); break;
    default: return null;
  }
  return tpl ? wrapDynamicDisposal(tpl) : null;
}
