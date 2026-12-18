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
  interactLabel: string;
  interactMessage: string;
}

export const PROJECTS_STAND_POS = { x: 11.5, z: 16.5 };
export const MAX_PROJECT_LEVEL = 3;

export function getProjectUpgradeCost(project: VillageProjectDef, nextLevel: number): QuestCost {
  const mult = nextLevel === 2 ? 1.15 : 1.75;
  const out: QuestCost = {};
  if (project.cost.carrots) out.carrots = Math.max(8, Math.round(project.cost.carrots * mult));
  if (project.cost.goldenCarrots) out.goldenCarrots = Math.max(1, Math.round(project.cost.goldenCarrots * (nextLevel === 2 ? 1 : 1.5)));
  if (project.cost.berries) out.berries = Math.max(3, Math.round(project.cost.berries * mult));
  if (project.cost.mushrooms) out.mushrooms = Math.max(2, Math.round(project.cost.mushrooms * mult));
  if (project.cost.apples) out.apples = Math.max(3, Math.round(project.cost.apples * mult));
  if (project.cost.clovers) out.clovers = Math.max(2, Math.round(project.cost.clovers * mult));
  if (nextLevel >= 3) {
    out.goldenCarrots = (out.goldenCarrots ?? 0) + 1;
  }
  return out;
}

export const VILLAGE_PROJECTS: VillageProjectDef[] = [
  {
    id: 'bunny_playground',
    name: 'Baby Bunny Playground',
    tagline: 'A sunny wooden slide, pastel seesaw, stepping logs & festive bunting for the babies.',
    perkLabel: '+15% XP from all activities (+5% per upgrade)',
    locationName: 'North Village Lawn',
    x: -8.5,
    z: -26.5,
    cost: { carrots: 22, berries: 6, clovers: 3 },
    xpReward: 140,
    scoreReward: 380,
    accentHex: '#f06292',
    interactLabel: 'Ride Playground Slide',
    interactMessage: 'Wheee! You zoomed down the sunny playground slide!',
  },
  {
    id: 'bakery_patio',
    name: "Hazel's Bakery Café Patio",
    tagline: 'A striped berry-and-cream awning with cozy café tables, carrot pies & fairy lights.',
    perkLabel: '+25% Order Board XP & Score (+10% per upgrade)',
    locationName: "Beside Hazel's Bakery",
    x: 10.5,
    z: -25.5,
    cost: { carrots: 26, berries: 10, mushrooms: 4 },
    xpReward: 150,
    scoreReward: 420,
    accentHex: '#d95b5b',
    interactLabel: 'Sip Café Carrot Cocoa',
    interactMessage: 'Warm spiced carrot cocoa at Hazel’s sunny patio!',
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
    interactLabel: 'Flutter with Butterflies',
    interactMessage: 'A swirling cloud of pastel butterflies danced around your ears!',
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
    interactLabel: 'Toss a Wish into Well',
    interactMessage: 'Your sparkling wish echoed up from the crystal fountain!',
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
    interactLabel: 'Chime Promenade Lanterns',
    interactMessage: 'The honey-gold lanterns chimed in warm harmony!',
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
    interactLabel: 'Admire Burrow Flower Arch',
    interactMessage: 'Fresh clover blooms fill your burrow doorway with sunshine!',
  },
  {
    id: 'meadow_bandstand',
    name: 'Buttercup Meadow Bandstand',
    tagline: 'A scalloped cream-and-buttercup wooden music gazebo with brass chimes & festival pennants.',
    perkLabel: 'Ring the Bandstand for a cheerful Meadow Sprint Boost!',
    locationName: 'Buttercup Meadows',
    x: 68,
    z: 36,
    cost: { carrots: 28, apples: 6, clovers: 4 },
    xpReward: 175,
    scoreReward: 480,
    accentHex: '#eab308',
    interactLabel: 'Play Meadow Bandstand Tune',
    interactMessage: 'A joyful countryside fiddle melody drifted across Buttercup Meadows!',
  },
  {
    id: 'riverside_gazebo',
    name: 'Westbank Riverside Gazebo',
    tagline: 'An inviting cedar lookout pavilion with hanging windchimes on the far western riverbank.',
    perkLabel: 'Cheers up your travels on the far side of Bramble River (+XP & Boost)',
    locationName: 'Far West Riverbank',
    x: -108,
    z: 18,
    cost: { carrots: 26, berries: 8, mushrooms: 6 },
    xpReward: 190,
    scoreReward: 520,
    accentHex: '#0ea5e9',
    interactLabel: 'Ring Gazebo Windchimes',
    interactMessage: 'Cool river breezes sang through the cedar windchimes!',
  },
  {
    id: 'orchard_cider_press',
    name: 'Orchard Apple Cider Press',
    tagline: 'A rustic timber cider press with stacked apple barrels and warm autumn garlands.',
    perkLabel: 'Press crisp orchard cider anytime for bonus Apples & XP!',
    locationName: 'Blossom Orchard',
    x: 72,
    z: -48,
    cost: { apples: 10, carrots: 24, berries: 6 },
    xpReward: 185,
    scoreReward: 500,
    accentHex: '#e11d48',
    interactLabel: 'Press Fresh Orchard Cider',
    interactMessage: 'Sweet honey-apple cider poured fresh from the press!',
  },
  {
    id: 'starlight_pavilion',
    name: 'Starlight Stargazing Pavilion',
    tagline: 'A shimmering amethyst & gold ridge observatory dome with floating star-lanterns.',
    perkLabel: 'Gaze into the Starlight Dome for a glittering XP & Speed surge!',
    locationName: 'Starlight Ridge',
    x: -88,
    z: 92,
    cost: { goldenCarrots: 2, clovers: 8, mushrooms: 6 },
    xpReward: 225,
    scoreReward: 640,
    accentHex: '#7c3aed',
    interactLabel: 'Gaze from Starlight Pavilion',
    interactMessage: 'Constellations twinkled softly above the Starlight Pavilion!',
  },
];

export interface VillageProjectsSystem {
  outdoorGroup: THREE.Group;
  burrowInteriorGroup: THREE.Group;
  syncBuilt: (builtIds: VillageProjectId[], projectLevels?: Record<string, number>) => void;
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
  const level2Groups = new Map<VillageProjectId, THREE.Group>();
  const level3Groups = new Map<VillageProjectId, THREE.Group>();
  const level3Spinners: THREE.Group[] = [];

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

  let playgroundSwingSeat: THREE.Group | null = null;
  const conservatoryButterflies: Array<{
    group: THREE.Group;
    leftWing: THREE.Object3D;
    rightWing: THREE.Object3D;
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

    // Classic A-frame timber swing set so the bunny can swing!
    const swingFrame = new THREE.Group();
    swingFrame.position.set(1.65, 0, -1.55);
    const sLegGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.085, 2.55, 8));
    [
      [-1.0, -0.42, 0.16],
      [-1.0, 0.42, -0.16],
      [1.0, -0.42, 0.16],
      [1.0, 0.42, -0.16],
    ].forEach(([lx, lz, tilt]) => {
      const leg = new THREE.Mesh(sLegGeo, materials.woodTimber);
      leg.position.set(lx, 1.24, lz);
      leg.rotation.x = tilt;
      leg.castShadow = true;
      swingFrame.add(leg);
    });
    const topBar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.35, 10)),
      materials.woodTimber,
    );
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 2.45, 0);
    topBar.castShadow = true;
    swingFrame.add(topBar);

    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, 2.42, 0);
    const chainGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.65, 6));
    [-0.32, 0.32].forEach((cx) => {
      const ch = new THREE.Mesh(chainGeo, creamMat);
      ch.position.set(cx, -0.82, 0);
      swingPivot.add(ch);
    });
    const seatBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.76, 0.09, 0.34)),
      pastelPinkMat,
    );
    seatBoard.position.set(0, -1.66, 0);
    seatBoard.castShadow = true;
    swingPivot.add(seatBoard);
    swingFrame.add(swingPivot);
    playgroundSwingSeat = swingPivot;
    g.add(swingFrame);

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

    // 14 Unmistakable, intricately patterned 3D Butterflies (Monarch, Blue Morpho, Swallowtail, Luna, Rose)
    const makeButterflyWingTex = (
      primary: string,
      secondary: string,
      border: string,
      spot: string,
    ): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, 128, 128);

      // Upper forewing silhouette
      ctx.beginPath();
      ctx.moveTo(6, 62);
      ctx.bezierCurveTo(16, 10, 96, 2, 118, 26);
      ctx.bezierCurveTo(126, 46, 104, 68, 72, 68);
      ctx.closePath();
      const fg = ctx.createRadialGradient(40, 48, 8, 75, 36, 75);
      fg.addColorStop(0, secondary);
      fg.addColorStop(0.72, primary);
      fg.addColorStop(1, border);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = border;
      ctx.stroke();

      // Lower hindwing silhouette with gentle swallowtail scallop
      ctx.beginPath();
      ctx.moveTo(8, 66);
      ctx.bezierCurveTo(42, 62, 92, 74, 96, 98);
      ctx.bezierCurveTo(96, 118, 68, 124, 48, 114);
      ctx.bezierCurveTo(26, 112, 10, 92, 8, 66);
      ctx.closePath();
      const hg = ctx.createRadialGradient(34, 86, 6, 58, 94, 54);
      hg.addColorStop(0, secondary);
      hg.addColorStop(0.75, primary);
      hg.addColorStop(1, border);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = border;
      ctx.stroke();

      // Wing veins
      ctx.strokeStyle = border;
      ctx.lineWidth = 2.6;
      [
        [10, 58, 102, 24],
        [10, 60, 110, 46],
        [10, 64, 82, 82],
        [10, 68, 66, 108],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      // Bright decorative wing eyespots & edge pearls
      ctx.fillStyle = spot;
      [
        [86, 30, 7],
        [104, 42, 5.5],
        [72, 92, 6.5],
        [52, 104, 4.5],
        [98, 22, 3.8],
      ].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      disposableTex.push(tex);
      return tex;
    };

    const speciesSpecs = [
      { primary: '#ff7b1c', secondary: '#ffbe3d', border: '#1d1614', spot: '#fff7e6' }, // Monarch
      { primary: '#2aa8ff', secondary: '#7de8ff', border: '#14223b', spot: '#e6f9ff' }, // Blue Morpho
      { primary: '#ffd43b', secondary: '#fff29c', border: '#2a2216', spot: '#4fc3f7' }, // Swallowtail
      { primary: '#ff6ba8', secondary: '#ffc2dc', border: '#4a1732', spot: '#fff3f8' }, // Rose Peacock
      { primary: '#56e39f', secondary: '#b8ffda', border: '#1b4735', spot: '#fff8b8' }, // Luna Emerald
    ];

    const speciesMats = speciesSpecs.map((sp) => {
      const tex = makeButterflyWingTex(sp.primary, sp.secondary, sp.border, sp.spot);
      return trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.35,
          roughness: 0.4,
          emissive: new THREE.Color(sp.primary),
          emissiveIntensity: 0.22,
          side: THREE.DoubleSide,
        }),
      );
    });

    const bfBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x261d1c, roughness: 0.5 }));
    const bfWingPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.46, 0.44));
    const bfBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.026, 0.22, 4, 8));
    const bfHeadGeo = trackGeo(new THREE.SphereGeometry(0.036, 8, 8));
    const bfAntGeo = trackGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.14, 5));

    for (let i = 0; i < 14; i++) {
      const bg = new THREE.Group();
      const wMat = speciesMats[i % speciesMats.length];

      // Sculpted thorax/abdomen + head + curved antennae
      const body = new THREE.Mesh(bfBodyGeo, bfBodyMat);
      body.rotation.x = Math.PI / 2;
      const head = new THREE.Mesh(bfHeadGeo, bfBodyMat);
      head.position.set(0, 0.015, 0.14);
      const antL = new THREE.Mesh(bfAntGeo, bfBodyMat);
      antL.position.set(-0.04, 0.06, 0.19);
      antL.rotation.set(0.65, 0, 0.42);
      const antR = new THREE.Mesh(bfAntGeo, bfBodyMat);
      antR.position.set(0.04, 0.06, 0.19);
      antR.rotation.set(0.65, 0, -0.42);
      bg.add(body, head, antL, antR);

      // Hinged Right & Left wing pivots so they flap from the body centerline like real butterflies!
      const rightPivot = new THREE.Group();
      const rw = new THREE.Mesh(bfWingPlaneGeo, wMat);
      rw.rotation.x = -Math.PI / 2;
      rw.position.set(0.22, 0, 0);
      rightPivot.add(rw);

      const leftPivot = new THREE.Group();
      const lw = new THREE.Mesh(bfWingPlaneGeo, wMat);
      lw.rotation.x = -Math.PI / 2;
      lw.scale.x = -1;
      lw.position.set(-0.22, 0, 0);
      leftPivot.add(lw);

      bg.add(leftPivot, rightPivot);
      const bScale = 0.92 + (i % 3) * 0.22;
      bg.scale.setScalar(bScale);
      g.add(bg);
      conservatoryButterflies.push({
        group: bg,
        leftWing: leftPivot,
        rightWing: rightPivot,
        angle: (i / 14) * Math.PI * 2,
        radius: 1.05 + (i % 4) * 0.68,
        speed: 0.55 + (i % 3) * 0.22,
        baseY: 1.35 + (i % 5) * 0.42,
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

  // --- 7. BUTTERCUP MEADOW BANDSTAND (68, 36) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(68, 36);
    g.position.set(68, gy, 36);

    const stage = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.5, 3.85, 0.52, 8)),
      materials.woodPlank,
    );
    stage.position.y = 0.26;
    stage.receiveShadow = true;
    g.add(stage);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.1, 8));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(postGeo, creamMat);
      p.position.set(Math.cos(a) * 3.05, 2.0, Math.sin(a) * 3.05);
      p.castShadow = true;
      g.add(p);
    }
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(4.15, 1.9, 8)),
      pastelYellowMat,
    );
    roof.position.y = 4.45;
    roof.castShadow = true;
    const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
    finial.position.y = 5.65;
    const lectern = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.05, 8)),
      materials.woodTimber,
    );
    lectern.position.y = 1.04;
    const chime = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.5, 0.06, 8, 16)), goldMat);
    chime.position.y = 3.25;
    chime.rotation.x = Math.PI / 2;
    g.add(roof, finial, lectern, chime);

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('meadow_bandstand', g);
  }

  // --- 8. WESTBANK RIVERSIDE GAZEBO (-108, 18) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(-108, 18);
    g.position.set(-108, gy, 18);

    const deck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.2, 3.55, 0.45, 6)),
      materials.woodPlank,
    );
    deck.position.y = 0.22;
    deck.receiveShadow = true;
    g.add(deck);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 8));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(postGeo, materials.woodTimber);
      p.position.set(Math.cos(a) * 2.75, 1.9, Math.sin(a) * 2.75);
      p.castShadow = true;
      g.add(p);
    }
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(3.85, 1.75, 6)),
      skyShingleMat,
    );
    roof.position.y = 4.25;
    roof.castShadow = true;
    const chime = new THREE.Group();
    chime.position.set(0, 3.25, 0);
    const chimeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.04, 8, 16)), goldMat);
    chimeRing.rotation.x = Math.PI / 2;
    chime.add(chimeRing);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.65 + (i % 2) * 0.2, 8)),
        waterJetMat,
      );
      pipe.position.set(Math.cos(a) * 0.32, -0.42, Math.sin(a) * 0.32);
      chime.add(pipe);
    }
    swayingLanterns.push({ group: chime, phase: 2.4 });
    g.add(roof, chime);

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('riverside_gazebo', g);
  }

  // --- 9. ORCHARD APPLE CIDER PRESS (72, -48) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(72, -48);
    g.position.set(72, gy, -48);

    const floor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.2, 0.24, 4.2)),
      materials.stone,
    );
    floor.position.y = 0.12;
    floor.receiveShadow = true;
    g.add(floor);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 3.0, 8));
    [
      [-2.1, -1.6],
      [2.1, -1.6],
      [-2.1, 1.6],
      [2.1, 1.6],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, materials.woodTimber);
      post.position.set(px, 1.6, pz);
      post.castShadow = true;
      g.add(post);
    });
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(3.6, 1.5, 4)),
      berryAwningMat,
    );
    canopy.position.y = 3.85;
    canopy.rotation.y = Math.PI / 4;
    canopy.castShadow = true;
    g.add(canopy);

    // Central oak cider press vat & screw wheel
    const vat = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 1.1, 14)),
      materials.woodPlank,
    );
    vat.position.set(0, 0.78, 0);
    const screw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8)),
      ironMat,
    );
    screw.position.set(0, 1.8, 0);
    const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.06, 8, 16)), goldMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(0, 2.35, 0);
    g.add(vat, screw, wheel);

    // Side apple barrels
    const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.42, 0.82, 12));
    [-1.45, 1.45].forEach((bx) => {
      const b = new THREE.Mesh(barrelGeo, materials.woodTimber);
      b.position.set(bx, 0.65, 0.4);
      const applePile = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), berryAwningMat);
      applePile.position.set(bx, 1.08, 0.4);
      g.add(b, applePile);
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('orchard_cider_press', g);
  }

  // --- 10. STARLIGHT STARGAZING PAVILION (-88, 92) ---
  {
    const g = new THREE.Group();
    const gy = getTerrainHeight(-88, 92);
    g.position.set(-88, gy, 92);

    const amethystMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7c5cd6,
        emissive: 0x3b1f7a,
        emissiveIntensity: 0.4,
        roughness: 0.35,
      }),
    );

    const dais = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.6, 4.1, 0.56, 12)),
      materials.stone,
    );
    dais.position.y = 0.28;
    dais.receiveShadow = true;
    g.add(dais);

    const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 3.25, 10));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pil = new THREE.Mesh(pillarGeo, creamMat);
      pil.position.set(Math.cos(a) * 3.0, 2.15, Math.sin(a) * 3.0);
      pil.castShadow = true;
      g.add(pil);
    }
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(3.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      amethystMat,
    );
    dome.position.y = 3.7;
    const starSpire = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.42, 0)), goldMat);
    starSpire.position.y = 7.45;
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.1, 0.06, 8, 20)), goldMat);
    ring.position.y = 2.15;
    ring.rotation.x = 0.55;
    g.add(dome, starSpire, ring);

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('starlight_pavilion', g);
  }

  // --- Attach Level 2 & Level 3 Visual Upgrade Toppers to ALL 10 Projects ---
  const upgLanternPostGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.35, 8));
  const upgLanternBulbGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
  const upgFlowerGeo = trackGeo(new THREE.SphereGeometry(0.2, 8, 8));
  const upgStarGeo = trackGeo(new THREE.OctahedronGeometry(0.38, 0));
  const upgHaloGeo = trackGeo(new THREE.TorusGeometry(0.68, 0.055, 8, 20));

  for (const def of VILLAGE_PROJECTS) {
    const parent = projectGroups.get(def.id);
    if (!parent) continue;

    // Level 2: Twin festive glowing lantern posts + pastel flower clusters flanking the project
    const lv2 = new THREE.Group();
    const spread = def.id === 'wishing_fountain' ? 2.4 : def.id === 'lantern_promenade' ? 2.8 : 3.6;
    const baseZ = def.id === 'lantern_promenade' ? 9.5 : 0;
    const baseY = def.id === 'lantern_promenade' ? getTerrainHeight(0, 9.5) : 0;
    [-spread, spread].forEach((ox, idx) => {
      const post = new THREE.Mesh(upgLanternPostGeo, materials.woodTimber);
      post.position.set(ox, baseY + 1.18, baseZ);
      const bulb = new THREE.Mesh(upgLanternBulbGeo, lanternGlowMat);
      bulb.position.set(ox, baseY + 2.48, baseZ);
      const fl = new THREE.Mesh(upgFlowerGeo, idx === 0 ? pastelPinkMat : pastelYellowMat);
      fl.position.set(ox, baseY + 0.25, baseZ + 0.42);
      lv2.add(post, bulb, fl);
    });
    lv2.visible = false;
    parent.add(lv2);
    level2Groups.set(def.id, lv2);

    // Level 3: Radiant spinning golden crown star & halo floating proudly above the project!
    const lv3 = new THREE.Group();
    const crestY =
      def.id === 'starlight_pavilion'
        ? 8.2
        : def.id === 'meadow_bandstand' || def.id === 'riverside_gazebo'
          ? 6.3
          : def.id === 'lantern_promenade'
            ? baseY + 4.7
            : 4.55;
    lv3.position.set(0, crestY, baseZ);
    const star = new THREE.Mesh(upgStarGeo, goldMat);
    const halo = new THREE.Mesh(upgHaloGeo, waterJetMat);
    halo.rotation.x = Math.PI / 2.5;
    lv3.add(star, halo);
    lv3.visible = false;
    parent.add(lv3);
    level3Groups.set(def.id, lv3);
    level3Spinners.push(lv3);
  }

  const syncBuilt = (
    builtIds: VillageProjectId[],
    projectLevels: Record<string, number> = {},
  ) => {
    const builtSet = new Set(builtIds);
    projectGroups.forEach((grp, id) => {
      const isBuilt = builtSet.has(id);
      grp.visible = isBuilt;
      if (!popInAnims.has(id)) {
        grp.scale.set(1, 1, 1);
      }
      const lvl = isBuilt ? Math.max(1, projectLevels[id] ?? 1) : 0;
      const lv2 = level2Groups.get(id);
      if (lv2) lv2.visible = lvl >= 2;
      const lv3 = level3Groups.get(id);
      if (lv3) lv3.visible = lvl >= 3;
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
    if (playgroundSwingSeat && projectGroups.get('bunny_playground')?.visible) {
      playgroundSwingSeat.rotation.x = Math.sin(time * 2.1) * 0.26;
    }

    if (projectGroups.get('butterfly_garden')?.visible) {
      for (const b of conservatoryButterflies) {
        const a = b.angle + time * b.speed;
        const x = Math.cos(a) * b.radius;
        const z = Math.sin(a * 2) * b.radius * 0.68;
        const dx = -Math.sin(a) * b.radius;
        const dz = Math.cos(a * 2) * 2 * b.radius * 0.68;
        b.group.position.set(
          x,
          b.baseY + Math.sin(time * 2.6 + b.angle) * 0.28,
          z,
        );
        b.group.rotation.y = Math.atan2(dx, dz);
        b.group.rotation.x = 0.18 + Math.sin(time * 3.1 + b.angle) * 0.1;
        const flap = 0.15 + Math.sin(time * 13 + b.angle * 3) * 0.78;
        b.leftWing.rotation.z = -flap;
        b.rightWing.rotation.z = flap;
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

    for (let i = 0; i < level3Spinners.length; i++) {
      const sp = level3Spinners[i];
      if (!sp.visible) continue;
      sp.rotation.y = time * 1.45 + i;
      sp.children[1].rotation.z = time * 1.2;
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
