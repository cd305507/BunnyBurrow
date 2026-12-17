import * as THREE from 'three';
import { ProceduralMaterialSet } from './materials';
import { QuestCost, VillageProjectId } from './types';
import { getTerrainHeight } from './worldData';

export interface VillageProjectDef {
  id: VillageProjectId;
  name: string;
  tagline: string;
  perkLabel: string;
  locationName: string;
  x: number;
  z: number;
  cost: QuestCost;
  xpReward: number;
  scoreReward: number;
  accentHex: string;
}

export const PROJECTS_STAND_POS = { x: 11.5, z: 16.5 };

export const VILLAGE_PROJECTS: VillageProjectDef[] = [
  {
    id: 'bunny_playground',
    name: 'Baby Bunny Playground',
    tagline: 'A sunny wooden slide, pastel seesaw, stepping logs & festive bunting for the babies.',
    perkLabel: '+15% XP from all activities',
    locationName: 'North Village Lawn',
    x: -8.5,
    z: -26.5,
    cost: { carrots: 22, berries: 6, clovers: 3 },
    xpReward: 140,
    scoreReward: 380,
    accentHex: '#f06292',
  },
  {
    id: 'bakery_patio',
    name: "Hazel's Bakery Café Patio",
    tagline: 'A striped berry-and-cream awning with cozy café tables, carrot pies & fairy lights.',
    perkLabel: '+25% Order Board XP & Score',
    locationName: "Beside Hazel's Bakery",
    x: 10.5,
    z: -25.5,
    cost: { carrots: 26, berries: 10, mushrooms: 4 },
    xpReward: 150,
    scoreReward: 420,
    accentHex: '#d95b5b',
  },
  {
    id: 'butterfly_garden',
    name: 'Butterfly Conservatory',
    tagline: 'Floral vine archways, nectar flowerbeds & fluttering rainbow butterflies.',
    perkLabel: '+1 bonus Clover or Berry on Orders & Events',
    locationName: 'West Cloverfield Lawn',
    x: -26.5,
    z: 18.0,
    cost: { clovers: 6, berries: 8, carrots: 18 },
    xpReward: 155,
    scoreReward: 440,
    accentHex: '#3eb86b',
  },
  {
    id: 'wishing_fountain',
    name: 'Starlight Wishing Well',
    tagline: 'Upgrades the Village Well with a sparkling crystal jet, blossoms & golden wish lanterns.',
    perkLabel: 'Toss a Wish at the Well anytime (+45 XP & Sprint Boost)',
    locationName: 'Center of Cloverfield Square',
    x: 0,
    z: -7,
    cost: { goldenCarrots: 2, clovers: 6, carrots: 20 },
    xpReward: 180,
    scoreReward: 500,
    accentHex: '#3ba6e6',
  },
  {
    id: 'lantern_promenade',
    name: 'Village Lantern Promenade',
    tagline: 'Four warm timber archways hung with swaying honey-gold paper lanterns.',
    perkLabel: '+12% faster movement across Cloverfield Village',
    locationName: 'Cloverfield Square Lanes',
    x: 0,
    z: 9.5,
    cost: { carrots: 30, mushrooms: 8, goldenCarrots: 1 },
    xpReward: 170,
    scoreReward: 460,
    accentHex: '#f2a922',
  },
  {
    id: 'burrow_makeover',
    name: 'Grand Burrow Makeover',
    tagline: 'Flower-box bunting outside & a star-quilt rug, ferns, trophy shelf & star mobile inside!',
    perkLabel: 'Home Burrow Nap speed boost lasts 2x longer',
    locationName: 'Home Burrow (Inside & Out)',
    x: 0,
    z: 18.8,
    cost: { goldenCarrots: 3, carrots: 25, berries: 8, clovers: 5 },
    xpReward: 210,
    scoreReward: 600,
    accentHex: '#8d6ce0',
  },
];

export interface VillageProjectsSystem {
  outdoorGroup: THREE.Group;
  burrowInteriorGroup: THREE.Group;
  syncBuilt: (builtIds: VillageProjectId[]) => void;
  setCanBuild: (canBuild: boolean) => void;
  playBuildCelebration: (projectId: VillageProjectId) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

function makeBlueprintSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#255c8f';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 16; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 16; y < 128; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VILLAGE BUILD', 128, 48);
  ctx.fillStyle = '#ffe58f';
  ctx.font = '800 18px "Nunito", system-ui, sans-serif';
  ctx.fillText('PROJECTS & EVENTS', 128, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVillageProjectsSystem(
  materials: ProceduralMaterialSet,
): VillageProjectsSystem {
  const outdoorGroup = new THREE.Group();
  const burrowInteriorGroup = new THREE.Group();
  const projectGroups = new Map<VillageProjectId, THREE.Group>();

  // Animated handles
  let seesawBeam: THREE.Group | null = null;
  let workshopCraneBoom: THREE.Group | null = null;
  let workshopCraneLoad: THREE.Group | null = null;
  let workshopApexHammer: THREE.Group | null = null;
  let workshopReadyBadge: THREE.Group | null = null;
  let workshopRingMat: THREE.MeshBasicMaterial | null = null;
  let canBuildAny = false;
  let craneCelebrateTimer = 0;
  let craneAngle = 0;
  const popInAnims = new Map<VillageProjectId, number>();

  const conservatoryButterflies: Array<{
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    angle: number;
    radius: number;
    speed: number;
    baseY: number;
  }> = [];
  const wellSparkles: Array<{ mesh: THREE.Mesh; phase: number; radius: number }> = [];
  const swayingLanterns: Array<{ group: THREE.Group; phase: number }> = [];
  let starMobile: THREE.Group | null = null;

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Shared pastel project materials
  const pastelPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.65 }));
  const pastelBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64b5f6, roughness: 0.6 }));
  const blueprintBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2674b8, roughness: 0.55 }),
  );
  const skyShingleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3488cc, roughness: 0.62 }),
  );
  const slateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4e7a, roughness: 0.58 }),
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c6873, metalness: 0.65, roughness: 0.35 }),
  );
  const pastelYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.6 }));
  const pastelMintMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x69d696, roughness: 0.65 }));
  const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8e8, roughness: 0.72 }));
  const berryAwningMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9556d, roughness: 0.7 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffa726,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
  );
  const waterJetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7ce8ff,
      emissive: 0x26b6e8,
      emissiveIntensity: 0.55,
      roughness: 0.15,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd54a,
      emissive: 0x996200,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.78,
    }),
  );

  // --- ALWAYS-VISIBLE CARPENTER'S WORKSHOP & BLUEPRINT PAVILION at PROJECTS_STAND_POS ---
  {
    const workshop = new THREE.Group();
    const sy = getTerrainHeight(PROJECTS_STAND_POS.x, PROJECTS_STAND_POS.z);
    workshop.position.set(PROJECTS_STAND_POS.x, sy, PROJECTS_STAND_POS.z);
    // Face directly inward toward the center of Cloverfield Plaza (0, 0)
    workshop.rotation.y = Math.atan2(-PROJECTS_STAND_POS.x, -PROJECTS_STAND_POS.z);

    // Wide stone terrace floor pad
    const pad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.75, 2.95, 0.16, 22)),
      materials.stone,
    );
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    workshop.add(pad);

    // Timber work deck inset
    const deck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.85, 0.12, 2.9)),
      materials.woodPlank,
    );
    deck.position.set(0, 0.16, -0.05);
    deck.receiveShadow = true;
    workshop.add(deck);

    // 4 sturdy corner timber posts on stone plinths
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.05, 10));
    const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.24, 0.28, 10));
    [
      [-1.72, -1.25],
      [1.72, -1.25],
      [-1.72, 1.15],
      [1.72, 1.15],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, materials.woodTimber);
      post.position.set(px, 1.66, pz);
      post.castShadow = true;
      const plinth = new THREE.Mesh(plinthGeo, materials.stone);
      plinth.position.set(px, 0.28, pz);
      workshop.add(post, plinth);
    });

    // Overhead timber perimeter tie-beams
    const frontBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.75, 0.16, 0.18)),
      materials.woodTimber,
    );
    frontBeam.position.set(0, 3.12, 1.15);
    const backBeam = frontBeam.clone();
    backBeam.position.z = -1.25;
    const sideBeamL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.16, 2.6)),
      materials.woodTimber,
    );
    sideBeamL.position.set(-1.72, 3.12, -0.05);
    const sideBeamR = sideBeamL.clone();
    sideBeamR.position.x = 1.72;
    workshop.add(frontBeam, backBeam, sideBeamL, sideBeamR);

    // Steep sky-blue pitched gable roof (distinct cool sapphire/sky silhouette from afar!)
    const roofSlopeGeo = trackGeo(new THREE.BoxGeometry(4.35, 0.16, 1.98));
    const roofFront = new THREE.Mesh(roofSlopeGeo, skyShingleMat);
    roofFront.position.set(0, 3.68, 0.68);
    roofFront.rotation.x = 0.54;
    roofFront.castShadow = true;
    const roofBack = new THREE.Mesh(roofSlopeGeo, skyShingleMat);
    roofBack.position.set(0, 3.68, -0.78);
    roofBack.rotation.x = -0.54;
    roofBack.castShadow = true;

    // Cream & navy trim stripes along roof eaves for crisp readability
    const eaveTrimGeo = trackGeo(new THREE.BoxGeometry(4.42, 0.14, 0.14));
    const eaveFront = new THREE.Mesh(eaveTrimGeo, creamMat);
    eaveFront.position.set(0, 3.16, 1.56);
    const eaveBack = new THREE.Mesh(eaveTrimGeo, creamMat);
    eaveBack.position.set(0, 3.16, -1.66);

    const ridgeBeam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 4.46, 10)),
      slateTrimMat,
    );
    ridgeBeam.rotation.z = Math.PI / 2;
    ridgeBeam.position.set(0, 4.22, -0.05);
    workshop.add(roofFront, roofBack, eaveFront, eaveBack, ridgeBeam);

    // Tall readable blueprint fascia sign mounted proud of front roof eave (100% unobstructed!)
    const bpTex = makeBlueprintSignTexture();
    disposableTex.push(bpTex);
    const bpMat = trackMat(new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.45 }));
    const signFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 0.96, 0.14)),
      slateTrimMat,
    );
    signFrame.position.set(0, 3.24, 1.66);
    signFrame.castShadow = true;
    const signFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.8, 0.05)), bpMat);
    signFace.position.set(0, 3.24, 1.74);
    workshop.add(signFrame, signFace);

    // --- 5.8m TALL ROTATING TIMBER CRANE TOWER (unmistakable skyline landmark!) ---
    const craneX = 1.65;
    const craneZ = -1.1;
    const mastBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.55, 10)),
      materials.stone,
    );
    mastBase.position.set(craneX, 0.42, craneZ);
    const mastPole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.17, 5.25, 10)),
      materials.woodTimber,
    );
    mastPole.position.set(craneX, 2.85, craneZ);
    mastPole.castShadow = true;
    // Iron reinforcement collars on crane mast
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10));
    [1.8, 3.4, 4.9].forEach((cy) => {
      const collar = new THREE.Mesh(collarGeo, ironMat);
      collar.position.set(craneX, cy, craneZ);
      workshop.add(collar);
    });
    workshop.add(mastBase, mastPole);

    // Rotating crane jib assembly at y = 5.25m
    const craneBoom = new THREE.Group();
    craneBoom.position.set(craneX, 5.25, craneZ);

    const jibArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.25, 0.18, 0.18)),
      materials.woodTimber,
    );
    jibArm.position.set(0.68, 0.1, 0);
    jibArm.castShadow = true;
    const jibBrace = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.45, 0.12, 0.12)),
      materials.woodTimber,
    );
    jibBrace.position.set(0.55, -0.35, 0);
    jibBrace.rotation.z = 0.58;
    const counterWeight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.52, 0.44, 0.44)),
      slateTrimMat,
    );
    counterWeight.position.set(-0.92, 0.06, 0);
    const pulleyWheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14)),
      goldMat,
    );
    pulleyWheel.rotation.x = Math.PI / 2;
    pulleyWheel.position.set(2.18, 0.02, 0);
    craneBoom.add(jibArm, jibBrace, counterWeight, pulleyWheel);

    // Hanging rope & strapped lumber bundle swinging from jib tip
    const craneLoad = new THREE.Group();
    craneLoad.position.set(2.18, -0.06, 0);
    const rope = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1.55, 6)),
      creamMat,
    );
    rope.position.y = -0.78;
    const hook = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.11, 0.032, 8, 12, Math.PI * 1.45)),
      ironMat,
    );
    hook.position.y = -1.58;
    const timberPlankGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.22));
    [-0.12, 0.12].forEach((lz) => {
      const plank = new THREE.Mesh(timberPlankGeo, materials.woodPlank);
      plank.position.set(0, -1.78, lz);
      plank.castShadow = true;
      craneLoad.add(plank);
    });
    const topPlank = new THREE.Mesh(timberPlankGeo, materials.woodPlank);
    topPlank.position.set(0, -1.64, 0);
    const strap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.34, 0.52)),
      goldMat,
    );
    strap.position.set(0, -1.72, 0);
    craneLoad.add(rope, hook, topPlank, strap);
    craneBoom.add(craneLoad);

    // Spinning Golden Carpenter's Hammer Finial at top of crane mast (y = 5.85m)
    const apexHammer = new THREE.Group();
    apexHammer.position.set(0, 0.62, 0);
    const hStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 8)),
      goldMat,
    );
    const hHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.24, 0.22)),
      goldMat,
    );
    hHead.position.set(0, 0.28, 0);
    const hHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.42, 0.04, 8, 18)),
      pastelBlueMat,
    );
    hHalo.position.set(0, 0.18, 0);
    apexHammer.add(hStem, hHead, hHalo);
    craneBoom.add(apexHammer);

    workshop.add(craneBoom);
    workshopCraneBoom = craneBoom;
    workshopCraneLoad = craneLoad;
    workshopApexHammer = apexHammer;

    // --- MASTER ARCHITECT DRAFTING TABLE + 3D MINIATURE VILLAGE DIORAMA ---
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0, 0.22, 0.42);
    const tLegGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.92, 0.12));
    [
      [-0.86, -0.4],
      [0.86, -0.4],
      [-0.86, 0.4],
      [0.86, 0.4],
    ].forEach(([tx, tz]) => {
      const leg = new THREE.Mesh(tLegGeo, materials.woodTimber);
      leg.position.set(tx, 0.46, tz);
      leg.castShadow = true;
      tableGroup.add(leg);
    });
    const tableTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, 0.12, 1.15)),
      materials.woodPlank,
    );
    tableTop.position.set(0, 0.94, 0);
    tableTop.rotation.x = 0.16;
    tableTop.castShadow = true;
    tableGroup.add(tableTop);

    // Unrolled blueprint sheet on table
    const sheet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 0.025, 0.88)),
      blueprintBlueMat,
    );
    sheet.position.set(0, 1.01, 0.01);
    sheet.rotation.x = 0.16;
    tableGroup.add(sheet);

    // Tiny 3D miniature village diorama perched on the blueprint!
    const miniHouse = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.24)),
      creamMat,
    );
    miniHouse.position.set(-0.42, 1.15, -0.05);
    const miniRoof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.21, 0.18, 4)),
      berryAwningMat,
    );
    miniRoof.position.set(-0.42, 1.34, -0.05);
    miniRoof.rotation.y = Math.PI / 4;
    const miniWell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10)),
      waterJetMat,
    );
    miniWell.position.set(0.08, 1.11, 0.02);
    const miniTreeTrunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 6)),
      materials.woodTimber,
    );
    miniTreeTrunk.position.set(0.48, 1.1, -0.08);
    const miniTreeTop = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.13, 8, 8)),
      pastelMintMat,
    );
    miniTreeTop.position.set(0.48, 1.24, -0.08);
    // Miniature golden hammer resting on corner of drafting desk
    const deskHammerHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8)),
      materials.woodTimber,
    );
    deskHammerHandle.rotation.set(0.2, 0, 1.1);
    deskHammerHandle.position.set(0.72, 1.04, 0.28);
    const deskHammerHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.09, 0.09)),
      goldMat,
    );
    deskHammerHead.position.set(0.84, 1.08, 0.24);
    tableGroup.add(
      miniHouse,
      miniRoof,
      miniWell,
      miniTreeTrunk,
      miniTreeTop,
      deskHammerHandle,
      deskHammerHead,
    );
    workshop.add(tableGroup);

    // --- LEFT SIDE: CARPENTER'S SAWHORSE + LUMBER STACK + TOOL RACK ---
    const sawhorse = new THREE.Group();
    sawhorse.position.set(-1.32, 0.22, -0.52);
    sawhorse.rotation.y = 0.24;
    const shBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 0.12, 0.16)),
      materials.woodTimber,
    );
    shBeam.position.y = 0.62;
    const shPlank = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.48, 0.08, 0.34)),
      materials.woodPlank,
    );
    shPlank.position.set(0.06, 0.72, 0);
    shPlank.castShadow = true;
    const shLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.68, 0.08));
    [
      [-0.44, -0.18, 0.22],
      [-0.44, 0.18, -0.22],
      [0.44, -0.18, 0.22],
      [0.44, 0.18, -0.22],
    ].forEach(([lx, lz, tilt]) => {
      const l = new THREE.Mesh(shLegGeo, materials.woodTimber);
      l.position.set(lx, 0.32, lz);
      l.rotation.x = tilt;
      sawhorse.add(l);
    });
    sawhorse.add(shBeam, shPlank);
    workshop.add(sawhorse);

    // Stacked round timber logs outside left edge
    const logGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.17, 1.28, 10));
    [
      [-2.18, 0.28, 0.1],
      [-2.18, 0.28, 0.44],
      [-2.18, 0.56, 0.27],
    ].forEach(([lx, ly, lz]) => {
      const log = new THREE.Mesh(logGeo, materials.woodTimber);
      log.rotation.z = Math.PI / 2;
      log.position.set(lx, ly, lz);
      log.castShadow = true;
      workshop.add(log);
    });

    // --- RIGHT SIDE: BLUEPRINT SCROLL BARREL ---
    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.38, 0.32, 0.72, 12)),
      materials.woodPlank,
    );
    barrel.position.set(1.38, 0.56, 0.45);
    barrel.castShadow = true;
    const barrelBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.36, 0.03, 8, 16)),
      ironMat,
    );
    barrelBand.rotation.x = Math.PI / 2;
    barrelBand.position.set(1.38, 0.76, 0.45);
    workshop.add(barrel, barrelBand);
    const scrollGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 10));
    [
      [1.28, 0.98, 0.38, 0.18, 0.12],
      [1.46, 1.02, 0.42, -0.15, 0.08],
      [1.36, 0.96, 0.56, 0.06, -0.2],
    ].forEach(([sx, sy, sz, rx, rz]) => {
      const sc = new THREE.Mesh(scrollGeo, pastelBlueMat);
      sc.position.set(sx, sy, sz);
      sc.rotation.set(rx, 0, rz);
      workshop.add(sc);
    });

    // Floating Ready-to-Build Badge above front gable (glows when player can build a project!)
    const readyBadge = new THREE.Group();
    readyBadge.position.set(0, 4.75, 0.6);
    const badgeCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), goldMat);
    const badgeHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.44, 0.04, 8, 20)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x7ce8ff,
          transparent: true,
          opacity: 0.85,
        }),
      ),
    );
    readyBadge.add(badgeCore, badgeHalo);
    readyBadge.visible = false;
    workshop.add(readyBadge);
    workshopReadyBadge = readyBadge;

    // Ground interact beacon ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x3fa7e8,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
      }),
    );
    workshopRingMat = ringMat;
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.85, 3.16, 32)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    workshop.add(ring);

    outdoorGroup.add(workshop);
  }

  // --- 1. BABY BUNNY PLAYGROUND (-8.5, -26.5) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(-8.5, -26.5);
    g.position.set(-8.5, gy, -26.5);

    // Soft clover-mint ground pad
    const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.6, 0.1, 20)), pastelMintMat);
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    g.add(pad);

    // Cozy wooden slide tower
    const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.8, 1.4)), materials.woodPlank);
    tower.position.set(-1.5, 0.9, -0.9);
    tower.castShadow = true;
    g.add(tower);

    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.3, 0.95, 4)), pastelPinkMat);
    roof.position.set(-1.5, 2.35, -0.9);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    const slideRamp = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.12, 2.4)),
      pastelYellowMat,
    );
    slideRamp.position.set(-1.5, 0.95, 0.65);
    slideRamp.rotation.x = 0.62;
    slideRamp.castShadow = true;
    g.add(slideRamp);

    // Animated pastel seesaw
    const fulcrum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.32, 0.55, 10)),
      materials.woodTimber,
    );
    fulcrum.position.set(1.5, 0.3, 0.3);
    g.add(fulcrum);

    seesawBeam = new THREE.Group();
    seesawBeam.position.set(1.5, 0.58, 0.3);
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 0.45)), pastelBlueMat);
    plank.castShadow = true;
    const seatL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.16, 0.48)), pastelPinkMat);
    seatL.position.set(-1.15, 0.1, 0);
    const seatR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.16, 0.48)), pastelYellowMat);
    seatR.position.set(1.15, 0.1, 0);
    seesawBeam.add(plank, seatL, seatR);
    g.add(seesawBeam);

    // 4 Hopping stepping logs
    const logGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 0.42, 10));
    [
      [-0.2, 2.3, 0.35],
      [0.8, 2.6, 0.48],
      [1.8, 2.2, 0.38],
      [2.6, 1.5, 0.52],
    ].forEach(([lx, lz, h]) => {
      const log = new THREE.Mesh(logGeo, materials.woodTimber);
      log.position.set(lx, h * 0.5, lz);
      log.scale.y = h / 0.42;
      log.castShadow = true;
      g.add(log);
    });

    // Bunting poles with colorful flags
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 8));
    const flagGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.32, 3));
    const flagMats = [pastelPinkMat, pastelYellowMat, pastelBlueMat, pastelMintMat];
    [-3.1, 3.1].forEach((px) => {
      const pole = new THREE.Mesh(poleGeo, materials.woodTimber);
      pole.position.set(px, 1.35, -2.2);
      g.add(pole);
    });
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8;
      const fx = -3.1 + t * 6.2;
      const sag = Math.sin(t * Math.PI) * 0.42;
      const flag = new THREE.Mesh(flagGeo, flagMats[i % flagMats.length]);
      flag.position.set(fx, 2.55 - sag, -2.2);
      flag.rotation.z = Math.PI;
      g.add(flag);
    }

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('bunny_playground', g);
  }

  // --- 2. HAZEL'S BAKERY CAFÉ PATIO (10.5, -25.5) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(10.5, -25.5);
    g.position.set(10.5, gy, -25.5);
    g.rotation.y = -0.35;

    // Warm wooden patio deck
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.16, 4.4)), materials.woodPlank);
    deck.position.y = 0.08;
    deck.receiveShadow = true;
    g.add(deck);

    // 4 Pergola posts + striped berry & cream canopy
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.9, 8));
    [
      [-2.4, -1.8],
      [2.4, -1.8],
      [-2.4, 1.8],
      [2.4, 1.8],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, materials.woodTimber);
      post.position.set(px, 1.5, pz);
      post.castShadow = true;
      g.add(post);
    });

    const stripeGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.12, 4.1));
    for (let i = 0; i < 7; i++) {
      const stripe = new THREE.Mesh(stripeGeo, i % 2 === 0 ? berryAwningMat : creamMat);
      stripe.position.set(-2.25 + i * 0.75, 2.98, 0);
      stripe.castShadow = true;
      g.add(stripe);
    }

    // Two cozy café tables with carrot pies & pastel chairs
    const tableTopGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 14));
    const tableLegGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.16, 0.78, 8));
    const pieGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12));
    const stoolGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.22, 0.46, 10));
    [-1.25, 1.25].forEach((tx) => {
      const leg = new THREE.Mesh(tableLegGeo, materials.woodTimber);
      leg.position.set(tx, 0.46, 0);
      const top = new THREE.Mesh(tableTopGeo, creamMat);
      top.position.set(tx, 0.88, 0);
      top.castShadow = true;
      const pie = new THREE.Mesh(pieGeo, pastelYellowMat);
      pie.position.set(tx, 0.99, 0);
      g.add(leg, top, pie);

      [-0.85, 0.85].forEach((sx) => {
        const stool = new THREE.Mesh(stoolGeo, pastelPinkMat);
        stool.position.set(tx + sx, 0.31, 0.25);
        g.add(stool);
      });
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('butterfly_garden', new THREE.Group()); // placeholder overwritten below
    projectGroups.set('bakery_patio', g);
  }

  // --- 3. BUTTERFLY CONSERVATORY GARDEN (-26.5, 18.0) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(-26.5, 18.0);
    g.position.set(-26.5, gy, 18.0);

    // Circular floral garden border
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.6, 0.28, 8, 24)), materials.stone);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.18;
    g.add(ring);

    // Two crossed leafy floral trellises
    const archGeo = trackGeo(new THREE.TorusGeometry(2.6, 0.14, 8, 20, Math.PI));
    const arch1 = new THREE.Mesh(archGeo, pastelMintMat);
    arch1.position.y = 0.2;
    const arch2 = new THREE.Mesh(archGeo, pastelMintMat);
    arch2.position.y = 0.2;
    arch2.rotation.y = Math.PI / 2;
    g.add(arch1, arch2);

    // Sculpted birdbath centerpiece
    const pedestal = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 1.25, 10)),
      materials.stone,
    );
    pedestal.position.y = 0.62;
    const basin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.85, 0.45, 0.28, 14)),
      materials.stone,
    );
    basin.position.y = 1.25;
    const bathWater = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 14)),
      waterJetMat,
    );
    bathWater.position.y = 1.38;
    g.add(pedestal, basin, bathWater);

    // Lush blossoms around the ring
    const flowerGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 8));
    const fMats = [pastelPinkMat, pastelYellowMat, pastelBlueMat];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const fl = new THREE.Mesh(flowerGeo, fMats[i % fMats.length]);
      fl.position.set(Math.cos(a) * 3.1, 0.35, Math.sin(a) * 3.1);
      g.add(fl);
    }

    // 8 Animated fluttering butterflies orbiting the garden
    const wingGeo = trackGeo(new THREE.CircleGeometry(0.16, 8));
    const bMats = [
      trackMat(new THREE.MeshBasicMaterial({ color: 0xff85c0, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x74d8ff, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xc299ff, side: THREE.DoubleSide })),
    ];
    for (let i = 0; i < 8; i++) {
      const bg = new THREE.Group();
      const mat = bMats[i % bMats.length];
      const lw = new THREE.Mesh(wingGeo, mat);
      lw.position.x = -0.1;
      const rw = new THREE.Mesh(wingGeo, mat);
      rw.position.x = 0.1;
      bg.add(lw, rw);
      g.add(bg);
      conservatoryButterflies.push({
        group: bg,
        leftWing: lw,
        rightWing: rw,
        angle: (i / 8) * Math.PI * 2,
        radius: 1.3 + (i % 3) * 0.75,
        speed: 0.7 + (i % 3) * 0.28,
        baseY: 1.55 + (i % 4) * 0.38,
      });
    }

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('butterfly_garden', g);
  }

  // --- 4. STARLIGHT WISHING WELL UPGRADE (0, -7) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(0, -7);
    g.position.set(0, gy, -7);

    // Sparkling turquoise fountain jet & crystal lotus atop the well basin
    const waterPool = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.08, 1.08, 0.1, 18)),
      waterJetMat,
    );
    waterPool.position.y = 1.06;
    const jet = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.28, 1.15, 12)),
      waterJetMat,
    );
    jet.position.y = 1.58;
    const crown = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), goldMat);
    crown.position.y = 2.25;
    g.add(waterPool, jet, crown);

    // Wreath of pastel blossoms encircling the well wall
    const blossomGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 8));
    const bMats = [pastelPinkMat, pastelYellowMat, pastelBlueMat];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bl = new THREE.Mesh(blossomGeo, bMats[i % bMats.length]);
      bl.position.set(Math.cos(a) * 1.48, 0.92, Math.sin(a) * 1.48);
      g.add(bl);
    }

    // Orbiting wish sparkles
    const spGeo = trackGeo(new THREE.OctahedronGeometry(0.1, 0));
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(spGeo, goldMat);
      g.add(sp);
      wellSparkles.push({ mesh: sp, phase: (i / 6) * Math.PI * 2, radius: 1.65 });
    }

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('wishing_fountain', g);
  }

  // --- 5. VILLAGE LANTERN PROMENADE (4 warm glowing archways) ---
  {
    const g = new THREE.Group();
    const archSpots: Array<{ x: number; z: number; rotY: number }> = [
      { x: 0, z: 9.5, rotY: 0 },
      { x: 0, z: -19.5, rotY: 0 },
      { x: -15.5, z: -7, rotY: Math.PI / 2 },
      { x: 10.5, z: -4.2, rotY: Math.PI / 2 },
    ];
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 3.6, 8));
    const beamGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.22, 0.26));
    const lanternGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 10));
    lanternGeo.scale(1, 1.25, 1);

    archSpots.forEach((spot, idx) => {
      const ag = new THREE.Group();
      ag.position.set(spot.x, getTerrainHeight(spot.x, spot.z), spot.z);
      ag.rotation.y = spot.rotY;

      [-2.0, 2.0].forEach((px) => {
        const post = new THREE.Mesh(postGeo, materials.woodTimber);
        post.position.set(px, 1.8, 0);
        post.castShadow = true;
        ag.add(post);
      });
      const beam = new THREE.Mesh(beamGeo, materials.woodTimber);
      beam.position.set(0, 3.55, 0);
      beam.castShadow = true;
      ag.add(beam);

      [-1.1, 0, 1.1].forEach((lx, lIdx) => {
        const lg = new THREE.Group();
        lg.position.set(lx, 3.45, 0);
        const bulb = new THREE.Mesh(lanternGeo, lanternGlowMat);
        bulb.position.y = -0.38;
        lg.add(bulb);
        ag.add(lg);
        swayingLanterns.push({ group: lg, phase: idx * 1.3 + lIdx * 0.9 });
      });

      g.add(ag);
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('lantern_promenade', g);
  }

  // --- 6. GRAND HOME BURROW MAKEOVER (Outdoor Welcome Arch + Indoor Decor) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(0, 18.8);
    g.position.set(0, gy, 18.8);

    // Outdoor welcome flower arch & planter boxes framing Home Burrow door
    const arch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.2, 0.14, 8, 22, Math.PI)),
      pastelMintMat,
    );
    arch.position.y = 0.4;
    g.add(arch);

    const boxGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.45, 0.55));
    const flowerGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 8));
    [-2.1, 2.1].forEach((bx) => {
      const box = new THREE.Mesh(boxGeo, materials.woodPlank);
      box.position.set(bx, 0.24, 0);
      g.add(box);
      [-0.28, 0, 0.28].forEach((fx, fi) => {
        const fl = new THREE.Mesh(
          flowerGeo,
          fi === 0 ? pastelPinkMat : fi === 1 ? pastelYellowMat : pastelBlueMat,
        );
        fl.position.set(bx + fx, 0.56, 0);
        g.add(fl);
      });
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('burrow_makeover', g);

    // Interior Home Burrow makeover group (attached when inside Home Burrow!)
    const rug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.85, 2.85, 0.03, 24)),
      pastelPinkMat,
    );
    rug.position.set(0, 0.03, 0.4);
    const rugInner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 0.04, 24)),
      pastelYellowMat,
    );
    rugInner.position.set(0, 0.035, 0.4);
    burrowInteriorGroup.add(rug, rugInner);

    // Two lush potted indoor ferns
    const potGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.28, 0.46, 10));
    const leafGeo = trackGeo(new THREE.SphereGeometry(0.45, 10, 8));
    [
      [-4.6, 2.6],
      [4.6, 2.6],
    ].forEach(([px, pz]) => {
      const pot = new THREE.Mesh(potGeo, berryAwningMat);
      pot.position.set(px, 0.24, pz);
      const foliage = new THREE.Mesh(leafGeo, pastelMintMat);
      foliage.position.set(px, 0.72, pz);
      burrowInteriorGroup.add(pot, foliage);
    });

    // Rotating hanging star mobile overhead
    starMobile = new THREE.Group();
    starMobile.position.set(0, 3.85, 0.2);
    const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.04, 8, 20)), goldMat);
    hoop.rotation.x = Math.PI / 2;
    starMobile.add(hoop);
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.16, 0));
    const sMats = [goldMat, pastelPinkMat, pastelBlueMat, pastelYellowMat];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const st = new THREE.Mesh(starGeo, sMats[i]);
      st.position.set(Math.cos(a) * 0.92, -0.35 - (i % 2) * 0.2, Math.sin(a) * 0.92);
      starMobile.add(st);
    }
    burrowInteriorGroup.add(starMobile);
    burrowInteriorGroup.visible = false;
  }

  const syncBuilt = (builtIds: VillageProjectId[]) => {
    const builtSet = new Set(builtIds);
    projectGroups.forEach((grp, id) => {
      grp.visible = builtSet.has(id);
      if (!popInAnims.has(id)) {
        grp.scale.set(1, 1, 1);
      }
    });
    burrowInteriorGroup.visible = builtSet.has('burrow_makeover');
  };

  const setCanBuild = (canBuild: boolean) => {
    canBuildAny = canBuild;
    if (workshopReadyBadge) {
      workshopReadyBadge.visible = canBuild;
    }
  };

  const playBuildCelebration = (projectId: VillageProjectId) => {
    craneCelebrateTimer = 3.2;
    const grp = projectGroups.get(projectId);
    if (grp) {
      grp.visible = true;
      grp.scale.set(0.25, 0.05, 0.25);
      popInAnims.set(projectId, 0);
    }
  };

  const update = (time: number, dt: number) => {
    // Animate Carpenter's Workshop crane jib, swinging lumber bundle, & golden hammer apex
    if (craneCelebrateTimer > 0) {
      craneCelebrateTimer = Math.max(0, craneCelebrateTimer - dt);
    }
    const craneSpeed = craneCelebrateTimer > 0 ? 1.85 : 0.28;
    craneAngle += dt * craneSpeed;
    if (workshopCraneBoom) {
      workshopCraneBoom.rotation.y =
        craneCelebrateTimer > 0 ? craneAngle : Math.sin(craneAngle) * 0.72;
    }
    if (workshopCraneLoad) {
      const swingAmp = craneCelebrateTimer > 0 ? 0.22 : 0.07;
      workshopCraneLoad.rotation.z = Math.sin(time * 2.4) * swingAmp;
      workshopCraneLoad.rotation.x = Math.cos(time * 1.9) * swingAmp * 0.6;
    }
    if (workshopApexHammer) {
      workshopApexHammer.rotation.y = time * (craneCelebrateTimer > 0 ? 4.5 : 1.15);
    }
    if (workshopReadyBadge && canBuildAny) {
      workshopReadyBadge.rotation.y = time * 1.75;
      workshopReadyBadge.position.y = 4.75 + Math.sin(time * 3.2) * 0.16;
    }
    if (workshopRingMat) {
      workshopRingMat.opacity = canBuildAny
        ? 0.56 + Math.sin(time * 3.8) * 0.22
        : 0.3;
      workshopRingMat.color.setHex(canBuildAny ? 0x58d4ff : 0x3fa7e8);
    }

    // Smooth elastic pop-in construction animation for newly built projects!
    if (popInAnims.size > 0) {
      popInAnims.forEach((progress, id) => {
        const next = Math.min(1, progress + dt * 1.05);
        const grp = projectGroups.get(id);
        if (grp) {
          // Elastic ease-out overshoot so new structures spring joyfully into the world
          const s =
            next >= 1
              ? 1
              : 1 +
                Math.pow(2, -9 * next) * Math.sin((next * 10 - 0.75) * ((2 * Math.PI) / 3)) * 0.45 -
                (1 - next) * (1 - next) * 0.92;
          const clamped = Math.max(0.05, s);
          grp.scale.set(
            THREE.MathUtils.lerp(0.65, 1, Math.min(1, next * 1.4)),
            clamped,
            THREE.MathUtils.lerp(0.65, 1, Math.min(1, next * 1.4)),
          );
        }
        if (next >= 1) {
          if (grp) grp.scale.set(1, 1, 1);
          popInAnims.delete(id);
        } else {
          popInAnims.set(id, next);
        }
      });
    }

    if (seesawBeam && projectGroups.get('bunny_playground')?.visible) {
      seesawBeam.rotation.z = Math.sin(time * 1.8) * 0.24;
    }

    if (projectGroups.get('butterfly_garden')?.visible) {
      for (const b of conservatoryButterflies) {
        const a = b.angle + time * b.speed;
        b.group.position.set(
          Math.cos(a) * b.radius,
          b.baseY + Math.sin(time * 2.5 + b.angle) * 0.25,
          Math.sin(a * 2) * b.radius * 0.65,
        );
        b.group.rotation.y = -a;
        const flap = Math.sin(time * 16 + b.angle) * 0.72;
        b.leftWing.rotation.y = flap;
        b.rightWing.rotation.y = -flap;
      }
    }

    if (projectGroups.get('wishing_fountain')?.visible) {
      for (const s of wellSparkles) {
        const a = time * 1.4 + s.phase;
        s.mesh.position.set(
          Math.cos(a) * s.radius,
          1.45 + Math.sin(time * 2.8 + s.phase) * 0.45,
          Math.sin(a) * s.radius,
        );
        s.mesh.rotation.y = time * 2.5;
      }
    }

    if (projectGroups.get('lantern_promenade')?.visible) {
      for (const l of swayingLanterns) {
        l.group.rotation.z = Math.sin(time * 1.7 + l.phase) * 0.08;
      }
    }

    if (starMobile && burrowInteriorGroup.visible) {
      starMobile.rotation.y = time * 0.6;
    }
  };

  return {
    outdoorGroup,
    burrowInteriorGroup,
    syncBuilt,
    setCanBuild,
    playBuildCelebration,
    update,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTex.forEach((t) => t.dispose());
    },
  };
}
