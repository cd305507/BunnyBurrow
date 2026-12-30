import * as THREE from 'three';
import { BURROW_BED_LOCAL, BURROW_MIRROR_LOCAL, BURROW_TEA_LOCAL } from './burrowMansion';
import { ProceduralMaterialSet } from './materials';
import { buildGardenCottage } from './storybook/gardenCottage';
import { HOUSE_DOORS, HouseDoorDef, QUESTS, StaticCollider } from './worldData';

export interface InteriorActivityDef {
  id: string;
  interiorId: string;
  label: string;
  localX: number;
  localZ: number;
  kind:
    | 'customize'
    | 'map'
    | 'nap'
    | 'tea'
    | 'bake_scone'
    | 'sample_pastry'
    | 'water_sprouts'
    | 'smell_flowers'
    | 'explorer_chest'
    | 'grind_flour'
    | 'taste_jam'
    | 'stargaze'
    | 'spin_orrery'
    | 'churn_butter'
    | 'feed_chicks'
    | 'play_piano'
    | 'weave_crown'
    | 'warm_hearth'
    | 'alpine_cocoa'
    | 'spiced_cider'
    | 'minigames_hub'
    | 'craft_studio'
    | 'roast_marshmallow'
    | 'music_box'
    | 'gramophone'
    | 'sunroom_orchids'
    | 'sunroom_butterflies'
    | 'library_globe'
    | 'trophy_bell'
    | 'loft_spyglass'
    | 'loft_chimes'
    | 'room_treasure';
  cooldownSec: number;
}

export const INTERIOR_ACTIVITIES: InteriorActivityDef[] = [
  // Home Burrow Mansion (Starter Bedroom & Kitchen)
  { id: 'burrow_mirror', interiorId: 'burrow_bedroom', label: 'Wardrobe Mirror (Customize)', localX: BURROW_MIRROR_LOCAL.x, localZ: BURROW_MIRROR_LOCAL.z, kind: 'customize', cooldownSec: 0 },
  { id: 'burrow_bed', interiorId: 'burrow_bedroom', label: 'Take a Cozy Nap (+Speed)', localX: BURROW_BED_LOCAL.x, localZ: BURROW_BED_LOCAL.z, kind: 'nap', cooldownSec: 18 },
  { id: 'burrow_tea', interiorId: 'burrow_kitchen', label: 'Sip Warm Carrot Tea', localX: BURROW_TEA_LOCAL.x, localZ: BURROW_TEA_LOCAL.z, kind: 'tea', cooldownSec: 12 },
  // Hazel's Bakery
  { id: 'bakery_oven', interiorId: 'hazel_bakery', label: 'Bake a Warm Carrot Scone', localX: -3.6, localZ: -4.6, kind: 'bake_scone', cooldownSec: 22 },
  { id: 'bakery_case', interiorId: 'hazel_bakery', label: 'Sample Sweet Pastry (+Speed)', localX: 2.2, localZ: -1.1, kind: 'sample_pastry', cooldownSec: 16 },
  // Poppy's Garden Cottage
  { id: 'garden_water', interiorId: 'poppy_cottage', label: 'Water Clover Sprouts (+1 Clover)', localX: -1.35, localZ: -6.1, kind: 'water_sprouts', cooldownSec: 32 },
  { id: 'garden_rack', interiorId: 'poppy_cottage', label: 'Smell Garden Blossoms', localX: -4.8, localZ: -5.2, kind: 'smell_flowers', cooldownSec: 12 },
  // Oliver's Den (Explorer Building + Mini-Games Arcade Hub!)
  { id: 'explorer_minigames_hub', interiorId: 'oliver_cottage', label: 'Mini-Games Arcade Board (Play All Games)', localX: 4.9, localZ: -1.35, kind: 'minigames_hub', cooldownSec: 0 },
  { id: 'explorer_map', interiorId: 'oliver_cottage', label: 'Study Valley Map Table', localX: 0.6, localZ: -4.9, kind: 'map', cooldownSec: 0 },
  { id: 'explorer_chest', interiorId: 'oliver_cottage', label: 'Open Trail Supply Chest', localX: -4.6, localZ: -4.8, kind: 'explorer_chest', cooldownSec: 40 },
  // Windmill Millhouse
  { id: 'mill_stone', interiorId: 'millhouse_loft', label: 'Grind Golden Flour (+XP)', localX: -4.4, localZ: -5.0, kind: 'grind_flour', cooldownSec: 18 },
  { id: 'mill_tea', interiorId: 'millhouse_loft', label: 'Taste Cinnamon Jam (+Speed)', localX: -5.0, localZ: 2.2, kind: 'taste_jam', cooldownSec: 16 },
  // Barnaby's Observatory
  { id: 'obs_telescope', interiorId: 'starlight_observatory', label: 'Stargaze Through Telescope', localX: 4.1, localZ: -4.4, kind: 'stargaze', cooldownSec: 10 },
  { id: 'obs_orrery', interiorId: 'starlight_observatory', label: 'Spin the Golden Orrery', localX: -4.5, localZ: -4.8, kind: 'spin_orrery', cooldownSec: 8 },
  // Buttercup Red Barn
  { id: 'barn_churn', interiorId: 'meadow_barn', label: 'Churn Farm Butter (+XP & Carrots)', localX: -4.4, localZ: -4.6, kind: 'churn_butter', cooldownSec: 20 },
  { id: 'barn_chicks', interiorId: 'meadow_barn', label: 'Feed Baby Barn Chicks (+Speed)', localX: 4.4, localZ: -4.4, kind: 'feed_chicks', cooldownSec: 16 },
  // Buttercup Flower Cottage
  { id: 'cottage_piano', interiorId: 'meadow_cottage', label: 'Play Upright Piano Tune', localX: -4.6, localZ: -4.6, kind: 'play_piano', cooldownSec: 12 },
  { id: 'cottage_wreath', interiorId: 'meadow_cottage', label: 'Weave Flower Crown (+1 Clover)', localX: 4.2, localZ: -4.2, kind: 'weave_crown', cooldownSec: 28 },
  // Pinecrest Lakeside Cabin
  { id: 'cabin_hearth', interiorId: 'pinecrest_cabin', label: 'Warm Paws by Hearth (+Speed)', localX: -4.4, localZ: -4.6, kind: 'warm_hearth', cooldownSec: 15 },
  { id: 'cabin_cocoa', interiorId: 'pinecrest_cabin', label: 'Sip Alpine Cocoa (+XP)', localX: 4.4, localZ: 2.2, kind: 'alpine_cocoa', cooldownSec: 18 },
  { id: 'cabin_map', interiorId: 'pinecrest_cabin', label: 'Check Lake Boat Chart', localX: 4.4, localZ: -4.8, kind: 'map', cooldownSec: 0 },
  // Starlight Alpine Chalet
  { id: 'chalet_cider', interiorId: 'ridge_chalet', label: 'Sip Spiced Mountain Cider (+Speed)', localX: -4.4, localZ: 2.2, kind: 'spiced_cider', cooldownSec: 16 },
  { id: 'chalet_globe', interiorId: 'ridge_chalet', label: 'Spin Alpine Star Globe', localX: 4.2, localZ: -4.6, kind: 'spin_orrery', cooldownSec: 10 },
];

export interface InteriorWorld {
  group: THREE.Group;
  getColliders: (interiorId: string) => StaticCollider[];
  getRoomHalfSize: () => number;
  triggerSpinBoost: (interiorId: string) => void;
  triggerActivityVisual: (activityId: string) => void;
  update: (time: number, completedQuests: string[]) => void;
  /** Shows only this room's sub-group and moves the shared ceiling light into it, or hides all rooms and parks the light when null (outdoors). */
  setActiveInterior: (interiorId: string | null) => void;
  /** Reposition/recolor the single shared PointLight for multi-room custom interiors (adds zero lights). */
  setRoomLightOverride: (cfg: {
    x: number;
    y: number;
    z: number;
    color: number;
    intensity?: number;
    distance?: number;
    decay?: number;
  }) => void;
  dispose: () => void;
}

/**
 * Houses with the detailed storybook look, built the first time someone walks in.
 * Empty this list to bring back the original rooms.
 */
const STORYBOOK_HOUSES: string[] = ['poppy_cottage'];

export function buildHouseInteriors(materials: ProceduralMaterialSet): InteriorWorld {
  const group = new THREE.Group();
  // One shared interior light. Keeping the scene's point-light count fixed at 1
  // means entering/leaving a house never triggers shader recompiles.
  // Same color/intensity/range/decay the per-room lights used.
  const DEFAULT_LIGHT_INTENSITY = 38;
  const DEFAULT_LIGHT_DISTANCE = 32;
  const DEFAULT_LIGHT_DECAY = 1.3;
  const roomLightSpots = new Map<
    string,
    {
      x: number;
      y: number;
      z: number;
      color: number;
      intensity?: number;
      distance?: number;
      decay?: number;
    }
  >();
  const sharedRoomLight = new THREE.PointLight(
    0xffe6ba,
    DEFAULT_LIGHT_INTENSITY,
    DEFAULT_LIGHT_DISTANCE,
    DEFAULT_LIGHT_DECAY,
  );
  // Parked far below the world when outdoors: its range reaches nothing.
  const LIGHT_PARK_Y = -5000;
  sharedRoomLight.position.set(0, LIGHT_PARK_Y, 0);
  group.add(sharedRoomLight);
  const roomGroups = new Map<string, THREE.Group>();
  let activeInteriorId: string | null | undefined = undefined;
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const collidersByHouse = new Map<string, StaticCollider[]>();
  const stationRings: Array<{ interiorId: string; questId: string; ring: THREE.Mesh; baseY: number }> = [];
  const activityRings: Array<{ interiorId: string; ring: THREE.Mesh; phase: number }> = [];
  const questVisuals: Array<{ interiorId: string; questId: string; visual: THREE.Group; animated?: boolean }> = [];
  const activityResultVisuals = new Map<string, { interiorId: string; group: THREE.Group; baseY: number; timer: number; persistent: boolean; floatAnim?: boolean }>();
  const flickeringFlames: Array<{ interiorId: string; mesh: THREE.Object3D; baseY: number; phase: number }> = [];
  const spinningProps: Array<{
    interiorId: string;
    mesh: THREE.Object3D;
    speedY?: number;
    speedZ?: number;
    angleY: number;
    angleZ: number;
  }> = [];
  const spinBoostByHouse = new Map<string, number>();
  let lastUpdateTime = 0;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Procedural storybook framed painting textures (meadow hill, star map, botanical clover)
  const makePaintingTex = (variant: 'meadow' | 'botanical' | 'starlight'): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    if (variant === 'starlight') {
      const g = ctx.createLinearGradient(0, 0, 0, 192);
      g.addColorStop(0, '#141e46');
      g.addColorStop(1, '#313d82');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = 'rgba(255, 226, 130, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(46, 130); ctx.lineTo(95, 76); ctx.lineTo(156, 94); ctx.lineTo(208, 48);
      ctx.stroke();
      [[46, 130], [95, 76], [156, 94], [208, 48], [66, 52], [180, 144], [126, 40]].forEach(([sx, sy], i) => {
        ctx.fillStyle = i < 4 ? '#ffe478' : '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, i < 4 ? 6 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (variant === 'botanical') {
      ctx.fillStyle = '#fbf3df';
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = '#c89b52';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 236, 172);
      ctx.strokeStyle = '#3b8c4c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(128, 165); ctx.quadraticCurveTo(118, 110, 128, 65);
      ctx.stroke();
      [[-24, 92], [24, 98], [0, 62]].forEach(([ox, oy], i) => {
        ctx.fillStyle = i === 2 ? '#ff7aa8' : '#52b862';
        ctx.beginPath();
        ctx.arc(128 + ox, oy, i === 2 ? 22 : 18, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(128, 62, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, 120);
      sky.addColorStop(0, '#78c9f5');
      sky.addColorStop(1, '#dcf4ff');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 256, 192);
      ctx.fillStyle = '#ffe278';
      ctx.beginPath();
      ctx.arc(198, 44, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6ec45e';
      ctx.beginPath();
      ctx.ellipse(90, 168, 150, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#52a84b';
      ctx.beginPath();
      ctx.ellipse(200, 178, 130, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cute tiny cottage on the hill
      ctx.fillStyle = '#fff5e0';
      ctx.fillRect(108, 96, 36, 28);
      ctx.fillStyle = '#d45a4a';
      ctx.beginPath();
      ctx.moveTo(100, 98); ctx.lineTo(126, 74); ctx.lineTo(152, 98); ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return trackTex(tex);
  };

  const makeWovenRugTex = (outerHex: number, innerHex: number): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const outCol = `#${outerHex.toString(16).padStart(6, '0')}`;
    const inCol = `#${innerHex.toString(16).padStart(6, '0')}`;
    ctx.fillStyle = outCol;
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 122; r >= 18; r -= 14) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = r % 28 === 0 ? inCol : r % 21 === 0 ? '#fff6e0' : 'rgba(0,0,0,0.14)';
      ctx.stroke();
    }
    ctx.fillStyle = inCol;
    ctx.beginPath();
    ctx.arc(128, 128, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff8e8';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(128, 128, 102, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 128, 64, 0, Math.PI * 2);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return trackTex(tex);
  };

  const paintingMeadowTex = makePaintingTex('meadow');
  const paintingBotanicalTex = makePaintingTex('botanical');
  const paintingStarlightTex = makePaintingTex('starlight');

  // Extra-spacious 17 x 17 interiors with inward FrontSide walls so camera never flickers or gets blocked
  const roomHalf = 8.5;
  const wallHeight = 5.6;

  const floorWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29263,
      map: materials.woodPlank.map,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const rugColors: Record<HouseDoorDef['theme'], { outer: number; inner: number; wall: number; wainscot: number }> = {
    burrow: { outer: 0x4b8f55, inner: 0xd9a84e, wall: 0xf4efe1, wainscot: 0x7d5333 },
    garden: { outer: 0xd98062, inner: 0x82c474, wall: 0xfaf6e8, wainscot: 0x6b8c61 },
    bakery: { outer: 0xc94a4a, inner: 0xf7cf74, wall: 0xfff3e0, wainscot: 0x8c4f32 },
    explorer: { outer: 0x3b769e, inner: 0xc9964f, wall: 0xe6d6bc, wainscot: 0x5c3c24 },
    millhouse: { outer: 0xd47d3b, inner: 0xf2d18a, wall: 0xf7ead4, wainscot: 0x78502e },
    observatory: { outer: 0x4a59b0, inner: 0xf5cc58, wall: 0x2a335c, wainscot: 0x3c2c4d },
    barn: { outer: 0xc24338, inner: 0xf0c961, wall: 0xf6ead6, wainscot: 0x8a472a },
    meadow_cottage: { outer: 0xe8a825, inner: 0x80c96e, wall: 0xfff8e6, wainscot: 0x7a9659 },
    cabin: { outer: 0x2f6e78, inner: 0xd98648, wall: 0xdcc5a3, wainscot: 0x5c3d24 },
    chalet: { outer: 0x585c9e, inner: 0xe6b85c, wall: 0xe8e2d8, wainscot: 0x4c405c },
    grand_lodge: { outer: 0x9b312a, inner: 0xd9a84e, wall: 0xf4ebd8, wainscot: 0x6b4528 },
  };

  const emberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xff6b1a,
      emissiveIntensity: 1.45,
      roughness: 0.28,
    }),
  );
  const exitGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0b3,
      emissive: 0xffcc55,
      emissiveIntensity: 0.72,
      roughness: 0.35,
    }),
  );
  const stationRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    }),
  );
  const goldGlossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24a,
      emissive: 0xc27b0a,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.72,
    }),
  );
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc96e40,
      roughness: 0.32,
      metalness: 0.72,
    }),
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x383d45,
      roughness: 0.45,
      metalness: 0.65,
    }),
  );
  const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.75 }));
  const magicEmeraldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x54f288,
      emissive: 0x16a34a,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    }),
  );
  const berryJamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe63975,
      emissive: 0x7a1236,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  const starlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8c4ff,
      emissive: 0x6366f1,
      emissiveIntensity: 1.05,
      roughness: 0.18,
    }),
  );
  const tartCrustMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3a857, roughness: 0.65 }));
  const flowerPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff7da8, roughness: 0.5 }));
  const flowerGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffda47, roughness: 0.5 }));
  const flowerBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7ab8ff, roughness: 0.5 }));
  const potMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc96f4b, roughness: 0.78 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4fb355, roughness: 0.82 }));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      clearcoat: 0.9,
    }),
  );

  const bookColors = [0xc94a4a, 0x3b8ec2, 0x4ca368, 0xe8a825, 0x8b6bc4, 0xd97d42].map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72 })),
  );

  const lateDispose: Array<() => void> = [];
  const lateRooms = new Map<string, () => void>();
  const ensureRoom = (id: string) => {
    const build = lateRooms.get(id);
    lateRooms.delete(id);
    build?.();
  };

  for (const door of HOUSE_DOORS) {
    if (door.customInterior) {
      roomLightSpots.set(door.id, {
        x: door.interiorCenterX,
        y: door.lightHeight ?? 4.9,
        z: door.interiorCenterZ,
        color: door.lightColor ?? 0xffe6ba,
        intensity: door.lightIntensity,
        distance: door.lightDistance,
        decay: door.lightDecay,
      });
      collidersByHouse.set(door.id, []);
      continue;
    }
    const theme = rugColors[door.theme];
    const room = new THREE.Group();
    room.name = `interior_${door.id}`;
    room.position.set(door.interiorCenterX, 0, door.interiorCenterZ);
    room.visible = false;
    roomGroups.set(door.id, room);
    const roomColliders: StaticCollider[] = [];

    const addCollider = (lx: number, lz: number, radius: number) => {
      roomColliders.push({
        x: door.interiorCenterX + lx,
        z: door.interiorCenterZ + lz,
        radius,
      });
    };

    // Each room's ceiling light is served by ONE shared PointLight (see
    // setActiveInterior) instead of a light per room. Ten always-on point
    // lights made every outdoor pixel pay for 10 extra lights.
    roomLightSpots.set(door.id, {
      x: door.interiorCenterX,
      y: 4.9,
      z: door.interiorCenterZ,
      color: door.theme === 'observatory' ? 0xd9e2ff : 0xffe6ba,
    });

    if (STORYBOOK_HOUSES.includes(door.id)) {
      collidersByHouse.set(door.id, roomColliders);
      group.add(room);
      lateRooms.set(door.id, () => {
        const activities = INTERIOR_ACTIVITIES.filter((a) => a.interiorId === door.id);
        const quest = QUESTS.find((q) => q.interiorId === door.id);
        const cottage = buildGardenCottage(room, {
          half: roomHalf,
          height: wallHeight,
          wall: theme.wall,
          wainscot: theme.wainscot,
          rug: [theme.outer, theme.inner],
          art: [paintingMeadowTex, paintingBotanicalTex],
          spots: activities.map((a) => ({ x: a.localX, z: a.localZ })),
        });
        lateDispose.push(cottage.dispose);
        cottage.colliders.forEach((c) => addCollider(c.x, c.z, c.r));

        const addRing = (inner: number, outer: number, mat: THREE.Material, x: number, y: number, z: number) => {
          const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(inner, outer, 28)), mat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x, y, z);
          room.add(ring);
          return ring;
        };
        if (quest?.stationX !== undefined && quest.stationZ !== undefined) {
          const ring = addRing(1.6, 2.0, stationRingMat, quest.stationX - door.interiorCenterX, 0.06, quest.stationZ - door.interiorCenterZ);
          stationRings.push({ interiorId: door.id, questId: quest.id, ring, baseY: 0.06 });
          questVisuals.push({ interiorId: door.id, questId: quest.id, visual: cottage.bouquet });
        }
        const ringMat = trackMat(
          new THREE.MeshBasicMaterial({ color: 0x8ef2d4, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
        );
        activities.forEach((a, i) => {
          activityRings.push({ interiorId: door.id, ring: addRing(0.68, 0.88, ringMat, a.localX, 0.055, a.localZ), phase: i * 1.1 });
        });
        activityResultVisuals.set('garden_water', { interiorId: door.id, group: cottage.sprouts, baseY: cottage.sprouts.position.y, timer: 0, persistent: true });
        activityResultVisuals.set('garden_rack', { interiorId: door.id, group: cottage.petals, baseY: cottage.petals.position.y, timer: 0, persistent: false, floatAnim: true });
      });
      continue;
    }

    // Timber Floor + Braided Two-Tone Rug
    const floor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(roomHalf * 2 + 0.6, 0.3, roomHalf * 2 + 0.6)),
      floorWoodMat,
    );
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    room.add(floor);

    const rugOuterMat = trackMat(
      new THREE.MeshStandardMaterial({ color: theme.outer, roughness: 0.94 }),
    );
    const wovenRugTex = makeWovenRugTex(theme.outer, theme.inner);
    const wovenRugMat = trackMat(
      new THREE.MeshStandardMaterial({ map: wovenRugTex, roughness: 0.94 }),
    );
    const rugOuter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.1, 4.15, 0.045, 36)),
      wovenRugMat,
    );
    rugOuter.position.y = 0.022;
    rugOuter.receiveShadow = true;
    room.add(rugOuter);

    // Themed inward-facing FrontSide walls + timber wainscoting
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.wall,
        roughness: 0.88,
        metalness: 0,
        side: THREE.FrontSide,
      }),
    );
    const wainscotMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.wainscot,
        roughness: 0.82,
        side: THREE.FrontSide,
      }),
    );

    const addWall = (w: number, h: number, x: number, z: number, rotY: number) => {
      const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), wallMat);
      panel.position.set(x, h / 2, z);
      panel.rotation.y = rotY;
      panel.receiveShadow = true;
      room.add(panel);

      const trim = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, 1.28)), wainscotMat);
      trim.position.set(
        x + Math.sin(rotY) * 0.015,
        0.64,
        z + Math.cos(rotY) * 0.015,
      );
      trim.rotation.y = rotY;
      // Carved timber chair-rail molding & floor baseboard along every wall
      const chairRail = new THREE.Mesh(
        trackGeo(rotY === Math.PI ? new THREE.PlaneGeometry(w, 0.11) : new THREE.BoxGeometry(w, 0.11, 0.09)),
        materials.woodTimber,
      );
      chairRail.position.set(x + Math.sin(rotY) * 0.04, 1.3, z + Math.cos(rotY) * 0.04);
      chairRail.rotation.y = rotY;
      const baseboard = new THREE.Mesh(
        trackGeo(rotY === Math.PI ? new THREE.PlaneGeometry(w, 0.14) : new THREE.BoxGeometry(w, 0.14, 0.08)),
        materials.woodTimber,
      );
      baseboard.position.set(x + Math.sin(rotY) * 0.04, 0.07, z + Math.cos(rotY) * 0.04);
      baseboard.rotation.y = rotY;
      room.add(trim, chairRail, baseboard);
    };

    addWall(roomHalf * 2, wallHeight, 0, -roomHalf, 0);
    addWall(roomHalf * 2, wallHeight, -roomHalf, 0, Math.PI / 2);
    addWall(roomHalf * 2, wallHeight, roomHalf, 0, -Math.PI / 2);
    addWall(roomHalf * 2, wallHeight, 0, roomHalf, Math.PI);

    // Corner Timber Posts + High Overhead Ceiling Rafters + Hanging Herb/Garland Bundles + Chandelier
    const beamGeo = trackGeo(new THREE.BoxGeometry(0.3, wallHeight, 0.3));
    [
      [-roomHalf, -roomHalf],
      [roomHalf, -roomHalf],
      [-roomHalf, roomHalf],
      [roomHalf, roomHalf],
    ].forEach(([bx, bz]) => {
      const beam = new THREE.Mesh(beamGeo, materials.woodTimber);
      beam.position.set(bx, wallHeight / 2, bz);
      room.add(beam);
    });

    [-4.2, 0, 4.2].forEach((rz, rIdx) => {
      const rafter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(roomHalf * 2, 0.24, 0.28)),
        materials.woodTimber,
      );
      rafter.position.set(0, wallHeight - 0.14, rz);
      room.add(rafter);
      // Festive hanging dried herb bundles & warm fairy orbs along outer rafters
      if (rIdx !== 1) {
        [-5.2, -2.6, 2.6, 5.2].forEach((hx, hi) => {
          const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6)), materials.woodPlank);
          cord.position.set(hx, wallHeight - 0.5, rz);
          const charm = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.14, 0.34, 7)),
            hi % 2 === 0 ? leafMat : flowerGoldMat,
          );
          charm.position.set(hx, wallHeight - 0.85, rz);
          room.add(cord, charm);
        });
      }
    });

    // Hanging Chandelier high above center
    const chandelier = new THREE.Group();
    chandelier.position.set(0, wallHeight - 0.2, 0);
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8)), ironMat);
    chain.position.y = -0.32;
    const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.75, 0.05, 8, 20)), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = -0.68;
    chandelier.add(chain, hoop);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), exitGlowMat);
      bulb.position.set(Math.cos(a) * 0.75, -0.58, Math.sin(a) * 0.75);
      chandelier.add(bulb);
    }
    room.add(chandelier);

    // Framed Glow Windows + Draped Curtains + Window Sill Planters on Left & Right Walls
    const addWindowWithCurtains = (x: number, y: number, z: number, rotY: number) => {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      wg.rotation.y = rotY;
      const frame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.15, 1.68, 0.14)),
        materials.woodTimber,
      );
      const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 0.12, 0.34)), materials.woodPlank);
      sill.position.set(0, -0.88, 0.12);
      const sillPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.2, 10)), potMat);
      sillPot.position.set(0, -0.72, 0.16);
      const sillBloom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 8, 8)), flowerPinkMat);
      sillBloom.position.set(0, -0.55, 0.16);
      const pane = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.78, 1.32)),
        door.theme === 'observatory' ? starlightMat : exitGlowMat,
      );
      pane.position.z = 0.08;
      const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.4, 0.06)), materials.woodTimber);
      crossV.position.z = 0.09;
      const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.08, 0.06)), materials.woodTimber);
      crossH.position.z = 0.09;
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 2.48, 8)), goldGlossMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 0.94, 0.13);
      const curtainMat = rugOuterMat;
      [-0.96, 0.96].forEach((cx) => {
        const curt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 1.85, 0.1)), curtainMat);
        curt.position.set(cx, 0, 0.11);
        wg.add(curt);
      });
      wg.add(frame, sill, sillPot, sillBloom, pane, crossV, crossH, rod);
      room.add(wg);
    };

    addWindowWithCurtains(-roomHalf + 0.08, 3.0, -1.0, Math.PI / 2);
    addWindowWithCurtains(roomHalf - 0.08, 3.0, -1.0, -Math.PI / 2);

    // Framed Storybook Paintings with Real Painted Artwork + Warm Brass Wall Sconces
    const addWallArt = (x: number, y: number, z: number, rotY: number, tex: THREE.CanvasTexture) => {
      const ag = new THREE.Group();
      ag.position.set(x, y, z);
      ag.rotation.y = rotY;
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 1.24, 0.1)), materials.woodTimber);
      const innerRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 1.04, 0.11)), goldGlossMat);
      const canvas = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.3, 0.92)),
        trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 })),
      );
      canvas.position.z = 0.06;
      ag.add(frame, innerRim, canvas);
      room.add(ag);
    };

    addWallArt(
      -4.5,
      3.25,
      -roomHalf + 0.07,
      0,
      door.theme === 'observatory' || door.theme === 'chalet' ? paintingStarlightTex : paintingMeadowTex,
    );
    addWallArt(
      4.5,
      3.25,
      -roomHalf + 0.07,
      0,
      door.theme === 'observatory' ? paintingStarlightTex : paintingBotanicalTex,
    );

    // Exit Door Mat + Glowing Exit Arch at front threshold (+Z = roomHalf)
    // Use FrontSide facing IN (-Z) to match the south wall so the camera never gets blocked from behind!
    const exitDoorGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffde82,
        transparent: true,
        opacity: 0.78,
        side: THREE.FrontSide,
      }),
    );
    const exitMat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.5, 0.06, 1.35)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffe066,
          emissive: 0xe69c24,
          emissiveIntensity: 0.42,
          roughness: 0.72,
        }),
      ),
    );
    exitMat.position.set(0, 0.03, roomHalf - 0.62);
    const exitDoorGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.18, 2.58)),
      exitDoorGlowMat,
    );
    exitDoorGlow.position.set(0, 1.32, roomHalf - 0.06);
    exitDoorGlow.rotation.y = Math.PI;
    const exitGlowRim = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.65, 0.14)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfff3b8,
          side: THREE.FrontSide,
        }),
      ),
    );
    exitGlowRim.position.set(0, 2.66, roomHalf - 0.08);
    exitGlowRim.rotation.y = Math.PI;
    const exitPool = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(2.2, 20)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffe394,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        }),
      ),
    );
    exitPool.rotation.x = -Math.PI * 0.5;
    exitPool.position.set(0, 0.025, roomHalf - 1.15);
    const doorLeftPost = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.26, 2.7)),
      materials.woodTimber,
    );
    doorLeftPost.position.set(-1.2, 1.35, roomHalf - 0.07);
    doorLeftPost.rotation.y = Math.PI;
    const doorRightPost = doorLeftPost.clone();
    doorRightPost.position.set(1.2, 1.35, roomHalf - 0.07);
    doorRightPost.rotation.y = Math.PI;
    const doorHeader = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.7, 0.28)),
      materials.woodTimber,
    );
    doorHeader.position.set(0, 2.75, roomHalf - 0.07);
    doorHeader.rotation.y = Math.PI;
    room.add(exitMat, exitDoorGlow, exitGlowRim, exitPool, doorLeftPost, doorRightPost, doorHeader);

    // Helper: Cute potted floor plant
    const addCornerPlant = (px: number, pz: number, flowerMat?: THREE.Material) => {
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.26, 0.52, 12)), potMat);
      p.position.set(px, 0.26, pz);
      const foliage = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.42, 2)), leafMat);
      foliage.position.set(px, 0.72, pz);
      room.add(p, foliage);
      if (flowerMat) {
        const fl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), flowerMat);
        fl.position.set(px + 0.15, 1.0, pz + 0.12);
        room.add(fl);
      }
      addCollider(px, pz, 0.45);
    };

    // Helper: Filled Bookcase
    const addFilledBookcase = (bx: number, bz: number, rotY = 0) => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      bg.rotation.y = rotY;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.8, 0.75)), materials.woodTimber);
      body.position.y = 1.4;
      bg.add(body);
      [0.65, 1.4, 2.15].forEach((sy, sIdx) => {
        const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.02, 0.08, 0.68)), materials.woodPlank);
        shelf.position.set(0, sy, 0.06);
        bg.add(shelf);
        for (let b = 0; b < 6; b++) {
          const bk = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.22, 0.42 + ((b + sIdx) % 3) * 0.06, 0.45)),
            bookColors[(b + sIdx * 2) % bookColors.length],
          );
          bk.position.set(-0.75 + b * 0.28, sy + 0.26, 0.12);
          bg.add(bk);
        }
      });
      room.add(bg);
      addCollider(bx, bz, 1.2);
    };

    // Helper: Cozy Table & Teacup
    const addTeaTable = (tx: number, tz: number) => {
      const top = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.75, 0.09, 18)), materials.woodPlank);
      top.position.set(tx, 0.72, tz);
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.22, 0.7, 12)), materials.woodTimber);
      leg.position.set(tx, 0.35, tz);
      const pot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), copperMat);
      pot.position.set(tx - 0.15, 0.88, tz);
      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 10)), creamMat);
      cup.position.set(tx + 0.22, 0.83, tz + 0.12);
      room.add(top, leg, pot, cup);
      addCollider(tx, tz, 0.8);
    };

    // -------------------------------------------------------------------------
    // Theme-Specific Detailed Interiors + Permanent Quest Showcases
    // -------------------------------------------------------------------------
    if (door.theme === 'burrow') {
      // Stone Fireplace with Mantel, Brass Clock & Firewood Stack
      const hearth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 2.7, 1.2)), materials.stone);
      hearth.position.set(0, 1.35, -roomHalf + 0.65);
      const mantel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 0.2, 1.35)), materials.woodTimber);
      mantel.position.set(0, 2.15, -roomHalf + 0.75);
      const firebox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.1, 0.4)), ironMat);
      firebox.position.set(0, 0.58, -roomHalf + 1.12);
      const fire = new THREE.Group();
      fire.position.set(0, 0.42, -roomHalf + 1.24);
      const fOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 0.85, 10)), emberMat);
      fOuter.position.y = 0.35;
      const fInner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.2, 0.56, 8)), exitGlowMat);
      fInner.position.set(0.05, 0.25, 0.06);
      fire.add(fOuter, fInner);
      flickeringFlames.push({ interiorId: door.id, mesh: fire, baseY: 0.42, phase: 0 });
      const clock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 16)), goldGlossMat);
      clock.rotation.x = Math.PI / 2;
      clock.position.set(0, 2.48, -roomHalf + 0.85);
      // Mantel candlesticks flanking the brass clock
      [-1.05, 1.05].forEach((cx) => {
        const stick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.32, 8)), creamMat);
        stick.position.set(cx, 2.4, -roomHalf + 0.86);
        const flame = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 6)), emberMat);
        flame.position.set(cx, 2.6, -roomHalf + 0.86);
        room.add(stick, flame);
      });
      room.add(hearth, mantel, firebox, fire, clock);
      addCollider(0, -roomHalf + 0.75, 1.4);

      // Cozy Quilted Bed + Nightstand Lantern
      const bedFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.52, 3.0)), materials.woodPlank);
      bedFrame.position.set(5.9, 0.26, -5.0);
      const headboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 1.3, 0.22)), materials.woodTimber);
      headboard.position.set(5.9, 0.8, -6.45);
      const blanket = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.05, 0.28, 2.0)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca368, roughness: 0.9 })),
      );
      blanket.position.set(5.9, 0.56, -4.45);
      const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.24, 0.65)), creamMat);
      pillow.position.set(5.9, 0.64, -5.9);
      const nightStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.75, 0.85)), materials.woodTimber);
      nightStand.position.set(4.1, 0.37, -5.9);
      const bedLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), emberMat);
      bedLamp.position.set(4.1, 0.95, -5.9);
      room.add(bedFrame, headboard, blanket, pillow, nightStand, bedLamp);
      addCollider(5.9, -5.0, 1.55);
      addCollider(4.1, -5.9, 0.55);

      // Plush Reading Armchair + Tea Table
      const chairSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.55, 1.2)), rugOuterMat);
      chairSeat.position.set(5.6, 0.32, 1.8);
      const chairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 1.25, 0.35)), rugOuterMat);
      chairBack.position.set(5.6, 0.82, 2.25);
      room.add(chairSeat, chairBack);
      addCollider(5.6, 1.8, 0.85);
      addTeaTable(4.2, 2.5);

      addFilledBookcase(-6.0, -6.8, 0.25);
      addCornerPlant(-6.6, 2.5, flowerGoldMat);
      addCornerPlant(6.6, 5.2, flowerPinkMat);

      // Standing Gilded Wardrobe Mirror on Left Wall (opens Customize Outfit!)
      const mirrorGroup = new THREE.Group();
      mirrorGroup.position.set(-6.9, 0, -1.6);
      mirrorGroup.rotation.y = Math.PI * 0.5;
      const mirrorFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.5, 2.55, 0.16)),
        goldGlossMat,
      );
      mirrorFrame.position.y = 1.45;
      const mirrorGlass = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.22, 2.25)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xdff6ff,
            emissive: 0x9ad8ff,
            emissiveIntensity: 0.22,
            roughness: 0.08,
            metalness: 0.72,
          }),
        ),
      );
      mirrorGlass.position.set(0, 1.45, 0.09);
      const mirrorStand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.65, 0.2, 0.6)),
        materials.woodTimber,
      );
      mirrorStand.position.y = 0.1;
      mirrorGroup.add(mirrorFrame, mirrorGlass, mirrorStand);
      room.add(mirrorGroup);
      addCollider(-6.9, -1.6, 0.75);

      // Quest showcase: 'burrow_feast'
      const feastGroup = new THREE.Group();
      const feastTable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 1.35, 0.68, 20)), materials.woodPlank);
      feastTable.position.set(0, 0.34, -4.1);
      const cloth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.38, 1.38, 0.06, 20)), creamMat);
      cloth.position.set(0, 0.7, -4.1);
      const stewPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.35, 0.4, 14)), goldGlossMat);
      stewPot.position.set(0, 0.92, -4.1);
      const candle1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8)), emberMat);
      candle1.position.set(-0.62, 0.9, -4.0);
      const candle2 = candle1.clone();
      candle2.position.set(0.62, 0.9, -4.2);
      feastGroup.add(feastTable, cloth, stewPot, candle1, candle2);
      feastGroup.visible = false;
      room.add(feastGroup);
      questVisuals.push({ interiorId: door.id, questId: 'burrow_feast', visual: feastGroup });
    } else if (door.theme === 'garden') {
      // Potting Bench with Soil Bag, Copper Watering Can & Apothecary Jars
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.05, 1.3)), materials.woodPlank);
      bench.position.set(0, 0.52, -roomHalf + 0.85);
      const wateringCan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.38, 12)), copperMat);
      wateringCan.position.set(-1.35, 1.24, -roomHalf + 0.85);
      const soilBag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.32, 0.5)), materials.woodTimber);
      soilBag.position.set(1.35, 1.21, -roomHalf + 0.85);
      room.add(bench, wateringCan, soilBag);
      addCollider(0, -roomHalf + 0.85, 1.65);

      // Multi-Tier Plant Rack in Back-Left Corner
      const rack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.2, 0.8)), materials.woodTimber);
      rack.position.set(-5.8, 1.1, -6.2);
      room.add(rack);
      addCollider(-5.8, -6.2, 1.2);
      [-6.3, -5.8, -5.3].forEach((px, idx) => {
        const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 10)), potMat);
        pot.position.set(px, 2.38, -6.2);
        const bloom = new THREE.Mesh(
          trackGeo(new THREE.IcosahedronGeometry(0.28, 1)),
          idx === 0 ? flowerPinkMat : idx === 1 ? leafMat : flowerGoldMat,
        );
        bloom.position.set(px, 2.7, -6.2);
        room.add(pot, bloom);
      });

      // Floor Potted Flower Collection & Bistro Garden Table
      addCornerPlant(-6.4, 2.0, flowerPinkMat);
      addCornerPlant(6.2, -5.5, flowerBlueMat);
      addCornerPlant(6.4, -3.6, flowerGoldMat);
      addTeaTable(5.2, 2.2);

      // Quest showcase: 'poppy_bouquet'
      const bouquetGroup = new THREE.Group();
      [-0.8, 0, 0.8].forEach((vx, idx) => {
        const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 12)), potMat);
        vase.position.set(vx, 1.25, -roomHalf + 0.85);
        const bloom = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.32, 12, 10)),
          idx === 1 ? magicEmeraldMat : flowerPinkMat,
        );
        bloom.position.set(vx, 1.62, -roomHalf + 0.85);
        bouquetGroup.add(vase, bloom);
      });
      bouquetGroup.visible = false;
      room.add(bouquetGroup);
      questVisuals.push({ interiorId: door.id, questId: 'poppy_bouquet', visual: bouquetGroup });
    } else if (door.theme === 'bakery') {
      // Grand Brick Dome Bakery Oven + Firewood & Copper Hood
      const oven = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.5, 1.6, 2.8, 18)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xb55650, roughness: 0.85 })),
      );
      oven.position.set(-5.2, 1.4, -5.8);
      const ovenDome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        copperMat,
      );
      ovenDome.position.set(-5.2, 2.75, -5.8);
      const ovenGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 12, 10)), emberMat);
      ovenGlow.position.set(-5.2, 0.9, -4.45);
      room.add(oven, ovenDome, ovenGlow);
      addCollider(-5.2, -5.8, 1.65);

      // Pastry Display Counter with Glass Showcase & Assorted Pastries
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.08, 1.35)), materials.woodPlank);
      counter.position.set(2.8, 0.54, -2.8);
      const glassCase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.65, 0.95)), glassMat);
      glassCase.position.set(2.2, 1.42, -2.8);
      const loafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.72 }));
      [-0.7, 0.1, 0.9].forEach((lx) => {
        const loaf = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.19, 0.28, 6, 10)), loafMat);
        loaf.rotation.z = Math.PI / 2;
        loaf.position.set(2.2 + lx, 1.24, -2.8);
        room.add(loaf);
      });
      room.add(counter, glassCase);
      addCollider(2.8, -2.8, 1.65);

      // Baker's Pantry Shelf on Back Wall
      const pantry = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.6, 0.8)), materials.woodTimber);
      pantry.position.set(0.6, 1.3, -7.7);
      room.add(pantry);
      addCollider(0.6, -7.7, 1.4);
      [-0.6, 0.2, 1.0, 1.6].forEach((fx, idx) => {
        const jar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 12)),
          idx % 2 === 0 ? creamMat : berryJamMat,
        );
        jar.position.set(fx, 2.8, -7.7);
        room.add(jar);
      });

      // Cozy Café Table & Stools
      addTeaTable(-5.2, 2.4);
      addCornerPlant(6.4, 4.6, flowerGoldMat);

      // Quest showcase: 'hazel_tart'
      const tartGroup = new THREE.Group();
      const platter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.52, 0.08, 18)), goldGlossMat);
      platter.position.set(3.8, 1.12, -2.6);
      const crust = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.42, 0.18, 18)), tartCrustMat);
      crust.position.set(3.8, 1.24, -2.6);
      const filling = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16)), berryJamMat);
      filling.position.set(3.8, 1.34, -2.6);
      tartGroup.add(platter, crust, filling);
      tartGroup.visible = false;
      room.add(tartGroup);
      questVisuals.push({ interiorId: door.id, questId: 'hazel_tart', visual: tartGroup });
    } else if (door.theme === 'explorer') {
      // Cartographer's Desk with Map Scroll, Brass Compass & Lantern
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.02, 1.35)), materials.woodTimber);
      desk.position.set(0.6, 0.51, -6.4);
      const mapScroll = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.04, 0.9)), creamMat);
      mapScroll.position.set(0.8, 1.05, -6.35);
      mapScroll.rotation.y = 0.15;
      const compass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14)), goldGlossMat);
      compass.position.set(-0.3, 1.06, -6.2);
      const lantern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.45, 0.35)), emberMat);
      lantern.position.set(1.75, 1.25, -6.3);
      room.add(desk, mapScroll, compass, lantern);
      addCollider(0.6, -6.4, 1.55);

      // Stacked Explorer Crates + Brass-Bound Treasure Chest
      const crate1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.3, 1.3)), materials.woodPlank);
      crate1.position.set(5.8, 0.65, -4.8);
      const crate2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.95)), materials.woodPlank);
      crate2.position.set(5.7, 1.75, -4.8);
      crate2.rotation.y = 0.42;
      const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.85, 0.95)), materials.woodTimber);
      chest.position.set(-5.8, 0.42, -5.8);
      const chestBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.54, 0.14, 0.99)), goldGlossMat);
      chestBand.position.set(-5.8, 0.72, -5.8);
      room.add(crate1, crate2, chest, chestBand);
      addCollider(5.8, -4.8, 1.1);
      addCollider(-5.8, -5.8, 1.0);

      // Explorer's Mini-Games Arcade Board & Trophy Kiosk (right wall!)
      const arcadeGroup = new THREE.Group();
      arcadeGroup.position.set(6.55, 0, -1.35);
      arcadeGroup.rotation.y = -Math.PI / 2;
      const kioskBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.15, 0.78)), materials.woodTimber);
      kioskBase.position.set(0, 0.575, 0);
      const kioskBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.72, 1.95, 0.22)), materials.woodPlank);
      kioskBack.position.set(0, 2.05, -0.26);
      const kioskTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.86, 0.22, 0.42)), goldGlossMat);
      kioskTrim.position.set(0, 3.06, -0.18);
      // 3 colorful glowing mini-game screen tiles + playful joystick knobs on counter
      const screenColors = [0x46c978, 0x38bdf8, 0xffa834];
      screenColors.forEach((hex, si) => {
        const screen = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.68, 0.88, 0.08)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: hex,
              emissive: hex,
              emissiveIntensity: 0.42,
              roughness: 0.28,
            }),
          ),
        );
        screen.position.set((si - 1) * 0.82, 2.05, -0.13);
        const stick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6)), ironMat);
        stick.position.set((si - 1) * 0.76, 1.24, 0.14);
        const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), bookColors[si % bookColors.length]);
        knob.position.set((si - 1) * 0.76, 1.37, 0.14);
        arcadeGroup.add(screen, stick, knob);
      });
      const arcadeStar = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), goldGlossMat);
      arcadeStar.position.set(0, 3.42, -0.18);
      arcadeGroup.add(kioskBase, kioskBack, kioskTrim, arcadeStar);
      room.add(arcadeGroup);
      spinningProps.push({ interiorId: door.id, mesh: arcadeStar, speedY: 1.1, angleY: 0, angleZ: 0 });
      addCollider(6.4, -1.35, 1.15);

      // Bookshelf & Seating Corner
      addFilledBookcase(-6.4, 0.8, Math.PI / 2);
      addTeaTable(4.8, 2.8);

      // Quest showcase: 'oliver_tonic'
      const tonicGroup = new THREE.Group();
      const pot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 16, 12)), ironMat);
      pot.position.set(0.2, 1.28, -6.3);
      const brewGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 14, 10)), magicEmeraldMat);
      brewGlow.position.set(0.2, 1.5, -6.3);
      tonicGroup.add(pot, brewGlow);
      tonicGroup.visible = false;
      room.add(tonicGroup);
      questVisuals.push({ interiorId: door.id, questId: 'oliver_tonic', visual: tonicGroup, animated: true });
    } else if (door.theme === 'millhouse') {
      // Millstone & Grain Hopper on Back-Left + Stacked Flour Sacks + Preserve Pantry
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.05, 1.35)), materials.woodPlank);
      counter.position.set(0, 0.52, -6.4);
      room.add(counter);
      addCollider(0, -6.4, 1.65);

      const millstone = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 0.42, 20)), materials.stone);
      millstone.rotation.z = Math.PI / 2;
      millstone.position.set(-5.8, 1.2, -5.8);
      const hopper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.9, 0.35, 1.1, 14)), materials.woodTimber);
      hopper.position.set(-5.8, 2.3, -5.8);
      room.add(millstone, hopper);
      addCollider(-5.8, -5.8, 1.2);
      spinningProps.push({ interiorId: door.id, mesh: millstone, speedZ: 0.65, angleY: 0, angleZ: 0 });

      const sackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3d6bd, roughness: 0.92 }));
      [5.2, 6.2].forEach((sx, idx) => {
        const sack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 14, 12)), sackMat);
        sack.scale.set(0.95, 1.22, 0.95);
        sack.position.set(sx, 0.72, -5.4 + idx * 0.7);
        room.add(sack);
        addCollider(sx, -5.4 + idx * 0.7, 0.75);
      });

      // Preserve Shelf on Right Wall + Barrels
      addFilledBookcase(6.8, 0.4, -Math.PI / 2);
      addTeaTable(-5.0, 2.2);

      // Quest showcase: 'orchard_jam'
      const jamGroup = new THREE.Group();
      [-0.9, -0.3, 0.3, 0.9].forEach((jx) => {
        const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.38, 12)), berryJamMat);
        jar.position.set(jx, 1.25, -6.3);
        const lid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12)), goldGlossMat);
        lid.position.set(jx, 1.46, -6.3);
        jamGroup.add(jar, lid);
      });
      jamGroup.visible = false;
      room.add(jamGroup);
      questVisuals.push({ interiorId: door.id, questId: 'orchard_jam', visual: jamGroup });
    } else if (door.theme === 'observatory') {
      // Stargazer's Desk + Brass Telescope + Spinning Gold Orrery + Starry Bookcase
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.0, 1.35)), materials.woodTimber);
      desk.position.set(0, 0.5, -6.4);
      const scroll = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.04, 0.85)), creamMat);
      scroll.position.set(-0.5, 1.03, -6.3);
      const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), starlightMat);
      crystal.position.set(0.95, 1.28, -6.3);
      room.add(desk, scroll, crystal);
      addCollider(0, -6.4, 1.55);

      const scopeBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.58, 1.9, 12)), materials.woodTimber);
      scopeBase.position.set(5.2, 0.95, -5.2);
      const scopeTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 2.35, 16)), goldGlossMat);
      scopeTube.position.set(5.2, 2.25, -5.2);
      scopeTube.rotation.set(0.65, -0.4, 0.35);
      room.add(scopeBase, scopeTube);
      addCollider(5.2, -5.2, 1.05);

      // Spinning Golden Orrery on Stone Pedestal
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 1.25, 14)), materials.stone);
      ped.position.set(-5.6, 0.62, -5.6);
      const orreryGroup = new THREE.Group();
      orreryGroup.position.set(-5.6, 1.75, -5.6);
      const sunOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 12)), emberMat);
      const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.03, 8, 24)), goldGlossMat);
      orbitRing.rotation.x = 0.55;
      const planet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 10, 8)), starlightMat);
      planet.position.set(0.62, 0, 0);
      orreryGroup.add(sunOrb, orbitRing, planet);
      room.add(ped, orreryGroup);
      addCollider(-5.6, -5.6, 0.9);
      spinningProps.push({ interiorId: door.id, mesh: orreryGroup, speedY: 0.9, angleY: 0, angleZ: 0 });

      addFilledBookcase(6.6, 1.0, -Math.PI / 2);
      addTeaTable(-5.2, 2.2);

      // Quest showcase: 'ridge_lanterns'
      const starGroup = new THREE.Group();
      const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.42, 1)), starlightMat);
      orb.position.set(0, 1.65, -6.3);
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.04, 8, 24)), goldGlossMat);
      ring.position.set(0, 1.65, -6.3);
      ring.rotation.x = 0.6;
      starGroup.add(orb, ring);
      starGroup.visible = false;
      room.add(starGroup);
      questVisuals.push({ interiorId: door.id, questId: 'ridge_lanterns', visual: starGroup, animated: true });
    } else if (door.theme === 'barn') {
      const hayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6be53, roughness: 0.92 }));
      const chickMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffdf4a, roughness: 0.65 }));
      // Farmhouse central worktable + butter churn + hayloft stalls + fluffy chick pen
      const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.0, 1.35)), materials.woodPlank);
      table.position.set(0, 0.5, -6.4);
      room.add(table);
      addCollider(0, -6.4, 1.6);

      // Wooden Butter Churn & Milk Pail
      const churn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.44, 1.25, 14)), materials.woodTimber);
      churn.position.set(-5.6, 0.62, -5.6);
      const churnRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8)), materials.woodPlank);
      churnRod.position.set(-5.6, 1.55, -5.6);
      const pail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.48, 12)), ironMat);
      pail.position.set(-4.6, 0.24, -5.8);
      room.add(churn, churnRod, pail);
      addCollider(-5.6, -5.6, 0.95);

      // Cozy Hay Bales & Baby Chicks Pen on Back-Right
      const hay1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.85, 0.95)), hayMat);
      hay1.position.set(5.8, 0.42, -5.8);
      const hay2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.72, 0.85)), hayMat);
      hay2.position.set(6.0, 1.18, -6.0);
      room.add(hay1, hay2);
      addCollider(5.8, -5.8, 1.3);
      [[4.6, -5.0], [5.1, -4.6], [4.3, -4.3]].forEach(([cx, cz]) => {
        const chick = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), chickMat);
        chick.position.set(cx, 0.18, cz);
        room.add(chick);
      });

      addTeaTable(-5.2, 2.4);
      addCornerPlant(6.4, 4.4, flowerGoldMat);

      // Quest showcase: 'meadow_barn_butter'
      const butterGroup = new THREE.Group();
      const jug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.56, 14)), creamMat);
      jug.position.set(-0.6, 1.28, -6.3);
      const butterWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.26, 16)), goldGlossMat);
      butterWheel.position.set(0.4, 1.14, -6.3);
      butterGroup.add(jug, butterWheel);
      butterGroup.visible = false;
      room.add(butterGroup);
      questVisuals.push({ interiorId: door.id, questId: 'meadow_barn_butter', visual: butterGroup });
    } else if (door.theme === 'meadow_cottage') {
      // Floral Weaving Table + Vintage Upright Piano + Honey Shelf
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.0, 1.3)), materials.woodPlank);
      bench.position.set(0, 0.5, -6.4);
      room.add(bench);
      addCollider(0, -6.4, 1.6);

      // Upright Piano on Back-Left
      const piano = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.9, 0.9)), materials.woodTimber);
      piano.position.set(-5.6, 0.95, -5.8);
      const keys = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.12, 0.35)), creamMat);
      keys.position.set(-5.6, 1.02, -5.25);
      room.add(piano, keys);
      addCollider(-5.6, -5.8, 1.35);

      // Flower Basket & Cozy Seating
      addCornerPlant(5.6, -5.6, flowerGoldMat);
      addCornerPlant(6.4, -4.0, flowerPinkMat);
      addTeaTable(4.8, 2.4);
      addFilledBookcase(-6.5, 1.2, Math.PI / 2);

      // Quest showcase: 'meadow_cottage_wreath'
      const wreathGroup = new THREE.Group();
      const wreath = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.14, 10, 20)), leafMat);
      wreath.position.set(0, 1.55, -6.35);
      const wFlower1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), flowerGoldMat);
      wFlower1.position.set(0, 2.05, -6.2);
      const wFlower2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), flowerPinkMat);
      wFlower2.position.set(0.45, 1.45, -6.2);
      wreathGroup.add(wreath, wFlower1, wFlower2);
      wreathGroup.visible = false;
      room.add(wreathGroup);
      questVisuals.push({ interiorId: door.id, questId: 'meadow_cottage_wreath', visual: wreathGroup });
    } else if (door.theme === 'cabin') {
      // Pinecrest Stone Hearth + Lake Boat Chart Table + Cocoa Kettle
      const hearth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.7, 1.25)), materials.stone);
      hearth.position.set(-5.4, 1.35, -6.4);
      const fire = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.5, 12, 10)), emberMat);
      fire.position.set(-5.4, 0.56, -5.75);
      room.add(hearth, fire);
      addCollider(-5.4, -6.4, 1.5);

      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.0, 1.3)), materials.woodTimber);
      desk.position.set(0, 0.5, -6.4);
      room.add(desk);
      addCollider(0, -6.4, 1.55);

      const chartTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.92, 1.4)), materials.woodPlank);
      chartTable.position.set(5.4, 0.46, -5.6);
      const mapSheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.04, 1.0)), creamMat);
      mapSheet.position.set(5.4, 0.95, -5.6);
      room.add(chartTable, mapSheet);
      addCollider(5.4, -5.6, 1.25);

      addTeaTable(4.6, 2.2);
      addFilledBookcase(-6.6, 1.0, Math.PI / 2);

      // Quest showcase: 'pinecrest_cabin_cocoa'
      const cocoaGroup = new THREE.Group();
      const kettle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.4, 14, 12)), copperMat);
      kettle.position.set(0, 1.32, -6.3);
      const mug1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.12, 0.24, 10)), creamMat);
      mug1.position.set(-0.65, 1.12, -6.2);
      const mug2 = mug1.clone();
      mug2.position.set(0.65, 1.12, -6.2);
      cocoaGroup.add(kettle, mug1, mug2);
      cocoaGroup.visible = false;
      room.add(cocoaGroup);
      questVisuals.push({ interiorId: door.id, questId: 'pinecrest_cabin_cocoa', visual: cocoaGroup });
    } else if (door.theme === 'chalet') {
      // Alpine Lodge Desk + Glowing Spinning Star Globe + Cider Barrels
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.0, 1.3)), materials.woodTimber);
      desk.position.set(0, 0.5, -6.4);
      room.add(desk);
      addCollider(0, -6.4, 1.55);

      const globePed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 1.2, 14)), materials.stone);
      globePed.position.set(5.2, 0.6, -5.4);
      const globeGroup = new THREE.Group();
      globeGroup.position.set(5.2, 1.75, -5.4);
      const globeSphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 16, 12)), starlightMat);
      const globeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.04, 8, 22)), goldGlossMat);
      globeRing.rotation.x = 0.5;
      globeGroup.add(globeSphere, globeRing);
      room.add(globePed, globeGroup);
      addCollider(5.2, -5.4, 0.95);
      spinningProps.push({ interiorId: door.id, mesh: globeGroup, speedY: 0.75, angleY: 0, angleZ: 0 });

      addTeaTable(-4.8, 2.2);
      addFilledBookcase(-6.4, -4.6, 0.2);
      addCornerPlant(6.2, 4.4, flowerBlueMat);

      // Quest showcase: 'ridge_chalet_constellation'
      const constGroup = new THREE.Group();
      const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.44, 1)), starlightMat);
      orb.position.set(0, 1.65, -6.3);
      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.72, 0.04, 8, 24)), goldGlossMat);
      halo.position.set(0, 1.65, -6.3);
      halo.rotation.x = 0.5;
      constGroup.add(orb, halo);
      constGroup.visible = false;
      room.add(constGroup);
      questVisuals.push({ interiorId: door.id, questId: 'ridge_chalet_constellation', visual: constGroup, animated: true });
    }

    // Highlight active indoor station ring until quest completes
    const indoorQuest = QUESTS.find((q) => q.interiorId === door.id);
    if (indoorQuest && indoorQuest.stationX !== undefined && indoorQuest.stationZ !== undefined) {
      const ring = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.6, 2.0, 28)),
        stationRingMat,
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(
        indoorQuest.stationX - door.interiorCenterX,
        0.06,
        indoorQuest.stationZ - door.interiorCenterZ,
      );
      room.add(ring);
      stationRings.push({ interiorId: door.id, questId: indoorQuest.id, ring, baseY: 0.06 });
    }

    // Visible 3D Activity Result Props: performing any indoor activity visibly transforms the room!
    const registerActivityVisual = (
      activityId: string,
      gx: number,
      gy: number,
      gz: number,
      build: (g: THREE.Group) => void,
      persistent = true,
      floatAnim = false,
    ) => {
      const vg = new THREE.Group();
      vg.position.set(gx, gy, gz);
      build(vg);
      vg.visible = false;
      room.add(vg);
      activityResultVisuals.set(activityId, { interiorId: door.id, group: vg, baseY: gy, timer: 0, persistent, floatAnim });
    };

    if (door.theme === 'burrow') {
      registerActivityVisual('burrow_tea', 4.2, 0.88, 2.5, (g) => {
        const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.18, 0.04, 14)), creamMat);
        const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.18, 12)), flowerGoldMat);
        mug.position.y = 0.11;
        const steam = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), glassMat);
        steam.position.set(0, 0.36, 0);
        g.add(saucer, mug, steam);
      }, true, false);
      registerActivityVisual('burrow_bed', 5.9, 1.55, -5.0, (g) => {
        [-0.35, 0, 0.35].forEach((ox, i) => {
          const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), goldGlossMat);
          star.position.set(ox, i * 0.22, (i - 1) * 0.2);
          g.add(star);
        });
      }, false, true);
    } else if (door.theme === 'bakery') {
      registerActivityVisual('bakery_oven', 1.3, 1.12, -2.6, (g) => {
        const tray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.44, 0.05, 16)), copperMat);
        g.add(tray);
        [[-0.16, -0.1], [0.16, -0.1], [0, 0.16]].forEach(([sx, sz]) => {
          const scone = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 12, 10)), tartCrustMat);
          scone.scale.set(1.0, 0.72, 1.0);
          scone.position.set(sx, 0.11, sz);
          const glaze = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), creamMat);
          glaze.position.set(sx, 0.19, sz);
          g.add(scone, glaze);
        });
      }, true, false);
      registerActivityVisual('bakery_case', -5.2, 0.88, 2.4, (g) => {
        const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.04, 14)), goldGlossMat);
        const cake = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.16, 12)), tartCrustMat);
        cake.position.y = 0.1;
        const frost = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), flowerPinkMat);
        frost.position.y = 0.22;
        g.add(plate, cake, frost);
      }, true, false);
    } else if (door.theme === 'garden') {
      registerActivityVisual('garden_water', -0.2, 1.08, -roomHalf + 0.85, (g) => {
        [-0.55, 0, 0.55].forEach((px, i) => {
          const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 10)), potMat);
          pot.position.set(px, 0.12, 0);
          const sprout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), magicEmeraldMat);
          sprout.position.set(px, 0.38, 0);
          const bloom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 8, 8)), i === 1 ? flowerGoldMat : flowerPinkMat);
          bloom.position.set(px, 0.56, 0);
          g.add(pot, sprout, bloom);
        });
      }, true, false);
      registerActivityVisual('garden_rack', -5.8, 3.15, -6.2, (g) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), i % 2 === 0 ? flowerPinkMat : flowerGoldMat);
          petal.position.set(Math.cos(a) * 0.55, (i % 2) * 0.25, Math.sin(a) * 0.55);
          g.add(petal);
        }
      }, false, true);
    } else if (door.theme === 'barn') {
      registerActivityVisual('barn_churn', -1.0, 1.04, -6.3, (g) => {
        const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.06, 0.55)), materials.woodTimber);
        const pat1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.18, 14)), flowerGoldMat);
        pat1.position.set(-0.2, 0.12, 0);
        const pat2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.22)), flowerGoldMat);
        pat2.position.set(0.22, 0.11, 0);
        g.add(board, pat1, pat2);
      }, true, false);
      registerActivityVisual('barn_chicks', 4.7, 0.25, -4.6, (g) => {
        for (let i = 0; i < 6; i++) {
          const corn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 6)), flowerGoldMat);
          corn.position.set((i - 2.5) * 0.22, 0, (i % 2) * 0.25);
          g.add(corn);
        }
      }, true, true);
    } else if (door.theme === 'meadow_cottage') {
      registerActivityVisual('cottage_piano', -5.6, 2.4, -5.5, (g) => {
        [-0.45, 0, 0.45].forEach((nx, i) => {
          const note = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), i === 1 ? flowerGoldMat : flowerPinkMat);
          note.position.set(nx, i * 0.22, 0);
          g.add(note);
        });
      }, false, true);
      registerActivityVisual('cottage_wreath', 0.9, 1.06, -6.3, (g) => {
        const crown = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.08, 8, 16)), leafMat);
        crown.rotation.x = Math.PI / 2;
        g.add(crown);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const fl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), i % 2 === 0 ? flowerGoldMat : flowerPinkMat);
          fl.position.set(Math.cos(a) * 0.32, 0.07, Math.sin(a) * 0.32);
          g.add(fl);
        }
      }, true, false);
    } else if (door.theme === 'millhouse') {
      registerActivityVisual('mill_stone', -0.9, 1.06, -6.3, (g) => {
        const sack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 12, 10)), creamMat);
        sack.scale.set(0.95, 1.25, 0.95);
        sack.position.y = 0.32;
        const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.035, 8, 12)), goldGlossMat);
        tie.rotation.x = Math.PI / 2;
        tie.position.y = 0.56;
        g.add(sack, tie);
      }, true, false);
      registerActivityVisual('mill_tea', -5.0, 0.88, 2.2, (g) => {
        const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.15, 0.28, 12)), berryJamMat);
        jar.position.y = 0.14;
        const lid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 12)), goldGlossMat);
        lid.position.y = 0.3;
        g.add(jar, lid);
      }, true, false);
    } else if (door.theme === 'observatory') {
      registerActivityVisual('obs_telescope', 0, 2.55, -6.3, (g) => {
        const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.82, 0.035, 8, 24)), starlightMat);
        ring.rotation.x = 0.45;
        g.add(ring);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const st = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11, 0)), goldGlossMat);
          st.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.35, Math.sin(a) * 0.82);
          g.add(st);
        }
      }, true, true);
    } else if (door.theme === 'cabin') {
      registerActivityVisual('cabin_cocoa', 4.6, 0.88, 2.2, (g) => {
        [-0.2, 0.2].forEach((mx) => {
          const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.1, 0.2, 10)), creamMat);
          mug.position.set(mx, 0.1, 0);
          const marsh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 6)), flowerPinkMat);
          marsh.position.set(mx, 0.22, 0);
          g.add(mug, marsh);
        });
      }, true, false);
    } else if (door.theme === 'chalet') {
      registerActivityVisual('chalet_cider', -4.8, 0.88, 2.2, (g) => {
        const pitcher = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.19, 0.36, 12)), copperMat);
        pitcher.position.set(-0.18, 0.18, 0);
        const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.09, 0.18, 10)), goldGlossMat);
        mug.position.set(0.22, 0.1, 0);
        g.add(pitcher, mug);
      }, true, false);
    } else if (door.theme === 'explorer') {
      registerActivityVisual('explorer_chest', -5.8, 1.25, -5.8, (g) => {
        const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), magicEmeraldMat);
        const coin1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12)), goldGlossMat);
        coin1.position.set(-0.28, -0.12, 0.15);
        const coin2 = coin1.clone();
        coin2.position.set(0.28, -0.1, -0.1);
        g.add(gem, coin1, coin2);
      }, true, true);
    }

    // Subtle soft sparkle rings under each repeatable indoor interactive activity
    const activityRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x8ef2d4,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    const houseActivities = INTERIOR_ACTIVITIES.filter((a) => a.interiorId === door.id);
    houseActivities.forEach((act, aIdx) => {
      const aRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.68, 0.88, 22)),
        activityRingMat,
      );
      aRing.rotation.x = -Math.PI / 2;
      aRing.position.set(act.localX, 0.055, act.localZ);
      room.add(aRing);
      activityRings.push({ interiorId: door.id, ring: aRing, phase: aIdx * 1.1 });
    });

    collidersByHouse.set(door.id, roomColliders);
    group.add(room);
  }

  return {
    group,
    setActiveInterior: (interiorId: string | null) => {
      if (interiorId === activeInteriorId) return;
      if (interiorId) ensureRoom(interiorId);
      activeInteriorId = interiorId;
      for (const [id, roomGroup] of roomGroups.entries()) {
        roomGroup.visible = id === interiorId;
      }
      const spot = interiorId ? roomLightSpots.get(interiorId) : undefined;
      if (spot) {
        sharedRoomLight.position.set(spot.x, spot.y, spot.z);
        sharedRoomLight.color.setHex(spot.color);
        sharedRoomLight.intensity = spot.intensity ?? DEFAULT_LIGHT_INTENSITY;
        sharedRoomLight.distance = spot.distance ?? DEFAULT_LIGHT_DISTANCE;
        sharedRoomLight.decay = spot.decay ?? DEFAULT_LIGHT_DECAY;
      } else {
        sharedRoomLight.position.set(0, LIGHT_PARK_Y, 0);
        sharedRoomLight.intensity = DEFAULT_LIGHT_INTENSITY;
        sharedRoomLight.distance = DEFAULT_LIGHT_DISTANCE;
        sharedRoomLight.decay = DEFAULT_LIGHT_DECAY;
      }
    },
    setRoomLightOverride: (cfg) => {
      sharedRoomLight.position.set(cfg.x, cfg.y, cfg.z);
      sharedRoomLight.color.setHex(cfg.color);
      sharedRoomLight.intensity = cfg.intensity ?? DEFAULT_LIGHT_INTENSITY;
      sharedRoomLight.distance = cfg.distance ?? DEFAULT_LIGHT_DISTANCE;
      sharedRoomLight.decay = cfg.decay ?? DEFAULT_LIGHT_DECAY;
    },
    getColliders: (interiorId: string) => {
      ensureRoom(interiorId);
      return collidersByHouse.get(interiorId) ?? [];
    },
    getRoomHalfSize: () => roomHalf - 0.65,
    triggerSpinBoost: (interiorId: string) => {
      spinBoostByHouse.set(interiorId, 3.0);
    },
    triggerActivityVisual: (activityId: string) => {
      const entry = activityResultVisuals.get(activityId);
      if (entry) {
        entry.group.visible = true;
        entry.group.scale.setScalar(0.15);
        entry.timer = 6.5;
      }
    },
    update: (time: number, completedQuests: string[]) => {
      const dt = lastUpdateTime > 0 ? Math.min(0.05, Math.max(0.001, time - lastUpdateTime)) : 0.016;
      lastUpdateTime = time;
      if (!activeInteriorId) return;
      const activeBoost = spinBoostByHouse.get(activeInteriorId);
      if (activeBoost && activeBoost > 0) {
        spinBoostByHouse.set(activeInteriorId, Math.max(0, activeBoost - dt));
      }
      for (const fl of flickeringFlames) {
        if (fl.interiorId !== activeInteriorId) continue;
        const s = 0.92 + Math.sin(time * 9.5 + fl.phase) * 0.14;
        fl.mesh.scale.set(1 + Math.cos(time * 7.2) * 0.08, s, 1 + Math.sin(time * 8.1) * 0.08);
        fl.mesh.rotation.y = time * 1.6;
      }
      for (const entry of activityResultVisuals.values()) {
        if (entry.interiorId !== activeInteriorId || !entry.group.visible) continue;
        if (entry.group.scale.x < 1) {
          const ns = Math.min(1, entry.group.scale.x + dt * 3.8);
          entry.group.scale.setScalar(ns);
        }
        if (entry.floatAnim) {
          entry.group.rotation.y = time * 1.4;
          entry.group.position.y = entry.baseY + Math.sin(time * 2.8) * 0.12;
        }
        if (!entry.persistent && entry.timer > 0) {
          entry.timer -= dt;
          if (entry.timer <= 0) {
            entry.group.visible = false;
          }
        }
      }
      for (const sp of spinningProps) {
        if (sp.interiorId !== activeInteriorId) continue;
        const boost = 1 + (spinBoostByHouse.get(sp.interiorId) ?? 0) * 2.6;
        if (sp.speedY) {
          sp.angleY += dt * sp.speedY * boost;
          sp.mesh.rotation.y = sp.angleY;
        }
        if (sp.speedZ) {
          sp.angleZ += dt * sp.speedZ * boost;
          sp.mesh.rotation.z = sp.angleZ;
        }
      }
      for (const ar of activityRings) {
        if (ar.interiorId !== activeInteriorId) continue;
        const pulse = 0.96 + Math.sin(time * 3.1 + ar.phase) * 0.08;
        ar.ring.scale.set(pulse, pulse, 1);
      }
      for (const sr of stationRings) {
        if (sr.interiorId !== activeInteriorId) continue;
        const done = completedQuests.includes(sr.questId);
        sr.ring.visible = !done;
        if (!done) {
          const pulse = 1 + Math.sin(time * 4) * 0.07;
          sr.ring.scale.set(pulse, pulse, 1);
          sr.ring.position.y = sr.baseY + Math.sin(time * 3) * 0.015;
        }
      }
      for (const qv of questVisuals) {
        if (qv.interiorId !== activeInteriorId) continue;
        const done = completedQuests.includes(qv.questId);
        qv.visual.visible = done;
        if (done && qv.animated) {
          qv.visual.rotation.y = time * 1.1;
          qv.visual.position.y = Math.sin(time * 2.4) * 0.06;
        }
      }
    },
    dispose: () => {
      lateDispose.forEach((d) => d());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
