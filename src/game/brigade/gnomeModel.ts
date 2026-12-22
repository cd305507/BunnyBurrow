import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function mergeClean(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const cleaned = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal') g.deleteAttribute(key);
    }
    raw.dispose();
    return g;
  });
  const merged = mergeGeometries(cleaned, false);
  cleaned.forEach((g) => g.dispose());
  return merged ?? new THREE.BoxGeometry(0.4, 0.4, 0.4);
}

/**
 * Builds a gracefully drooping curved felt gnome cap (swept circular profile along a curved spine)
 * so the gnome has an unmistakable storybook silhouette instead of a rigid bare cone.
 */
function buildFloppyGnomeHatGeometry(): THREE.BufferGeometry {
  const segsU = 14; // radial
  const segsV = 12; // height
  const positions: number[] = [];
  const indices: number[] = [];

  for (let v = 0; v <= segsV; v++) {
    const t = v / segsV;
    // Spine curves up then playfully flops backward and slightly to the right
    const spineX = Math.pow(t, 1.9) * 0.22;
    const spineY = t * 0.96 - Math.pow(t, 3.1) * 0.16;
    const spineZ = -Math.pow(t, 2.2) * 0.42;
    // Plump tapered felt radius with soft rounded tip
    const radius = Math.max(0.025, 0.44 * Math.pow(1 - t, 0.86) + Math.sin(t * Math.PI) * 0.05);

    // Approximate tangent for ring orientation
    const tNext = Math.min(1, t + 0.05);
    const tx = Math.pow(tNext, 1.9) * 0.22 - spineX;
    const ty = tNext * 0.96 - Math.pow(tNext, 3.1) * 0.16 - spineY;
    const tz = -Math.pow(tNext, 2.2) * 0.42 - spineZ;
    const tangent = new THREE.Vector3(tx, ty, tz).normalize();
    const refUp = new THREE.Vector3(0, 0, 1);
    const side = new THREE.Vector3().crossVectors(refUp, tangent).normalize();
    const fwd = new THREE.Vector3().crossVectors(tangent, side).normalize();

    for (let u = 0; u <= segsU; u++) {
      const ang = (u / segsU) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const px = spineX + (side.x * ca + fwd.x * sa) * radius;
      const py = spineY + (side.y * ca + fwd.y * sa) * radius;
      const pz = spineZ + (side.z * ca + fwd.z * sa) * radius;
      positions.push(px, py, pz);
    }
  }

  const stride = segsU + 1;
  for (let v = 0; v < segsV; v++) {
    for (let u = 0; u < segsU; u++) {
      const a = v * stride + u;
      const b = a + 1;
      const c = (v + 1) * stride + u;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface GnomeSharedAssets {
  tunicGeo: THREE.BufferGeometry;
  beltGeo: THREE.BufferGeometry;
  buckleGeo: THREE.BufferGeometry;
  skinGeo: THREE.BufferGeometry;
  cheekGeo: THREE.BufferGeometry;
  beardGeo: THREE.BufferGeometry;
  eyeGeo: THREE.BufferGeometry;
  catchlightGeo: THREE.BufferGeometry;
  hatGeo: THREE.BufferGeometry;
  hatTrimGeo: THREE.BufferGeometry;
  bootGeo: THREE.BufferGeometry;
  armSleeveGeo: THREE.BufferGeometry;
  armMittenGeo: THREE.BufferGeometry;
  hpBgGeo: THREE.BufferGeometry;
  hpFillGeo: THREE.BufferGeometry;
  shadowGeo: THREE.BufferGeometry;

  tunicMat: THREE.MeshStandardMaterial;
  beltMat: THREE.MeshStandardMaterial;
  buckleMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  cheekMat: THREE.MeshStandardMaterial;
  beardMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  catchlightMat: THREE.MeshBasicMaterial;
  hatMat: THREE.MeshStandardMaterial;
  hatTrimMat: THREE.MeshStandardMaterial;
  bootMat: THREE.MeshStandardMaterial;
  mittenMat: THREE.MeshStandardMaterial;
  flashTunicMat: THREE.MeshStandardMaterial;
  flashHatMat: THREE.MeshStandardMaterial;
  hpBgMat: THREE.MeshBasicMaterial;

  dispose: () => void;
}

export interface PooledHeroGnome {
  root: THREE.Group;
  animGroup: THREE.Group;
  torsoGroup: THREE.Group;
  hatGroup: THREE.Group;
  leftBoot: THREE.Mesh;
  rightBoot: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  tunicMesh: THREE.Mesh;
  hatMesh: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
  shadowMesh: THREE.Mesh;
  // Local hit-recoil spring & defeat animation state
  recoil: number;
  prevHp: number;
  boundEnemyId: number;
  defeating: boolean;
  defeatAge: number;
  defeatStartX: number;
  defeatStartZ: number;
  defeatVelX: number;
  defeatSpinDir: number;
}

export function createGnomeSharedAssets(): GnomeSharedAssets {
  // 1. Plump flared storybook tunic (LatheGeometry — zero blocky cylinders!)
  const tunicProfile = [
    new THREE.Vector2(0.01, 0.24),
    new THREE.Vector2(0.56, 0.24),
    new THREE.Vector2(0.59, 0.36),
    new THREE.Vector2(0.54, 0.62),
    new THREE.Vector2(0.46, 0.92),
    new THREE.Vector2(0.36, 1.08),
    new THREE.Vector2(0.01, 1.12),
  ];
  const tunicGeo = new THREE.LatheGeometry(tunicProfile, 16);

  // 2. Cozy leather belt hugging the tunic waist
  const beltGeo = new THREE.TorusGeometry(0.535, 0.068, 8, 18).rotateX(Math.PI / 2).translate(0, 0.56, 0);

  // 3. Gleaming brass belt buckle + two round tunic buttons
  const buckleGeo = mergeClean([
    new THREE.BoxGeometry(0.24, 0.2, 0.09).translate(0, 0.56, 0.56),
    new THREE.SphereGeometry(0.055, 8, 6).translate(0, 0.78, 0.49),
    new THREE.SphereGeometry(0.055, 8, 6).translate(0, 0.94, 0.43),
  ]);

  // 4. Sculpted warm head + plump round gnome nose
  const skinGeo = mergeClean([
    new THREE.SphereGeometry(0.39, 14, 12).scale(1.06, 0.96, 0.98).translate(0, 1.28, 0.02),
    // Iconic bulbous rosy gnome nose!
    new THREE.SphereGeometry(0.145, 12, 10).scale(1.12, 0.96, 1.05).translate(0, 1.24, 0.42),
  ]);

  // 5. Soft rosy cheeks flanking the nose
  const cheekGeo = mergeClean([
    new THREE.SphereGeometry(0.11, 10, 8).scale(1.15, 0.88, 0.65).translate(-0.22, 1.2, 0.32),
    new THREE.SphereGeometry(0.11, 10, 8).scale(1.15, 0.88, 0.65).translate(0.22, 1.2, 0.32),
  ]);

  // 6. Sculpted fluffy tiered white beard + curled mustache + bushy mischievous eyebrows!
  const beardGeo = mergeClean([
    // Central plush beard teardrop
    new THREE.SphereGeometry(0.28, 12, 10).scale(1.02, 1.26, 0.76).translate(0, 0.94, 0.34),
    // Side beard puffs
    new THREE.SphereGeometry(0.22, 10, 8).scale(0.95, 1.08, 0.78).translate(-0.21, 1.03, 0.28),
    new THREE.SphereGeometry(0.22, 10, 8).scale(0.95, 1.08, 0.78).translate(0.21, 1.03, 0.28),
    // Lower beard curl tip
    new THREE.SphereGeometry(0.16, 10, 8).scale(0.92, 1.15, 0.7).translate(0, 0.69, 0.38),
    // Sweeping plush mustache wings
    new THREE.SphereGeometry(0.12, 10, 8).scale(1.45, 0.72, 0.72).rotateZ(-0.25).translate(-0.14, 1.15, 0.43),
    new THREE.SphereGeometry(0.12, 10, 8).scale(1.45, 0.72, 0.72).rotateZ(0.25).translate(0.14, 1.15, 0.43),
    // Expressive furrowed white eyebrows
    new THREE.CapsuleGeometry(0.042, 0.14, 5, 8).rotateZ(1.22).translate(-0.15, 1.4, 0.37),
    new THREE.CapsuleGeometry(0.042, 0.14, 5, 8).rotateZ(-1.22).translate(0.15, 1.4, 0.37),
  ]);

  // 7. Glossy dark eyes + sparkling animated-film white catchlights
  const eyeGeo = mergeClean([
    new THREE.SphereGeometry(0.068, 10, 8).translate(-0.145, 1.32, 0.365),
    new THREE.SphereGeometry(0.068, 10, 8).translate(0.145, 1.32, 0.365),
  ]);
  const catchlightGeo = mergeClean([
    new THREE.SphereGeometry(0.025, 6, 5).translate(-0.122, 1.345, 0.42),
    new THREE.SphereGeometry(0.025, 6, 5).translate(0.168, 1.345, 0.42),
  ]);

  // 8. Floppy curved crimson felt gnome hat (centered at crown pivot y=0!)
  const hatGeo = buildFloppyGnomeHatGeometry();
  // Rolled knit brim + fluffy pom-pom at curved tip
  const hatTrimGeo = mergeClean([
    new THREE.TorusGeometry(0.42, 0.085, 8, 18).rotateX(Math.PI / 2).translate(0, 0.02, 0),
    new THREE.SphereGeometry(0.13, 10, 8).translate(0.22, 0.8, -0.42),
  ]);

  // 9. Chunky turned-up leather cobbler boot (centered at ankle pivot)
  const bootGeo = mergeClean([
    new THREE.SphereGeometry(0.18, 10, 8).scale(0.95, 0.82, 1.38).translate(0, 0.12, 0.06),
    new THREE.SphereGeometry(0.12, 8, 6).translate(0, 0.17, 0.26), // turned-up storybook toe bulb!
    new THREE.CylinderGeometry(0.12, 0.14, 0.18, 10).translate(0, 0.24, -0.02),
  ]);

  // 10. Rounded puffed sleeve + cozy cream mitten (centered at shoulder pivot!)
  const armSleeveGeo = new THREE.CapsuleGeometry(0.125, 0.24, 6, 10).translate(0, -0.18, 0);
  const armMittenGeo = new THREE.SphereGeometry(0.135, 10, 8).scale(0.95, 1.05, 1.1).translate(0, -0.37, 0.05);

  const hpBgGeo = new THREE.PlaneGeometry(1.5, 0.2);
  const hpFillGeo = new THREE.PlaneGeometry(1.42, 0.13);
  const shadowGeo = new THREE.PlaneGeometry(1.62, 1.62).rotateX(-Math.PI / 2);

  // Rich warm storybook materials (soft PBR roughness + subtle warm emissive so shadows stay bright & toy-like)
  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x2c83b8,
    emissive: 0x103248,
    emissiveIntensity: 0.18,
    roughness: 0.84,
    metalness: 0.0,
  });
  const flashTunicMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffd27d,
    emissiveIntensity: 0.65,
    roughness: 0.55,
    metalness: 0.0,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x5c361e,
    roughness: 0.62,
    metalness: 0.05,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0xf7c948,
    emissive: 0x80560a,
    emissiveIntensity: 0.16,
    roughness: 0.32,
    metalness: 0.65,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffcfb0,
    emissive: 0x70422a,
    emissiveIntensity: 0.14,
    roughness: 0.72,
    metalness: 0.0,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xff8f8f,
    emissive: 0x6e2828,
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.0,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0xfdf8ef,
    emissive: 0x5c5346,
    emissiveIntensity: 0.14,
    roughness: 0.88,
    metalness: 0.0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x241812,
    roughness: 0.14,
    metalness: 0.05,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0xe23c34,
    emissive: 0x5a1210,
    emissiveIntensity: 0.2,
    roughness: 0.84,
    metalness: 0.0,
  });
  const flashHatMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: 0xffcf73,
    emissiveIntensity: 0.68,
    roughness: 0.55,
    metalness: 0.0,
  });
  const hatTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfff2dc,
    emissive: 0x524634,
    emissiveIntensity: 0.14,
    roughness: 0.88,
    metalness: 0.0,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e22,
    emissive: 0x26140a,
    emissiveIntensity: 0.12,
    roughness: 0.56,
    metalness: 0.05,
  });
  const mittenMat = new THREE.MeshStandardMaterial({
    color: 0xfae6c8,
    emissive: 0x4e3f2c,
    emissiveIntensity: 0.12,
    roughness: 0.84,
    metalness: 0.0,
  });
  const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x291a0f });

  const allGeos = [
    tunicGeo,
    beltGeo,
    buckleGeo,
    skinGeo,
    cheekGeo,
    beardGeo,
    eyeGeo,
    catchlightGeo,
    hatGeo,
    hatTrimGeo,
    bootGeo,
    armSleeveGeo,
    armMittenGeo,
    hpBgGeo,
    hpFillGeo,
    shadowGeo,
  ];
  const allMats: THREE.Material[] = [
    tunicMat,
    beltMat,
    buckleMat,
    skinMat,
    cheekMat,
    beardMat,
    eyeMat,
    catchlightMat,
    hatMat,
    hatTrimMat,
    bootMat,
    mittenMat,
    flashTunicMat,
    flashHatMat,
    hpBgMat,
  ];

  return {
    tunicGeo,
    beltGeo,
    buckleGeo,
    skinGeo,
    cheekGeo,
    beardGeo,
    eyeGeo,
    catchlightGeo,
    hatGeo,
    hatTrimGeo,
    bootGeo,
    armSleeveGeo,
    armMittenGeo,
    hpBgGeo,
    hpFillGeo,
    shadowGeo,
    tunicMat,
    beltMat,
    buckleMat,
    skinMat,
    cheekMat,
    beardMat,
    eyeMat,
    catchlightMat,
    hatMat,
    hatTrimMat,
    bootMat,
    mittenMat,
    flashTunicMat,
    flashHatMat,
    hpBgMat,
    dispose: () => {
      allGeos.forEach((g) => g.dispose());
      allMats.forEach((m) => m.dispose());
    },
  };
}

export function createPooledHeroGnome(
  shared: GnomeSharedAssets,
  contactShadowMat: THREE.Material,
  isSoftwareGl: boolean,
  trackMat: <T extends THREE.Material>(m: T) => T,
): PooledHeroGnome {
  const root = new THREE.Group();
  root.visible = false;

  const shadowMesh = new THREE.Mesh(shared.shadowGeo, contactShadowMat);
  shadowMesh.position.y = 0.026;
  root.add(shadowMesh);

  const animGroup = new THREE.Group();
  root.add(animGroup);

  const leftBoot = new THREE.Mesh(shared.bootGeo, shared.bootMat);
  leftBoot.position.set(-0.22, 0, 0.04);
  leftBoot.castShadow = !isSoftwareGl;
  const rightBoot = new THREE.Mesh(shared.bootGeo, shared.bootMat);
  rightBoot.position.set(0.22, 0, 0.04);
  rightBoot.castShadow = !isSoftwareGl;
  animGroup.add(leftBoot, rightBoot);

  const torsoGroup = new THREE.Group();
  animGroup.add(torsoGroup);

  const tunicMesh = new THREE.Mesh(shared.tunicGeo, shared.tunicMat);
  tunicMesh.castShadow = !isSoftwareGl;
  const beltMesh = new THREE.Mesh(shared.beltGeo, shared.beltMat);
  const buckleMesh = new THREE.Mesh(shared.buckleGeo, shared.buckleMat);
  const skinMesh = new THREE.Mesh(shared.skinGeo, shared.skinMat);
  skinMesh.castShadow = !isSoftwareGl;
  const cheekMesh = new THREE.Mesh(shared.cheekGeo, shared.cheekMat);
  const beardMesh = new THREE.Mesh(shared.beardGeo, shared.beardMat);
  const eyeMesh = new THREE.Mesh(shared.eyeGeo, shared.eyeMat);
  const catchlightMesh = new THREE.Mesh(shared.catchlightGeo, shared.catchlightMat);

  torsoGroup.add(
    tunicMesh,
    beltMesh,
    buckleMesh,
    skinMesh,
    cheekMesh,
    beardMesh,
    eyeMesh,
    catchlightMesh,
  );

  // Articulated arms with puffed sleeves & mittens
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.48, 0.96, 0.02);
  leftArm.add(
    new THREE.Mesh(shared.armSleeveGeo, shared.tunicMat),
    new THREE.Mesh(shared.armMittenGeo, shared.mittenMat),
  );
  const rightArm = new THREE.Group();
  rightArm.position.set(0.48, 0.96, 0.02);
  rightArm.add(
    new THREE.Mesh(shared.armSleeveGeo, shared.tunicMat),
    new THREE.Mesh(shared.armMittenGeo, shared.mittenMat),
  );
  torsoGroup.add(leftArm, rightArm);

  // Articulated floppy crimson felt hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 1.5, 0.0);
  const hatMesh = new THREE.Mesh(shared.hatGeo, shared.hatMat);
  hatMesh.castShadow = !isSoftwareGl;
  const hatTrimMesh = new THREE.Mesh(shared.hatTrimGeo, shared.hatTrimMat);
  hatGroup.add(hatMesh, hatTrimMesh);
  torsoGroup.add(hatGroup);

  // Diegetic floating HP bar (shown only once damaged)
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 2.75, 0);
  const bg = new THREE.Mesh(shared.hpBgGeo, shared.hpBgMat);
  const hpFillMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x52e068 }));
  const hpFillMesh = new THREE.Mesh(shared.hpFillGeo, hpFillMat);
  hpFillMesh.position.z = 0.02;
  hpBarGroup.add(bg, hpFillMesh);
  hpBarGroup.visible = false;
  root.add(hpBarGroup);

  return {
    root,
    animGroup,
    torsoGroup,
    hatGroup,
    leftBoot,
    rightBoot,
    leftArm,
    rightArm,
    tunicMesh,
    hatMesh,
    hpBarGroup,
    hpFillMesh,
    hpFillMat,
    shadowMesh,
    recoil: 0,
    prevHp: -1,
    boundEnemyId: -1,
    defeating: false,
    defeatAge: 0,
    defeatStartX: 0,
    defeatStartZ: 0,
    defeatVelX: 0,
    defeatSpinDir: 1,
  };
}

/**
 * Updates a pooled Hero Gnome with lively walk waddle, squash-and-stretch hit recoil,
 * and comedic animated-film pop-tumble defeat animation.
 */
export function updatePooledHeroGnome(
  g: PooledHeroGnome,
  shared: GnomeSharedAssets,
  dt: number,
  timeSec: number,
  phase: number,
  hp: number,
  maxHp: number,
  hitFlash: number,
  isPaused: boolean,
): void {
  if (g.defeating) {
    if (!isPaused) {
      g.defeatAge += dt;
    }
    const dur = 0.48;
    const t = Math.min(1, g.defeatAge / dur);
    if (t >= 1) {
      g.defeating = false;
      g.root.visible = false;
      return;
    }
    // Comedic upward pop-tumble + joyful spin + squash shrink-out
    const arcY = Math.sin(t * Math.PI) * 2.15;
    const shrink = t < 0.55 ? 1 + Math.sin((t / 0.55) * Math.PI) * 0.14 : Math.max(0.01, (1 - t) / 0.45);
    g.root.position.set(
      g.defeatStartX + g.defeatVelX * g.defeatAge,
      0,
      g.defeatStartZ - g.defeatAge * 2.2,
    );
    g.animGroup.position.set(0, arcY, 0);
    g.animGroup.rotation.set(-t * 1.9, g.defeatSpinDir * t * Math.PI * 3.4, g.defeatSpinDir * t * 0.9);
    g.animGroup.scale.setScalar(shrink);
    g.leftArm.rotation.set(-2.2, 0, -0.7);
    g.rightArm.rotation.set(-2.2, 0, 0.7);
    g.hatGroup.rotation.set(-0.5, 0, 0.35);
    g.hatGroup.position.y = 1.5 + t * 0.55;
    g.shadowMesh.scale.setScalar(Math.max(0.15, (1 - t) * 0.85));
    g.hpBarGroup.visible = false;
    g.tunicMesh.material = shared.flashTunicMat;
    g.hatMesh.material = shared.flashHatMat;
    return;
  }

  // Trigger snappy hit-recoil spring whenever hitFlash spikes or HP drops
  if (hitFlash > 0.085 || (g.prevHp > 0 && hp < g.prevHp)) {
    g.recoil = 1.0;
  }
  g.prevHp = hp;
  if (!isPaused && g.recoil > 0) {
    g.recoil = Math.max(0, g.recoil - dt * 6.8);
  }

  // 1. Lively animated-film stomp-waddle walk cycle
  const walkT = timeSec * 9.5 + phase;
  const stride = Math.sin(walkT);
  const stepLiftL = Math.max(0, Math.sin(walkT)) * 0.16;
  const stepLiftR = Math.max(0, -Math.sin(walkT)) * 0.16;
  const bounce = Math.abs(Math.sin(walkT)) * 0.12;

  g.leftBoot.position.set(-0.22, stepLiftL, 0.04 + stride * 0.17);
  g.leftBoot.rotation.x = -stride * 0.34;
  g.rightBoot.position.set(0.22, stepLiftR, 0.04 - stride * 0.17);
  g.rightBoot.rotation.x = stride * 0.34;

  // Arms swing opposite the boots
  g.leftArm.rotation.set(-stride * 0.55 - g.recoil * 0.65, 0, -0.22 - g.recoil * 0.35);
  g.rightArm.rotation.set(stride * 0.55 - g.recoil * 0.65, 0, 0.22 + g.recoil * 0.35);

  // Squash-and-stretch on hit + lively torso waddle
  const squashY = 1 - g.recoil * 0.22 + bounce * 0.18;
  const bulgeXZ = 1 + g.recoil * 0.16 - bounce * 0.08;
  g.animGroup.position.set(0, bounce * 0.65, -g.recoil * 0.22);
  g.animGroup.rotation.set(-g.recoil * 0.28, Math.sin(walkT * 0.5) * 0.08, stride * 0.09);
  g.animGroup.scale.set(bulgeXZ, squashY, bulgeXZ);

  // Floppy red hat lags slightly behind the stomp & whips back on hit!
  g.hatGroup.position.y = 1.5;
  g.hatGroup.rotation.set(
    Math.sin(walkT - 0.7) * 0.12 - g.recoil * 0.42,
    0,
    -stride * 0.16,
  );

  g.shadowMesh.scale.setScalar(0.95 - bounce * 0.35);

  // Warm hit-flash material swap (zero per-frame material allocation!)
  const flashing = hitFlash > 0;
  g.tunicMesh.material = flashing ? shared.flashTunicMat : shared.tunicMat;
  g.hatMesh.material = flashing ? shared.flashHatMat : shared.hatMat;

  // Diegetic HP bar
  const showHp = hp < maxHp;
  g.hpBarGroup.visible = showHp;
  if (showHp) {
    const pct = Math.max(0.02, Math.min(1, hp / Math.max(1, maxHp)));
    g.hpFillMesh.scale.x = pct;
    g.hpFillMesh.position.x = -(1 - pct) * 0.71;
    g.hpFillMat.color.setHex(pct > 0.45 ? 0x52e068 : pct > 0.22 ? 0xffc83d : 0xff5a52);
  }
}
