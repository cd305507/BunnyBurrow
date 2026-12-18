import * as THREE from 'three';
import {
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
    showBiteAlert: boolean;
    showFishShadow: boolean;
    fishShadowAngle: number;
    time: number;
  }) => void;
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

  // Bramble River hotspots spaced evenly around the whole scenic loop (including right near Cloverfield Home Dock!)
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
  // 1. Composite 3D Fishing Rod (held by bunny during Fishing Stance)
  // ---------------------------------------------------------------------------
  const rodGroup = new THREE.Group();
  rodGroup.visible = false;
  const rodPivot = new THREE.Group();
  rodGroup.add(rodPivot);

  const corkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99662, roughness: 0.88 }));
  const rodShaftMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8c5a32, roughness: 0.65 }));
  const reelMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.3, metalness: 0.72 }),
  );
  const tipAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x441010,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
  );

  // Cork handle
  const handleMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 0.56, 8)),
    corkMat,
  );
  handleMesh.rotation.x = Math.PI / 2;
  handleMesh.position.set(0, 0, 0.16);
  rodPivot.add(handleMesh);

  // Brass reel drum + tiny crank
  const reelDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.11, 10)),
    reelMetalMat,
  );
  reelDrum.rotation.z = Math.PI / 2;
  reelDrum.position.set(0.06, -0.06, 0.38);
  rodPivot.add(reelDrum);

  const reelCrank = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.03, 0.03)),
    corkMat,
  );
  reelCrank.position.set(0.13, -0.06, 0.38);
  rodPivot.add(reelCrank);

  // Tapered main shaft + flexible tip segment
  const lowerShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.046, 1.35, 8)),
    rodShaftMat,
  );
  lowerShaft.rotation.x = Math.PI / 2;
  lowerShaft.position.set(0, 0.02, 1.05);
  rodPivot.add(lowerShaft);

  const tipPivot = new THREE.Group();
  tipPivot.position.set(0, 0.02, 1.7);
  rodPivot.add(tipPivot);

  const upperShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.028, 1.25, 8)),
    rodShaftMat,
  );
  upperShaft.rotation.x = Math.PI / 2;
  upperShaft.position.set(0, 0, 0.62);
  tipPivot.add(upperShaft);

  // Metallic line eyelets
  const guideGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 10));
  for (const zOff of [0.85, 1.45]) {
    const guide = new THREE.Mesh(guideGeo, reelMetalMat);
    guide.position.set(0, -0.03, zOff);
    rodPivot.add(guide);
  }
  const tipEyelet = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.042, 8, 8)),
    tipAccentMat,
  );
  tipEyelet.position.set(0, 0, 1.26);
  tipPivot.add(tipEyelet);

  group.add(rodGroup);

  // ---------------------------------------------------------------------------
  // 2. Parabolic Aim Preview Arc & Water Landing Ring (Fortnite-style!)
  // ---------------------------------------------------------------------------
  const ARC_POINTS = 20;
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
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const targetInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const targetOuterRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.68, 0.92, 24)),
    targetOuterMat,
  );
  targetOuterRing.rotation.x = -Math.PI / 2;
  const targetCenterDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.32, 16)),
    targetInnerMat,
  );
  targetCenterDisc.rotation.x = -Math.PI / 2;
  targetCenterDisc.position.y = 0.01;
  targetRingGroup.add(targetOuterRing, targetCenterDisc);
  targetRingGroup.renderOrder = 6;
  group.add(targetRingGroup);

  // ---------------------------------------------------------------------------
  // 3. 3D Bobber, Taut Fishing Line, Bite Exclamation Marker & Fish Shadow
  // ---------------------------------------------------------------------------
  const bobberGroup = new THREE.Group();
  bobberGroup.visible = false;

  const bobberRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.05 }),
  );
  const bobberWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.35 }),
  );
  const bobberTop = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    bobberRedMat,
  );
  const bobberBottom = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
    bobberWhiteMat,
  );
  const bobberPeg = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6)),
    bobberWhiteMat,
  );
  bobberPeg.position.y = 0.14;
  bobberGroup.add(bobberTop, bobberBottom, bobberPeg);

  // Bright Bite Alert '!' marker floating above bobber on a real bite!
  const biteAlertGroup = new THREE.Group();
  biteAlertGroup.visible = false;
  const biteMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
  );
  const biteBar = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.085, 0.36, 4, 8)), biteMat);
  biteBar.position.y = 1.02;
  const biteDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 8, 8)), biteMat);
  biteDot.position.y = 0.62;
  biteAlertGroup.add(biteBar, biteDot);
  bobberGroup.add(biteAlertGroup);

  // Subtle dark underwater fish silhouette circling / tugging near bobber
  const fishShadowGroup = new THREE.Group();
  fishShadowGroup.visible = false;
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0a344d,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const shadowBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), shadowMat);
  shadowBody.scale.set(0.55, 0.25, 1.45);
  const shadowTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.42, 6)), shadowMat);
  shadowTail.rotation.x = Math.PI / 2;
  shadowTail.position.set(0, 0, -0.52);
  shadowTail.scale.set(0.6, 1, 0.25);
  fishShadowGroup.add(shadowBody, shadowTail);
  group.add(fishShadowGroup);

  group.add(bobberGroup);

  // Dynamic Fishing Line (12-point sag/taut curve from rod tip to bobber)
  const LINE_POINTS = 12;
  const linePositions = new Float32Array(LINE_POINTS * 3);
  const lineGeo = trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const fishingLine = new THREE.Line(lineGeo, lineMat);
  fishingLine.frustumCulled = false;
  fishingLine.visible = false;
  fishingLine.renderOrder = 6;
  group.add(fishingLine);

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
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.32, 0.46, 20));
  rippleGeo.rotateX(-Math.PI / 2);
  const splashRipples: SplashRipple[] = [];
  for (let i = 0; i < 4; i++) {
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
  const dropGeo = trackGeo(new THREE.SphereGeometry(0.085, 6, 6));
  const dropMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe0f8ff, transparent: true, opacity: 0.9 }),
  );
  const splashDrops: SplashDrop[] = [];
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    mesh.visible = false;
    group.add(mesh);
    splashDrops.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0 });
  }

  const triggerSplash = (x: number, z: number, big = false) => {
    const r = splashRipples[nextRippleIdx];
    nextRippleIdx = (nextRippleIdx + 1) % splashRipples.length;
    r.ring.position.set(x, RIVER_WATER_Y + 0.06, z);
    r.ring.scale.setScalar(0.5);
    r.ring.visible = true;
    r.age = 0;
    r.maxAge = big ? 1.05 : 0.72;
    r.maxScale = big ? 4.8 : 2.9;

    const dropCount = big ? 8 : 4;
    for (let i = 0; i < dropCount; i++) {
      const d = splashDrops[i];
      const ang = (i / dropCount) * Math.PI * 2 + Math.random() * 0.5;
      const spd = (big ? 2.6 : 1.4) + Math.random() * 1.1;
      d.mesh.position.set(x, RIVER_WATER_Y + 0.14, z);
      d.mesh.scale.setScalar(big ? 1.15 : 0.75);
      d.mesh.visible = true;
      d.vx = Math.cos(ang) * spd;
      d.vy = (big ? 4.4 : 2.8) + Math.random() * 1.4;
      d.vz = Math.sin(ang) * spd;
      d.life = big ? 0.55 : 0.36;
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

  // Pick 14 diverse initial hotspot slots across Sunbeam Lake, Pinecrest Lake, Starlight Pond, and Bramble River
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
    // Find another free slot in the same waterway (or nearby) so the lake stays lively!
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

    // Bright display Twig Rod leaning invitingly on the stand (bobs until player grabs one!)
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
  ) => {
    if (!rodGroup.visible) return;
    const rightX = Math.cos(playerYaw);
    const rightZ = -Math.sin(playerYaw);
    const fwdX = Math.sin(playerYaw);
    const fwdZ = Math.cos(playerYaw);
    rodGroup.position.set(
      playerPos.x + rightX * 0.42 + fwdX * 0.25,
      playerPos.y + 0.92,
      playerPos.z + rightZ * 0.42 + fwdZ * 0.25,
    );
    rodGroup.rotation.set(0, playerYaw, 0);

    // Pull rod back smoothly while charging, whip forward on cast, flex gracefully under tension!
    const idleSway = Math.sin(time * 2.1) * 0.035;
    const basePitch = -0.35 - charge * 0.78 + castWhip * 0.92 + idleSway;
    rodPivot.rotation.x = basePitch;
    tipPivot.rotation.x = tension * 0.65 + (tension > 0.65 ? Math.sin(time * 28) * 0.07 : 0);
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
    const peakH = Math.max(2.2, Math.min(6.2, dist * 0.34));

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
    const pulse = (inHotspot ? 1.18 : 1.0) + Math.sin(time * 5.2) * 0.1;
    targetRingGroup.scale.setScalar(pulse);
  };

  const setBobberState = (params: {
    visible: boolean;
    x: number;
    y: number;
    z: number;
    lineStart: THREE.Vector3;
    submerge: number;
    showBiteAlert: boolean;
    showFishShadow: boolean;
    fishShadowAngle: number;
    time: number;
  }) => {
    bobberGroup.visible = params.visible;
    fishingLine.visible = params.visible;
    fishShadowGroup.visible = params.visible && params.showFishShadow;
    if (!params.visible) return;

    bobberGroup.position.set(params.x, params.y - params.submerge * 0.28, params.z);
    bobberGroup.rotation.z = Math.sin(params.time * 3.8) * 0.12 + (params.showBiteAlert ? 0.3 : 0);
    biteAlertGroup.visible = params.showBiteAlert;
    if (params.showBiteAlert) {
      const sc = 1.0 + Math.sin(params.time * 16) * 0.14;
      biteAlertGroup.scale.setScalar(sc);
    }

    if (params.showFishShadow) {
      const orbitR = 0.72;
      fishShadowGroup.position.set(
        params.x + Math.cos(params.fishShadowAngle) * orbitR,
        RIVER_WATER_Y - 0.18,
        params.z + Math.sin(params.fishShadowAngle) * orbitR,
      );
      fishShadowGroup.rotation.y = -params.fishShadowAngle;
    }

    // Update fishing line curve from rod tip to bobber peg
    _tipPos.copy(params.lineStart);
    _midVec.set(params.x, bobberGroup.position.y + 0.24, params.z);
    const sag = params.showFishShadow ? 0.08 : 0.42;
    const attr = lineGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < LINE_POINTS; i++) {
      const t = i / (LINE_POINTS - 1);
      const lx = _tipPos.x + (_midVec.x - _tipPos.x) * t;
      const lz = _tipPos.z + (_midVec.z - _tipPos.z) * t;
      const ly = _tipPos.y + (_midVec.y - _tipPos.y) * t - Math.sin(t * Math.PI) * sag;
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
    // Animate nearby rippling hotspots only (phone-friendly distance culling!)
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

      // Occasional playful fish hop inside hotspot (every ~5.5 seconds)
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

    // Animate free rod stand glow before player grabs their starter rod
    if (!hasRod) {
      for (let i = 0; i < rodStands.length; i++) {
        const st = rodStands[i];
        st.rodDisplay.position.y = Math.sin(time * 2.6 + i) * 0.08;
        const pulse = 0.92 + Math.sin(time * 3.2 + i) * 0.12;
        st.glowRing.scale.setScalar(pulse);
      }
    }

    // Animate pooled splash ripples
    for (let i = 0; i < splashRipples.length; i++) {
      const r = splashRipples[i];
      if (!r.ring.visible) continue;
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.ring.visible = false;
        continue;
      }
      const u = r.age / r.maxAge;
      r.ring.scale.setScalar(0.5 + u * r.maxScale);
      r.mat.opacity = (1 - u) * 0.82;
    }

    // Animate pooled water droplets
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
