import * as THREE from 'three';
import { QuestCost, RegionId, ThemedCarId } from './types';
import { getTerrainHeight } from './worldData';

// Well-spaced Downtown Cloverfield location for Wrench & Whiskers Mechanic Shop
// >= 14.5m clear of every cottage, stall, playground, bakery patio, arcade booth, and river!
export const MECHANIC_SHOP_POS = { x: -6.5, z: -29.5 };
export const MECHANIC_SHOP_ROT = Math.PI * 0.36;
export const MECHANIC_DRIVEWAY_POS = { x: -0.2, z: -27.0, yaw: 0.42 };

export const MAX_CAR_UPGRADE_LEVEL = 5;

export interface CarUpgradeSpec {
  level: number;
  title: string;
  visualAddon: string;
  cost: QuestCost;
  speedMult: number;
  boostMult: number;
  turnMult: number;
}

export const CAR_UPGRADE_TIERS: ReadonlyArray<CarUpgradeSpec> = [
  {
    level: 1,
    title: 'Stock Cruiser',
    visualAddon: 'Classic handcrafted woodland ride',
    cost: {},
    speedMult: 1.0,
    boostMult: 1.0,
    turnMult: 1.0,
  },
  {
    level: 2,
    title: 'Sport Stripes & Chrome',
    visualAddon: 'Adds racing stripes & gleaming chrome bumper',
    cost: { carrots: 35, clovers: 2 },
    speedMult: 1.15,
    boostMult: 1.15,
    turnMult: 1.12,
  },
  {
    level: 3,
    title: 'Twin Turbo Pipes',
    visualAddon: 'Adds twin turbo exhaust pipes with boost flames',
    cost: { carrots: 65, berries: 4, mushrooms: 2 },
    speedMult: 1.3,
    boostMult: 1.3,
    turnMult: 1.24,
  },
  {
    level: 4,
    title: 'Pro Aero Wing & Gold Rims',
    visualAddon: 'Adds sporty rear spoiler wing & golden spinner rims',
    cost: { carrots: 100, clovers: 4, goldenCarrots: 1 },
    speedMult: 1.45,
    boostMult: 1.45,
    turnMult: 1.36,
  },
  {
    level: 5,
    title: 'Bunny Legend Custom',
    visualAddon: 'Adds floppy bunny-ear roof antennae & glowing underglow!',
    cost: { carrots: 150, goldenCarrots: 2, apples: 4 },
    speedMult: 1.62,
    boostMult: 1.65,
    turnMult: 1.48,
  },
];

export interface ThemedCarDef {
  id: ThemedCarId;
  name: string;
  tagline: string;
  region: RegionId;
  regionLabel: string;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  baseMaxSpeed: number;
  baseBoostSpeed: number;
  baseTurnRate: number;
  seatYOffset: number;
  seatZOffset: number;
  accentHex: string;
  trimHex: string;
  hornPitch: number;
}

export const THEMED_CAR_DEFS: ReadonlyArray<ThemedCarDef> = [
  {
    id: 'carrot_roadster',
    name: 'Turbo Carrot Roadster',
    tagline: 'Crisp pointed carrot nose, leafy tail spoiler & zippy downtown cornering!',
    region: 'village',
    regionLabel: 'Downtown Garage Driveway',
    spawnX: MECHANIC_DRIVEWAY_POS.x,
    spawnZ: MECHANIC_DRIVEWAY_POS.z,
    spawnYaw: MECHANIC_DRIVEWAY_POS.yaw,
    baseMaxSpeed: 19.2,
    baseBoostSpeed: 26.8,
    baseTurnRate: 3.4,
    seatYOffset: 0.92,
    seatZOffset: -0.22,
    accentHex: '#f97316',
    trimHex: '#4ade80',
    hornPitch: 1.15,
  },
  {
    id: 'acorn_buggy',
    name: 'Acorn Adventure Buggy',
    tagline: 'Sturdy oak-cap dune buggy built for forest trails and mossy bridges!',
    region: 'woods',
    regionLabel: 'Whispering Woods Trail',
    spawnX: -62.0,
    spawnZ: -16.5,
    spawnYaw: -1.15,
    baseMaxSpeed: 18.2,
    baseBoostSpeed: 25.4,
    baseTurnRate: 3.6,
    seatYOffset: 0.98,
    seatZOffset: -0.15,
    accentHex: '#b45309',
    trimHex: '#78350f',
    hornPitch: 0.88,
  },
  {
    id: 'strawberry_coupe',
    name: 'Berry Sweet Coupe',
    tagline: 'Glossy red strawberry cruiser speckled with golden seeds & petal trim!',
    region: 'orchard',
    regionLabel: 'Blossom Orchard Road',
    spawnX: 48.0,
    spawnZ: -48.0,
    spawnYaw: 1.85,
    baseMaxSpeed: 19.6,
    baseBoostSpeed: 27.2,
    baseTurnRate: 3.55,
    seatYOffset: 0.9,
    seatZOffset: -0.18,
    accentHex: '#e11d48',
    trimHex: '#fde047',
    hornPitch: 1.28,
  },
  {
    id: 'toadstool_van',
    name: 'Polka-Dot Toadstool Van',
    tagline: 'Goofy spotted mushroom camper van with springy bounce & big smiles!',
    region: 'ridge',
    regionLabel: 'Starlight Ridge Lane',
    spawnX: -38.0,
    spawnZ: 48.0,
    spawnYaw: 2.45,
    baseMaxSpeed: 17.8,
    baseBoostSpeed: 24.8,
    baseTurnRate: 3.25,
    seatYOffset: 0.96,
    seatZOffset: -0.1,
    accentHex: '#ef4444',
    trimHex: '#fef3c7',
    hornPitch: 0.78,
  },
  {
    id: 'clover_kart',
    name: 'Lucky Clover Kart',
    tagline: 'Nimble emerald open-wheel kart with a giant 4-leaf clover wing!',
    region: 'meadows',
    regionLabel: 'Buttercup Meadows Road',
    spawnX: 58.0,
    spawnZ: 4.0,
    spawnYaw: -0.45,
    baseMaxSpeed: 20.2,
    baseBoostSpeed: 28.0,
    baseTurnRate: 3.85,
    seatYOffset: 0.86,
    seatZOffset: -0.2,
    accentHex: '#16a34a',
    trimHex: '#bbf7d0',
    hornPitch: 1.35,
  },
  {
    id: 'pumpkin_cruiser',
    name: 'Golden Pumpkin Cruiser',
    tagline: 'Plump royal pumpkin convertible with curly vines & brass carriage lamps!',
    region: 'mountain',
    regionLabel: 'Pinecrest Mountain Road',
    spawnX: -116.0,
    spawnZ: -92.0,
    spawnYaw: 0.95,
    baseMaxSpeed: 18.6,
    baseBoostSpeed: 26.0,
    baseTurnRate: 3.3,
    seatYOffset: 0.96,
    seatZOffset: -0.14,
    accentHex: '#ea580c',
    trimHex: '#facc15',
    hornPitch: 0.95,
  },
];

export const THEMED_CAR_MAP: Record<ThemedCarId, ThemedCarDef> = THEMED_CAR_DEFS.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<ThemedCarId, ThemedCarDef>,
);

export function getCarStatsForLevel(carId: ThemedCarId, level: number) {
  const def = THEMED_CAR_MAP[carId];
  const clamped = Math.max(1, Math.min(MAX_CAR_UPGRADE_LEVEL, Math.round(level)));
  const tier = CAR_UPGRADE_TIERS[clamped - 1];
  return {
    level: clamped,
    tier,
    maxSpeed: Number((def.baseMaxSpeed * tier.speedMult).toFixed(1)),
    boostSpeed: Number((def.baseBoostSpeed * tier.boostMult).toFixed(1)),
    turnRate: Number((def.baseTurnRate * tier.turnMult).toFixed(2)),
  };
}

export interface CarLiveState {
  id: ThemedCarId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steer: number;
  boostCharge: number;
  isBoosting: boolean;
  honkTimer: number;
  wheelSpin: number;
  hopOffset: number;
  hopVel: number;
}

export interface ThemedCarsAndGarageSystem {
  group: THREE.Group;
  garagePos: { x: number; z: number };
  cars: Map<ThemedCarId, CarLiveState>;
  syncUpgradeLevels: (levels: Record<ThemedCarId, number>) => void;
  setCarTransform: (
    carId: ThemedCarId,
    x: number,
    y: number,
    z: number,
    yaw: number,
    speed: number,
    steer: number,
    isDriving: boolean,
    isBoosting: boolean,
    honkTimer: number,
    hopOffset: number,
    dt: number,
  ) => void;
  summonCarToGarage: (carId: ThemedCarId) => CarLiveState;
  getNearestCar: (x: number, z: number, maxDist?: number) => { car: CarLiveState; def: ThemedCarDef; dist: number } | null;
  updateAmbient: (time: number, dt: number) => void;
  dispose: () => void;
}

function makeGarageSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 176;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('WRENCH & WHISKERS', 256, 66);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText('BUNNY GARAGE · CAR UPGRADES', 256, 124);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createThemedCarsAndGarageSystem(
  initialUpgrades: Record<ThemedCarId, number>,
): ThemedCarsAndGarageSystem {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Shared materials
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.85 }));
  const rimSilverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.72, roughness: 0.25 }));
  const rimGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.88, roughness: 0.16 }));
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffde0,
      emissive: 0xffe484,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  );
  const tailLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d4f,
      emissive: 0xef4444,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
  );
  const seatLeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.72 }));
  const darkTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c343d, roughness: 0.6 }));
  const leafGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38b84f, roughness: 0.52 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e7e34, roughness: 0.62 }));
  const boostFlameMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffc83b, transparent: true, opacity: 0.9 }),
  );
  const underglowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // ---------------------------------------------------------------------------
  // 1. Downtown Mechanic Shop ("Wrench & Whiskers Garage") 3D Building
  // ---------------------------------------------------------------------------
  let rooftopWrenchGroup: THREE.Group | null = null;
  {
    const gy = getTerrainHeight(MECHANIC_SHOP_POS.x, MECHANIC_SHOP_POS.z);
    const garage = new THREE.Group();
    garage.position.set(MECHANIC_SHOP_POS.x, gy, MECHANIC_SHOP_POS.z);
    garage.rotation.y = MECHANIC_SHOP_ROT;

    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbf3df, roughness: 0.82 }));
    const woodTimberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.8 }));
    const roofBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26547c, roughness: 0.65 }));
    const redStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd94343, roughness: 0.55 }));
    const creamStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.62 }));
    const slabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.88 }));
    const darkBayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.92 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.82, roughness: 0.22 }));

    // Wide stone foundation slab + front driveway pad
    const foundation = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.28, 6.2)), slabMat);
    foundation.position.set(0, 0.14, 0);
    foundation.receiveShadow = true;
    garage.add(foundation);

    const driveway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 0.14, 4.4)), slabMat);
    driveway.position.set(0, 0.07, 4.7);
    driveway.receiveShadow = true;
    garage.add(driveway);

    // Main garage walls
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 3.6, 5.2)), wallMat);
    body.position.set(0, 2.08, -0.2);
    body.castShadow = true;
    body.receiveShadow = true;
    garage.add(body);

    // Corner timber beams
    [
      [-3.22, -2.82],
      [3.22, -2.82],
      [-3.22, 2.42],
      [3.22, 2.42],
    ].forEach(([bx, bz]) => {
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.75, 0.28)), woodTimberMat);
      beam.position.set(bx, 2.1, bz);
      beam.castShadow = true;
      garage.add(beam);
    });

    // Open garage bay recess + arched header
    const bayBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 2.55, 0.22)), darkBayMat);
    bayBack.position.set(0, 1.56, 2.36);
    garage.add(bayBack);

    const bayFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.28, 0.34)), woodTimberMat);
    bayFrameTop.position.set(0, 2.9, 2.42);
    garage.add(bayFrameTop);

    // Striped red & cream mechanic awning projecting over the garage bay
    for (let s = -4; s <= 4; s++) {
      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.12, 1.55)),
        Math.abs(s) % 2 === 0 ? redStripeMat : creamStripeMat,
      );
      strip.position.set(s * 0.68, 3.22, 3.12);
      strip.rotation.x = 0.28;
      strip.castShadow = true;
      garage.add(strip);
    }

    // Pitched slate-blue workshop roof
    const roofGeo = trackGeo(new THREE.ConeGeometry(5.15, 2.25, 4));
    const roof = new THREE.Mesh(roofGeo, roofBlueMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1, 0.9);
    roof.position.set(0, 4.95, -0.2);
    roof.castShadow = true;
    garage.add(roof);

    // Painted wooden signboard above awning
    const signTex = makeGarageSignTexture();
    texs.push(signTex);
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.6, 1.35, 0.18)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })),
    );
    signBoard.position.set(0, 4.35, 2.58);
    signBoard.castShadow = true;
    garage.add(signBoard);

    // Giant spinning golden mechanic wrench sign on the rooftop peak!
    rooftopWrenchGroup = new THREE.Group();
    rooftopWrenchGroup.position.set(0, 6.45, -0.2);
    const wrenchPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 1.15, 8)), chromeMat);
    wrenchPole.position.y = -0.35;
    const wrenchBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.34, 0.22)), goldMat);
    wrenchBar.position.y = 0.35;
    [-1.08, 1.08].forEach((wx) => {
      const jaw = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.4, 0.14, 8, 16, Math.PI * 1.48)),
        goldMat,
      );
      jaw.position.set(wx, 0.35, 0);
      jaw.rotation.z = wx > 0 ? -Math.PI * 0.74 : Math.PI * 0.26;
      rooftopWrenchGroup!.add(jaw);
    });
    rooftopWrenchGroup.add(wrenchPole, wrenchBar);
    garage.add(rooftopWrenchGroup);

    // Stacked spare rubber tires & red rolling mechanic toolbox beside doorway
    const spareTireGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.18, 8, 14));
    for (let t = 0; t < 3; t++) {
      const tire = new THREE.Mesh(spareTireGeo, tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(-2.55, 0.42 + t * 0.34, 2.9);
      tire.castShadow = true;
      garage.add(tire);
    }
    const toolbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 1.05, 0.65)), redStripeMat);
    toolbox.position.set(2.55, 0.82, 2.88);
    toolbox.castShadow = true;
    const tbTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.12, 0.72)), chromeMat);
    tbTop.position.set(2.55, 1.38, 2.88);
    garage.add(toolbox, tbTop);

    // Two warm brass garage wall lanterns
    [-2.2, 2.2].forEach((lx) => {
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), headlightMat);
      bulb.position.set(lx, 2.65, 2.55);
      garage.add(bulb);
    });

    group.add(garage);
  }

  // ---------------------------------------------------------------------------
  // 2. Build All 6 Cute & Funny Upgradeable Themed Cars
  // ---------------------------------------------------------------------------
  interface CarVisualRig {
    id: ThemedCarId;
    root: THREE.Group;
    bodyTilt: THREE.Group;
    frontWheelPivots: THREE.Group[];
    wheelMeshes: THREE.Group[];
    rimMeshes: THREE.Mesh[];
    upgradeLv2: THREE.Group;
    upgradeLv3: THREE.Group;
    upgradeLv4: THREE.Group;
    upgradeLv5: THREE.Group;
    boostFlames: THREE.Mesh[];
    bunnyEars?: THREE.Group;
  }

  const carRigs = new Map<ThemedCarId, CarVisualRig>();
  const cars = new Map<ThemedCarId, CarLiveState>();

  const wheelTireGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14));
  wheelTireGeo.rotateZ(Math.PI / 2);
  const wheelRimGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.33, 12));
  wheelRimGeo.rotateZ(Math.PI / 2);

  for (const def of THEMED_CAR_DEFS) {
    const startY = getTerrainHeight(def.spawnX, def.spawnZ);
    const root = new THREE.Group();
    root.position.set(def.spawnX, startY, def.spawnZ);
    root.rotation.y = def.spawnYaw;

    const bodyTilt = new THREE.Group();
    root.add(bodyTilt);

    const primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: def.accentHex,
        roughness: 0.42,
        metalness: 0.08,
      }),
    );
    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: def.trimHex,
        roughness: 0.5,
      }),
    );

    // 4 wheels (front 2 pivot on steering, all 4 spin on movement!)
    const frontWheelPivots: THREE.Group[] = [];
    const wheelMeshes: THREE.Group[] = [];
    const rimMeshes: THREE.Mesh[] = [];
    const wheelCoords: Array<[number, number, boolean]> = [
      [-1.04, 1.02, true],
      [1.04, 1.02, true],
      [-1.06, -1.02, false],
      [1.06, -1.02, false],
    ];
    for (const [wx, wz, isFront] of wheelCoords) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, 0.42, wz);
      const wheelSpinGroup = new THREE.Group();
      const tire = new THREE.Mesh(wheelTireGeo, tireMat);
      tire.castShadow = true;
      const rim = new THREE.Mesh(wheelRimGeo, rimSilverMat);
      // Little spoke bar so spinning wheels are visibly readable!
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.34, 0.08)), darkTrimMat);
      wheelSpinGroup.add(tire, rim, spoke);
      pivot.add(wheelSpinGroup);
      root.add(pivot);
      if (isFront) frontWheelPivots.push(pivot);
      wheelMeshes.push(wheelSpinGroup);
      rimMeshes.push(rim);
    }

    // Chassis base floorboard + steering wheel + cozy leather seat (shared across all 6 cars!)
    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.28, 2.85)), darkTrimMat);
    chassis.position.set(0, 0.48, 0);
    chassis.castShadow = true;
    bodyTilt.add(chassis);

    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.24, 0.72)), seatLeatherMat);
    seat.position.set(0, 0.68, def.seatZOffset);
    const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.58, 0.16)), seatLeatherMat);
    seatBack.position.set(0, 0.96, def.seatZOffset - 0.32);
    const steerCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 0.55, 8)), chromeMat);
    steerCol.position.set(0, 0.96, 0.52);
    steerCol.rotation.x = 0.55;
    const steerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.042, 8, 16)), darkTrimMat);
    steerRing.position.set(0, 1.12, 0.36);
    steerRing.rotation.x = -0.62;
    bodyTilt.add(seat, seatBack, steerCol, steerRing);

    // Distinct funny themed body sculpture for each of the 6 cars!
    if (def.id === 'carrot_roadster') {
      // Tapered giant carrot nose hood + dark-orange root creases + leafy tail fronds!
      const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.86, 2.35, 14)), primaryMat);
      nose.rotation.x = Math.PI / 2;
      nose.scale.set(1.06, 1, 0.74);
      nose.position.set(0, 0.86, 1.18);
      nose.castShadow = true;
      const rearBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.82, 1.45, 14)), primaryMat);
      rearBody.rotation.x = Math.PI / 2;
      rearBody.scale.set(1.06, 1, 0.74);
      rearBody.position.set(0, 0.86, -0.55);
      rearBody.castShadow = true;
      // Cute leafy carrot-top plume at rear
      for (let f = -1; f <= 1; f++) {
        const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.95, 7)), leafGreenMat);
        frond.position.set(f * 0.28, 1.18, -1.55);
        frond.rotation.set(-0.95, f * 0.32, 0);
        bodyTilt.add(frond);
      }
      bodyTilt.add(nose, rearBody);
    } else if (def.id === 'acorn_buggy') {
      // Plump varnished chestnut acorn body + cross-hatched dark oak-cap canopy with cute curly stem!
      const nutBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.08, 16, 12)), primaryMat);
      nutBody.scale.set(0.95, 0.65, 1.48);
      nutBody.position.set(0, 0.82, 0.05);
      nutBody.castShadow = true;
      const capCanopy = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.14, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)),
        trimMat,
      );
      capCanopy.scale.set(0.96, 0.62, 1.05);
      capCanopy.position.set(0, 1.52, -0.25);
      capCanopy.castShadow = true;
      const capRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.05, 0.12, 8, 18)), trimMat);
      capRim.rotation.x = Math.PI / 2;
      capRim.position.set(0, 1.56, -0.25);
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 0.52, 8)), trimMat);
      stem.position.set(0, 2.26, -0.35);
      stem.rotation.x = -0.35;
      // Sturdy canopy pillars
      [
        [-0.78, 0.45],
        [0.78, 0.45],
        [-0.78, -0.95],
        [0.78, -0.95],
      ].forEach(([px, pz]) => {
        const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.85, 6)), trimMat);
        pillar.position.set(px, 1.25, pz);
        bodyTilt.add(pillar);
      });
      bodyTilt.add(nutBody, capCanopy, capRim, stem);
    } else if (def.id === 'strawberry_coupe') {
      // Plump glossy red strawberry chassis + golden seed dots + star-leaf collar!
      const berry = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.1, 16, 12)), primaryMat);
      berry.scale.set(0.96, 0.62, 1.5);
      berry.position.set(0, 0.82, 0.05);
      berry.castShadow = true;
      const seedGeo = trackGeo(new THREE.SphereGeometry(0.065, 6, 6));
      for (let s = 0; s < 14; s++) {
        const ang = (s / 14) * Math.PI * 2;
        const seed = new THREE.Mesh(seedGeo, trimMat);
        seed.position.set(
          Math.cos(ang) * 1.0,
          0.84 + (s % 2 === 0 ? 0.12 : -0.06),
          Math.sin(ang) * 1.42,
        );
        bodyTilt.add(seed);
      }
      // Green strawberry calyx leaf petals wrapping the rear deck
      for (let p = 0; p < 5; p++) {
        const pa = -0.9 + (p / 4) * 1.8;
        const leaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.85, 6)), leafGreenMat);
        leaf.rotation.x = -Math.PI * 0.42;
        leaf.rotation.z = pa * 0.6;
        leaf.position.set(Math.sin(pa) * 0.62, 1.15, -1.25);
        bodyTilt.add(leaf);
      }
      bodyTilt.add(berry);
    } else if (def.id === 'toadstool_van') {
      // Cute cream camper van body topped with oversized red-and-cream spotted toadstool cap roof!
      const vanBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.96, 2.9)), trimMat);
      vanBox.position.set(0, 0.92, -0.05);
      vanBox.castShadow = true;
      const roofCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.48, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)),
        primaryMat,
      );
      roofCap.scale.set(0.95, 0.68, 1.25);
      roofCap.position.set(0, 1.56, -0.08);
      roofCap.castShadow = true;
      const spotGeo = trackGeo(new THREE.SphereGeometry(0.2, 8, 6));
      for (let s = 0; s < 6; s++) {
        const sa = (s / 6) * Math.PI * 2;
        const spot = new THREE.Mesh(spotGeo, trimMat);
        spot.scale.set(1, 0.4, 1);
        spot.position.set(Math.cos(sa) * 0.85, 2.22, -0.08 + Math.sin(sa) * 1.12);
        bodyTilt.add(spot);
      }
      // Open-air window pillars
      [
        [-0.86, 0.9],
        [0.86, 0.9],
        [-0.86, -1.1],
        [0.86, -1.1],
      ].forEach(([px, pz]) => {
        const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 6)), trimMat);
        p.position.set(px, 1.48, pz);
        bodyTilt.add(p);
      });
      bodyTilt.add(vanBox, roofCap);
    } else if (def.id === 'clover_kart') {
      // Sleek emerald open-wheel kart + giant 4-leaf clover tail wing!
      const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.48, 2.75)), primaryMat);
      nose.position.set(0, 0.72, 0.12);
      nose.castShadow = true;
      const sidePodL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.36, 1.45)), trimMat);
      sidePodL.position.set(-0.78, 0.66, -0.05);
      const sidePodR = sidePodL.clone();
      sidePodR.position.x = 0.78;
      // Giant 4-leaf clover mounted upright behind the driver!
      const cloverGroup = new THREE.Group();
      cloverGroup.position.set(0, 1.42, -1.25);
      const leafGeo = trackGeo(new THREE.SphereGeometry(0.32, 10, 8));
      [
        [-0.24, 0.24],
        [0.24, 0.24],
        [-0.24, -0.24],
        [0.24, -0.24],
      ].forEach(([cx, cy]) => {
        const lf = new THREE.Mesh(leafGeo, primaryMat);
        lf.scale.set(1, 1, 0.35);
        lf.position.set(cx, cy, 0);
        cloverGroup.add(lf);
      });
      bodyTilt.add(nose, sidePodL, sidePodR, cloverGroup);
    } else {
      // Golden Pumpkin Cruiser: ribbed harvest pumpkin body + curly green vine hood trim!
      for (let r = 0; r < 6; r++) {
        const ra = (r / 6) * Math.PI;
        const rib = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.96, 12, 10)), primaryMat);
        rib.scale.set(0.62, 0.68, 1.45);
        rib.position.set(Math.cos(ra) * 0.46, 0.88, 0.02);
        rib.castShadow = true;
        bodyTilt.add(rib);
      }
      const vineArch = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.92, 0.085, 6, 18, Math.PI)),
        leafDarkMat,
      );
      vineArch.position.set(0, 1.18, -0.95);
      bodyTilt.add(vineArch);
    }

    // Adorable round headlights + taillights + cheeky front bumper smile
    [-0.58, 0.58].forEach((hx) => {
      const hl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), headlightMat);
      hl.position.set(hx, 0.88, 1.48);
      const tl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 8, 6)), tailLightMat);
      tl.position.set(hx, 0.86, -1.45);
      bodyTilt.add(hl, tl);
    });

    // --- VISIBLE 3D UPGRADE PARTS (toggled live by upgrade level 2..5!) ---
    // Lv. 2: Twin Racing Stripes + Shiny Chrome Front Bumper
    const upgradeLv2 = new THREE.Group();
    [-0.18, 0.18].forEach((sx) => {
      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.04, 1.15)), chromeMat);
      stripe.position.set(sx, 1.24, 0.92);
      upgradeLv2.add(stripe);
    });
    const chromeBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.18, 0.22)), chromeMat);
    chromeBumper.position.set(0, 0.56, 1.66);
    upgradeLv2.add(chromeBumper);
    bodyTilt.add(upgradeLv2);

    // Lv. 3: Twin Chrome Turbo Exhaust Pipes + Animated Boost Flames!
    const upgradeLv3 = new THREE.Group();
    const boostFlames: THREE.Mesh[] = [];
    [-0.52, 0.52].forEach((ex) => {
      const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.85, 8)), chromeMat);
      pipe.rotation.x = Math.PI / 2 - 0.18;
      pipe.position.set(ex, 0.68, -1.62);
      const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.9, 8)), boostFlameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ex, 0.64, -2.25);
      flame.visible = false;
      boostFlames.push(flame);
      upgradeLv3.add(pipe, flame);
    });
    bodyTilt.add(upgradeLv3);

    // Lv. 4: Sport Rear Aero Spoiler Wing (plus golden rims applied in syncUpgradeLevels!)
    const upgradeLv4 = new THREE.Group();
    const wingBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.1, 0.44)), trimMat);
    wingBlade.position.set(0, 1.62, -1.38);
    wingBlade.rotation.x = 0.14;
    [-0.72, 0.72].forEach((px) => {
      const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.62, 0.24)), chromeMat);
      strut.position.set(px, 1.32, -1.38);
      upgradeLv4.add(strut);
    });
    upgradeLv4.add(wingBlade);
    bodyTilt.add(upgradeLv4);

    // Lv. 5: Giant Cute Bunny-Ear Hood Antennae + Glowing Sky Underglow Halo!
    const upgradeLv5 = new THREE.Group();
    const bunnyEars = new THREE.Group();
    bunnyEars.position.set(0, 1.28, 1.05);
    [-0.22, 0.22].forEach((bx) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 0.56, 4, 8)), rimGoldMat);
      ear.position.set(bx, 0.34, 0);
      ear.rotation.set(-0.22, 0, bx > 0 ? -0.24 : 0.24);
      bunnyEars.add(ear);
    });
    const underglow = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.18, 1.65, 24)), underglowMat);
    underglow.rotation.x = -Math.PI / 2;
    underglow.position.y = 0.08;
    upgradeLv5.add(bunnyEars, underglow);
    bodyTilt.add(upgradeLv5);

    group.add(root);

    carRigs.set(def.id, {
      id: def.id,
      root,
      bodyTilt,
      frontWheelPivots,
      wheelMeshes,
      rimMeshes,
      upgradeLv2,
      upgradeLv3,
      upgradeLv4,
      upgradeLv5,
      boostFlames,
      bunnyEars,
    });

    cars.set(def.id, {
      id: def.id,
      x: def.spawnX,
      y: startY,
      z: def.spawnZ,
      yaw: def.spawnYaw,
      speed: 0,
      steer: 0,
      boostCharge: 1,
      isBoosting: false,
      honkTimer: 0,
      wheelSpin: 0,
      hopOffset: 0,
      hopVel: 0,
    });
  }

  const syncUpgradeLevels = (levels: Record<ThemedCarId, number>) => {
    for (const [id, rig] of carRigs.entries()) {
      const lvl = Math.max(1, Math.min(MAX_CAR_UPGRADE_LEVEL, Math.round(levels[id] ?? 1)));
      rig.upgradeLv2.visible = lvl >= 2;
      rig.upgradeLv3.visible = lvl >= 3;
      rig.upgradeLv4.visible = lvl >= 4;
      rig.upgradeLv5.visible = lvl >= 5;
      const rimMat = lvl >= 4 ? rimGoldMat : rimSilverMat;
      for (const rim of rig.rimMeshes) {
        rim.material = rimMat;
      }
    }
  };
  syncUpgradeLevels(initialUpgrades);

  const setCarTransform: ThemedCarsAndGarageSystem['setCarTransform'] = (
    carId,
    x,
    y,
    z,
    yaw,
    speed,
    steer,
    isDriving,
    isBoosting,
    honkTimer,
    hopOffset,
    dt,
  ) => {
    const rig = carRigs.get(carId);
    const st = cars.get(carId);
    if (!rig || !st) return;

    st.x = x;
    st.y = y;
    st.z = z;
    st.yaw = yaw;
    st.speed = speed;
    st.steer = steer;
    st.isBoosting = isBoosting;
    st.honkTimer = honkTimer;
    st.hopOffset = hopOffset;
    st.wheelSpin = (st.wheelSpin + (speed / 0.42) * dt) % (Math.PI * 2);

    rig.root.position.set(x, y + hopOffset, z);
    rig.root.rotation.y = yaw;

    // Responsive front wheel steering & spinning tires
    for (const fp of rig.frontWheelPivots) {
      fp.rotation.y = steer * 0.65;
    }
    for (const wm of rig.wheelMeshes) {
      wm.rotation.x = st.wheelSpin;
    }

    // Playful suspension body lean into turns & honk bounce!
    const honkBounce = honkTimer > 0 ? Math.sin(honkTimer * 28) * 0.085 : 0;
    const targetRoll = THREE.MathUtils.clamp(-steer * Math.min(1, Math.abs(speed) / 14) * 0.14, -0.15, 0.15);
    const targetPitch = isBoosting ? -0.075 : THREE.MathUtils.clamp(-speed * 0.0025, -0.05, 0.05);
    rig.bodyTilt.rotation.z = THREE.MathUtils.damp(rig.bodyTilt.rotation.z, targetRoll, 12, dt);
    rig.bodyTilt.rotation.x = THREE.MathUtils.damp(rig.bodyTilt.rotation.x, targetPitch, 10, dt);
    rig.bodyTilt.position.y = Math.max(0, honkBounce) + (isDriving ? Math.abs(Math.sin(st.wheelSpin)) * 0.01 : 0);

    // Show turbo flames during boost (on Lv.3+ twin pipes!)
    for (const fl of rig.boostFlames) {
      fl.visible = isBoosting && rig.upgradeLv3.visible;
      if (fl.visible) {
        const s = 0.85 + Math.sin(st.wheelSpin * 4.5) * 0.25;
        fl.scale.set(1, s, 1);
      }
    }
    if (rig.bunnyEars && rig.upgradeLv5.visible) {
      rig.bunnyEars.rotation.x = -Math.min(0.45, Math.abs(speed) * 0.018);
    }
  };

  const summonCarToGarage = (carId: ThemedCarId): CarLiveState => {
    const st = cars.get(carId)!;
    const rig = carRigs.get(carId)!;
    const gy = getTerrainHeight(MECHANIC_DRIVEWAY_POS.x, MECHANIC_DRIVEWAY_POS.z);
    st.x = MECHANIC_DRIVEWAY_POS.x;
    st.y = gy;
    st.z = MECHANIC_DRIVEWAY_POS.z;
    st.yaw = MECHANIC_DRIVEWAY_POS.yaw;
    st.speed = 0;
    st.steer = 0;
    st.boostCharge = 1;
    st.isBoosting = false;
    st.honkTimer = 0.7;
    st.hopOffset = 0;
    rig.root.position.set(st.x, st.y, st.z);
    rig.root.rotation.y = st.yaw;
    return st;
  };

  const getNearestCar: ThemedCarsAndGarageSystem['getNearestCar'] = (x, z, maxDist = 4.6) => {
    let best: { car: CarLiveState; def: ThemedCarDef; dist: number } | null = null;
    for (const def of THEMED_CAR_DEFS) {
      const car = cars.get(def.id);
      if (!car) continue;
      const d = Math.hypot(car.x - x, car.z - z);
      if (d <= maxDist && (!best || d < best.dist)) {
        best = { car, def, dist: d };
      }
    }
    return best;
  };

  const updateAmbient = (time: number, dt: number) => {
    if (rooftopWrenchGroup) {
      rooftopWrenchGroup.rotation.y += dt * 1.15;
    }
    // Subtle idle bob on Lv.5 bunny ears
    for (const rig of carRigs.values()) {
      if (rig.bunnyEars && rig.upgradeLv5.visible) {
        rig.bunnyEars.rotation.z = Math.sin(time * 3.2) * 0.06;
      }
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    group,
    garagePos: { x: MECHANIC_SHOP_POS.x, z: MECHANIC_SHOP_POS.z },
    cars,
    syncUpgradeLevels,
    setCarTransform,
    summonCarToGarage,
    getNearestCar,
    updateAmbient,
    dispose,
  };
}
