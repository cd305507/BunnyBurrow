import * as THREE from 'three';
import {
  FISH_BY_ID,
  FISHING_RODS,
  FREE_ROD_STANDS,
} from './fishingData';
import {
  FishingWaterBody,
  PINECREST_LAKE_CENTER,
  RIVER_WATER_Y,
  STARLIGHT_POND_CENTER,
  SUNBEAM_LAKE_CENTER,
  sampleRiverPoint,
} from './riverData';
import { FishingHotspotMapPin, FishingRodId } from './types';
import { getTerrainHeight } from './worldData';

export interface ActiveHotspot {
  id: string;
  x: number;
  z: number;
  radius: number;
  waterBody: FishingWaterBody;
  group: THREE.Group;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  sparkle: THREE.Mesh;
  jumper: THREE.Mesh;
  phase: number;
}

export interface FishingWorldVisuals {
  group: THREE.Group;
  rodGroup: THREE.Group;
  setRodStyle: (rodId: FishingRodId) => void;
  setRodVisible: (visible: boolean) => void;
  setRodPose: (
    playerPos: THREE.Vector3,
    playerYaw: number,
    charge: number,
    castWhip: number,
    tension: number,
    time: number,
    isReelingActive?: boolean,
    nibbleTwitch?: number,
  ) => void;
  getRodTipWorld: (out: THREE.Vector3) => THREE.Vector3;
  setAimPreview: (
    visible: boolean,
    start: THREE.Vector3,
    targetX: number,
    targetZ: number,
    inWater: boolean,
    inHotspot: boolean,
    time: number,
  ) => void;
  setBobberState: (params: {
    visible: boolean;
    x: number;
    y: number;
    z: number;
    lineStart: THREE.Vector3;
    submerge: number;
    tension: number;
    showBiteAlert: boolean;
    showFishShadow: boolean;
    fishShadowAngle: number;
    fishThrashing: boolean;
    time: number;
  }) => void;
  startCaughtShowcase: (params: {
    speciesId: string;
    startX: number;
    startZ: number;
  }) => void;
  updateCaughtShowcase: (
    playerPos: THREE.Vector3,
    playerYaw: number,
    time: number,
    dt: number,
  ) => void;
  clearCaughtShowcase: () => void;
  triggerSplash: (x: number, z: number, big?: boolean) => void;
  syncFreeRodStands: (hasRod: boolean) => void;
  getHotspots: () => ActiveHotspot[];
  getHotspotPins: () => FishingHotspotMapPin[];
  findHotspotAt: (x: number, z: number, extraPad?: number) => ActiveHotspot | null;
  relocateHotspot: (hotspotId: string) => void;
  update: (time: number, dt: number, playerPos: THREE.Vector3, hasRod: boolean) => void;
  dispose: () => void;
}

// Reusable scratch math objects (zero GC in animation loop)
const _tipPos = new THREE.Vector3();
const _midVec = new THREE.Vector3();

function makeStandSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff9eb';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#1995ad';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = '#14333b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(title, c.width / 2, 72, c.width - 48);
  ctx.fillStyle = '#d97706';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(subtitle, c.width / 2, 132, c.width - 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface HotspotSlot {
  x: number;
  z: number;
  waterBody: FishingWaterBody;
}

function buildHotspotPool(): HotspotSlot[] {
  const slots: HotspotSlot[] = [
    // Sunbeam Mirror Lake (6 lush rotating spots, 4 active at a time!)
    { x: SUNBEAM_LAKE_CENTER.x - 10, z: SUNBEAM_LAKE_CENTER.z - 6, waterBody: 'sunbeam_lake' },
    { x: SUNBEAM_LAKE_CENTER.x + 8, z: SUNBEAM_LAKE_CENTER.z - 10, waterBody: 'sunbeam_lake' },
    { x: SUNBEAM_LAKE_CENTER.x + 12, z: SUNBEAM_LAKE_CENTER.z + 7, waterBody: 'sunbeam_lake' },
    { x: SUNBEAM_LAKE_CENTER.x - 4, z: SUNBEAM_LAKE_CENTER.z + 12, waterBody: 'sunbeam_lake' },
    { x: SUNBEAM_LAKE_CENTER.x + 2, z: SUNBEAM_LAKE_CENTER.z - 1, waterBody: 'sunbeam_lake' },
    { x: SUNBEAM_LAKE_CENTER.x - 13, z: SUNBEAM_LAKE_CENTER.z + 6, waterBody: 'sunbeam_lake' },
    // Pinecrest Mountain Lake (4 rotating spots)
    { x: PINECREST_LAKE_CENTER.x - 8, z: PINECREST_LAKE_CENTER.z - 7, waterBody: 'pinecrest_lake' },
    { x: PINECREST_LAKE_CENTER.x + 9, z: PINECREST_LAKE_CENTER.z - 6, waterBody: 'pinecrest_lake' },
    { x: PINECREST_LAKE_CENTER.x + 6, z: PINECREST_LAKE_CENTER.z + 9, waterBody: 'pinecrest_lake' },
    { x: PINECREST_LAKE_CENTER.x - 11, z: PINECREST_LAKE_CENTER.z + 7, waterBody: 'pinecrest_lake' },
    // Starlight Pond (2 spots)
    { x: STARLIGHT_POND_CENTER.x + 6.4, z: STARLIGHT_POND_CENTER.z - 2.4, waterBody: 'pond' },
    { x: STARLIGHT_POND_CENTER.x - 6.2, z: STARLIGHT_POND_CENTER.z + 3.2, waterBody: 'pond' },
  ];

  // Bramble River hotspots spaced evenly around the whole scenic loop
  const riverUs = [0.468, 0.415, 0.545, 0.612, 0.16, 0.345, 0.72, 0.875];
  for (const u of riverUs) {
    const pt = sampleRiverPoint(u);
    slots.push({ x: pt.x, z: pt.z, waterBody: 'river' });
  }
  return slots;
}

export function createFishingWorldVisuals(): FishingWorldVisuals {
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  // ---------------------------------------------------------------------------
  // 1. Multi-Segment Flexible 3D Fishing Rod (gracefully bends under charge & tension!)
  // ---------------------------------------------------------------------------
  const rodGroup = new THREE.Group();
  rodGroup.visible = false;
  const rodPivot = new THREE.Group();
  rodGroup.add(rodPivot);

  const corkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99662, roughness: 0.86 }));
  const rodShaftMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8c5a32, roughness: 0.62 }));
  const reelMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.28, metalness: 0.72 }),
  );
  const tipAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x441010,
      emissiveIntensity: 0.35,
      roughness: 0.32,
    }),
  );
  const twigLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca957, roughness: 0.72 }));

  // Cork handle
  const handleMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.064, 0.58, 8)),
    corkMat,
  );
  handleMesh.rotation.x = Math.PI / 2;
  handleMesh.position.set(0, 0, 0.16);
  rodPivot.add(handleMesh);

  // Spinning brass reel drum + animated crank arm
  const reelPivot = new THREE.Group();
  reelPivot.position.set(0.06, -0.065, 0.39);
  const reelDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.098, 0.098, 0.11, 10)),
    reelMetalMat,
  );
  reelDrum.rotation.z = Math.PI / 2;
  const reelCrank = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.028, 0.095)),
    corkMat,
  );
  reelCrank.position.set(0.075, 0, 0.04);
  reelPivot.add(reelDrum, reelCrank);
  rodPivot.add(reelPivot);

  // Lower shaft segment
  const lowerShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.048, 0.95, 8)),
    rodShaftMat,
  );
  lowerShaft.rotation.x = Math.PI / 2;
  lowerShaft.position.set(0, 0.02, 0.88);
  rodPivot.add(lowerShaft);

  // Tiny botanical leaf sprig on Twig Rod (hidden on Bamboo/Starlight)
  const twigLeaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 6)), twigLeafMat);
  twigLeaf.scale.set(0.65, 0.35, 1.45);
  twigLeaf.position.set(0.06, 0.06, 1.12);
  twigLeaf.rotation.set(0.3, 0.4, -0.4);
  rodPivot.add(twigLeaf);

  // Mid flexible joint
  const midPivot = new THREE.Group();
  midPivot.position.set(0, 0.02, 1.35);
  rodPivot.add(midPivot);

  const midShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.032, 0.92, 8)),
    rodShaftMat,
  );
  midShaft.rotation.x = Math.PI / 2;
  midShaft.position.set(0, 0, 0.46);
  midPivot.add(midShaft);

  // Upper flexible tip joint
  const tipPivot = new THREE.Group();
  tipPivot.position.set(0, 0, 0.92);
  midPivot.add(tipPivot);

  const upperShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.022, 0.94, 8)),
    rodShaftMat,
  );
  upperShaft.rotation.x = Math.PI / 2;
  upperShaft.position.set(0, 0, 0.47);
  tipPivot.add(upperShaft);

  // Metallic line eyelets along the bending segments
  const guideGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 10));
  const guide1 = new THREE.Mesh(guideGeo, reelMetalMat);
  guide1.position.set(0, -0.035, 0.95);
  rodPivot.add(guide1);
  const guide2 = new THREE.Mesh(guideGeo, reelMetalMat);
  guide2.position.set(0, -0.028, 0.55);
  midPivot.add(guide2);

  const tipEyelet = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.044, 8, 8)),
    tipAccentMat,
  );
  tipEyelet.position.set(0, 0, 0.95);
  tipPivot.add(tipEyelet);

  group.add(rodGroup);

  // ---------------------------------------------------------------------------
  // 2. Parabolic Aim Preview Arc & Water Landing Ring
  // ---------------------------------------------------------------------------
  const ARC_POINTS = 22;
  const arcPositions = new Float32Array(ARC_POINTS * 3);
  const arcGeo = trackGeo(new THREE.BufferGeometry());
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
  const arcMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const aimArcLine = new THREE.Line(arcGeo, arcMat);
  aimArcLine.frustumCulled = false;
  aimArcLine.visible = false;
  aimArcLine.renderOrder = 5;
  group.add(aimArcLine);

  const targetRingGroup = new THREE.Group();
  targetRingGroup.visible = false;
  const targetOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const targetInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const targetOuterRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.68, 0.94, 24)),
    targetOuterMat,
  );
  targetOuterRing.rotation.x = -Math.PI / 2;
  const targetCenterDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.3, 16)),
    targetInnerMat,
  );
  targetCenterDisc.rotation.x = -Math.PI / 2;
  targetCenterDisc.position.y = 0.01;
  targetRingGroup.add(targetOuterRing, targetCenterDisc);
  targetRingGroup.renderOrder = 6;
  group.add(targetRingGroup);

  // ---------------------------------------------------------------------------
  // 3. 3D Bobber, Ambient Float Ring, Bite Sparkle, Dynamic Line & Fish Shadow
  // ---------------------------------------------------------------------------
  const bobberGroup = new THREE.Group();
  bobberGroup.visible = false;

  const bobberRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.06 }),
  );
  const bobberWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.34 }),
  );
  const bobberTop = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    bobberRedMat,
  );
  const bobberBottom = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
    bobberWhiteMat,
  );
  const bobberPeg = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.5, 6)),
    bobberWhiteMat,
  );
  bobberPeg.position.y = 0.21;
  const bobberTipCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), bobberRedMat);
  bobberTipCap.position.y = 0.46;
  bobberGroup.add(bobberTop, bobberBottom, bobberPeg, bobberTipCap);

  // Ambient concentric float ring right on the water surface around the bobber
  const floatRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe6faff,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const floatRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.38, 0.56, 24)), floatRingMat);
  floatRing.rotation.x = -Math.PI / 2;
  floatRing.visible = false;
  floatRing.renderOrder = 4;
  group.add(floatRing);

  // Unmistakable golden in-world bite alert ('!' + sparkling ring) floating cleanly above the plunging bobber
  const biteAlertGroup = new THREE.Group();
  biteAlertGroup.visible = false;
  const biteMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  const biteGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const biteBar = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.48, 4, 8)), biteMat);
  biteBar.position.y = 1.68;
  const biteDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 8, 8)), biteMat);
  biteDot.position.y = 1.12;
  const biteHalo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.62, 0.88, 22)), biteGlowMat);
  biteHalo.rotation.x = -Math.PI / 2;
  biteHalo.position.y = 0.22;
  biteAlertGroup.add(biteBar, biteDot, biteHalo);
  bobberGroup.add(biteAlertGroup);

  // Animated underwater dark fish silhouette (circles on nibble, darts & wags tail vigorously while fighting!)
  const fishShadowGroup = new THREE.Group();
  fishShadowGroup.visible = false;
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x093047,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  const shadowBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 10, 8)), shadowMat);
  shadowBody.scale.set(0.52, 0.22, 1.48);
  const shadowTailPivot = new THREE.Group();
  shadowTailPivot.position.set(0, 0, -0.46);
  const shadowTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.46, 6)), shadowMat);
  shadowTail.rotation.x = Math.PI / 2;
  shadowTail.position.set(0, 0, -0.18);
  shadowTail.scale.set(0.62, 1, 0.24);
  shadowTailPivot.add(shadowTail);
  fishShadowGroup.add(shadowBody, shadowTailPivot);
  group.add(fishShadowGroup);

  group.add(bobberGroup);

  // Dynamic Fishing Line (14-point curve that snaps taut & tints warm coral-gold under high tension!)
  const LINE_POINTS = 14;
  const linePositions = new Float32Array(LINE_POINTS * 3);
  const lineGeo = trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const fishingLine = new THREE.Line(lineGeo, lineMat);
  fishingLine.frustumCulled = false;
  fishingLine.visible = false;
  fishingLine.renderOrder = 6;
  group.add(fishingLine);

  // ---------------------------------------------------------------------------
  // 3b. In-World 3D Caught Fish Celebration Showcase (leaps from water into bunny's view!)
  // ---------------------------------------------------------------------------
  const caughtGroup = new THREE.Group();
  caughtGroup.visible = false;

  const caughtPrimaryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }));
  const caughtSecondaryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
  const caughtFinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 }));
  const caughtAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
  const caughtEyeWhiteMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const caughtEyePupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x111827 }));

  // Composite fish model
  const caughtFishModel = new THREE.Group();
  const cFishBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 14, 10)), caughtPrimaryMat);
  cFishBody.scale.set(0.54, 0.78, 1.48);
  const cFishBelly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.25, 12, 8)), caughtSecondaryMat);
  cFishBelly.scale.set(0.5, 0.52, 1.15);
  cFishBelly.position.set(0, -0.1, 0.04);
  const cFishTailPivot = new THREE.Group();
  cFishTailPivot.position.set(0, 0, -0.44);
  const cFishTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.42, 6)), caughtFinMat);
  cFishTail.rotation.x = Math.PI / 2;
  cFishTail.scale.set(0.3, 1, 1);
  cFishTail.position.set(0, 0, -0.18);
  cFishTailPivot.add(cFishTail);
  const cFishDorsal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.3, 5)), caughtFinMat);
  cFishDorsal.scale.set(0.24, 1, 1.15);
  cFishDorsal.position.set(0, 0.28, -0.04);
  cFishDorsal.rotation.x = -0.35;
  const cFishSideL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), caughtFinMat);
  cFishSideL.scale.set(0.35, 0.7, 1.15);
  cFishSideL.position.set(-0.18, -0.05, 0.08);
  cFishSideL.rotation.z = 0.55;
  const cFishSideR = cFishSideL.clone();
  cFishSideR.position.x = 0.18;
  cFishSideR.rotation.z = -0.55;
  for (const side of [-1, 1]) {
    const eyeW = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 8, 8)), caughtEyeWhiteMat);
    eyeW.position.set(side * 0.145, 0.06, 0.26);
    const eyeP = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), caughtEyePupilMat);
    eyeP.position.set(side * 0.175, 0.065, 0.295);
    caughtFishModel.add(eyeW, eyeP);
  }
  caughtFishModel.add(cFishBody, cFishBelly, cFishTailPivot, cFishDorsal, cFishSideL, cFishSideR);
  caughtGroup.add(caughtFishModel);

  // Cute 3D Rubber Duck surprise model
  const caughtDuckModel = new THREE.Group();
  caughtDuckModel.visible = false;
  const dBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 12, 10)), caughtPrimaryMat);
  dBody.scale.set(0.95, 0.78, 1.2);
  const dHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 12, 10)), caughtPrimaryMat);
  dHead.position.set(0, 0.24, 0.18);
  const dBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.18, 8)), caughtAccentMat);
  dBeak.rotation.x = Math.PI / 2;
  dBeak.scale.set(1.1, 1, 0.55);
  dBeak.position.set(0, 0.21, 0.39);
  for (const side of [-1, 1]) {
    const de = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 8, 8)), caughtEyePupilMat);
    de.position.set(side * 0.1, 0.28, 0.34);
    caughtDuckModel.add(de);
  }
  caughtDuckModel.add(dBody, dHead, dBeak);
  caughtGroup.add(caughtDuckModel);

  // Cute 3D Clover Boot / Bottle surprise model
  const caughtPropModel = new THREE.Group();
  caughtPropModel.visible = false;
  const pCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 0.48, 12)), caughtPrimaryMat);
  const pCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12)), caughtAccentMat);
  pCap.position.y = 0.24;
  caughtPropModel.add(pCyl, pCap);
  caughtGroup.add(caughtPropModel);

  // Sparkling celebration star halo behind held fish
  const catchSparkles: THREE.Mesh[] = [];
  const cSparkGeo = trackGeo(new THREE.OctahedronGeometry(0.075, 0));
  const cSparkMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.9 }),
  );
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(cSparkGeo, cSparkMat);
    caughtGroup.add(sp);
    catchSparkles.push(sp);
  }
  group.add(caughtGroup);

  const caughtAnimState = {
    active: false,
    age: 0,
    startX: 0,
    startZ: 0,
    isFish: true,
  };

  const startCaughtShowcase = (params: { speciesId: string; startX: number; startZ: number }) => {
    const spec = FISH_BY_ID[params.speciesId];
    caughtAnimState.active = true;
    caughtAnimState.age = 0;
    caughtAnimState.startX = params.startX;
    caughtAnimState.startZ = params.startZ;
    caughtGroup.visible = true;

    const shape = spec?.visual.shape ?? 'trout';
    caughtPrimaryMat.color.set(spec?.visual.primaryHex ?? '#38bdf8');
    caughtSecondaryMat.color.set(spec?.visual.secondaryHex ?? '#fef3c7');
    caughtFinMat.color.set(spec?.visual.finHex ?? '#f59e0b');
    caughtAccentMat.color.set(spec?.visual.accentHex ?? '#f97316');

    caughtFishModel.visible = shape !== 'duck' && shape !== 'boot' && shape !== 'bottle';
    caughtDuckModel.visible = shape === 'duck';
    caughtPropModel.visible = shape === 'boot' || shape === 'bottle';
    caughtAnimState.isFish = caughtFishModel.visible;

    if (caughtFishModel.visible) {
      if (shape === 'pike' || shape === 'sturgeon') {
        caughtFishModel.scale.set(0.85, 0.85, 1.32);
      } else if (shape === 'carp' || shape === 'perch') {
        caughtFishModel.scale.set(1.08, 1.16, 0.96);
      } else if (shape === 'catfish') {
        caughtFishModel.scale.set(1.22, 1.05, 1.22);
      } else {
        caughtFishModel.scale.set(1, 1, 1);
      }
    }
  };

  const updateCaughtShowcase = (
    playerPos: THREE.Vector3,
    playerYaw: number,
    time: number,
    dt: number,
  ) => {
    if (!caughtAnimState.active) return;
    caughtAnimState.age += dt;
    const leapDur = 0.56;
    const u = Math.min(1, caughtAnimState.age / leapDur);
    const easeOut = 1 - Math.pow(1 - u, 3);

    const fwdX = Math.sin(playerYaw);
    const fwdZ = Math.cos(playerYaw);
    const holdX = playerPos.x + fwdX * 0.92;
    const holdY = playerPos.y + 1.36 + (u >= 1 ? Math.sin(time * 6.4) * 0.14 : 0);
    const holdZ = playerPos.z + fwdZ * 0.92;

    if (u < 1) {
      const arcH = Math.sin(u * Math.PI) * 2.4;
      caughtGroup.position.set(
        THREE.MathUtils.lerp(caughtAnimState.startX, holdX, easeOut),
        THREE.MathUtils.lerp(RIVER_WATER_Y + 0.1, holdY, easeOut) + arcH,
        THREE.MathUtils.lerp(caughtAnimState.startZ, holdZ, easeOut),
      );
      caughtGroup.rotation.set(Math.sin(u * Math.PI) * -0.9, playerYaw + Math.PI * 0.5, 0);
    } else {
      caughtGroup.position.set(holdX, holdY, holdZ);
      // Display broadside to the camera so the fish silhouette & colors shine!
      caughtGroup.rotation.set(
        Math.sin(time * 3.8) * 0.08,
        playerYaw + Math.PI * 0.52 + Math.sin(time * 2.4) * 0.18,
        Math.sin(time * 5.2) * 0.08,
      );
    }

    if (caughtAnimState.isFish) {
      cFishTailPivot.rotation.y = Math.sin(time * 16) * 0.42;
    }

    for (let i = 0; i < catchSparkles.length; i++) {
      const sp = catchSparkles[i];
      const ang = time * 2.4 + (i / catchSparkles.length) * Math.PI * 2;
      sp.position.set(Math.cos(ang) * 0.62, Math.sin(ang * 1.4) * 0.32, Math.sin(ang) * 0.42);
      sp.rotation.y = time * 3.5 + i;
      sp.scale.setScalar(0.75 + Math.sin(time * 7 + i) * 0.35);
    }
  };

  const clearCaughtShowcase = () => {
    caughtAnimState.active = false;
    caughtGroup.visible = false;
  };

  // ---------------------------------------------------------------------------
  // 4. Pooled Splash Ripple Rings & Water Droplets (lightweight for phones!)
  // ---------------------------------------------------------------------------
  interface SplashRipple {
    ring: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    age: number;
    maxAge: number;
    maxScale: number;
  }
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.32, 0.48, 22));
  rippleGeo.rotateX(-Math.PI / 2);
  const splashRipples: SplashRipple[] = [];
  for (let i = 0; i < 6; i++) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe6faff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ring = new THREE.Mesh(rippleGeo, mat);
    ring.visible = false;
    ring.renderOrder = 4;
    group.add(ring);
    splashRipples.push({ ring, mat, age: 99, maxAge: 0.9, maxScale: 3.4 });
  }
  let nextRippleIdx = 0;

  interface SplashDrop {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
  }
  const dropGeo = trackGeo(new THREE.SphereGeometry(0.095, 6, 6));
  const dropMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.92 }),
  );
  const splashDrops: SplashDrop[] = [];
  for (let i = 0; i < 12; i++) {
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    mesh.visible = false;
    group.add(mesh);
    splashDrops.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0 });
  }

  const triggerSplash = (x: number, z: number, big = false) => {
    const spawnRing = (scale: number, maxAge: number) => {
      const r = splashRipples[nextRippleIdx];
      nextRippleIdx = (nextRippleIdx + 1) % splashRipples.length;
      r.ring.position.set(x, RIVER_WATER_Y + 0.06, z);
      r.ring.scale.setScalar(0.45);
      r.ring.visible = true;
      r.age = 0;
      r.maxAge = maxAge;
      r.maxScale = scale;
    };

    spawnRing(big ? 5.2 : 3.0, big ? 1.12 : 0.76);
    if (big) {
      spawnRing(3.2, 0.72);
    }

    const dropCount = big ? 12 : 5;
    for (let i = 0; i < dropCount; i++) {
      const d = splashDrops[i];
      const ang = (i / dropCount) * Math.PI * 2 + Math.random() * 0.45;
      const spd = (big ? 2.8 : 1.45) + Math.random() * 1.15;
      d.mesh.position.set(x, RIVER_WATER_Y + 0.14, z);
      d.mesh.scale.setScalar(big ? 1.2 : 0.8);
      d.mesh.visible = true;
      d.vx = Math.cos(ang) * spd;
      d.vy = (big ? 5.1 : 3.0) + Math.random() * 1.5;
      d.vz = Math.sin(ang) * spd;
      d.life = big ? 0.62 : 0.38;
    }
  };

  // ---------------------------------------------------------------------------
  // 5. 14 Rippling Fishing Hotspots across ALL Waterways (distance-culled!)
  // ---------------------------------------------------------------------------
  const hotspotPool = buildHotspotPool();
  const activeHotspots: ActiveHotspot[] = [];
  const hsRingGeo = trackGeo(new THREE.RingGeometry(1.15, 1.42, 24));
  hsRingGeo.rotateX(-Math.PI / 2);
  const hsSparkleGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  const hsJumperGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.32, 4, 6));
  const hsJumperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe478,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );

  const initialIndices = [0, 1, 2, 3, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17];
  for (let i = 0; i < initialIndices.length; i++) {
    const slot = hotspotPool[initialIndices[i] % hotspotPool.length];
    const hsGroup = new THREE.Group();
    hsGroup.position.set(slot.x, RIVER_WATER_Y + 0.07, slot.z);

    const ringAMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe27a,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ringBMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xaef4ff,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const sparkleMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff4a3,
        transparent: true,
        opacity: 0.85,
      }),
    );

    const ringA = new THREE.Mesh(hsRingGeo, ringAMat);
    const ringB = new THREE.Mesh(hsRingGeo, ringBMat);
    ringB.position.y = 0.01;
    const sparkle = new THREE.Mesh(hsSparkleGeo, sparkleMat);
    sparkle.position.y = 0.22;
    const jumper = new THREE.Mesh(hsJumperGeo, hsJumperMat);
    jumper.rotation.z = Math.PI / 2;
    jumper.visible = false;

    hsGroup.add(ringA, ringB, sparkle, jumper);
    hsGroup.renderOrder = 3;
    group.add(hsGroup);

    activeHotspots.push({
      id: `hotspot_${i}`,
      x: slot.x,
      z: slot.z,
      radius: 3.35,
      waterBody: slot.waterBody,
      group: hsGroup,
      ringA,
      ringB,
      sparkle,
      jumper,
      phase: i * 1.13,
    });
  }

  const relocateHotspot = (hotspotId: string) => {
    const hs = activeHotspots.find((h) => h.id === hotspotId);
    if (!hs) return;
    const sameWater = hotspotPool.filter(
      (s) =>
        s.waterBody === hs.waterBody &&
        Math.hypot(s.x - hs.x, s.z - hs.z) > 6 &&
        !activeHotspots.some((other) => Math.hypot(other.x - s.x, other.z - s.z) < 4),
    );
    if (sameWater.length > 0) {
      const next = sameWater[Math.floor(Math.random() * sameWater.length)];
      hs.x = next.x;
      hs.z = next.z;
      hs.group.position.set(next.x, RIVER_WATER_Y + 0.07, next.z);
    }
  };

  // ---------------------------------------------------------------------------
  // 6. 4 Free Twig Rod Pickup Stands at Major Docks & Lakes
  // ---------------------------------------------------------------------------
  const standWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a502c, roughness: 0.88 }));
  const standSignTex = trackTex(makeStandSignTexture('FREE TWIG ROD', 'GRAB & FISH!'));
  const standSignMat = trackMat(new THREE.MeshStandardMaterial({ map: standSignTex, roughness: 0.6 }));
  const standGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  interface RodStandVisual {
    id: string;
    group: THREE.Group;
    rodDisplay: THREE.Group;
    glowRing: THREE.Mesh;
  }
  const rodStands: RodStandVisual[] = [];
  const standPostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.55, 7));
  const standBarGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.1, 0.12));
  const standSignGeo = trackGeo(new THREE.BoxGeometry(1.25, 0.52, 0.08));
  const standGlowGeo = trackGeo(new THREE.RingGeometry(0.85, 1.15, 20));
  standGlowGeo.rotateX(-Math.PI / 2);

  for (const st of FREE_ROD_STANDS) {
    const sg = new THREE.Group();
    const gy = getTerrainHeight(st.x, st.z);
    sg.position.set(st.x, gy, st.z);
    sg.rotation.y = st.yaw;

    const pL = new THREE.Mesh(standPostGeo, standWoodMat);
    pL.position.set(-0.48, 0.76, 0);
    pL.castShadow = true;
    const pR = new THREE.Mesh(standPostGeo, standWoodMat);
    pR.position.set(0.48, 0.76, 0);
    pR.castShadow = true;
    const cross = new THREE.Mesh(standBarGeo, standWoodMat);
    cross.position.set(0, 0.95, 0);
    const sign = new THREE.Mesh(standSignGeo, [
      standWoodMat,
      standWoodMat,
      standWoodMat,
      standWoodMat,
      standSignMat,
      standSignMat,
    ]);
    sign.position.set(0, 1.55, 0);
    sign.castShadow = true;

    const rodDisplay = new THREE.Group();
    const dShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.025, 0.048, 2.05, 7)),
      rodShaftMat,
    );
    dShaft.position.set(0, 1.05, 0.14);
    dShaft.rotation.z = -0.22;
    const dBobber = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), bobberRedMat);
    dBobber.position.set(0.32, 1.65, 0.2);
    const dBobberBot = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
      bobberWhiteMat,
    );
    dBobberBot.position.copy(dBobber.position);
    rodDisplay.add(dShaft, dBobber, dBobberBot);

    const glowRing = new THREE.Mesh(standGlowGeo, standGlowMat);
    glowRing.position.set(0, 0.06, 0);

    sg.add(pL, pR, cross, sign, rodDisplay, glowRing);
    group.add(sg);
    rodStands.push({ id: st.id, group: sg, rodDisplay, glowRing });
  }

  const setRodStyle = (rodId: FishingRodId) => {
    const spec = FISHING_RODS[rodId] ?? FISHING_RODS.twig_rod;
    rodShaftMat.color.set(spec.rodColorHex);
    tipAccentMat.color.set(spec.accentHex);
    tipAccentMat.emissive.set(spec.accentHex);
    twigLeaf.visible = rodId === 'twig_rod';
  };

  const setRodVisible = (visible: boolean) => {
    rodGroup.visible = visible;
  };

  const setRodPose = (
    playerPos: THREE.Vector3,
    playerYaw: number,
    charge: number,
    castWhip: number,
    tension: number,
    time: number,
    isReelingActive = false,
    nibbleTwitch = 0,
  ) => {
    if (!rodGroup.visible) return;
    const rightX = Math.cos(playerYaw);
    const rightZ = -Math.sin(playerYaw);
    const fwdX = Math.sin(playerYaw);
    const fwdZ = Math.cos(playerYaw);
    rodGroup.position.set(
      playerPos.x + rightX * 0.4 + fwdX * 0.28,
      playerPos.y + 0.9,
      playerPos.z + rightZ * 0.4 + fwdZ * 0.28,
    );
    rodGroup.rotation.set(0, playerYaw, 0);

    // Expressive rod pitch + two-joint parabolic flex under charge, nibble tugs & tension!
    const idleSway = Math.sin(time * 2.1) * 0.032;
    const tugJolt = tension > 0.55 ? Math.sin(time * 24) * 0.045 * tension : 0;
    const nibbleDip = nibbleTwitch > 0.04 ? nibbleTwitch * (0.34 + Math.sin(time * 28) * 0.08) : 0;
    const basePitch = -0.36 - charge * 0.85 + castWhip * 1.02 - tension * 0.22 + nibbleDip * 0.28 + idleSway;
    rodPivot.rotation.x = basePitch;
    midPivot.rotation.x = -charge * 0.24 + tension * 0.42 + nibbleDip * 0.55 + tugJolt * 0.6;
    tipPivot.rotation.x = -charge * 0.34 + tension * 0.68 + nibbleDip * 0.85 + tugJolt;
    if (isReelingActive) {
      reelPivot.rotation.x = (time * 16) % (Math.PI * 2);
    }
    rodGroup.updateMatrixWorld(true);
  };

  const getRodTipWorld = (out: THREE.Vector3): THREE.Vector3 => {
    tipEyelet.getWorldPosition(out);
    return out;
  };

  const setAimPreview = (
    visible: boolean,
    start: THREE.Vector3,
    targetX: number,
    targetZ: number,
    inWater: boolean,
    inHotspot: boolean,
    time: number,
  ) => {
    aimArcLine.visible = visible;
    targetRingGroup.visible = visible;
    if (!visible) return;

    const targetY = RIVER_WATER_Y + 0.08;
    const dist = Math.hypot(targetX - start.x, targetZ - start.z);
    const peakH = Math.max(2.1, Math.min(6.0, dist * 0.32));

    const posAttr = arcGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ARC_POINTS; i++) {
      const t = i / (ARC_POINTS - 1);
      const x = start.x + (targetX - start.x) * t;
      const z = start.z + (targetZ - start.z) * t;
      const y = start.y + (targetY - start.y) * t + Math.sin(t * Math.PI) * peakH;
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;

    const colorHex = !inWater ? 0xf87171 : inHotspot ? 0xfacc15 : 0x38bdf8;
    arcMat.color.setHex(colorHex);
    targetOuterMat.color.setHex(colorHex);
    targetRingGroup.position.set(targetX, targetY, targetZ);
    const pulse = (inHotspot ? 1.18 : 1.0) + Math.sin(time * 5.2) * 0.09;
    targetRingGroup.scale.setScalar(pulse);
  };

  const setBobberState = (params: {
    visible: boolean;
    x: number;
    y: number;
    z: number;
    lineStart: THREE.Vector3;
    submerge: number;
    tension: number;
    showBiteAlert: boolean;
    showFishShadow: boolean;
    fishShadowAngle: number;
    fishThrashing: boolean;
    time: number;
  }) => {
    bobberGroup.visible = params.visible;
    fishingLine.visible = params.visible;
    fishShadowGroup.visible = params.visible && params.showFishShadow;
    floatRing.visible = params.visible && params.y <= RIVER_WATER_Y + 0.25;
    if (!params.visible) return;

    bobberGroup.position.set(params.x, params.y - params.submerge * 0.34, params.z);
    bobberGroup.rotation.z =
      Math.sin(params.time * 3.8) * 0.12 +
      (params.showBiteAlert ? Math.sin(params.time * 28) * 0.35 : 0) +
      (params.fishThrashing ? Math.sin(params.time * 22) * 0.26 : 0);

    // Gentle expanding ambient ripple ring on water around bobber
    if (floatRing.visible) {
      const fCycle = (params.time * (params.showBiteAlert || params.fishThrashing ? 1.8 : 0.72)) % 1;
      floatRing.position.set(params.x, RIVER_WATER_Y + 0.055, params.z);
      floatRing.scale.setScalar(0.6 + fCycle * (params.showBiteAlert ? 2.8 : 1.65));
      floatRingMat.opacity = (1 - fCycle) * (params.showBiteAlert ? 0.85 : 0.45);
      floatRingMat.color.setHex(params.showBiteAlert ? 0xfef08a : 0xe6faff);
    }

    biteAlertGroup.visible = params.showBiteAlert;
    if (params.showBiteAlert) {
      const sc = 1.05 + Math.sin(params.time * 18) * 0.16;
      biteAlertGroup.scale.setScalar(sc);
      biteHalo.scale.setScalar(1.0 + ((params.time * 2.2) % 1) * 1.4);
    }

    if (params.showFishShadow) {
      const orbitR = params.fishThrashing ? 0.52 : 0.72;
      fishShadowGroup.position.set(
        params.x + Math.cos(params.fishShadowAngle) * orbitR,
        RIVER_WATER_Y - 0.16,
        params.z + Math.sin(params.fishShadowAngle) * orbitR,
      );
      fishShadowGroup.rotation.y = -params.fishShadowAngle;
      shadowTailPivot.rotation.y = Math.sin(params.time * (params.fishThrashing ? 26 : 9)) * (params.fishThrashing ? 0.65 : 0.28);
    }

    // Update fishing line from rod tip to bobber — taut & tinted under tension!
    _tipPos.copy(params.lineStart);
    _midVec.set(params.x, bobberGroup.position.y + 0.28, params.z);
    const tautness = Math.min(1, params.tension * 1.15);
    const sag = params.showFishShadow ? (1 - tautness) * 0.18 + 0.02 : 0.4;
    if (params.tension >= 0.78) {
      lineMat.color.setHex(0xf87171);
    } else if (params.tension >= 0.48) {
      lineMat.color.setHex(0xfbbf24);
    } else {
      lineMat.color.setHex(0xf8fafc);
    }
    const attr = lineGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < LINE_POINTS; i++) {
      const t = i / (LINE_POINTS - 1);
      const lx = _tipPos.x + (_midVec.x - _tipPos.x) * t;
      const lz = _tipPos.z + (_midVec.z - _tipPos.z) * t;
      const vibrate =
        params.tension > 0.6 ? Math.sin(params.time * 42 + i * 1.1) * 0.025 * params.tension * Math.sin(t * Math.PI) : 0;
      const ly = _tipPos.y + (_midVec.y - _tipPos.y) * t - Math.sin(t * Math.PI) * sag + vibrate;
      attr.setXYZ(i, lx, ly, lz);
    }
    attr.needsUpdate = true;
  };

  const syncFreeRodStands = (hasRod: boolean) => {
    for (const st of rodStands) {
      st.rodDisplay.visible = !hasRod;
      st.glowRing.visible = !hasRod;
    }
  };

  const findHotspotAt = (x: number, z: number, extraPad = 0.5): ActiveHotspot | null => {
    for (let i = 0; i < activeHotspots.length; i++) {
      const hs = activeHotspots[i];
      if (Math.hypot(x - hs.x, z - hs.z) <= hs.radius + extraPad) {
        return hs;
      }
    }
    return null;
  };

  const update = (time: number, dt: number, playerPos: THREE.Vector3, hasRod: boolean) => {
    for (let i = 0; i < activeHotspots.length; i++) {
      const hs = activeHotspots[i];
      const dSq = (playerPos.x - hs.x) ** 2 + (playerPos.z - hs.z) ** 2;
      hs.group.visible = dSq < 68 * 68;
      if (!hs.group.visible) continue;

      const tA = (time * 0.65 + hs.phase) % 1;
      const tB = (time * 0.65 + hs.phase + 0.5) % 1;
      hs.ringA.scale.setScalar(0.55 + tA * 1.65);
      (hs.ringA.material as THREE.MeshBasicMaterial).opacity = (1 - tA) * 0.75;
      hs.ringB.scale.setScalar(0.55 + tB * 1.65);
      (hs.ringB.material as THREE.MeshBasicMaterial).opacity = (1 - tB) * 0.65;

      hs.sparkle.rotation.y = time * 2.2 + hs.phase;
      hs.sparkle.position.y = 0.22 + Math.sin(time * 3.4 + hs.phase) * 0.1;

      const hopCycle = (time * 0.19 + hs.phase) % 1;
      if (hopCycle < 0.16) {
        const u = hopCycle / 0.16;
        hs.jumper.visible = true;
        hs.jumper.position.set(
          Math.cos(hs.phase) * (u - 0.5) * 1.8,
          Math.sin(u * Math.PI) * 1.15 - 0.15,
          Math.sin(hs.phase) * (u - 0.5) * 1.8,
        );
        hs.jumper.rotation.y = hs.phase;
      } else {
        hs.jumper.visible = false;
      }
    }

    if (!hasRod) {
      for (let i = 0; i < rodStands.length; i++) {
        const st = rodStands[i];
        st.rodDisplay.position.y = Math.sin(time * 2.6 + i) * 0.08;
        const pulse = 0.92 + Math.sin(time * 3.2 + i) * 0.12;
        st.glowRing.scale.setScalar(pulse);
      }
    }

    for (let i = 0; i < splashRipples.length; i++) {
      const r = splashRipples[i];
      if (!r.ring.visible) continue;
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.ring.visible = false;
        continue;
      }
      const u = r.age / r.maxAge;
      r.ring.scale.setScalar(0.45 + u * r.maxScale);
      r.mat.opacity = (1 - u) * 0.85;
    }

    for (let i = 0; i < splashDrops.length; i++) {
      const d = splashDrops[i];
      if (!d.mesh.visible) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.mesh.visible = false;
        continue;
      }
      d.vy -= 14.5 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.mesh.position.y < RIVER_WATER_Y) {
        d.mesh.visible = false;
      }
    }
  };

  return {
    group,
    rodGroup,
    setRodStyle,
    setRodVisible,
    setRodPose,
    getRodTipWorld,
    setAimPreview,
    setBobberState,
    startCaughtShowcase,
    updateCaughtShowcase,
    clearCaughtShowcase,
    triggerSplash,
    syncFreeRodStands,
    getHotspots: () => activeHotspots,
    getHotspotPins: () =>
      activeHotspots.map((h) => ({
        id: h.id,
        x: h.x,
        z: h.z,
        waterBody: h.waterBody,
      })),
    findHotspotAt,
    relocateHotspot,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
