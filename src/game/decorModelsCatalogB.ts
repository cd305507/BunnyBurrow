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
// 50 NEW 3D FURNITURE MODELS — PART B (Wall · Ceiling · Rugs · Clutter · Weird)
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
          if (anim === 'spin_bounce') {
            pivot.rotation.y = active ? p * Math.PI * 4 : time * 0.45;
            pivot.position.y = pivotY + (active ? Math.abs(Math.sin(p * Math.PI * 3)) * 0.18 : 0);
          } else if (anim === 'ufo_hover') {
            pivot.position.y = pivotY + Math.sin(time * (active ? 8 : 2.2)) * (active ? 0.2 : 0.06) + (active ? 0.14 : 0.05);
          } else if (anim === 'squish' || anim === 'burp_bounce') {
            const s = active ? Math.sin(p * Math.PI * 3) * 0.22 : Math.sin(time * 2.2) * 0.03;
            pivot.scale.set(1 + s * 0.65, 1 - s * 0.7, 1 + s * 0.65);
          } else if (anim === 'shy_hide') {
            const d = active ? Math.sin(p * Math.PI) * 0.22 : 0;
            pivot.scale.set(1 + d * 0.2, 1 - d * 0.45, 1 + d * 0.2);
          } else if (anim === 'dino_chatter' || anim === 'mouse_peek' || anim === 'cuckoo_pop') {
            pivot.position.z = active ? Math.sin(p * Math.PI * 4) * 0.12 : 0;
            pivot.rotation.z = active ? Math.sin(p * Math.PI * 6) * 0.14 : Math.sin(time * 1.8) * 0.03;
          } else {
            pivot.rotation.y = Math.sin(time * (active ? 8 : 1.7)) * (active ? 0.28 : 0.05);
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
// 6. WALL (10 items — flat against local Z=0, facing +Z!)
// ============================================================================

function buildOvalGoldMirror(): DecorModelTemplate {
  const b = new GeoBatch();
  b.torus('glossy', 0.46, 0.065, 0xe3b549, 0, 0, 0.05, 0, 0, 0, 0.82, 1.18, 0.65, 22);
  b.cyl('glossy', 0.43, 0.43, 0.04, 0xcfe9f7, 0, 0, 0.03, 20, Math.PI / 2, 0, 0, 0.8, 1.15);
  // Crown bow
  b.sphere('glossy', 0.12, 0xf2c85b, -0.12, 0.58, 0.07, 1.2, 0.7, 0.6, 8);
  b.sphere('glossy', 0.12, 0xf2c85b, 0.12, 0.58, 0.07, 1.2, 0.7, 0.6, 8);
  b.sphere('glossy', 0.065, 0xd49c2a, 0, 0.58, 0.09, 1, 1, 1, 8);
  return staticTpl('oval_gold_mirror', b);
}

function buildSkiWallRack(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 0.86, 0.48, 0.06, 0xc48d56, 0, 0, 0.03);
  // Crossed vintage red skis
  b.box('glossy', 0.12, 1.24, 0.04, 0xb8423f, 0, 0, 0.08, 0, 0, 0.48);
  b.box('glossy', 0.12, 1.24, 0.04, 0xb8423f, 0, 0, 0.1, 0, 0, -0.48);
  // Knit mittens hanging in center
  b.sphere('matte', 0.11, 0xf5e7c8, -0.1, -0.14, 0.13, 0.85, 1.25, 0.55, 8);
  b.sphere('matte', 0.11, 0x3b6e4c, 0.1, -0.14, 0.13, 0.85, 1.25, 0.55, 8);
  return staticTpl('ski_wall_rack', b);
}

function buildSpiceShelf(): DecorModelTemplate {
  const b = new GeoBatch();
  const wood = 0xb87d48;
  b.box('matte', 1.24, 0.68, 0.05, wood, 0, 0, 0.025);
  b.box('matte', 1.28, 0.06, 0.22, 0x996130, 0, -0.26, 0.11);
  b.box('matte', 1.28, 0.06, 0.22, 0x996130, 0, 0.06, 0.11);
  const jars = [0xe8786e, 0xf5c445, 0x63a867, 0xa874c9, 0xf29449];
  for (let i = 0; i < 5; i++) {
    const x = -0.44 + i * 0.22;
    b.cyl('glossy', 0.065, 0.065, 0.16, jars[i], x, -0.14, 0.12, 10);
    b.cyl('matte', 0.05, 0.05, 0.04, 0xfff5e4, x, -0.04, 0.12, 8);
    b.cyl('glossy', 0.06, 0.06, 0.15, jars[(i + 2) % 5], x, 0.17, 0.12, 10);
    b.cyl('matte', 0.045, 0.045, 0.04, 0xfff5e4, x, 0.26, 0.12, 8);
  }
  return staticTpl('spice_shelf', b);
}

function buildBotanicalFrame(): DecorModelTemplate {
  const b = new GeoBatch();
  const colors = [0x63a364, 0xf5c842, 0xe88ca8];
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.52;
    b.box('matte', 0.44, 0.6, 0.05, 0x9c6536, x, 0, 0.025);
    b.box('matte', 0.36, 0.52, 0.03, 0xf5ebd6, x, 0, 0.05);
    b.cyl('matte', 0.015, 0.015, 0.28, 0x4f8c52, x, -0.04, 0.07, 6);
    b.sphere('matte', 0.09, colors[i + 1], x, 0.1, 0.075, 1.1, 1.1, 0.35, 8);
  }
  return staticTpl('botanical_frame', b);
}

function buildShellWreath(): DecorModelTemplate {
  const b = new GeoBatch();
  b.torus('matte', 0.42, 0.08, 0xc7b398, 0, 0, 0.06, 0, 0, 0, 1, 1, 0.6, 20);
  b.cyl('glossy', 0.38, 0.38, 0.03, 0x8bc8de, 0, 0, 0.04, 18, Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const col = i % 2 === 0 ? 0xf2b8a2 : 0xfff0df;
    b.sphere('matte', 0.09, col, Math.sin(a) * 0.44, Math.cos(a) * 0.44, 0.1, 1.1, 0.85, 0.55, 8, 0, 0, -a);
  }
  return staticTpl('shell_wreath', b);
}

function buildHorseshoePlaque(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 0.72, 0.84, 0.06, 0x6b3e22, 0, 0, 0.03);
  b.box('matte', 0.6, 0.72, 0.03, 0x3c6eb5, 0, 0, 0.06);
  // Gleaming golden horseshoe
  b.torus('glossy', 0.22, 0.05, 0xf2c144, 0, 0.05, 0.1, 0, 0, Math.PI, 1, 1.1, 0.7, 16);
  // Blue prize ribbons
  b.box('matte', 0.1, 0.24, 0.03, 0xe8b842, -0.07, -0.26, 0.09, 0, 0, 0.18);
  b.box('matte', 0.1, 0.24, 0.03, 0xe8b842, 0.07, -0.26, 0.09, 0, 0, -0.18);
  return staticTpl('horseshoe_plaque', b);
}

function buildWoodlandTapestry(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.035, 0.035, 1.24, 0x7a4e2b, 0, 0.64, 0.06, 8, 0, 0, Math.PI / 2);
  b.box('matte', 1.06, 1.22, 0.04, 0x4f8a5e, 0, 0, 0.04);
  b.sphere('emissive', 0.18, 0xf0b84d, 0, 0.3, 0.065, 1, 1, 0.25, 12);
  b.cone('matte', 0.22, 0.42, 0x2e5e3d, -0.26, -0.14, 0.07, 6);
  b.cone('matte', 0.24, 0.48, 0x244f32, 0.22, -0.12, 0.07, 6);
  // Fringe tassels at bottom
  for (let i = -4; i <= 4; i++) {
    b.cyl('matte', 0.025, 0.025, 0.16, 0xf5e5c4, i * 0.11, -0.68, 0.04, 6);
  }
  return staticTpl('woodland_tapestry', b);
}

function buildPegsCoatRack(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 1.18, 0.2, 0.06, 0xb37a46, 0, 0.14, 0.03);
  for (const px of [-0.4, 0, 0.4]) {
    b.cyl('matte', 0.03, 0.03, 0.12, 0x87542a, px, 0.14, 0.09, 8, Math.PI / 2);
  }
  // Straw sunhat on left peg
  b.cyl('matte', 0.22, 0.22, 0.04, 0xf0cf7a, -0.4, 0.14, 0.14, 14, Math.PI / 2);
  b.sphere('matte', 0.12, 0xe8b84f, -0.4, 0.14, 0.18, 1, 1, 0.7, 10);
  // Cozy knit scarf hanging from right peg
  b.box('matte', 0.14, 0.48, 0.05, 0xe87a64, 0.4, -0.1, 0.12);
  b.box('matte', 0.14, 0.08, 0.06, 0xfff3d9, 0.4, -0.22, 0.125);
  return staticTpl('pegs_coat_rack', b);
}

function buildPortholeAquarium(): DecorModelTemplate {
  const base = new GeoBatch();
  base.torus('glossy', 0.48, 0.085, 0xd6a442, 0, 0, 0.08, 0, 0, 0, 1, 1, 0.7, 22);
  base.cyl('emissive', 0.44, 0.44, 0.04, 0x4da8db, 0, 0, 0.04, 20, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    base.sphere('glossy', 0.032, 0x99701e, Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0.13, 1, 1, 1, 6);
  }
  return makeAnimatedTemplate('porthole_aquarium', base, () => {
    const b = new GeoBatch();
    b.sphere('glossy', 0.11, 0xff823a, 0.04, 0, 0.09, 1.35, 0.8, 0.5, 10);
    b.cone('glossy', 0.07, 0.1, 0xff823a, -0.12, 0, 0.09, 6, 0, 0, -Math.PI / 2);
    return b;
  }, 'mouse_peek', 0);
}

function buildPortalPainting(): DecorModelTemplate {
  const base = new GeoBatch();
  base.box('glossy', 0.92, 1.12, 0.08, 0xd9aa43, 0, 0, 0.04);
  base.box('matte', 0.76, 0.96, 0.04, 0x45302a, 0, 0, 0.07);
  // Aristocratic hare silhouette
  base.sphere('matte', 0.22, 0xead6bd, 0, 0.06, 0.1, 0.95, 1.05, 0.45, 12);
  base.capsule('matte', 0.055, 0.24, 0xead6bd, -0.1, 0.34, 0.09, 0, 0, 0.12);
  base.capsule('matte', 0.055, 0.24, 0xead6bd, 0.1, 0.34, 0.09, 0, 0, -0.12);
  base.torus('glossy', 0.065, 0.015, 0xf5d056, 0.09, 0.1, 0.16, 0, 0, 0, 1, 1, 1, 10);
  return makeAnimatedTemplate('portal_painting', base, () => {
    const b = new GeoBatch();
    // Dramatic wiggling handlebar mustache!
    b.capsule('matte', 0.045, 0.16, 0x634133, -0.1, -0.02, 0.17, 0, 0, 1.25);
    b.capsule('matte', 0.045, 0.16, 0x634133, 0.1, -0.02, 0.17, 0, 0, -1.25);
    return b;
  }, 'dino_chatter', 0);
}

// ============================================================================
// 7. CEILING (10 items — hang DOWN from local Y=0!)
// ============================================================================

function buildAntlerChandelier(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('glossy', 0.16, 0.12, 0.08, 0x5c4632, 0, -0.04, 0, 12);
  b.cyl('glossy', 0.03, 0.03, 0.65, 0x5c4632, 0, -0.36, 0, 8);
  b.torus('matte', 0.78, 0.075, 0xc9b393, 0, -0.78, 0, Math.PI / 2, 0, 0, 1, 1, 1, 20);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.sin(a) * 0.78;
    const z = Math.cos(a) * 0.78;
    b.cyl('matte', 0.035, 0.035, 0.18, 0xfff5e0, x, -0.66, z, 8);
    b.sphere('emissive', 0.055, 0xffe388, x, -0.53, z, 0.8, 1.3, 0.8, 8);
    b.cyl('matte', 0.025, 0.04, 0.34, 0xb89f7d, Math.sin(a) * 0.96, -0.72, Math.cos(a) * 0.96, 6, 0.4, a, 0.3);
  }
  return staticTpl('antler_chandelier', b);
}

function buildCopperPotRack(): DecorModelTemplate {
  const b = new GeoBatch();
  const iron = 0x454a50;
  const copper = 0xd97848;
  b.cyl('glossy', 0.022, 0.022, 0.56, iron, -0.52, -0.28, 0, 6);
  b.cyl('glossy', 0.022, 0.022, 0.56, iron, 0.52, -0.28, 0, 6);
  b.torus('glossy', 0.68, 0.035, iron, 0, -0.56, 0, Math.PI / 2, 0, 0, 1.15, 0.58, 1, 20);
  // Hanging gleaming copper pans
  for (const [x, z, r] of [[-0.5, 0.16, 0.14], [-0.14, -0.18, 0.16], [0.22, 0.18, 0.13], [0.54, -0.12, 0.15]]) {
    b.cyl('glossy', 0.015, 0.015, 0.24, iron, x, -0.68, z, 6);
    b.cyl('glossy', r, r, 0.06, copper, x, -0.84, z, 12, Math.PI / 2);
  }
  return staticTpl('copper_pot_rack', b);
}

function buildHangingFernBasket(): DecorModelTemplate {
  const b = new GeoBatch();
  const rope = 0xf0e2c6;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    b.cyl('matte', 0.016, 0.016, 0.82, rope, Math.sin(a) * 0.16, -0.4, Math.cos(a) * 0.16, 6, Math.cos(a) * 0.32, 0, -Math.sin(a) * 0.32);
  }
  b.cyl('matte', 0.32, 0.2, 0.26, 0xc9764f, 0, -0.82, 0, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.capsule('matte', 0.08, 0.38, i % 2 === 0 ? 0x5ca363 : 0x76ba6c, Math.sin(a) * 0.32, -0.88 - (i % 2) * 0.12, Math.cos(a) * 0.32, 0.45, a);
  }
  return staticTpl('hanging_fern_basket', b);
}

function buildPaperLanternCluster(): DecorModelTemplate {
  const b = new GeoBatch();
  const lanterns: Array<[number, number, number, number, number]> = [
    [0, -0.68, 0, 0.26, 0xffbf8a],
    [-0.36, -0.52, 0.22, 0.2, 0x9ee0b8],
    [0.34, -0.88, 0.18, 0.22, 0xffe488],
    [-0.22, -0.96, -0.28, 0.18, 0xf7b2cc],
    [0.3, -0.56, -0.26, 0.19, 0xa8dcf5],
  ];
  for (const [x, y, z, r, col] of lanterns) {
    b.cyl('matte', 0.012, 0.012, -y, 0x8a7558, x, y / 2, z, 6);
    b.sphere('emissive', r, col, x, y, z, 1.08, 0.92, 1.08, 14);
  }
  return staticTpl('paper_lantern_cluster', b);
}

function buildAcornWindChime(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.018, 0.018, 0.42, 0x7a4e2b, 0, -0.21, 0, 6);
  b.torus('matte', 0.28, 0.035, 0x9e6234, 0, -0.44, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const x = Math.sin(a) * 0.26;
    const z = Math.cos(a) * 0.26;
    b.cyl('glossy', 0.018, 0.018, 0.36 + (i % 3) * 0.08, 0xe3ba56, x, -0.68, z, 8);
    b.sphere('matte', 0.055, 0xc48952, x, -0.92 - (i % 3) * 0.04, z, 0.9, 1.2, 0.9, 8);
  }
  return staticTpl('acorn_wind_chime', b);
}

function buildOrigamiCraneMobile(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('glossy', 0.018, 0.018, 0.42, 0xe3b549, 0, -0.21, 0, 6);
  b.cyl('glossy', 0.018, 0.018, 1.08, 0xe3b549, 0, -0.44, 0, 6, 0, 0, Math.PI / 2);
  b.cyl('glossy', 0.018, 0.018, 0.92, 0xe3b549, 0, -0.62, 0, 6, Math.PI / 2);
  const cranes: Array<[number, number, number, number]> = [
    [-0.48, -0.78, 0, 0xf28fa8],
    [0.48, -0.72, 0, 0x79c2e8],
    [0, -0.94, -0.42, 0xf7d263],
    [0, -0.88, 0.42, 0x8ad99e],
  ];
  for (const [x, y, z, col] of cranes) {
    b.cone('matte', 0.14, 0.24, col, x, y, z, 4, 0, 0, Math.PI / 2);
    b.box('matte', 0.34, 0.03, 0.14, col, x, y + 0.03, z);
  }
  return staticTpl('origami_crane_mobile', b);
}

function buildDiscoCarrotBall(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.025, 0.025, 0.56, 0x9aa4b0, 0, -0.28, 0, 8);
  return makeAnimatedTemplate('disco_carrot_ball', base, () => {
    const b = new GeoBatch();
    b.sphere('glossy', 0.38, 0xdce6f2, 0, -0.86, 0, 1, 1, 1, 14);
    b.torus('emissive', 0.39, 0.03, 0xff96d4, 0, -0.86, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
    b.torus('emissive', 0.32, 0.025, 0x70e4ff, 0, -0.66, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
    b.torus('emissive', 0.32, 0.025, 0xffe478, 0, -1.06, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
    return b;
  }, 'spin_bounce', 0);
}

function buildSolarSystemMobile(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.025, 0.025, 0.58, 0xd9a843, 0, -0.29, 0, 8);
  return makeAnimatedTemplate('solar_system_mobile', base, () => {
    const b = new GeoBatch();
    b.sphere('emissive', 0.2, 0xf5c842, 0, -0.78, 0, 1, 1, 1, 14);
    b.torus('glossy', 0.52, 0.018, 0xd9a843, 0, -0.78, 0, Math.PI / 2, 0.15, 0, 1, 1, 1, 20);
    b.torus('glossy', 0.88, 0.018, 0xd9a843, 0, -0.78, 0, Math.PI / 2, -0.18, 0, 1, 1, 1, 22);
    b.sphere('glossy', 0.1, 0x5b8fd9, 0.52, -0.76, 0, 1, 1, 1, 10);
    b.sphere('glossy', 0.13, 0xe87b4f, -0.84, -0.82, 0.22, 1, 1, 1, 10);
    b.torus('glossy', 0.2, 0.022, 0xf2d180, -0.84, -0.82, 0.22, Math.PI / 2.4, 0, 0, 1, 1, 1, 14);
    b.sphere('glossy', 0.09, 0x76c98a, 0.18, -0.78, 0.84, 1, 1, 1, 10);
    return b;
  }, 'spin_bounce', 0);
}

function buildCloudRainMobile(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 0.015, 0.015, 0.44, 0xdbe6f2, 0, -0.22, 0, 6);
  return makeAnimatedTemplate('cloud_rain_mobile', base, () => {
    const b = new GeoBatch();
    for (const [x, y, z, r] of [
      [0, -0.54, 0, 0.3],
      [-0.28, -0.58, 0.04, 0.24],
      [0.28, -0.58, -0.04, 0.24],
      [0, -0.44, 0.02, 0.22],
    ]) {
      b.sphere('matte', r, 0xf2f8ff, x, y, z, 1.15, 0.85, 0.95, 12);
    }
    const drops: Array<[number, number, number]> = [
      [-0.3, -0.96, 0xff9ec4],
      [-0.1, -1.12, 0xffe478],
      [0.12, -0.98, 0x8de8a8],
      [0.32, -1.1, 0x7ac7f2],
    ];
    for (const [x, y, col] of drops) {
      b.sphere('emissive', 0.055, col, x, y, 0, 0.8, 1.35, 0.8, 8);
    }
    return b;
  }, 'sparkle_sway', 0);
}

function buildHotAirBalloonLamp(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('matte', 0.016, 0.016, 0.28, 0xd4b684, 0, -0.14, 0, 6);
  return makeAnimatedTemplate('hot_air_balloon_lamp', base, () => {
    const b = new GeoBatch();
    b.sphere('emissive', 0.46, 0xe85d56, 0, -0.74, 0, 1, 1.16, 1, 16);
    b.torus('emissive', 0.47, 0.045, 0xffd966, 0, -0.74, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
    b.box('matte', 0.24, 0.22, 0.24, 0xa86f38, 0, -1.5, 0);
    return b;
  }, 'ufo_hover', 0);
}

// ============================================================================
// 8. RUGS (10 items — flat grounded mats >= 0.025m tall to prevent Z-fighting!)
// ============================================================================

function buildSunflowerRug(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 1.18, 1.18, 0.045, 0x6e4522, 0, 0.024, 0, 22);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    b.sphere('matte', 0.28, i % 2 === 0 ? 0xf7c93b : 0xf2b522, Math.sin(a) * 1.24, 0.028, Math.cos(a) * 1.24, 0.85, 0.14, 1.3, 8, 0, a);
  }
  b.cyl('matte', 0.78, 0.78, 0.055, 0x523118, 0, 0.028, 0, 20);
  return staticTpl('sunflower_rug', b);
}

function buildLilypadRug(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 1.42, 1.44, 0.05, 0x52a362, 0, 0.026, 0, 24);
  b.cyl('matte', 1.16, 1.16, 0.056, 0x67b875, 0, 0.03, 0, 22);
  // Pink lotus corner bloom
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.sphere('matte', 0.16, 0xf598ba, 0.65 + Math.sin(a) * 0.16, 0.065, 0.55 + Math.cos(a) * 0.16, 0.9, 0.22, 1.2, 8, 0, a);
  }
  return staticTpl('lilypad_rug', b);
}

function buildPlaidChaletRug(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 2.46, 0.05, 1.66, 0xb8423f, 0, 0.026, 0);
  for (const sx of [-0.75, 0, 0.75]) {
    b.box('matte', 0.24, 0.058, 1.66, 0x3f7350, sx, 0.03, 0);
  }
  for (const sz of [-0.45, 0.45]) {
    b.box('matte', 2.46, 0.062, 0.2, 0x3f7350, 0, 0.032, sz);
    b.box('matte', 2.46, 0.066, 0.06, 0xf5d98a, 0, 0.034, sz);
  }
  return staticTpl('plaid_chalet_rug', b);
}

function buildStarryMoonRug(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 1.48, 1.5, 0.05, 0x3e4687, 0, 0.026, 0, 26);
  b.torus('matte', 1.42, 0.03, 0xf5ce5b, 0, 0.045, 0, Math.PI / 2, 0, 0, 1, 1, 1, 26);
  b.torus('emissive', 0.46, 0.075, 0xf5ce5b, -0.08, 0.052, 0, Math.PI / 2, 0, 0, 1, 1, 0.4, 18);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.sphere('emissive', 0.09, 0xffe885, Math.sin(a) * 0.96, 0.055, Math.cos(a) * 0.96, 1, 0.24, 1, 8);
  }
  return staticTpl('starry_moon_rug', b);
}

function buildHoneycombRug(): DecorModelTemplate {
  const b = new GeoBatch();
  const cols = [0xe8b343, 0xfff2cc, 0xf5c85b];
  const pts: Array<[number, number]> = [[0, 0], [0.85, 0], [-0.85, 0], [0.42, 0.72], [-0.42, 0.72], [0.42, -0.72], [-0.42, -0.72]];
  pts.forEach(([x, z], idx) => {
    b.cyl('matte', 0.48, 0.48, 0.055, cols[idx % 3], x, 0.028, z, 6);
  });
  return staticTpl('honeycomb_rug', b);
}

function buildRainbowArchRug(): DecorModelTemplate {
  const b = new GeoBatch();
  const bands = [0xf28fa8, 0xf7b874, 0xffe485, 0x8fd9a8, 0x89d4f2];
  bands.forEach((col, i) => {
    b.torus('matte', 1.12 - i * 0.16, 0.09, col, 0, 0.035, 0.32, Math.PI / 2, 0, 0, 1, 0.75, 0.35, 18);
  });
  for (const sx of [-0.95, 0.95]) {
    b.sphere('matte', 0.36, 0xffffff, sx, 0.05, 0.54, 1.15, 0.22, 0.85, 10);
  }
  return staticTpl('rainbow_arch_rug', b);
}

function buildCheckeredRaceRug(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 2.54, 0.048, 1.48, 0xf5c445, 0, 0.025, 0);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      b.box('matte', 0.39, 0.056, 0.33, (r + c) % 2 === 0 ? 0x2f353d : 0xfaf8f2, -0.98 + r * 0.39, 0.03, -0.5 + c * 0.33);
    }
  }
  return staticTpl('checkered_race_rug', b);
}

function buildMossSteppingRug(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 1.44, 1.46, 0.06, 0x5ca35d, 0, 0.03, 0, 22);
  for (const [x, z, r] of [[-0.56, -0.25, 0.32], [0.18, 0.14, 0.36], [0.72, -0.32, 0.26], [-0.24, 0.56, 0.28]]) {
    b.sphere('matte', r, 0xc2bdb4, x, 0.06, z, 1.1, 0.16, 0.9, 10);
  }
  return staticTpl('moss_stepping_rug', b);
}

function buildGiantPizzaRug(): DecorModelTemplate {
  return makeAnimatedTemplate('giant_pizza_rug', null, () => {
    const b = new GeoBatch();
    b.cone('matte', 1.38, 0.06, 0xf5c751, 0, 0.035, 0, 3);
    b.capsule('matte', 0.12, 1.92, 0xd48d44, 0, 0.065, -0.78, 0, 0, Math.PI / 2);
    for (const [x, z] of [[0, -0.22], [-0.36, -0.45], [0.36, -0.45], [0, 0.35], [-0.22, 0.05]]) {
      b.cyl('matte', 0.15, 0.15, 0.04, 0xcf483c, x, 0.065, z, 12);
    }
    return b;
  }, 'squish', 0);
}

function buildMagicFlyingCarpet(): DecorModelTemplate {
  return makeAnimatedTemplate('magic_flying_carpet', null, () => {
    const b = new GeoBatch();
    b.box('matte', 2.38, 0.06, 1.56, 0x7d399c, 0, 0.2, 0);
    b.box('matte', 2.1, 0.07, 1.28, 0xa84ec7, 0, 0.205, 0);
    b.box('emissive', 1.82, 0.074, 1.0, 0xf5c74c, 0, 0.21, 0);
    for (const [x, z] of [[-1.22, -0.78], [1.22, -0.78], [-1.22, 0.78], [1.22, 0.78]]) {
      b.sphere('emissive', 0.1, 0xf5c74c, x, 0.18, z, 1, 0.6, 1, 8);
    }
    return b;
  }, 'ufo_hover', 0);
}

// ============================================================================
// 9. CLUTTER (10 items — tabletop or floor!)
// ============================================================================

function buildTieredPieStand(): DecorModelTemplate {
  const b = new GeoBatch();
  const brass = 0xd9a843;
  b.cyl('glossy', 0.14, 0.18, 0.05, brass, 0, 0.025, 0, 14);
  b.cyl('glossy', 0.025, 0.025, 0.64, brass, 0, 0.34, 0, 8);
  for (const [y, r, fill] of [[0.18, 0.34, 0xc74267], [0.42, 0.26, 0xf0a642], [0.62, 0.18, 0x8a4278]] as Array<[number, number, number]>) {
    b.cyl('glossy', r, r, 0.03, 0xfff8eb, 0, y, 0, 16);
    b.cyl('matte', r * 0.78, r * 0.78, 0.07, 0xd9964e, 0, y + 0.045, 0, 14);
    b.cyl('glossy', r * 0.68, r * 0.68, 0.03, fill, 0, y + 0.08, 0, 12);
  }
  return staticTpl('tiered_pie_stand', b);
}

function buildShipInBottle(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 0.52, 0.08, 0.22, 0x875229, 0, 0.04, 0);
  // Glass bottle laying horizontally + cork
  b.cyl('glossy', 0.14, 0.14, 0.48, 0x9ed9ed, -0.04, 0.22, 0, 14, 0, 0, Math.PI / 2);
  b.cyl('glossy', 0.06, 0.06, 0.16, 0x9ed9ed, 0.26, 0.22, 0, 10, 0, 0, Math.PI / 2);
  b.cyl('matte', 0.05, 0.045, 0.08, 0xc48b52, 0.34, 0.22, 0, 8, 0, 0, Math.PI / 2);
  // Tiny ship silhouette inside
  b.box('matte', 0.22, 0.06, 0.08, 0x6e3e1e, -0.04, 0.17, 0);
  b.box('matte', 0.08, 0.12, 0.02, 0xffffff, -0.08, 0.25, 0);
  b.box('matte', 0.08, 0.12, 0.02, 0xffffff, 0.02, 0.25, 0);
  return staticTpl('ship_in_bottle', b);
}

function buildBrassTelescope(): DecorModelTemplate {
  const b = new GeoBatch();
  const wood = 0x6e4526;
  const brass = 0xe3b549;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    b.cyl('matte', 0.028, 0.022, 1.08, wood, Math.sin(a) * 0.24, 0.5, Math.cos(a) * 0.24, 8, Math.cos(a) * 0.34, 0, -Math.sin(a) * 0.34);
  }
  b.sphere('glossy', 0.08, brass, 0, 1.02, 0, 1, 1, 1, 10);
  // Angled brass optical tube
  b.cyl('glossy', 0.11, 0.065, 1.08, brass, 0, 1.18, 0.1, 14, 1.05);
  b.cyl('glossy', 0.1, 0.1, 0.04, 0x8cd9ff, 0, 1.44, 0.56, 12, 1.05);
  return staticTpl('brass_telescope', b);
}

function buildCocoaMugTray(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 0.62, 0.05, 0.42, 0xa36434, 0, 0.025, 0);
  for (const [x, col] of [[-0.14, 0xe0695c], [0.14, 0x63a38c]] as Array<[number, number]>) {
    b.cyl('glossy', 0.1, 0.09, 0.18, col, x, 0.14, 0, 12);
    b.cyl('matte', 0.085, 0.085, 0.03, 0x5c341d, x, 0.22, 0, 10);
    b.sphere('matte', 0.035, 0xfffdf7, x - 0.03, 0.25, 0.02, 1, 0.8, 1, 6);
    b.sphere('matte', 0.035, 0xfffdf7, x + 0.03, 0.25, -0.02, 1, 0.8, 1, 6);
  }
  return staticTpl('cocoa_mug_tray', b);
}

function buildYarnBasket(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.32, 0.24, 0.28, 0xc48d52, 0, 0.14, 0, 14);
  b.torus('matte', 0.32, 0.035, 0x9e6934, 0, 0.28, 0, Math.PI / 2, 0, 0, 1, 1, 1, 14);
  b.sphere('matte', 0.13, 0xe896b3, -0.1, 0.32, 0.04, 1, 1, 1, 10);
  b.sphere('matte', 0.12, 0x89c9e8, 0.12, 0.32, -0.04, 1, 1, 1, 10);
  b.sphere('matte', 0.11, 0xffe078, 0, 0.38, -0.06, 1, 1, 1, 10);
  b.cyl('matte', 0.014, 0.014, 0.46, 0x87542a, 0.1, 0.42, 0.06, 6, 0.3, 0, -0.45);
  return staticTpl('yarn_basket', b);
}

function buildGrandBookStack(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 0.46, 0.11, 0.34, 0x4b7eb5, 0, 0.055, 0, 0, 0.12);
  b.box('matte', 0.42, 0.1, 0.32, 0xd95b52, 0, 0.16, 0, 0, -0.08);
  b.box('matte', 0.38, 0.09, 0.28, 0x4f9459, 0, 0.255, 0, 0, 0.05);
  // Brass reading spectacles perched on top
  b.torus('glossy', 0.065, 0.012, 0xe3b549, -0.08, 0.32, 0, Math.PI / 2, 0, 0, 1, 1, 1, 10);
  b.torus('glossy', 0.065, 0.012, 0xe3b549, 0.08, 0.32, 0, Math.PI / 2, 0, 0, 1, 1, 1, 10);
  return staticTpl('grand_book_stack', b);
}

function buildPaintEaselMini(): DecorModelTemplate {
  const b = new GeoBatch();
  const wood = 0xc48a52;
  b.cyl('matte', 0.025, 0.025, 0.72, wood, -0.18, 0.34, 0.04, 6, -0.15, 0, -0.1);
  b.cyl('matte', 0.025, 0.025, 0.72, wood, 0.18, 0.34, 0.04, 6, -0.15, 0, 0.1);
  b.cyl('matte', 0.025, 0.025, 0.68, wood, 0, 0.32, -0.18, 6, 0.32);
  // Sunny meadow canvas
  b.box('matte', 0.42, 0.34, 0.03, 0x8cd2f2, 0, 0.42, 0.08, -0.15);
  b.box('matte', 0.42, 0.14, 0.035, 0x74c282, 0, 0.32, 0.095, -0.15);
  b.sphere('emissive', 0.055, 0xffe066, 0.11, 0.49, 0.1, 1, 1, 0.4, 8);
  return staticTpl('paint_easel_mini', b);
}

function buildVinylRecordPlayer(): DecorModelTemplate {
  const base = new GeoBatch();
  base.box('matte', 0.56, 0.22, 0.52, 0x7ac7a8, 0, 0.11, 0);
  base.cyl('glossy', 0.22, 0.22, 0.03, 0x262a30, 0, 0.235, 0.02, 18);
  base.cyl('matte', 0.07, 0.07, 0.035, 0xe8645b, 0, 0.24, 0.02, 12);
  return makeAnimatedTemplate('vinyl_record_player', base, () => {
    const b = new GeoBatch();
    // Gleaming brass gramophone horn
    b.cyl('glossy', 0.03, 0.035, 0.32, 0xe3b549, -0.16, 0.38, -0.14, 8);
    b.cone('glossy', 0.24, 0.38, 0xf2c85b, 0.04, 0.56, -0.06, 14, 0.45, 0, -0.95);
    return b;
  }, 'spin_bounce', 0);
}

function buildCeramicCookieJar(): DecorModelTemplate {
  const b = new GeoBatch();
  b.sphere('glossy', 0.22, 0xfff5e4, 0, 0.22, 0, 1, 1.12, 1, 14);
  b.sphere('glossy', 0.15, 0xfff5e4, 0, 0.42, 0, 1, 0.95, 1, 12);
  b.capsule('glossy', 0.04, 0.18, 0xfff5e4, -0.07, 0.58, 0, 0, 0, 0.12);
  b.capsule('glossy', 0.04, 0.18, 0xfff5e4, 0.07, 0.58, 0, 0, 0, -0.12);
  b.sphere('glossy', 0.025, 0xf2a8b8, 0, 0.42, 0.145, 1, 0.8, 0.8, 8);
  return staticTpl('ceramic_cookie_jar', b);
}

function buildGoldenTrophyCup(): DecorModelTemplate {
  const b = new GeoBatch();
  b.box('matte', 0.36, 0.14, 0.36, 0x8f2c3f, 0, 0.07, 0);
  b.cyl('glossy', 0.06, 0.14, 0.22, 0xf5c74c, 0, 0.25, 0, 14);
  b.cyl('glossy', 0.24, 0.11, 0.36, 0xffd24d, 0, 0.54, 0, 16);
  b.torus('glossy', 0.12, 0.028, 0xe8b535, -0.22, 0.54, 0, 0, 0, 0, 1, 1.2, 1, 12);
  b.torus('glossy', 0.12, 0.028, 0xe8b535, 0.22, 0.54, 0, 0, 0, 0, 1, 1.2, 1, 12);
  return staticTpl('golden_trophy_cup', b);
}

// ============================================================================
// 10. WEIRD STUFF & GRAND STATEMENT PIECES (10 items)
// ============================================================================

function buildSpiralBookcase(): DecorModelTemplate {
  const b = new GeoBatch();
  const oak = 0x8a552e;
  const bookCols = [0x4f85b8, 0xd95b52, 0x5ca363, 0xf2be44, 0xa874c9];
  b.cyl('matte', 0.68, 0.74, 0.16, oak, 0, 0.08, 0, 16);
  b.cyl('matte', 0.18, 0.22, 2.22, 0x6b4022, 0, 1.18, 0, 12);
  for (let tier = 0; tier < 4; tier++) {
    const y = 0.42 + tier * 0.52;
    b.cyl('matte', 0.66 - tier * 0.05, 0.66 - tier * 0.05, 0.07, oak, 0, y, 0, 16);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + tier * 0.4;
      const r = 0.44 - tier * 0.04;
      b.box('matte', 0.1, 0.32, 0.2, bookCols[(k + tier) % 5], Math.sin(a) * r, y + 0.19, Math.cos(a) * r, 0, a);
    }
  }
  b.cone('matte', 0.54, 0.26, oak, 0, 2.38, 0, 14);
  return staticTpl('spiral_bookcase', b);
}

function buildMiniArcadeCabinet(): DecorModelTemplate {
  const base = new GeoBatch();
  base.box('matte', 0.96, 1.82, 0.84, 0x4374c7, 0, 0.91, 0);
  base.box('matte', 1.02, 0.22, 0.92, 0xffba3b, 0, 1.82, 0.04);
  base.box('emissive', 0.78, 0.54, 0.06, 0x70f0b5, 0, 1.32, 0.41);
  base.box('matte', 0.92, 0.18, 0.34, 0x2c4e8a, 0, 0.94, 0.46);
  return makeAnimatedTemplate('mini_arcade_cabinet', base, () => {
    const b = new GeoBatch();
    b.cyl('glossy', 0.025, 0.025, 0.14, 0xdce4ed, -0.22, 1.08, 0.52, 8);
    b.sphere('emissive', 0.065, 0xff4b5c, -0.22, 1.16, 0.52, 1, 1, 1, 8);
    b.cyl('emissive', 0.045, 0.045, 0.04, 0xffe042, 0.14, 1.05, 0.52, 8);
    b.cyl('emissive', 0.045, 0.045, 0.04, 0x5ce1e6, 0.28, 1.05, 0.52, 8);
    return b;
  }, 'spin_bounce', 0);
}

function buildHollowLogBookshelf(): DecorModelTemplate {
  const b = new GeoBatch();
  b.cyl('matte', 0.62, 0.74, 1.82, 0x7a5130, 0, 0.91, 0, 14);
  b.box('matte', 0.82, 1.48, 0.45, 0x4d311c, 0, 0.92, 0.3);
  for (const sy of [0.46, 0.92, 1.38]) {
    b.box('matte', 0.84, 0.07, 0.48, 0xa87444, 0, sy, 0.3);
    b.sphere('emissive', 0.09, 0xffe382, -0.24, sy + 0.12, 0.32, 1, 1, 1, 8);
    b.box('matte', 0.24, 0.22, 0.18, 0xd96b52, 0.18, sy + 0.14, 0.3);
  }
  // Moss cap on top
  b.sphere('matte', 0.58, 0x63a35d, 0, 1.84, 0, 1.1, 0.32, 1.05, 12);
  return staticTpl('hollow_log_bookshelf', b);
}

function buildHearthScreen(): DecorModelTemplate {
  const b = new GeoBatch();
  const brass = 0xd9a843;
  const panels: Array<[number, number, number]> = [[-0.68, 0.14, 0.34], [0, 0, 0], [0.68, 0.14, -0.34]];
  for (const [x, z, ry] of panels) {
    b.box('glossy', 0.68, 1.24, 0.06, brass, x, 0.64, z, 0, ry);
    b.box('emissive', 0.56, 1.08, 0.03, 0xff9642, x, 0.64, z, 0, ry);
    b.cone('matte', 0.22, 0.48, 0x3b6e4c, x, 0.46, z + 0.02, 4, 0, ry);
  }
  return staticTpl('hearth_screen', b);
}

function buildGumballMachine(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cone('glossy', 0.38, 0.82, 0xd93f48, 0, 0.41, 0, 16);
  base.box('glossy', 0.22, 0.16, 0.12, 0xdce4ed, 0, 0.64, 0.24);
  base.cyl('glossy', 0.22, 0.24, 0.1, 0xd93f48, 0, 1.48, 0, 14);
  return makeAnimatedTemplate('gumball_machine', base, () => {
    const b = new GeoBatch();
    const cols = [0xffcf4d, 0xff6b9d, 0x66e0a3, 0x66c2ff, 0xc98cff];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 0.18 + (i % 2) * 0.08;
      b.sphere('glossy', 0.1, cols[i % 5], Math.sin(a) * r, 0.96 + (i % 3) * 0.14, Math.cos(a) * r, 1, 1, 1, 8);
    }
    return b;
  }, 'cuckoo_pop', 0);
}

function buildCarrotJukebox(): DecorModelTemplate {
  const base = new GeoBatch();
  const wood = 0x7c2d24;
  const woodDark = 0x4e1a15;
  const walnut = 0x9e4b2c;
  const chrome = 0xdde6ef;
  const gold = 0xf2c249;
  const speakerCloth = 0xd99038;

  // Stepped art-deco chrome & dark walnut plinth base with corner feet
  base.box('matte', 1.32, 0.14, 0.86, woodDark, 0, 0.07, 0);
  base.box('glossy', 1.24, 0.07, 0.82, chrome, 0, 0.16, 0.01);
  // Sculpted main cabinet body with rounded side cheeks & recessed front chamber
  base.box('matte', 1.16, 1.32, 0.72, wood, 0, 0.84, -0.02);
  base.cyl('matte', 0.58, 0.58, 0.72, wood, 0, 1.5, -0.02, 24, Math.PI / 2, 0, 0);
  // Warm walnut side trim ribs for 3D depth
  for (const sx of [-0.59, 0.59]) {
    base.box('matte', 0.07, 1.26, 0.56, walnut, sx, 0.84, -0.02);
    base.cyl('glossy', 0.075, 0.075, 1.28, chrome, sx * 0.96, 0.84, 0.34, 10);
    // Glowing rainbow bubble-tube pilasters framing the front!
    const tubeCols = [0xff5e78, 0xffb347, 0xffe66d, 0x5ce1e6, 0x78e08f];
    for (let k = 0; k < 5; k++) {
      base.sphere('emissive', 0.068, tubeCols[k], sx * 0.92, 0.34 + k * 0.23, 0.36, 0.85, 1.15, 0.75, 10);
    }
  }

  // Iconic multi-ringed glowing neon Wurlitzer arch tubes!
  base.torus('emissive', 0.58, 0.055, 0xff6b57, 0, 1.5, 0.33, 0, 0, 0, 1, 1, 0.8, 28);
  base.torus('glossy', 0.5, 0.032, chrome, 0, 1.5, 0.35, 0, 0, 0, 1, 1, 0.8, 24);
  base.torus('emissive', 0.44, 0.042, 0x5ce1e6, 0, 1.5, 0.34, 0, 0, 0, 1, 1, 0.8, 24);

  // Sculpted golden carrot crown emblem perched atop the jukebox arch!
  base.cone('glossy', 0.11, 0.34, 0xff8c32, 0, 2.26, 0.28, 8, Math.PI);
  base.sphere('matte', 0.08, 0x59b856, -0.05, 2.44, 0.28, 0.9, 1.3, 0.7, 8, 0, 0, 0.35);
  base.sphere('matte', 0.08, 0x59b856, 0.05, 2.44, 0.28, 0.9, 1.3, 0.7, 8, 0, 0, -0.35);

  // Deep recessed dark display window for the 3D vinyl turntable!
  base.cyl('matte', 0.39, 0.39, 0.12, 0x1a151c, 0, 1.5, 0.29, 20, Math.PI / 2, 0, 0);
  // Colorful mini record stack resting behind the turntable
  const recCols = [0xff6b8b, 0xffd166, 0x64dfdf, 0x80ed99];
  for (let i = 0; i < 4; i++) {
    base.box('glossy', 0.03, 0.26, 0.08, recCols[i], -0.26 + i * 0.06, 1.36, 0.31);
  }

  // Illuminated song selector strip, glossy push buttons & coin slot
  base.box('glossy', 0.96, 0.24, 0.1, chrome, 0, 1.0, 0.36);
  base.box('emissive', 0.78, 0.08, 0.04, 0xfff0b5, 0, 1.05, 0.41);
  const btnCols = [0xff5964, 0xffcf40, 0x45d3c5, 0x72d66b, 0xb28dff];
  for (let i = 0; i < 5; i++) {
    base.box('glossy', 0.1, 0.06, 0.05, btnCols[i], -0.28 + i * 0.14, 0.94, 0.41);
  }
  // Chrome coin slot bezel
  base.box('glossy', 0.09, 0.11, 0.05, gold, 0.4, 0.98, 0.41);

  // Lower Art-Deco chrome speaker grille with curved horizontal louvers & golden backing!
  base.box('emissive', 0.84, 0.6, 0.06, speakerCloth, 0, 0.54, 0.34);
  for (let i = 0; i < 5; i++) {
    base.box('glossy', 0.88, 0.045, 0.08, chrome, 0, 0.32 + i * 0.11, 0.37);
  }
  base.box('glossy', 0.1, 0.62, 0.09, gold, 0, 0.54, 0.38);
  base.sphere('glossy', 0.12, gold, 0, 0.54, 0.4, 1, 1, 0.5, 10);

  const dynBuild = (): DynamicRig => {
    const group = new THREE.Group();
    const shared = getDecorSharedMaterials();

    // Spinning 3D black vinyl record tilted inside the display arch!
    const vinylGroup = new THREE.Group();
    vinylGroup.position.set(0.06, 1.5, 0.36);
    vinylGroup.rotation.x = Math.PI * 0.42;
    const vb = new GeoBatch();
    vb.cyl('glossy', 0.28, 0.28, 0.025, 0x16181f, 0, 0, 0, 22);
    vb.torus('glossy', 0.2, 0.008, 0x383e4f, 0, 0.015, 0, Math.PI / 2, 0, 0, 1, 1, 1, 18);
    vb.cyl('emissive', 0.1, 0.1, 0.032, 0xff7b29, 0, 0.004, 0, 16);
    vb.cyl('glossy', 0.022, 0.022, 0.05, 0xfff3c4, 0, 0.015, 0, 8);
    const vGeos = vb.build();
    const dynGeos: THREE.BufferGeometry[] = [];
    (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((k) => {
      const g = vGeos[k];
      if (!g) return;
      dynGeos.push(g);
      vinylGroup.add(new THREE.Mesh(g, shared[k]));
    });
    group.add(vinylGroup);

    // Golden turntable tonearm resting over the spinning record
    const armGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8);
    dynGeos.push(armGeo);
    const armMat = new THREE.MeshStandardMaterial({ color: 0xf4c84a, roughness: 0.22, metalness: 0.72 });
    const toneArm = new THREE.Mesh(armGeo, armMat);
    toneArm.position.set(0.24, 1.56, 0.41);
    toneArm.rotation.z = 0.65;
    group.add(toneArm);

    // 3 floating glowing music notes that pop & dance when tapped!
    const notesGroup = new THREE.Group();
    const noteMeshes: THREE.Group[] = [];
    const noteCols = [0xffe066, 0xff7eb6, 0x64dfdf];
    const noteMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 3; i++) {
      const ng = new THREE.Group();
      const nm = new THREE.MeshStandardMaterial({
        color: noteCols[i],
        emissive: noteCols[i],
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      noteMats.push(nm);
      const headGeo = new THREE.SphereGeometry(0.065, 8, 6);
      const stemGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.22, 6);
      const flagGeo = new THREE.BoxGeometry(0.09, 0.04, 0.02);
      dynGeos.push(headGeo, stemGeo, flagGeo);
      const head = new THREE.Mesh(headGeo, nm);
      const stem = new THREE.Mesh(stemGeo, nm);
      stem.position.set(0.055, 0.11, 0);
      const flag = new THREE.Mesh(flagGeo, nm);
      flag.position.set(0.09, 0.2, 0);
      ng.add(head, stem, flag);
      ng.position.set((i - 1) * 0.34, 2.25, 0.25);
      ng.visible = false;
      notesGroup.add(ng);
      noteMeshes.push(ng);
    }
    group.add(notesGroup);

    return {
      group,
      update(time, _dt, funTimer, funDuration) {
        const active = funTimer > 0 && funDuration > 0;
        const speed = active ? 8.5 : 1.9;
        vinylGroup.rotation.y = time * speed;
        toneArm.rotation.z = 0.65 + Math.sin(time * (active ? 10 : 2.2)) * 0.06;
        for (let i = 0; i < noteMeshes.length; i++) {
          const nm = noteMeshes[i];
          if (active) {
            const prog = (1 - funTimer / funDuration + i * 0.22) % 1;
            nm.visible = true;
            nm.position.set(
              (i - 1) * 0.42 + Math.sin(time * 6 + i * 2) * 0.14,
              2.15 + prog * 0.95,
              0.28 + Math.cos(time * 4 + i) * 0.1,
            );
            nm.rotation.z = Math.sin(time * 7 + i) * 0.35;
            nm.scale.setScalar(0.85 + Math.sin(prog * Math.PI) * 0.45);
          } else {
            nm.visible = false;
          }
        }
      },
      dispose() {
        for (const g of dynGeos) g.dispose();
        armMat.dispose();
        for (const m of noteMats) m.dispose();
      },
    };
  };

  return {
    key: 'carrot_jukebox__v0',
    staticGeos: base.build(),
    hasDynamic: true,
    defaultFunAnim: 'wiggle_wave',
    buildDynamic: dynBuild,
  };
}

function buildChocolateFountain(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.56, 0.46, 0.32, 0xdce4ed, 0, 0.16, 0, 18);
  return makeAnimatedTemplate('chocolate_fountain', base, () => {
    const b = new GeoBatch();
    b.cyl('glossy', 0.52, 0.52, 0.08, 0x5c331c, 0, 0.34, 0, 18);
    for (let t = 0; t < 4; t++) {
      const r = 0.42 - t * 0.08;
      b.cone('glossy', r, 0.24, 0x6b3a1f, 0, 0.54 + t * 0.25, 0, 16);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.sphere('glossy', 0.075, 0xe84d68, Math.sin(a) * 0.44, 0.38, Math.cos(a) * 0.44, 1, 1.2, 1, 8);
    }
    return b;
  }, 'sparkle_sway', 0);
}

function buildWizardCauldron(): DecorModelTemplate {
  const base = new GeoBatch();
  base.sphere('matte', 0.62, 0x3f454d, 0, 0.52, 0, 1.05, 0.85, 1.05, 16);
  base.torus('matte', 0.48, 0.075, 0x2d3238, 0, 0.86, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
  return makeAnimatedTemplate('wizard_cauldron', base, () => {
    const b = new GeoBatch();
    b.cyl('emissive', 0.44, 0.44, 0.08, 0x4ce8d2, 0, 0.86, 0, 16);
    for (const [x, y, z, r] of [[-0.14, 0.98, 0.08, 0.11], [0.16, 1.06, -0.06, 0.13], [0, 1.18, 0.04, 0.09]]) {
      b.sphere('emissive', r, 0x99fff0, x, y, z, 1, 1, 1, 10);
    }
    return b;
  }, 'burp_bounce', 0);
}

function buildIndoorTreehouseFort(): DecorModelTemplate {
  return makeAnimatedTemplate('indoor_treehouse_fort', null, () => {
    const b = new GeoBatch();
    // Pastel blanket tent A-frame
    b.cone('matte', 1.32, 1.72, 0xf5c79e, 0, 0.86, 0, 4, 0, Math.PI / 4);
    b.box('matte', 0.95, 1.05, 0.4, 0x6b4f3b, 0, 0.52, 0.72);
    // Cozy pillow pile peeking out
    b.sphere('matte', 0.34, 0x94c9e8, -0.22, 0.24, 0.78, 1.1, 0.65, 0.9, 10);
    b.sphere('matte', 0.3, 0xf29eb8, 0.22, 0.24, 0.82, 1.1, 0.65, 0.9, 10);
    // Fairy lights along front ridge
    for (let i = -2; i <= 2; i++) {
      b.sphere('emissive', 0.06, 0xffe878, i * 0.24, 1.12 - Math.abs(i) * 0.12, 0.74, 1, 1, 1, 8);
    }
    return b;
  }, 'shy_hide', 0);
}

function buildGiantGoldenCarrotStatue(): DecorModelTemplate {
  const base = new GeoBatch();
  base.cyl('glossy', 0.74, 0.86, 0.24, 0xf2eee6, 0, 0.12, 0, 16);
  base.cyl('glossy', 0.54, 0.62, 0.46, 0x43b56c, 0, 0.46, 0, 16);
  base.torus('glossy', 0.56, 0.055, 0xffcf38, 0, 0.7, 0, Math.PI / 2, 0, 0, 1, 1, 1, 18);
  return makeAnimatedTemplate('giant_golden_carrot_statue', base, () => {
    const b = new GeoBatch();
    b.cone('glossy', 0.38, 1.24, 0xffcf38, 0, 1.44, 0, 8, Math.PI);
    b.torus('emissive', 0.44, 0.04, 0xfff099, 0, 1.56, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      b.capsule('emissive', 0.075, 0.38, 0x56d983, Math.sin(a) * 0.16, 2.24, Math.cos(a) * 0.16, 0.35, a);
    }
    return b;
  }, 'sparkle_sway', 0);
}

export function buildCatalog100ModelB(itemId: string): DecorModelTemplate | null {
  switch (itemId) {
    // Wall
    case 'oval_gold_mirror': return buildOvalGoldMirror();
    case 'ski_wall_rack': return buildSkiWallRack();
    case 'spice_shelf': return buildSpiceShelf();
    case 'botanical_frame': return buildBotanicalFrame();
    case 'shell_wreath': return buildShellWreath();
    case 'horseshoe_plaque': return buildHorseshoePlaque();
    case 'woodland_tapestry': return buildWoodlandTapestry();
    case 'pegs_coat_rack': return buildPegsCoatRack();
    case 'porthole_aquarium': return buildPortholeAquarium();
    case 'portal_painting': return buildPortalPainting();
    // Ceiling
    case 'antler_chandelier': return buildAntlerChandelier();
    case 'copper_pot_rack': return buildCopperPotRack();
    case 'hanging_fern_basket': return buildHangingFernBasket();
    case 'paper_lantern_cluster': return buildPaperLanternCluster();
    case 'acorn_wind_chime': return buildAcornWindChime();
    case 'origami_crane_mobile': return buildOrigamiCraneMobile();
    case 'disco_carrot_ball': return buildDiscoCarrotBall();
    case 'solar_system_mobile': return buildSolarSystemMobile();
    case 'cloud_rain_mobile': return buildCloudRainMobile();
    case 'hot_air_balloon_lamp': return buildHotAirBalloonLamp();
    // Rugs
    case 'sunflower_rug': return buildSunflowerRug();
    case 'lilypad_rug': return buildLilypadRug();
    case 'plaid_chalet_rug': return buildPlaidChaletRug();
    case 'starry_moon_rug': return buildStarryMoonRug();
    case 'honeycomb_rug': return buildHoneycombRug();
    case 'rainbow_arch_rug': return buildRainbowArchRug();
    case 'checkered_race_rug': return buildCheckeredRaceRug();
    case 'moss_stepping_rug': return buildMossSteppingRug();
    case 'giant_pizza_rug': return buildGiantPizzaRug();
    case 'magic_flying_carpet': return buildMagicFlyingCarpet();
    // Clutter
    case 'tiered_pie_stand': return buildTieredPieStand();
    case 'ship_in_bottle': return buildShipInBottle();
    case 'brass_telescope': return buildBrassTelescope();
    case 'cocoa_mug_tray': return buildCocoaMugTray();
    case 'yarn_basket': return buildYarnBasket();
    case 'grand_book_stack': return buildGrandBookStack();
    case 'paint_easel_mini': return buildPaintEaselMini();
    case 'vinyl_record_player': return buildVinylRecordPlayer();
    case 'ceramic_cookie_jar': return buildCeramicCookieJar();
    case 'golden_trophy_cup': return buildGoldenTrophyCup();
    // Weird / Statement
    case 'spiral_bookcase': return buildSpiralBookcase();
    case 'mini_arcade_cabinet': return buildMiniArcadeCabinet();
    case 'hollow_log_bookshelf': return buildHollowLogBookshelf();
    case 'hearth_screen': return buildHearthScreen();
    case 'gumball_machine': return buildGumballMachine();
    case 'carrot_jukebox': return buildCarrotJukebox();
    case 'chocolate_fountain': return buildChocolateFountain();
    case 'wizard_cauldron': return buildWizardCauldron();
    case 'indoor_treehouse_fort': return buildIndoorTreehouseFort();
    case 'giant_golden_carrot_statue': return buildGiantGoldenCarrotStatue();
    default: return null;
  }
}
