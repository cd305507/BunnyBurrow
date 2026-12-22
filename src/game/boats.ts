import * as THREE from 'three';
import {
  BOAT_CATALOG,
  BOAT_PAINTS,
  BOAT_FLAGS,
  getRiverQuery,
  PINECREST_LAKE_CENTER,
  PINECREST_LAKE_RADIUS,
  POND_CHANNEL_END,
  POND_CHANNEL_HALF_WIDTH,
  POND_CHANNEL_START,
  RIVER_DOCKS,
  RIVER_ISLAND_POS,
  RIVER_ISLAND_RADIUS,
  RIVER_JUMP_RAMPS,
  RIVER_WATER_Y,
  SCATTERED_SHORE_BOATS,
  SUNBEAM_CREEK_END,
  SUNBEAM_CREEK_HALF_WIDTH,
  SUNBEAM_CREEK_START,
  SUNBEAM_LAKE_CENTER,
  SUNBEAM_LAKE_RADIUS,
} from './riverData';
import {
  ActiveBoatHudState,
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatingSaveState,
  BoatTypeId,
} from './types';
import { POND_CENTER, POND_ISLAND_RADIUS, POND_RADIUS } from './worldData';

export interface BoatInstance {
  id: string;
  dockId: string;
  type: BoatTypeId;
  root: THREE.Group;
  visualGroup: THREE.Group;
  hullMesh: THREE.Mesh;
  trimMesh: THREE.Mesh;
  flagGroup: THREE.Group;
  flagCloth: THREE.Mesh;
  garlandGroup: THREE.Group;
  lanternGroup: THREE.Group;
  umbrellaGroup: THREE.Group;
  pinwheelGroup: THREE.Group;
  pinwheelBlades: THREE.Group;
  bubblesGroup: THREE.Group;
  paddleLeft?: THREE.Group;
  paddleRight?: THREE.Group;
  propeller?: THREE.Group;
  boostFlame?: THREE.Mesh;
  passengerGroup?: THREE.Group;
  isAbandoned?: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  yaw: number;
  yawVel: number;
  roll: number;
  pitch: number;
  spinWobble: number;
  paddlePhase: number;
  bankBumpCooldown: number;
  isAirborne: boolean;
  jumpPeakHeight: number;
  jumpRampName: string | null;
  jumpWasWaterfall: boolean;
  lastJumpCooldown: number;
  boostCharge: number; // 0..1
  paint: BoatPaintId;
  flag: BoatFlagId;
  decor: BoatDecorId;
}

export interface BoatInput {
  forward: number; // -1..1
  turn: number; // -1..1 (+ left, - right)
  boost: boolean;
}

export interface BoatCallbacks {
  onSplash: (x: number, y: number, z: number, big?: boolean) => void;
  onBankBump: (inRapids: boolean) => void;
  onBigAir: (rampName: string, isWaterfall: boolean, xp: number) => void;
  onRapidsClearedClean: () => void;
}

export interface BoatsSystem {
  group: THREE.Group;
  getActiveBoat: () => BoatInstance | null;
  getNearestBoat: (x: number, z: number, maxDist?: number) => { boat: BoatInstance; dist: number } | null;
  canHopOutHere: (boat: BoatInstance) => { canExit: boolean; landX: number; landZ: number };
  enterBoat: (boat: BoatInstance, boatingState: BoatingSaveState, rescuedBabiesCount: number) => void;
  exitBoat: () => { x: number; z: number } | null;
  teleportActiveBoatTo: (x: number, z: number, yaw: number) => void;
  spawnFavoriteAtNearestDock: (
    playerX: number,
    playerZ: number,
    boatingState: BoatingSaveState,
    rescuedBabiesCount: number,
  ) => { dockName: string; boat: BoatInstance };
  applyCustomization: (boatingState: BoatingSaveState, rescuedBabiesCount: number) => void;
  getSeatWorldTransform: (outPos: THREE.Vector3) => { yaw: number; roll: number; speed: number } | null;
  getHudState: () => ActiveBoatHudState | null;
  update: (
    time: number,
    dt: number,
    input: BoatInput,
    playerPos: THREE.Vector3,
    boatingState: BoatingSaveState,
    rescuedBabiesCount: number,
    callbacks: BoatCallbacks,
  ) => void;
  dispose: () => void;
}

interface WakeParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export function createBoatsSystem(initialBoating: BoatingSaveState): BoatsSystem {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Shared accessory geometries & materials
  const woodMastGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 6));
  const flagClothGeo = trackGeo(new THREE.PlaneGeometry(0.66, 0.36, 4, 1));
  flagClothGeo.translate(0.33, 0, 0);
  const flowerDotGeo = trackGeo(new THREE.SphereGeometry(0.09, 8, 6));
  const lanternPoleGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.65, 6));
  const lanternGlassGeo = trackGeo(new THREE.SphereGeometry(0.14, 10, 8));
  const umbrellaPoleGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 1.65, 6));
  const umbrellaTopGeo = trackGeo(new THREE.ConeGeometry(0.88, 0.38, 10));
  const wakeGeo = trackGeo(new THREE.SphereGeometry(0.18, 6, 6));

  const mastWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c502b, roughness: 0.8 }));
  const garlandPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff8bb7, roughness: 0.5 }));
  const garlandGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.48 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffb338,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  const umbrellaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.55 }));
  const umbrellaStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.6 }));
  const wakeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0fcff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const carrotGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x45bd52, roughness: 0.55 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6ba45, metalness: 0.78, roughness: 0.25 }));
  const boostFlameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd147,
      transparent: true,
      opacity: 0.88,
    }),
  );

  // Mini passenger bunny materials (for Lily Pad Raft 3-bunny seats!)
  const passengerFurColors = [0xf4ead8, 0xc9885b, 0xb9a8d4];
  const passengerScarfColors = [0x3d9956, 0xd14b5a, 0x3b8ec2];
  const passengerFurMats = passengerFurColors.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.84 })),
  );
  const passengerScarfMats = passengerScarfColors.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 })),
  );
  const miniBunnyBodyGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
  const miniBunnyHeadGeo = trackGeo(new THREE.SphereGeometry(0.18, 10, 8));
  const miniBunnyEarGeo = trackGeo(new THREE.CapsuleGeometry(0.04, 0.18, 4, 6));

  // Solid watertight double-walled lofted boat hull (outer curved hull + gunwale rim + inner cockpit walls + solid floor!)
  // Completely opaque from every angle — zero see-through hollow spheres!
  function createSolidBoatHullGeo(
    length: number,
    maxHalfWidth: number,
    depth: number,
    bowTaper: number, // 0..1 (higher = sharper pointed prow)
    sternTaper: number, // 0..1 (higher = canoe-pointed stern, lower = flat transom)
    wallThick = 0.11,
  ): THREE.BufferGeometry {
    const stations = 14;
    const halfL = length * 0.5;
    // Closed 10-point symmetric cross-section loop (clockwise around left-bottom-right-top-inside)
    // Points per ring: 0 keel, 1 R-chine, 2 R-gunwale-out, 3 R-gunwale-in, 4 R-floor-in,
    //                  5 L-floor-in, 6 L-gunwale-in, 7 L-gunwale-out, 8 L-chine
    const ringPts = 9;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= stations; i++) {
      const t = i / stations; // 0 = stern (-Z), 1 = bow (+Z)
      const z = (t - 0.5) * length;

      // Smooth hull beam profile (widest around t = 0.48)
      let widthFactor: number;
      if (t >= 0.48) {
        const u = Math.min(1, (t - 0.48) / 0.52);
        widthFactor = Math.max(0.03, Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.5)), 0.72 + bowTaper * 0.55));
      } else {
        const u = Math.min(1, (0.48 - t) / 0.48);
        const sternMin = 1 - sternTaper * 0.94;
        widthFactor = Math.max(
          sternMin * 0.85,
          sternMin + (1 - sternMin) * Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.5)), 0.78),
        );
      }

      // Classic curved boat sheer line (bow & stern lift slightly higher than midships)
      const sheerLift = Math.pow(Math.abs(t - 0.48) / 0.52, 2.0) * depth * 0.34;
      const hw = maxHalfWidth * widthFactor;
      const chineW = hw * 0.76;
      const innerW = Math.max(0.015, hw - wallThick);
      const floorW = Math.max(0.01, chineW - wallThick * 0.95);

      const keelY = t > 0.88 ? ((t - 0.88) / 0.12) * depth * 0.38 : 0.0;
      const chineY = keelY + depth * 0.24;
      const topY = depth + sheerLift;
      const floorY = Math.min(topY - 0.05, keelY + depth * 0.32);

      // Emit 9 vertices forming a solid thick U-shell cross-section
      const pts: Array<[number, number]> = [
        [0, keelY], // 0: outer keel center
        [chineW, chineY], // 1: outer starboard chine
        [hw, topY], // 2: outer starboard gunwale
        [innerW, topY], // 3: inner starboard gunwale
        [floorW, floorY], // 4: inner starboard floor
        [-floorW, floorY], // 5: inner port floor
        [-innerW, topY], // 6: inner port gunwale
        [-hw, topY], // 7: outer port gunwale
        [-chineW, chineY], // 8: outer port chine
      ];

      for (const [px, py] of pts) {
        positions.push(px, py, z);
      }

      if (i < stations) {
        const r0 = i * ringPts;
        const r1 = (i + 1) * ringPts;
        for (let k = 0; k < ringPts; k++) {
          const kNext = (k + 1) % ringPts;
          const a = r0 + k;
          const b = r0 + kNext;
          const c = r1 + k;
          const d = r1 + kNext;
          indices.push(a, c, b, b, c, d);
        }
      }
    }

    // Cap stern transom (i = 0) & bow tip (i = stations) solidly
    const sternCenterIdx = positions.length / 3;
    positions.push(0, depth * 0.45, -halfL);
    for (let k = 0; k < ringPts; k++) {
      const kNext = (k + 1) % ringPts;
      indices.push(sternCenterIdx, k, kNext);
    }
    const bowStart = stations * ringPts;
    const bowCenterIdx = positions.length / 3;
    positions.push(0, depth * 0.72, halfL);
    for (let k = 0; k < ringPts; k++) {
      const kNext = (k + 1) % ringPts;
      indices.push(bowCenterIdx, bowStart + kNext, bowStart + k);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 }));
  const warmFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99a64, roughness: 0.78 }));
  const cushionRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd94b4b, roughness: 0.72 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdcc494, roughness: 0.9 }));
  const glassWindshieldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x99e0ff,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6eef2, metalness: 0.82, roughness: 0.2 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c343a, metalness: 0.45, roughness: 0.5 }));
  const stripeWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.45 }));

  const carrotCreaseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc95212, roughness: 0.72 }));
  const carrotLeafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a943c, roughness: 0.6 }));
  const carrotLeafBrightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x56cf5c, roughness: 0.52 }));
  const carrotCushionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffe8b0, roughness: 0.75 }));

  // Sculpted Giant Real Carrot Boat Geometry: organic tapered root body pointing forward (+Z) with thick rounded shoulder at stern (-Z) and carved top cockpit!
  function createGiantCarrotHullGeo(): THREE.BufferGeometry {
    const stations = 20;
    const length = 4.45; // Generous giant carrot length!
    const ringPts = 14;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= stations; i++) {
      const t = i / stations; // 0 = plump rounded carrot shoulder (-Z), 1 = pointy carrot root tip (+Z)
      const z = (t - 0.44) * length;

      // Iconic organic real carrot silhouette: rounded crown at t=0, widest plump shoulder around t=0.14..0.28, smooth taper to crisp pointed carrot tip at t=1!
      let radius: number;
      if (t < 0.12) {
        const u = t / 0.12;
        radius = 0.42 + Math.sin(u * Math.PI * 0.5) * 0.52;
      } else {
        const u = (t - 0.12) / 0.88;
        radius = Math.max(0.025, 0.94 * Math.pow(1 - u, 0.82));
      }
      // Subtle natural organic carrot root ripples along the body
      const ripple = 1 + Math.sin(t * Math.PI * 11) * 0.028 * (1 - t * 0.5);
      const rx = radius * 1.04 * ripple;
      const ry = radius * 0.86 * ripple;

      // Carved-out cockpit indentation along the upper half of the mid-section (t = 0.16..0.64)
      const cockpitFactor =
        t > 0.16 && t < 0.64
          ? Math.sin(((t - 0.16) / 0.48) * Math.PI)
          : 0;
      const centerY = 0.56 + (t > 0.6 ? ((t - 0.6) / 0.4) * 0.24 : 0);

      for (let k = 0; k < ringPts; k++) {
        const ang = (k / ringPts) * Math.PI * 2; // 0 = right, PI/2 = top, PI = left, 3PI/2 = bottom keel
        let px = Math.cos(ang) * rx;
        let py = centerY + Math.sin(ang) * ry;

        // Carve the top arc downward to form a cozy seated cockpit hollow inside the giant carrot!
        if (cockpitFactor > 0.01 && Math.sin(ang) > 0.15) {
          const topness = Math.pow((Math.sin(ang) - 0.15) / 0.85, 1.3);
          py -= topness * cockpitFactor * 0.72;
          px *= 1 - topness * cockpitFactor * 0.14;
        }
        positions.push(px, py, z);
      }

      if (i < stations) {
        const r0 = i * ringPts;
        const r1 = (i + 1) * ringPts;
        for (let k = 0; k < ringPts; k++) {
          const kNext = (k + 1) % ringPts;
          const a = r0 + k;
          const b = r0 + kNext;
          const c = r1 + k;
          const d = r1 + kNext;
          indices.push(a, b, c, b, d, c);
        }
      }
    }

    // Solid rounded stern carrot crown cap (i = 0) & pointy root tip cap (i = stations)
    const sternCenter = positions.length / 3;
    positions.push(0, 0.56, -0.44 * length - 0.08);
    for (let k = 0; k < ringPts; k++) {
      const kNext = (k + 1) % ringPts;
      indices.push(sternCenter, kNext, k);
    }
    const bowStart = stations * ringPts;
    const bowCenter = positions.length / 3;
    positions.push(0, 0.8, 0.56 * length + 0.16);
    for (let k = 0; k < ringPts; k++) {
      const kNext = (k + 1) % ringPts;
      indices.push(bowCenter, bowStart + k, bowStart + kNext);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Pre-build reusable solid lofted boat hull geometries (one per hull class)
  const leafHullGeo = trackGeo(createSolidBoatHullGeo(3.25, 0.88, 0.56, 0.88, 0.44, 0.11));
  const walnutHullGeo = trackGeo(createSolidBoatHullGeo(2.55, 1.02, 0.66, 0.52, 0.52, 0.13));
  const canoeHullGeo = trackGeo(createSolidBoatHullGeo(3.95, 0.78, 0.56, 0.94, 0.9, 0.1));
  const giantCarrotHullGeo = trackGeo(createGiantCarrotHullGeo());

  function buildBoatMesh(
    id: string,
    dockId: string,
    type: BoatTypeId,
    x: number,
    z: number,
    yaw: number,
    paint: BoatPaintId,
    flag: BoatFlagId,
    decor: BoatDecorId,
    isAbandoned = false,
  ): BoatInstance {
    const root = new THREE.Group();
    root.position.set(x, RIVER_WATER_Y + 0.16, z);
    root.rotation.y = yaw;
    const visualGroup = new THREE.Group();
    visualGroup.scale.setScalar(1.06);
    root.add(visualGroup);

    const isCarrotBoat = type === 'carrot_speedboat' || type === 'carrot_cruiser';
    const hullMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: type === 'carrot_cruiser' ? 0xff7f24 : type === 'carrot_speedboat' ? 0xf56c16 : 0x43b859,
        roughness: isCarrotBoat ? 0.44 : 0.48,
        side: THREE.DoubleSide,
      }),
    );
    const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5e2c0, roughness: 0.62 }));

    let hullMesh: THREE.Mesh;
    let trimMesh: THREE.Mesh;
    let paddleLeft: THREE.Group | undefined;
    let paddleRight: THREE.Group | undefined;
    let propeller: THREE.Group | undefined;
    let boostFlame: THREE.Mesh | undefined;
    let passengerGroup: THREE.Group | undefined;

    const buildOar = (side: -1 | 1, mountX: number, mountY: number, mountZ: number) => {
      const pg = new THREE.Group();
      pg.position.set(side * mountX, mountY, mountZ);
      const oarlock = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.022, 6, 10)), brassMat);
      const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 1.55, 7)), mastWoodMat);
      shaft.position.set(side * 0.28, -0.22, 0);
      shaft.rotation.z = side * 0.62;
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.56, 0.24)), trimMat);
      blade.position.set(side * 0.72, -0.68, 0);
      blade.rotation.z = side * 0.62;
      const bladeTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.12, 0.25)), brassMat);
      bladeTip.position.set(side * 0.87, -0.84, 0);
      bladeTip.rotation.z = side * 0.62;
      pg.add(oarlock, shaft, blade, bladeTip);
      return pg;
    };

    const addBrassCleat = (cx: number, cy: number, cz: number) => {
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.07, 6)), brassMat);
      base.position.set(cx, cy, cz);
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.03, 0.2)), brassMat);
      bar.position.set(cx, cy + 0.045, cz);
      visualGroup.add(base, bar);
    };

    if (type === 'leaf') {
      // Handcrafted Cozy Leaf Skiff: double-walled hull, raised leaf-vein ribs, slatted cedar floorboards, cushioned bench, brass cleats, rudder & oars!
      hullMesh = new THREE.Mesh(leafHullGeo, hullMat);
      hullMesh.castShadow = true;
      hullMesh.receiveShadow = true;

      // Slatted wooden cockpit floorboards + interior curved hull ribs
      for (let pi = -2; pi <= 2; pi++) {
        const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.06, 1.9)), pi % 2 === 0 ? warmFloorMat : mastWoodMat);
        slat.position.set(pi * 0.22, 0.22, -0.05);
        visualGroup.add(slat);
      }
      for (let ri = -1; ri <= 1; ri++) {
        const vein = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76 - Math.abs(ri) * 0.12, 0.03, 6, 12, Math.PI)), darkWoodMat);
        vein.rotation.z = Math.PI;
        vein.position.set(0, 0.56, ri * 0.62);
        vein.scale.set(1.06, 0.52, 1);
        visualGroup.add(vein);
      }

      // Wooden rowing bench seat with soft cushion + bow deck + stern bench
      const mainBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.44, 0.1, 0.44)), trimMat);
      mainBench.position.set(0, 0.46, -0.18);
      mainBench.castShadow = true;
      trimMesh = mainBench;
      const seatPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.07, 0.34)), cushionRedMat);
      seatPad.position.set(0, 0.54, -0.18);

      const bowDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.08, 0.52)), trimMat);
      bowDeck.position.set(0, 0.54, 1.05);

      // Cute curled leaf-stem bowsprit, brass mooring ring, rudder & tiller handle
      const prowStem = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.68, 8)), hullMat);
      prowStem.rotation.x = Math.PI * 0.36;
      prowStem.position.set(0, 0.68, 1.72);
      const bowRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.08, 0.022, 6, 10)), brassMat);
      bowRing.position.set(0, 0.62, 1.56);
      const rudder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.54, 0.36)), darkWoodMat);
      rudder.position.set(0, 0.26, -1.72);
      const tiller = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.52, 6)), brassMat);
      tiller.rotation.x = Math.PI * 0.46;
      tiller.position.set(0, 0.62, -1.42);
      const ropeCoil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.045, 6, 12)), ropeMat);
      ropeCoil.rotation.x = Math.PI / 2;
      ropeCoil.position.set(0, 0.6, 1.05);

      addBrassCleat(-0.68, 0.62, 0.85);
      addBrassCleat(0.68, 0.62, 0.85);

      paddleLeft = buildOar(-1, 0.84, 0.56, 0.08);
      paddleRight = buildOar(1, 0.84, 0.56, 0.08);

      visualGroup.add(hullMesh, mainBench, seatPad, bowDeck, prowStem, bowRing, rudder, tiller, ropeCoil, paddleLeft, paddleRight);
    } else if (type === 'walnut') {
      // Carved Walnut Shell Coracle: thick solid oval boat bowl, carved walnut ridges, oak floorboards, tufted cushion, brass cleats, mini compass & rudder!
      hullMesh = new THREE.Mesh(walnutHullGeo, hullMat);
      hullMesh.castShadow = true;
      hullMesh.receiveShadow = true;

      for (let r = -2; r <= 2; r++) {
        const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.96 - Math.abs(r) * 0.08, 0.048, 6, 14, Math.PI)), darkWoodMat);
        rib.rotation.z = Math.PI;
        rib.position.set(0, 0.54, r * 0.36);
        rib.scale.set(1.04, 0.62, 1);
        visualGroup.add(rib);
      }

      const floorDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.74, 0.66, 0.09, 16)), warmFloorMat);
      floorDisc.scale.set(1.0, 1, 1.18);
      floorDisc.position.set(0, 0.26, 0);

      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.1, 0.48)), trimMat);
      bench.position.set(0, 0.52, -0.05);
      bench.castShadow = true;
      trimMesh = bench;

      const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.1, 0.38)), cushionRedMat);
      cushion.position.set(0, 0.6, -0.05);

      // Decorative carved bow crest & coiled rope + brass compass
      const bowCrest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), brassMat);
      bowCrest.position.set(0, 0.82, 1.24);
      const ropeCoil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.045, 6, 12)), ropeMat);
      ropeCoil.rotation.x = Math.PI / 2;
      ropeCoil.position.set(0, 0.72, 0.92);
      const rudder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.54, 0.34)), darkWoodMat);
      rudder.position.set(0, 0.28, -1.36);
      addBrassCleat(-0.78, 0.72, 0.55);
      addBrassCleat(0.78, 0.72, 0.55);

      paddleLeft = buildOar(-1, 0.98, 0.64, 0.04);
      paddleRight = buildOar(1, 0.98, 0.64, 0.04);

      visualGroup.add(hullMesh, floorDisc, bench, cushion, bowCrest, ropeCoil, rudder, paddleLeft, paddleRight);
    } else if (type === 'lilypad') {
      // Handcrafted Timber-Framed Lily Pad Raft with lashed cedar logs, railings, lotus bow, wooden steering rudder & 3 baby bunny seats!
      const geo = trackGeo(new THREE.CylinderGeometry(1.72, 1.66, 0.24, 24, 1, false, 0.14, Math.PI * 1.9));
      hullMesh = new THREE.Mesh(geo, hullMat);
      hullMesh.position.y = 0.12;
      hullMesh.castShadow = true;
      hullMesh.receiveShadow = true;

      // Radial lily-pad leaf veins sculpted around outer pad edge
      for (let v = 0; v < 7; v++) {
        const va = 0.45 + (v / 6) * (Math.PI * 1.7);
        const vein = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.04, 1.55)), carrotLeafBrightMat);
        vein.position.set(Math.sin(va) * 0.78, 0.25, Math.cos(va) * 0.78);
        vein.rotation.y = va;
        visualGroup.add(vein);
      }

      // Lashed wooden log deck built across the lily pad
      const logGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 2.32, 8));
      logGeo.rotateX(Math.PI / 2);
      for (let li = -3; li <= 3; li++) {
        const log = new THREE.Mesh(logGeo, li % 2 === 0 ? warmFloorMat : mastWoodMat);
        log.position.set(li * 0.28, 0.26, -0.05);
        log.castShadow = true;
        visualGroup.add(log);
      }

      const crossFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.1, 0.22)), trimMat);
      crossFront.position.set(0, 0.36, 0.88);
      const crossBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.1, 0.22)), trimMat);
      crossBack.position.set(0, 0.36, -0.96);
      trimMesh = crossFront;

      const railPostGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.56, 6));
      [
        [-1.0, 0.85],
        [1.0, 0.85],
        [-1.0, -0.92],
        [1.0, -0.92],
      ].forEach(([rx, rz]) => {
        const post = new THREE.Mesh(railPostGeo, darkWoodMat);
        post.position.set(rx, 0.62, rz);
        const postCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 6)), brassMat);
        postCap.position.set(rx, 0.91, rz);
        const knot = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.032, 6, 10)), ropeMat);
        knot.rotation.x = Math.PI / 2;
        knot.position.set(rx, 0.4, rz);
        visualGroup.add(post, postCap, knot);
      });
      const sideRailGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 1.82, 6));
      sideRailGeo.rotateX(Math.PI / 2);
      [-1.0, 1.0].forEach((rx) => {
        const rail = new THREE.Mesh(sideRailGeo, ropeMat);
        rail.position.set(rx, 0.82, -0.04);
        visualGroup.add(rail);
      });

      const capSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.12, 0.56)), cushionRedMat);
      capSeat.position.set(0, 0.42, 0.22);

      const lotusGroup = new THREE.Group();
      lotusGroup.position.set(0.92, 0.32, 1.06);
      const lotusCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), garlandGoldMat);
      lotusGroup.add(lotusCore);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 6)), garlandPinkMat);
        petal.scale.set(0.75, 0.45, 1.3);
        petal.position.set(Math.cos(pa) * 0.2, 0.02, Math.sin(pa) * 0.2);
        petal.rotation.y = -pa;
        lotusGroup.add(petal);
      }

      passengerGroup = new THREE.Group();
      const seatOffsets: Array<[number, number, number]> = [
        [-0.78, 0.56, -0.58],
        [0.78, 0.56, -0.58],
        [0.0, 0.56, -0.82],
      ];
      seatOffsets.forEach(([sx, sy, sz], i) => {
        const bg = new THREE.Group();
        const bBody = new THREE.Mesh(miniBunnyBodyGeo, passengerFurMats[i % 3]);
        const bHead = new THREE.Mesh(miniBunnyHeadGeo, passengerFurMats[i % 3]);
        bHead.position.y = 0.26;
        const earL = new THREE.Mesh(miniBunnyEarGeo, passengerFurMats[i % 3]);
        earL.position.set(-0.07, 0.48, 0);
        earL.rotation.z = 0.18;
        const earR = new THREE.Mesh(miniBunnyEarGeo, passengerFurMats[i % 3]);
        earR.position.set(0.07, 0.48, 0);
        earR.rotation.z = -0.18;
        const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.04, 6, 12)), passengerScarfMats[i % 3]);
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 0.15;
        bg.add(bBody, bHead, earL, earR, scarf);
        bg.position.set(sx, sy, sz);
        bg.visible = false;
        passengerGroup!.add(bg);
      });
      visualGroup.add(hullMesh, crossFront, crossBack, capSeat, lotusGroup, passengerGroup);
    } else if (type === 'canoe') {
      // Classic Birchbark / Cedar Wooden Canoe: solid double-ended lofted hull, interior cedar ribs, 2 woven seats, brass stem plates, woven basket & dipping paddles!
      hullMesh = new THREE.Mesh(canoeHullGeo, hullMat);
      hullMesh.castShadow = true;
      hullMesh.receiveShadow = true;

      for (let pi = -2; pi <= 2; pi++) {
        const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.055, 2.55)), pi % 2 === 0 ? warmFloorMat : mastWoodMat);
        slat.position.set(pi * 0.18, 0.21, 0);
        visualGroup.add(slat);
      }
      // Curved interior cedar hull ribs
      for (let ri = -2; ri <= 2; ri++) {
        const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68 - Math.abs(ri) * 0.09, 0.028, 6, 12, Math.PI)), darkWoodMat);
        rib.rotation.z = Math.PI;
        rib.position.set(0, 0.56, ri * 0.54);
        rib.scale.set(1.02, 0.52, 1);
        visualGroup.add(rib);
      }

      const seatFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.1, 0.4)), trimMat);
      seatFront.position.set(0, 0.48, 0.62);
      seatFront.castShadow = true;
      const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.1, 0.4)), trimMat);
      seatBack.position.set(0, 0.48, -0.62);
      seatBack.castShadow = true;
      trimMesh = seatFront;

      const bowCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.56, 4)), darkWoodMat);
      bowCap.rotation.x = Math.PI / 2;
      bowCap.rotation.z = Math.PI / 4;
      bowCap.scale.set(1.1, 1, 0.25);
      bowCap.position.set(0, 0.66, 1.56);
      const sternCap = bowCap.clone();
      sternCap.rotation.x = -Math.PI / 2;
      sternCap.position.set(0, 0.66, -1.56);

      // Gleaming brass stem tip ornaments
      const bowTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), brassMat);
      bowTip.position.set(0, 0.78, 1.94);
      const sternTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), brassMat);
      sternTip.position.set(0, 0.78, -1.94);

      const ropeCoil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.04, 6, 12)), ropeMat);
      ropeCoil.rotation.x = Math.PI / 2;
      ropeCoil.position.set(0, 0.56, 1.32);

      addBrassCleat(-0.56, 0.62, 1.12);
      addBrassCleat(0.56, 0.62, 1.12);

      paddleLeft = buildOar(-1, 0.78, 0.58, 0.08);
      paddleRight = buildOar(1, 0.78, 0.58, 0.08);

      visualGroup.add(hullMesh, seatFront, seatBack, bowCap, sternCap, bowTip, sternTip, ropeCoil, paddleLeft, paddleRight);
    } else {
      // GIANT REAL CARROT BOAT: Unmistakable sculpted giant orange carrot hull with horizontal root-skin creases, carved cockpit saddle, wooden helm, and a huge lush feathery green carrot-top crown at the stern!
      hullMesh = new THREE.Mesh(giantCarrotHullGeo, hullMat);
      hullMesh.castShadow = true;
      hullMesh.receiveShadow = true;

      // Iconic organic horizontal dark-orange carrot root skin creases wrapped along the sides & tapered nose!
      const creaseRings: Array<{ z: number; r: number; arc: number; rotZ: number; side: number }> = [
        { z: 1.82, r: 0.27, arc: 1.4, rotZ: 0.2, side: 1 },
        { z: 1.45, r: 0.42, arc: 1.6, rotZ: -0.35, side: -1 },
        { z: 1.05, r: 0.57, arc: 1.8, rotZ: 0.25, side: 1 },
        { z: 0.62, r: 0.72, arc: 1.4, rotZ: -0.15, side: -1 },
        { z: 0.18, r: 0.84, arc: 1.2, rotZ: 0.1, side: 1 },
        { z: -0.32, r: 0.92, arc: 1.15, rotZ: -0.2, side: -1 },
        { z: -0.85, r: 0.94, arc: 1.25, rotZ: 0.18, side: 1 },
        { z: -1.38, r: 0.86, arc: 1.5, rotZ: -0.22, side: -1 },
      ];
      creaseRings.forEach((cr) => {
        const ring = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(cr.r, 0.032, 6, 14, cr.arc)),
          carrotCreaseMat,
        );
        ring.position.set(0, 0.58 + (cr.z > 0.7 ? (cr.z - 0.7) * 0.12 : 0), cr.z);
        ring.scale.set(1.04, 0.86, 1.0);
        ring.rotation.z = cr.side > 0 ? -0.45 + cr.rotZ : Math.PI - 0.85 + cr.rotZ;
        visualGroup.add(ring);
      });

      // Carved wooden cockpit rim, cozy cream saddle cushion, dashboard & brass ship-wheel helm
      const cockpitRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.68, 0.068, 8, 20)),
        trimMat,
      );
      cockpitRim.rotation.x = Math.PI / 2;
      cockpitRim.scale.set(0.95, 1.45, 1);
      cockpitRim.position.set(0, 0.96, -0.28);
      trimMesh = cockpitRim;

      const cockpitFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.08, 1.65)), warmFloorMat);
      cockpitFloor.position.set(0, 0.34, -0.28);

      const seatBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.22, 0.52)), carrotCushionMat);
      seatBase.position.set(0, 0.46, -0.62);
      const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.46, 0.14)), carrotCushionMat);
      seatBack.position.set(0, 0.72, -0.88);

      const wheelCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.42, 8)), brassMat);
      wheelCol.rotation.x = 0.65;
      wheelCol.position.set(0, 0.84, 0.22);
      const steerWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.036, 8, 16)), darkWoodMat);
      steerWheel.rotation.x = -0.72;
      steerWheel.position.set(0, 0.96, 0.08);
      const steerHub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), brassMat);
      steerHub.position.set(0, 0.96, 0.08);

      // Compact curved aero windscreen perched right ahead of the carved cockpit
      const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.34, 0.06)), glassWindshieldMat);
      windshield.position.set(0, 1.08, 0.46);
      windshield.rotation.x = -0.58;
      const wsFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.045, 0.08)), brassMat);
      wsFrame.position.set(0, 1.22, 0.36);

      // LUSH GIANT FEATHERY GREEN CARROT-TOP LEAFY CROWN bursting out of the rounded carrot stern!
      const crownGroup = new THREE.Group();
      crownGroup.position.set(0, 0.72, -1.92);
      // Green fibrous collar where the stems sprout from the carrot top
      const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.44, 0.26, 12)), carrotLeafDarkMat);
      collar.rotation.x = Math.PI / 2;
      crownGroup.add(collar);

      // 9 lush curving multi-segment leafy carrot stalks fanning dramatically out behind the boat!
      const frondSpecs: Array<{ yaw: number; pitch: number; len: number; scale: number; bright: boolean }> = [
        { yaw: 0, pitch: 0.42, len: 1.48, scale: 1.12, bright: true },
        { yaw: -0.34, pitch: 0.36, len: 1.38, scale: 1.04, bright: false },
        { yaw: 0.34, pitch: 0.36, len: 1.38, scale: 1.04, bright: false },
        { yaw: -0.68, pitch: 0.22, len: 1.22, scale: 0.95, bright: true },
        { yaw: 0.68, pitch: 0.22, len: 1.22, scale: 0.95, bright: true },
        { yaw: -0.22, pitch: 0.78, len: 1.32, scale: 0.98, bright: true },
        { yaw: 0.22, pitch: 0.78, len: 1.32, scale: 0.98, bright: true },
        { yaw: -0.56, pitch: 0.62, len: 1.15, scale: 0.88, bright: false },
        { yaw: 0.56, pitch: 0.62, len: 1.15, scale: 0.88, bright: false },
      ];
      frondSpecs.forEach((f) => {
        const stalkGroup = new THREE.Group();
        stalkGroup.rotation.y = f.yaw;
        stalkGroup.rotation.x = f.pitch;
        const leafMat = f.bright ? carrotLeafBrightMat : carrotLeafDarkMat;
        // Central stem
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.065, f.len, 6)), carrotLeafDarkMat);
        stem.rotation.x = Math.PI / 2;
        stem.position.z = -f.len * 0.5;
        stalkGroup.add(stem);
        // Feathery fern-like carrot leaflet tufts along the stalk!
        for (let seg = 1; seg <= 3; seg++) {
          const zOff = -f.len * (0.28 + seg * 0.22);
          const lSize = (0.26 - seg * 0.035) * f.scale;
          const tuftL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(lSize * 0.68, lSize * 2.1, 6)), leafMat);
          tuftL.rotation.set(-Math.PI * 0.42, 0, 0.62);
          tuftL.position.set(-lSize * 0.62, lSize * 0.14, zOff);
          const tuftR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(lSize * 0.68, lSize * 2.1, 6)), leafMat);
          tuftR.rotation.set(-Math.PI * 0.42, 0, -0.62);
          tuftR.position.set(lSize * 0.62, lSize * 0.14, zOff);
          stalkGroup.add(tuftL, tuftR);
        }
        const tipLeaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18 * f.scale, 0.56 * f.scale, 6)), leafMat);
        tipLeaf.rotation.x = -Math.PI * 0.5;
        tipLeaf.position.set(0, 0.04, -f.len - 0.16);
        stalkGroup.add(tipLeaf);
        crownGroup.add(stalkGroup);
      });

      // Underwater brass turbo propeller + golden boost flame tucked neatly below the leafy stern!
      const motorShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.58, 8)), brassMat);
      motorShaft.position.set(0, 0.28, -2.06);

      propeller = new THREE.Group();
      propeller.position.set(0, type === 'carrot_cruiser' ? 0.52 : 0.06, -2.26);
      const propHub = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(type === 'carrot_cruiser' ? 0.14 : 0.09, 8, 6)),
        brassMat,
      );
      propeller.add(propHub);
      if (type === 'carrot_cruiser') {
        // Hilarious oversized spinning 5-leaf carrot-frond pinwheel propeller!
        for (let b = 0; b < 5; b++) {
          const leafBlade = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.16, 0.72, 6)),
            b % 2 === 0 ? carrotLeafBrightMat : carrotLeafDarkMat,
          );
          const ang = (b / 5) * Math.PI * 2;
          leafBlade.position.set(Math.sin(ang) * 0.36, Math.cos(ang) * 0.36, 0);
          leafBlade.rotation.z = -ang;
          propeller.add(leafBlade);
        }
      } else {
        for (let b = 0; b < 3; b++) {
          const bl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.38, 0.045)), brassMat);
          bl.rotation.z = (b / 3) * Math.PI * 2;
          propeller.add(bl);
        }
      }
      boostFlame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 1.15, 8)), boostFlameMat);
      boostFlame.rotation.x = -Math.PI / 2;
      boostFlame.position.set(0, 0.16, -2.68);
      boostFlame.visible = false;

      // Extra funny & adorable styling for the Googly Carrot Cruiser: giant pilot goggles, googly eyes, buck-tooth grin, rosy cheeks & floppy bunny-ear hood ornament!
      if (type === 'carrot_cruiser') {
        const whiteEyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
        const pupilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15 }));
        const blushMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.5 }));
        const goggleStrapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.78 }));

        // Googly cartoon eyes + brass aviator goggle rims perched on the carrot bow!
        const goggleStrap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.055, 6, 16)), goggleStrapMat);
        goggleStrap.position.set(0, 0.78, 1.02);
        goggleStrap.scale.set(1.06, 0.82, 1);
        visualGroup.add(goggleStrap);

        [-0.28, 0.28].forEach((ex, idx) => {
          const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.048, 8, 16)), brassMat);
          rim.position.set(ex, 1.06, 1.12);
          rim.rotation.y = ex * 0.42;
          const eyeball = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), whiteEyeMat);
          eyeball.position.set(ex, 1.06, 1.13);
          const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), pupilMat);
          // Slightly cross-eyed goofy look!
          pupil.position.set(ex + (idx === 0 ? 0.035 : -0.025), 1.08 + (idx === 0 ? 0.02 : -0.02), 1.28);
          const gleam = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 6, 6)), whiteEyeMat);
          gleam.position.set(ex + 0.04, 1.13, 1.35);
          const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), blushMat);
          cheek.scale.set(1.2, 0.72, 0.6);
          cheek.position.set(ex * 1.65, 0.76, 1.35);
          visualGroup.add(rim, eyeball, pupil, gleam, cheek);
        });

        // Goofy happy buck-tooth bunny smile right on the tapered carrot nose!
        const mouthBg = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), pupilMat);
        mouthBg.scale.set(1.45, 0.65, 0.55);
        mouthBg.position.set(0, 0.74, 1.68);
        [-0.06, 0.06].forEach((tx) => {
          const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.14, 0.07)), whiteEyeMat);
          tooth.position.set(tx, 0.72, 1.76);
          visualGroup.add(tooth);
        });
        visualGroup.add(mouthBg);

        // Cute golden-brass bunny-ear hood ornament up front!
        [-0.12, 0.12].forEach((ox) => {
          const earOrn = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.048, 0.34, 4, 8)), brassMat);
          earOrn.position.set(ox, 1.16, 1.68);
          earOrn.rotation.set(-0.28, 0, ox > 0 ? -0.25 : 0.25);
          visualGroup.add(earOrn);
        });
      }

      visualGroup.add(
        hullMesh,
        cockpitRim,
        cockpitFloor,
        seatBase,
        seatBack,
        wheelCol,
        steerWheel,
        steerHub,
        windshield,
        wsFrame,
        crownGroup,
        motorShaft,
        propeller,
        boostFlame,
      );
    }

    // Stern Flag Assembly (only visible when player equips a custom flag!)
    const flagGroup = new THREE.Group();
    flagGroup.position.set(0, 0.52, type === 'walnut' ? -1.12 : -1.48);
    const mast = new THREE.Mesh(woodMastGeo, mastWoodMat);
    mast.position.y = 0.66;
    const flagClothMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff8224,
        side: THREE.DoubleSide,
        roughness: 0.65,
      }),
    );
    const flagCloth = new THREE.Mesh(flagClothGeo, flagClothMat);
    flagCloth.position.set(0, 1.12, 0);
    flagGroup.add(mast, flagCloth);
    visualGroup.add(flagGroup);

    // Decoration 1: Bow Flower Garland
    const garlandGroup = new THREE.Group();
    for (let i = -3; i <= 3; i++) {
      const a = (i / 3) * 0.9;
      const fl = new THREE.Mesh(flowerDotGeo, i % 2 === 0 ? garlandPinkMat : garlandGoldMat);
      fl.position.set(Math.sin(a) * 0.78, 0.64, 0.68 + Math.cos(a) * 0.72);
      garlandGroup.add(fl);
    }
    visualGroup.add(garlandGroup);

    // Decoration 2: Glowing Brass Bow Lantern
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(0, 0.54, type === 'walnut' ? 1.08 : 1.48);
    const lPole = new THREE.Mesh(lanternPoleGeo, brassMat);
    lPole.position.y = 0.32;
    const lGlow = new THREE.Mesh(lanternGlassGeo, lanternGlowMat);
    lGlow.position.set(0, 0.62, 0.14);
    lanternGroup.add(lPole, lGlow);
    visualGroup.add(lanternGroup);

    // Decoration 3: Tiny Striped Sun Umbrella
    const umbrellaGroup = new THREE.Group();
    umbrellaGroup.position.set(0.45, 0.52, -0.45);
    const uPole = new THREE.Mesh(umbrellaPoleGeo, mastWoodMat);
    uPole.position.y = 0.82;
    const uTop = new THREE.Mesh(umbrellaTopGeo, umbrellaMat);
    uTop.position.y = 1.66;
    const uTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.84, 0.055, 6, 16)), umbrellaStripeMat);
    uTrim.rotation.x = Math.PI / 2;
    uTrim.position.y = 1.49;
    umbrellaGroup.add(uPole, uTop, uTrim);
    visualGroup.add(umbrellaGroup);

    // Decoration 4: Breezy Bow Pinwheel
    const pinwheelGroup = new THREE.Group();
    pinwheelGroup.position.set(0, 0.56, type === 'walnut' ? 1.05 : 1.42);
    const pwStick = new THREE.Mesh(lanternPoleGeo, mastWoodMat);
    pwStick.position.y = 0.34;
    const pinwheelBlades = new THREE.Group();
    pinwheelBlades.position.set(0, 0.66, 0.06);
    const pwColors = [garlandPinkMat, garlandGoldMat, carrotGreenMat, umbrellaMat];
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.03)), pwColors[b]);
      const a = (b / 4) * Math.PI * 2;
      blade.position.set(Math.sin(a) * 0.16, Math.cos(a) * 0.16, 0);
      blade.rotation.z = -a + 0.35;
      pinwheelBlades.add(blade);
    }
    const pwHub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 6)), brassMat);
    pinwheelBlades.add(pwHub);
    pinwheelGroup.add(pwStick, pinwheelBlades);
    visualGroup.add(pinwheelGroup);

    // Decoration 5: Iridescent Bubble Trail Ring
    const bubblesGroup = new THREE.Group();
    bubblesGroup.position.set(0, 0.64, type === 'walnut' ? -1.16 : -1.58);
    const bWand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.035, 8, 16)), brassMat);
    bWand.position.y = 0.35;
    bubblesGroup.add(bWand);
    for (let bi = 0; bi < 4; bi++) {
      const bub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11 + (bi % 2) * 0.05, 10, 8)), glassWindshieldMat);
      bub.position.set((bi - 1.5) * 0.22, 0.45 + bi * 0.18, -0.35 - bi * 0.35);
      bubblesGroup.add(bub);
    }
    visualGroup.add(bubblesGroup);

    group.add(root);

    const inst: BoatInstance = {
      id,
      dockId,
      type,
      root,
      visualGroup,
      hullMesh,
      trimMesh,
      flagGroup,
      flagCloth,
      garlandGroup,
      lanternGroup,
      umbrellaGroup,
      pinwheelGroup,
      pinwheelBlades,
      bubblesGroup,
      paddleLeft,
      paddleRight,
      propeller,
      boostFlame,
      passengerGroup,
      isAbandoned,
      x,
      y: RIVER_WATER_Y + 0.16,
      z,
      vx: 0,
      vz: 0,
      vy: 0,
      yaw,
      yawVel: 0,
      roll: 0,
      pitch: 0,
      spinWobble: 0,
      paddlePhase: 0,
      bankBumpCooldown: 0,
      isAirborne: false,
      jumpPeakHeight: 0,
      jumpRampName: null,
      jumpWasWaterfall: false,
      lastJumpCooldown: 0,
      boostCharge: 1,
      paint,
      flag,
      decor,
    };

    applyBoatStyle(inst, paint, flag, decor, 0);
    return inst;
  }

  function applyBoatStyle(
    inst: BoatInstance,
    paint: BoatPaintId,
    flag: BoatFlagId,
    decor: BoatDecorId,
    rescuedBabiesCount: number,
  ) {
    inst.paint = paint;
    inst.flag = flag;
    inst.decor = decor;
    const spec = BOAT_CATALOG[inst.type];
    const paintDef = BOAT_PAINTS[paint] ?? BOAT_PAINTS.natural;
    const hullMat = inst.hullMesh.material as THREE.MeshStandardMaterial;
    const trimMat = inst.trimMesh.material as THREE.MeshStandardMaterial;

    // Natural keeps each boat's signature color; custom paints recolor the hull!
    if (paint === 'natural') {
      hullMat.color.set(spec.accentHex);
      trimMat.color.set(paintDef.trimHex);
    } else {
      hullMat.color.set(paintDef.hullHex);
      trimMat.color.set(paintDef.trimHex);
    }

    const flagDef = BOAT_FLAGS[flag] ?? BOAT_FLAGS.none;
    inst.flagGroup.visible = flag !== 'none';
    if (flag !== 'none') {
      (inst.flagCloth.material as THREE.MeshStandardMaterial).color.set(flagDef.primaryHex);
    }

    inst.garlandGroup.visible = decor === 'garland';
    inst.lanternGroup.visible = decor === 'lantern';
    inst.umbrellaGroup.visible = decor === 'umbrella';
    inst.pinwheelGroup.visible = decor === 'pinwheel';
    inst.bubblesGroup.visible = decor === 'bubbles';

    if (inst.passengerGroup) {
      const seats = Math.min(3, rescuedBabiesCount);
      inst.passengerGroup.children.forEach((child, idx) => {
        child.visible = idx < seats;
      });
    }
  }

  // Spawn 10 boats cleanly moored at the 10 docks/beaches (Home dock uses your favoriteBoat!)
  const boats: BoatInstance[] = RIVER_DOCKS.map((dk) => {
    const type: BoatTypeId = dk.isHomeDock ? initialBoating.favoriteBoat : dk.defaultBoatType;
    return buildBoatMesh(
      `boat_${dk.id}`,
      dk.id,
      type,
      dk.waterX,
      dk.waterZ,
      dk.boatYaw,
      dk.isHomeDock ? initialBoating.paintColor : 'natural',
      dk.isHomeDock ? initialBoating.flagStyle : 'none',
      dk.isHomeDock ? initialBoating.decorStyle : 'none',
      false,
    );
  });

  // Also place a few tasteful abandoned shore boats along scenic riverbanks & lakes
  SCATTERED_SHORE_BOATS.forEach((sb) => {
    boats.push(
      buildBoatMesh(
        `boat_${sb.id}`,
        'shore_abandoned',
        sb.boatType,
        sb.x,
        sb.z,
        sb.yaw,
        'natural',
        'none',
        'none',
        true,
      ),
    );
  });

  // Track 60-second respawn timers per dock if no boat is nearby
  const dockEmptyTimers: Record<string, number> = {};
  RIVER_DOCKS.forEach((dk) => {
    dockEmptyTimers[dk.id] = 0;
  });

  // Pre-allocated pooled wake foam particles (zero GC in render loop!)
  const wakePool: WakeParticle[] = [];
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(wakeGeo, wakeMat);
    m.visible = false;
    group.add(m);
    wakePool.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65 });
  }
  let wakeCursor = 0;
  let wakeSpawnAccum = 0;

  const emitWake = (x: number, y: number, z: number, vx: number, vy: number, vz: number, maxLife = 0.6) => {
    const p = wakePool[wakeCursor];
    wakeCursor = (wakeCursor + 1) % wakePool.length;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(1);
    p.mesh.visible = true;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
  };

  let activeBoat: BoatInstance | null = null;
  let bigAirTimer = 0;
  let bigAirXp = 0;

  // Rapids clean-run tracker for "Ride the rapids without bumping the bank"
  let rapidsTimeClean = 0;
  let rapidsBumped = false;

  const replaceBoatType = (
    idx: number,
    newType: BoatTypeId,
    paint: BoatPaintId,
    flag: BoatFlagId,
    decor: BoatDecorId,
    rescuedBabiesCount: number,
  ) => {
    const old = boats[idx];
    const wasActive = activeBoat === old;
    group.remove(old.root);
    const replacement = buildBoatMesh(
      old.id,
      old.dockId,
      newType,
      old.x,
      old.z,
      old.yaw,
      paint,
      flag,
      decor,
    );
    applyBoatStyle(replacement, paint, flag, decor, rescuedBabiesCount);
    boats[idx] = replacement;
    if (wasActive) {
      activeBoat = replacement;
    }
    return replacement;
  };

  const canHopOutHere: BoatsSystem['canHopOutHere'] = (boat) => {
    // Check if near any dock first
    for (const dk of RIVER_DOCKS) {
      if (Math.hypot(boat.x - dk.x, boat.z - dk.z) < 9.5) {
        return { canExit: true, landX: dk.x, landZ: dk.z };
      }
    }
    // Check if near River Island (boat-only rescue!)
    const dIsl = Math.hypot(boat.x - RIVER_ISLAND_POS.x, boat.z - RIVER_ISLAND_POS.z);
    if (dIsl < RIVER_ISLAND_RADIUS + 4.8) {
      const ang = Math.atan2(boat.z - RIVER_ISLAND_POS.z, boat.x - RIVER_ISLAND_POS.x);
      return {
        canExit: true,
        landX: RIVER_ISLAND_POS.x + Math.cos(ang) * (RIVER_ISLAND_RADIUS - 1.6),
        landZ: RIVER_ISLAND_POS.z + Math.sin(ang) * (RIVER_ISLAND_RADIUS - 1.6),
      };
    }
    // Check if near Starlight Pond Island or shore
    const dPond = Math.hypot(boat.x - POND_CENTER.x, boat.z - POND_CENTER.z);
    if (dPond < POND_RADIUS + 3.0) {
      if (dPond < POND_ISLAND_RADIUS + 3.2) {
        return { canExit: true, landX: POND_CENTER.x, landZ: POND_CENTER.z };
      }
      if (dPond > POND_RADIUS - 3.6) {
        const ang = Math.atan2(boat.z - POND_CENTER.z, boat.x - POND_CENTER.x);
        return {
          canExit: true,
          landX: POND_CENTER.x + Math.cos(ang) * (POND_RADIUS + 1.8),
          landZ: POND_CENTER.z + Math.sin(ang) * (POND_RADIUS + 1.8),
        };
      }
    }
    // Check if near Pinecrest Lake shore
    const dLake = Math.hypot(boat.x - PINECREST_LAKE_CENTER.x, boat.z - PINECREST_LAKE_CENTER.z);
    if (dLake < PINECREST_LAKE_RADIUS + 3.0 && dLake > PINECREST_LAKE_RADIUS - 4.5) {
      const ang = Math.atan2(boat.z - PINECREST_LAKE_CENTER.z, boat.x - PINECREST_LAKE_CENTER.x);
      return {
        canExit: true,
        landX: PINECREST_LAKE_CENTER.x + Math.cos(ang) * (PINECREST_LAKE_RADIUS + 2.0),
        landZ: PINECREST_LAKE_CENTER.z + Math.sin(ang) * (PINECREST_LAKE_RADIUS + 2.0),
      };
    }
    // Check if near Sunbeam Mirror Lake shore
    const dSunbeam = Math.hypot(boat.x - SUNBEAM_LAKE_CENTER.x, boat.z - SUNBEAM_LAKE_CENTER.z);
    if (dSunbeam < SUNBEAM_LAKE_RADIUS + 3.2 && dSunbeam > SUNBEAM_LAKE_RADIUS - 4.8) {
      const ang = Math.atan2(boat.z - SUNBEAM_LAKE_CENTER.z, boat.x - SUNBEAM_LAKE_CENTER.x);
      return {
        canExit: true,
        landX: SUNBEAM_LAKE_CENTER.x + Math.cos(ang) * (SUNBEAM_LAKE_RADIUS + 2.2),
        landZ: SUNBEAM_LAKE_CENTER.z + Math.sin(ang) * (SUNBEAM_LAKE_RADIUS + 2.2),
      };
    }
    // Check if near either riverbank along the river spline
    const q = getRiverQuery(boat.x, boat.z);
    if (Math.abs(q.signedDist) >= q.halfWidth - 3.6 || q.dist >= q.halfWidth - 3.6) {
      const side = q.signedDist >= 0 ? 1 : -1;
      const bankDist = q.halfWidth + 2.1;
      return {
        canExit: true,
        landX: q.centerX + q.nx * side * bankDist,
        landZ: q.centerZ + q.nz * side * bankDist,
      };
    }
    // Even mid-river, bunny can hop out & swim if desired! Always allow graceful exit onto nearest bank if close, or water swim
    return {
      canExit: true,
      landX: boat.x + Math.cos(boat.yaw) * 1.4,
      landZ: boat.z - Math.sin(boat.yaw) * 1.4,
    };
  };

  const enterBoat: BoatsSystem['enterBoat'] = (boat, boatingState, rescuedBabiesCount) => {
    if (!Number.isFinite(boat.x) || !Number.isFinite(boat.z)) {
      const home = RIVER_DOCKS[0];
      boat.x = home.waterX;
      boat.z = home.waterZ;
    }
    if (!Number.isFinite(boat.y)) boat.y = RIVER_WATER_Y + 0.16;
    if (!Number.isFinite(boat.yaw)) boat.yaw = 0;
    if (!Number.isFinite(boat.vx)) boat.vx = 0;
    if (!Number.isFinite(boat.vz)) boat.vz = 0;
    if (!Number.isFinite(boat.vy)) boat.vy = 0;
    boat.roll = Number.isFinite(boat.roll) ? boat.roll : 0;
    boat.pitch = Number.isFinite(boat.pitch) ? boat.pitch : 0;
    boat.yawVel = Number.isFinite(boat.yawVel) ? boat.yawVel : 0;
    activeBoat = boat;
    applyBoatStyle(
      boat,
      boatingState.paintColor,
      boatingState.flagStyle,
      boatingState.decorStyle,
      rescuedBabiesCount,
    );
    rapidsTimeClean = 0;
    rapidsBumped = false;
  };

  const exitBoat: BoatsSystem['exitBoat'] = () => {
    if (!activeBoat) return null;
    const landing = canHopOutHere(activeBoat);
    activeBoat.vx *= 0.2;
    activeBoat.vz *= 0.2;
    activeBoat = null;
    return { x: landing.landX, z: landing.landZ };
  };

  const teleportActiveBoatTo: BoatsSystem['teleportActiveBoatTo'] = (x, z, yaw) => {
    if (!activeBoat) return;
    activeBoat.x = x;
    activeBoat.z = z;
    activeBoat.y = RIVER_WATER_Y + 0.16;
    activeBoat.yaw = yaw;
    activeBoat.vx = 0;
    activeBoat.vz = 0;
    activeBoat.vy = 0;
    activeBoat.isAirborne = false;
    activeBoat.root.position.set(x, activeBoat.y, z);
    activeBoat.root.rotation.y = yaw;
  };

  const applyCustomization: BoatsSystem['applyCustomization'] = (boatingState, rescuedBabiesCount) => {
    // Update Home Dock boat to favoriteBoat + styles
    const homeIdx = boats.findIndex((b) => b.dockId === 'village_home_dock');
    if (homeIdx >= 0) {
      if (boats[homeIdx].type !== boatingState.favoriteBoat) {
        replaceBoatType(
          homeIdx,
          boatingState.favoriteBoat,
          boatingState.paintColor,
          boatingState.flagStyle,
          boatingState.decorStyle,
          rescuedBabiesCount,
        );
      } else {
        applyBoatStyle(
          boats[homeIdx],
          boatingState.paintColor,
          boatingState.flagStyle,
          boatingState.decorStyle,
          rescuedBabiesCount,
        );
      }
    }
    if (activeBoat) {
      const aIdx = boats.indexOf(activeBoat);
      if (aIdx >= 0 && activeBoat.type !== boatingState.favoriteBoat) {
        replaceBoatType(
          aIdx,
          boatingState.favoriteBoat,
          boatingState.paintColor,
          boatingState.flagStyle,
          boatingState.decorStyle,
          rescuedBabiesCount,
        );
      } else {
        applyBoatStyle(
          activeBoat,
          boatingState.paintColor,
          boatingState.flagStyle,
          boatingState.decorStyle,
          rescuedBabiesCount,
        );
      }
    }
  };

  const spawnFavoriteAtNearestDock: BoatsSystem['spawnFavoriteAtNearestDock'] = (
    playerX,
    playerZ,
    boatingState,
    rescuedBabiesCount,
  ) => {
    let bestDock = RIVER_DOCKS[0];
    let bestD = Infinity;
    for (const dk of RIVER_DOCKS) {
      const d = Math.hypot(dk.x - playerX, dk.z - playerZ);
      if (d < bestD) {
        bestD = d;
        bestDock = dk;
      }
    }
    const idx = boats.findIndex((b) => b.dockId === bestDock.id);
    const chosenIdx = idx >= 0 ? idx : 0;
    const b = replaceBoatType(
      chosenIdx,
      boatingState.favoriteBoat,
      boatingState.paintColor,
      boatingState.flagStyle,
      boatingState.decorStyle,
      rescuedBabiesCount,
    );
    b.x = bestDock.waterX;
    b.z = bestDock.waterZ;
    b.y = RIVER_WATER_Y + 0.16;
    b.yaw = bestDock.boatYaw;
    b.vx = 0;
    b.vz = 0;
    b.vy = 0;
    b.root.position.set(b.x, b.y, b.z);
    b.root.rotation.y = b.yaw;
    return { dockName: bestDock.name, boat: b };
  };

  const getNearestBoat: BoatsSystem['getNearestBoat'] = (x, z, maxDist = 7.4) => {
    let best: BoatInstance | null = null;
    let bestD = maxDist;
    for (const b of boats) {
      if (b === activeBoat) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best ? { boat: best, dist: bestD } : null;
  };

  const getSeatWorldTransform: BoatsSystem['getSeatWorldTransform'] = (outPos) => {
    if (!activeBoat) return null;
    const seatYOffset = activeBoat.type === 'lilypad' ? 0.32 : activeBoat.type === 'walnut' ? 0.36 : 0.34;
    outPos.set(activeBoat.x, activeBoat.y + seatYOffset, activeBoat.z);
    return {
      yaw: activeBoat.yaw,
      roll: activeBoat.roll,
      speed: Math.hypot(activeBoat.vx, activeBoat.vz),
    };
  };

  const getHudState: BoatsSystem['getHudState'] = () => {
    if (!activeBoat) return null;
    const spec = BOAT_CATALOG[activeBoat.type];
    const speed = Math.hypot(activeBoat.vx, activeBoat.vz);
    const rq = getRiverQuery(activeBoat.x, activeBoat.z);
    const passengerCount =
      activeBoat.passengerGroup?.children.filter((c) => c.visible).length ?? 0;
    return {
      boatId: activeBoat.id,
      boatType: activeBoat.type,
      boatName: spec.name,
      speedKmh: Math.round(speed * 3.2),
      isBoosting: activeBoat.boostFlame?.visible ?? false,
      boostCharge: activeBoat.boostCharge,
      canBoost: spec.hasBoost && activeBoat.boostCharge > 0.08,
      canHopOut: true,
      inRapids: rq.inRapids,
      passengerCount,
      bigAirTimer,
      bigAirXp,
    };
  };

  const update: BoatsSystem['update'] = (
    time,
    dt,
    input,
    playerPos,
    boatingState,
    rescuedBabiesCount,
    callbacks,
  ) => {
    if (bigAirTimer > 0) {
      bigAirTimer = Math.max(0, bigAirTimer - dt);
    }

    // 60-second dock boat respawn check (if a dock has no boat within 16m)
    for (let di = 0; di < RIVER_DOCKS.length; di++) {
      const dk = RIVER_DOCKS[di];
      const hasNearby = boats.some((b) => Math.hypot(b.x - dk.waterX, b.z - dk.waterZ) < 16);
      if (hasNearby) {
        dockEmptyTimers[dk.id] = 0;
      } else {
        dockEmptyTimers[dk.id] += dt;
        if (dockEmptyTimers[dk.id] >= 60) {
          dockEmptyTimers[dk.id] = 0;
          const b = boats.find((inst) => inst.dockId === dk.id && inst !== activeBoat);
          if (b) {
            b.x = dk.waterX;
            b.z = dk.waterZ;
            b.y = RIVER_WATER_Y + 0.16;
            b.yaw = dk.boatYaw;
            b.vx = 0;
            b.vz = 0;
            b.vy = 0;
            b.isAirborne = false;
            b.root.position.set(b.x, b.y, b.z);
            b.root.rotation.y = b.yaw;
          }
        }
      }
    }

    // Gentle realistic bobbing on nearby parked boats (clean, uncluttered water!)
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      if (b === activeBoat) continue;
      const dSq = (b.x - playerPos.x) ** 2 + (b.z - playerPos.z) ** 2;
      if (dSq > 135 * 135) continue;
      const bob = Math.sin(time * 2.2 + i * 1.1) * 0.055;
      b.root.position.set(b.x, RIVER_WATER_Y + 0.16 + bob, b.z);
      b.visualGroup.rotation.z = Math.sin(time * 1.6 + i) * 0.04;
      b.visualGroup.rotation.x = Math.cos(time * 1.8 + i) * 0.03;
      if (b.flagGroup.visible) {
        b.flagCloth.rotation.y = Math.sin(time * 4.8 + i) * 0.24;
      }
    }

    // Active Driven Boat Physics (Smooth agile carving + silky zero-hemorrhage bank gliding!)
    if (activeBoat) {
      const b = activeBoat;
      const spec = BOAT_CATALOG[b.type];
      if (b.lastJumpCooldown > 0) b.lastJumpCooldown = Math.max(0, b.lastJumpCooldown - dt);
      if (b.bankBumpCooldown > 0) b.bankBumpCooldown = Math.max(0, b.bankBumpCooldown - dt);

      const rq = getRiverQuery(b.x, b.z);
      const isBoosting = input.boost && spec.hasBoost && b.boostCharge > 0.05;
      if (isBoosting) {
        b.boostCharge = Math.max(0, b.boostCharge - dt * 0.3);
      } else {
        b.boostCharge = Math.min(1, b.boostCharge + dt * 0.34);
      }

      // Calm, progressive boat steering (smooth, gentle turns without twitchy jerking)
      const isUltraSmoothCarrot = b.type === 'carrot_cruiser';
      const turnInput = Math.sign(input.turn) * Math.pow(Math.min(1, Math.abs(input.turn)), 1.25);
      const targetYawVel =
        turnInput * spec.turnRate * (b.isAirborne ? 0.5 : isUltraSmoothCarrot ? 0.72 : 0.76);
      b.yawVel = THREE.MathUtils.damp(b.yawVel, targetYawVel, isUltraSmoothCarrot ? 7.5 : 6.8, dt);
      b.yaw += b.yawVel * dt;

      const fwdX = Math.sin(b.yaw);
      const fwdZ = Math.cos(b.yaw);
      const rightX = Math.cos(b.yaw);
      const rightZ = -Math.sin(b.yaw);

      // Smooth forward thrust + balanced keel grip for calm, natural carving on water
      const topSpeed = isBoosting ? spec.boostSpeed : spec.maxSpeed;
      const forwardAccel = input.forward >= 0 ? spec.acceleration * 0.88 : spec.acceleration * 0.75;
      const thrust = input.forward * forwardAccel;
      const boostBonus = isBoosting ? spec.acceleration * 0.78 : 0;

      if (!b.isAirborne) {
        const vFwd = b.vx * fwdX + b.vz * fwdZ;
        const vSide = b.vx * rightX + b.vz * rightZ;
        const newVFwd = vFwd + (thrust + boostBonus) * dt;
        // Balanced keel grip avoids both jerky snapping and excessive drifting
        const keelGrip = isUltraSmoothCarrot ? 11.5 : 8.5;
        const dampedVSide = vSide * Math.exp(-dt * keelGrip);

        b.vx = fwdX * newVFwd + rightX * dampedVSide;
        b.vz = fwdZ * newVFwd + rightZ * dampedVSide;

        // Subtle friendly current that never fights the player's steering
        const currentScale = isUltraSmoothCarrot ? 0.45 : 1.0;
        const currentPush = rq.currentSpeed * (rq.inRapids ? 0.16 : 0.08) * currentScale;
        b.vx += rq.tx * currentPush * dt * 1.1;
        b.vz += rq.tz * currentPush * dt * 1.1;

        const dragRate = Math.abs(input.forward) < 0.05 && !isBoosting ? (isUltraSmoothCarrot ? 3.2 : 2.6) : 1.25;
        const drag = Math.exp(-dt * dragRate);
        b.vx *= drag;
        b.vz *= drag;

        const curSpd = Math.hypot(b.vx, b.vz);
        const cap = topSpeed + rq.currentSpeed * 0.25;
        if (curSpd > cap) {
          const s = cap / curSpd;
          b.vx *= s;
          b.vz *= s;
        }
      }

      // Integrate horizontal motion
      b.x += b.vx * dt;
      b.z += b.vz * dt;

      // Unified smooth water containment across River + Pinecrest Lake + Starlight Pond + Side Channel + Sunbeam Mirror Lake + Sunbeam Creek
      // Proactive soft shoreline cushion curves the boat around banks & islands — NEVER stops dead in your tracks!
      const nextQ = getRiverQuery(b.x, b.z);
      let bumpedBank = false;
      const dPond = Math.hypot(b.x - POND_CENTER.x, b.z - POND_CENTER.z);
      const dLake = Math.hypot(b.x - PINECREST_LAKE_CENTER.x, b.z - PINECREST_LAKE_CENTER.z);
      const dSunbeam = Math.hypot(b.x - SUNBEAM_LAKE_CENTER.x, b.z - SUNBEAM_LAKE_CENTER.z);

      const cdx = POND_CHANNEL_END.x - POND_CHANNEL_START.x;
      const cdz = POND_CHANNEL_END.z - POND_CHANNEL_START.z;
      const ct = Math.max(
        0,
        Math.min(1, ((b.x - POND_CHANNEL_START.x) * cdx + (b.z - POND_CHANNEL_START.z) * cdz) / (cdx * cdx + cdz * cdz)),
      );
      const sideChanCx = POND_CHANNEL_START.x + cdx * ct;
      const sideChanCz = POND_CHANNEL_START.z + cdz * ct;
      const distSideChan = Math.hypot(b.x - sideChanCx, b.z - sideChanCz);

      const scdx = SUNBEAM_CREEK_END.x - SUNBEAM_CREEK_START.x;
      const scdz = SUNBEAM_CREEK_END.z - SUNBEAM_CREEK_START.z;
      const sct = Math.max(
        0,
        Math.min(1, ((b.x - SUNBEAM_CREEK_START.x) * scdx + (b.z - SUNBEAM_CREEK_START.z) * scdz) / (scdx * scdx + scdz * scdz)),
      );
      const sunCreekCx = SUNBEAM_CREEK_START.x + scdx * sct;
      const sunCreekCz = SUNBEAM_CREEK_START.z + scdz * sct;
      const distSunCreek = Math.hypot(b.x - sunCreekCx, b.z - sunCreekCz);
      const sunCreekLen = Math.hypot(scdx, scdz) || 1;

      // Signed clearance inside each connected navigable body (> 0 means safely inside water)
      const riverMaxOff = Math.max(2.6, nextQ.halfWidth - 0.85);
      const riverClearance = riverMaxOff - Math.abs(nextQ.signedDist);
      const lakeClearance = PINECREST_LAKE_RADIUS - 0.9 - dLake;
      const sunbeamClearance = SUNBEAM_LAKE_RADIUS - 0.9 - dSunbeam;
      const pondClearance = POND_RADIUS - 0.85 - dPond;
      const sideChanClearance = POND_CHANNEL_HALF_WIDTH - 0.65 - distSideChan;
      const sunCreekClearance = SUNBEAM_CREEK_HALF_WIDTH - 0.6 - distSunCreek;
      const bestWaterClearance = Math.max(
        riverClearance,
        lakeClearance,
        sunbeamClearance,
        pondClearance,
        sideChanClearance,
        sunCreekClearance,
      );

      // Helper: softly glide boat tangent around an island or shoreline without losing momentum!
      const applySoftGlideDeflect = (
        outX: number,
        outZ: number,
        tangentX: number,
        tangentZ: number,
        clearance: number,
        cushionDist: number,
      ) => {
        if (clearance >= cushionDist) return;
        const speedBefore = Math.hypot(b.vx, b.vz);
        const dirSign =
          (b.vx * tangentX + b.vz * tangentZ) !== 0
            ? b.vx * tangentX + b.vz * tangentZ >= 0
              ? 1
              : -1
            : fwdX * tangentX + fwdZ * tangentZ >= 0
              ? 1
              : -1;
        const tx = tangentX * dirSign;
        const tz = tangentZ * dirSign;

        // Soft proactive cushion zone (0 .. cushionDist): gently guides bow & velocity around the obstacle!
        const cushionT = 1 - Math.max(0, clearance) / cushionDist;
        const vIntoEdge = -(b.vx * outX + b.vz * outZ);
        if (vIntoEdge > 0 && speedBefore > 0.4) {
          // Redirect inward velocity smoothly into tangential flow around the obstacle/bank
          const redirect = Math.min(1, cushionT * cushionT * 0.85 + (clearance < 0 ? 1 : 0));
          b.vx += (outX * vIntoEdge + tx * vIntoEdge * 0.52) * redirect * Math.min(1, dt * 11);
          b.vz += (outZ * vIntoEdge + tz * vIntoEdge * 0.52) * redirect * Math.min(1, dt * 11);
        }

        // Smooth bow auto-deflection when approaching edge at an angle so you curve around effortlessly!
        const noseIntoEdge = -(fwdX * outX + fwdZ * outZ);
        if (input.forward > 0.08 && noseIntoEdge > 0.14) {
          const targetYaw = Math.atan2(tx, tz);
          let diff = targetYaw - b.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const steerHelp = (1.6 + cushionT * 2.4) * (Math.abs(input.turn) < 0.25 ? 1.0 : 0.42);
          b.yaw += THREE.MathUtils.clamp(diff, -steerHelp * dt, steerHelp * dt);
        }

        // Hard boundary safety (only if actually past water edge) — preserves 98.5% tangential speed!
        if (clearance < 0) {
          const pen = -clearance;
          const smoothStep = Math.min(pen, Math.max(0.1, pen * Math.min(1, dt * 20)));
          b.x += outX * smoothStep;
          b.z += outZ * smoothStep;

          const vTowardWater = b.vx * outX + b.vz * outZ;
          if (vTowardWater < 0) {
            b.vx -= outX * vTowardWater * 1.02;
            b.vz -= outZ * vTowardWater * 1.02;
            // Convert redirected energy into smooth tangential glide (zero abrupt stopping!)
            const newSpd = Math.hypot(b.vx, b.vz);
            const desiredGlide = Math.min(speedBefore * 0.985, Math.max(newSpd, speedBefore * 0.82));
            if (desiredGlide > newSpd && speedBefore > 0.8) {
              b.vx = tx * desiredGlide;
              b.vz = tz * desiredGlide;
            }
          }
          if (pen > 0.28 && vTowardWater < -2.6) {
            bumpedBank = true;
          }
        }
      };

      // 1) Silky cushion glide around River Island (never snags!)
      const dIsl = Math.hypot(b.x - RIVER_ISLAND_POS.x, b.z - RIVER_ISLAND_POS.z);
      const islMinR = RIVER_ISLAND_RADIUS + 1.25;
      if (!b.isAirborne && dIsl < islMinR + 1.8) {
        const outX = (b.x - RIVER_ISLAND_POS.x) / (dIsl || 1);
        const outZ = (b.z - RIVER_ISLAND_POS.z) / (dIsl || 1);
        applySoftGlideDeflect(outX, outZ, -outZ, outX, dIsl - islMinR, 1.8);
      }

      // 2) Silky cushion glide around Starlight Pond central island
      const pondIslMinR = POND_ISLAND_RADIUS + 1.15;
      if (!b.isAirborne && dPond < pondIslMinR + 1.6) {
        const outX = (b.x - POND_CENTER.x) / (dPond || 1);
        const outZ = (b.z - POND_CENTER.z) / (dPond || 1);
        applySoftGlideDeflect(outX, outZ, -outZ, outX, dPond - pondIslMinR, 1.6);
      }

      // 3) Unified smooth shoreline glide across ALL connected waterways (wider cushion on Googly Carrot Cruiser!)
      const shoreCushion = b.type === 'carrot_cruiser' ? 2.35 : 1.6;
      if (!b.isAirborne && bestWaterClearance < shoreCushion) {
        let inX = 0;
        let inZ = 0;
        let tangentX = nextQ.tx;
        let tangentZ = nextQ.tz;

        if (lakeClearance === bestWaterClearance) {
          inX = (PINECREST_LAKE_CENTER.x - b.x) / (dLake || 1);
          inZ = (PINECREST_LAKE_CENTER.z - b.z) / (dLake || 1);
          tangentX = -inZ;
          tangentZ = inX;
        } else if (sunbeamClearance === bestWaterClearance) {
          inX = (SUNBEAM_LAKE_CENTER.x - b.x) / (dSunbeam || 1);
          inZ = (SUNBEAM_LAKE_CENTER.z - b.z) / (dSunbeam || 1);
          tangentX = -inZ;
          tangentZ = inX;
        } else if (pondClearance === bestWaterClearance) {
          inX = (POND_CENTER.x - b.x) / (dPond || 1);
          inZ = (POND_CENTER.z - b.z) / (dPond || 1);
          tangentX = -inZ;
          tangentZ = inX;
        } else if (sideChanClearance === bestWaterClearance) {
          inX = (sideChanCx - b.x) / (distSideChan || 1);
          inZ = (sideChanCz - b.z) / (distSideChan || 1);
          tangentX = 0;
          tangentZ = -1;
        } else if (sunCreekClearance === bestWaterClearance) {
          inX = (sunCreekCx - b.x) / (distSunCreek || 1);
          inZ = (sunCreekCz - b.z) / (distSunCreek || 1);
          tangentX = scdx / sunCreekLen;
          tangentZ = scdz / sunCreekLen;
        } else {
          const side = nextQ.signedDist >= 0 ? 1 : -1;
          inX = -nextQ.nx * side;
          inZ = -nextQ.nz * side;
        }

        applySoftGlideDeflect(inX, inZ, tangentX, tangentZ, bestWaterClearance, shoreCushion);
      }

      if (bumpedBank && b.bankBumpCooldown <= 0) {
        b.bankBumpCooldown = 0.75;
        if (nextQ.inRapids) rapidsBumped = true;
        callbacks.onSplash(b.x, RIVER_WATER_Y + 0.15, b.z, false);
        callbacks.onBankBump(nextQ.inRapids);
      }

      // Track clean rapids run quest ("Ride the rapids without bumping the bank")
      if (nextQ.inRapids) {
        rapidsTimeClean += dt;
        if (rapidsTimeClean >= 5.2 && !rapidsBumped) {
          rapidsBumped = true; // prevent duplicate fire this stretch
          callbacks.onRapidsClearedClean();
        }
      } else {
        rapidsTimeClean = 0;
        rapidsBumped = false;
      }

      // Check River Jump Ramps & Waterfall Drop Launches (Works smoothly from BOTH directions!)
      if (!b.isAirborne && b.lastJumpCooldown <= 0) {
        const spd = Math.hypot(b.vx, b.vz);
        if (spd > 5.4) {
          for (const rmp of RIVER_JUMP_RAMPS) {
            if (Math.hypot(b.x - rmp.x, b.z - rmp.z) < rmp.radius + 0.45) {
              b.isAirborne = true;
              b.vy = rmp.launchVy + Math.min(3.2, spd * 0.15);
              b.jumpPeakHeight = 0;
              b.jumpRampName = rmp.name;
              b.jumpWasWaterfall = Boolean(rmp.isWaterfallDrop);
              b.lastJumpCooldown = 2.4;
              callbacks.onSplash(b.x, RIVER_WATER_Y + 0.25, b.z, true);
              break;
            }
          }
        }
      }

      // Vertical physics: jump arc vs calm gentle buoyancy (zero seasick bouncing!)
      const baseWaterY = RIVER_WATER_Y + 0.16;
      const spd = Math.hypot(b.vx, b.vz);
      if (b.isAirborne) {
        b.vy -= 18.5 * dt;
        b.y += b.vy * dt;
        b.jumpPeakHeight = Math.max(b.jumpPeakHeight, b.y - baseWaterY);
        if (b.y <= baseWaterY) {
          b.y = baseWaterY;
          b.vy = 0;
          b.isAirborne = false;
          callbacks.onSplash(b.x, RIVER_WATER_Y + 0.2, b.z, true);
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            emitWake(b.x, RIVER_WATER_Y + 0.2, b.z, Math.cos(a) * 4.5, 3.2 + (k % 3), Math.sin(a) * 4.5, 0.72);
          }
          if (b.jumpPeakHeight > 1.2) {
            const xp = b.jumpWasWaterfall ? 45 : 30;
            bigAirTimer = 2.4;
            bigAirXp = xp;
            callbacks.onBigAir(b.jumpRampName ?? 'River Ramp', b.jumpWasWaterfall, xp);
          }
        }
      } else {
        const rapidsBounce = nextQ.inRapids ? Math.sin(time * 8.5) * 0.032 * (1.1 - spec.rapidsStability * 0.45) : 0;
        const bob = Math.sin(time * 2.8) * (0.018 + spec.bounciness * 0.012) + rapidsBounce;
        b.y = THREE.MathUtils.damp(b.y, baseWaterY + bob, 14, dt);
      }

      // Subtle, planted banking into turns (no wobbly tilting!)
      const targetRoll = THREE.MathUtils.clamp(-b.yawVel * Math.min(1, spd / 11) * 0.035, -0.095, 0.095);
      const targetPitch = b.isAirborne
        ? THREE.MathUtils.clamp(-b.vy * 0.036, -0.28, 0.28)
        : isBoosting
          ? -0.065
          : -Math.min(0.035, spd * 0.002);
      b.roll = THREE.MathUtils.damp(b.roll, targetRoll, 12, dt);
      b.pitch = THREE.MathUtils.damp(b.pitch, targetPitch, 11, dt);

      // Gentle charm wiggle on Walnut Shell Tub (subtle & steady, never wobbly)
      if (b.type === 'walnut') {
        const wobbleTarget = (Math.abs(input.turn) > 0.3 || nextQ.inRapids) ? Math.sin(time * 5.2) * 0.035 : 0;
        b.spinWobble = THREE.MathUtils.damp(b.spinWobble, wobbleTarget, 10, dt);
      } else {
        b.spinWobble = 0;
      }

      if (
        !Number.isFinite(b.x) ||
        !Number.isFinite(b.y) ||
        !Number.isFinite(b.z) ||
        !Number.isFinite(b.yaw) ||
        !Number.isFinite(b.vx) ||
        !Number.isFinite(b.vz) ||
        !Number.isFinite(b.vy)
      ) {
        const home = RIVER_DOCKS[0];
        b.x = Number.isFinite(b.x) ? b.x : home.waterX;
        b.z = Number.isFinite(b.z) ? b.z : home.waterZ;
        b.y = RIVER_WATER_Y + 0.16;
        b.yaw = Number.isFinite(b.yaw) ? b.yaw : home.boatYaw;
        b.vx = 0;
        b.vz = 0;
        b.vy = 0;
        b.yawVel = 0;
        b.roll = 0;
        b.pitch = 0;
        b.isAirborne = false;
      }
      b.root.position.set(b.x, b.y, b.z);
      b.root.rotation.y = b.yaw;
      b.visualGroup.rotation.set(b.pitch, b.spinWobble, b.roll);

      // Boat-specific animations: SILKY SMOOTH monotonic paddlePhase (ZERO flickering!)
      if (b.paddleLeft && b.paddleRight) {
        const rowRate = 2.6 + Math.min(18, spd) * 0.36;
        b.paddlePhase = (b.paddlePhase + dt * rowRate) % (Math.PI * 2);
        const amp = Math.min(0.68, spd * 0.06 + 0.14);
        const strokeL = Math.sin(b.paddlePhase) * amp;
        const strokeR = Math.sin(b.paddlePhase + (b.type === 'canoe' ? Math.PI : 0.3)) * amp;
        b.paddleLeft.rotation.x = strokeL;
        b.paddleRight.rotation.x = strokeR;
      }
      if (b.propeller) {
        b.propeller.rotation.z += dt * (8 + spd * 2.2 + (isBoosting ? 24 : 0));
      }
      if (b.boostFlame) {
        b.boostFlame.visible = isBoosting;
        if (isBoosting) {
          b.boostFlame.scale.set(1, 0.85 + Math.sin(time * 36) * 0.25, 1);
        }
      }
      if (b.flagGroup.visible) {
        b.flagCloth.rotation.y = Math.sin(time * 6.5) * (0.22 + Math.min(0.2, spd * 0.01));
      }
      if (b.pinwheelGroup.visible) {
        b.pinwheelBlades.rotation.z -= dt * (2.5 + spd * 0.85);
      }
      if (b.bubblesGroup.visible) {
        b.bubblesGroup.children.forEach((ch, idx) => {
          if (idx === 0) return;
          ch.position.y = 0.45 + idx * 0.16 + Math.sin(time * 4.2 + idx * 1.4) * 0.12;
        });
      }

      // Emit wake foam & spray particles behind moving boat (near player only!)
      if (!b.isAirborne && spd > 2.2) {
        wakeSpawnAccum += dt * (isBoosting ? 36 : 18);
        while (wakeSpawnAccum >= 1) {
          wakeSpawnAccum -= 1;
          const side = wakeCursor % 2 === 0 ? 1 : -1;
          const backX = b.x - fwdX * 1.45 + fwdZ * side * 0.65;
          const backZ = b.z - fwdZ * 1.45 - fwdX * side * 0.65;
          emitWake(
            backX,
            RIVER_WATER_Y + 0.12,
            backZ,
            -fwdX * 1.2 + fwdZ * side * 1.6,
            isBoosting ? 1.85 : 0.9,
            -fwdZ * 1.2 - fwdX * side * 1.6,
            isBoosting ? 0.52 : 0.62,
          );
        }
      }
    }

    // Update pooled wake spray particles
    for (let i = 0; i < wakePool.length; i++) {
      const p = wakePool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 5.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(RIVER_WATER_Y + 0.04, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      const f = p.life / p.maxLife;
      p.mesh.scale.setScalar(0.45 + (1 - f) * 1.35);
    }

    // Keep Lily Pad passenger count synced
    if (activeBoat && activeBoat.passengerGroup) {
      const seats = Math.min(3, rescuedBabiesCount);
      activeBoat.passengerGroup.children.forEach((child, idx) => {
        child.visible = idx < seats;
      });
    }
    void boatingState;
  };

  return {
    group,
    getActiveBoat: () => activeBoat,
    getNearestBoat,
    canHopOutHere,
    enterBoat,
    exitBoat,
    teleportActiveBoatTo,
    spawnFavoriteAtNearestDock,
    applyCustomization,
    getSeatWorldTransform,
    getHudState,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
