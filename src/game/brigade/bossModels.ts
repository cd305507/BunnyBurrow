import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BossKind } from './types';

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    raw.dispose();
    return g;
  });
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  if (!merged) throw new Error('Failed to merge boss geometries');
  return merged;
}

interface FlashTarget {
  mat: THREE.MeshStandardMaterial;
  baseHex: number;
}

interface BossRig {
  kind: BossKind;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  shadow: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
  flashTargets: FlashTarget[];
  // Articulated sub-parts per boss
  crownGroup?: THREE.Group;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  neckGroup?: THREE.Group;
}

export interface BrigadeBossManager {
  sync: (params: {
    timeSec: number;
    scale: number;
    active: { kind: BossKind; x: number; z: number; health: number; flashing: boolean } | null;
    /** t runs 0 to 1 while a beaten boss tumbles away. */
    falling: { kind: BossKind; x: number; z: number; t: number } | null;
  }) => void;
  dispose: () => void;
}

export function createBrigadeBossManager(
  scene: THREE.Object3D,
  contactShadowMat: THREE.Material,
  isSoftwareGl: boolean,
): BrigadeBossManager {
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

  const hpBgGeo = trackGeo(new THREE.PlaneGeometry(1.5, 0.2));
  const hpFillGeo = trackGeo(new THREE.PlaneGeometry(1.42, 0.13));
  const hpBgMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x24160c }));
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2));

  const makeMat = (hex: number, roughness = 0.72, metalness = 0.04) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
      }),
    );

  const buildHpBar = (root: THREE.Group, hpY: number) => {
    const hpBarGroup = new THREE.Group();
    hpBarGroup.position.set(0, hpY, 0);
    hpBarGroup.scale.set(1.9, 1.4, 1);
    const bg = new THREE.Mesh(hpBgGeo, hpBgMat);
    const hpFillMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x52e068 }));
    const hpFillMesh = new THREE.Mesh(hpFillGeo, hpFillMat);
    hpFillMesh.position.z = 0.02;
    hpBarGroup.add(bg, hpFillMesh);
    hpBarGroup.visible = false;
    root.add(hpBarGroup);
    return { hpBarGroup, hpFillMesh, hpFillMat };
  };

  const buildShadow = (root: THREE.Group, scale: number) => {
    const shadow = new THREE.Mesh(shadowGeo, contactShadowMat);
    shadow.position.y = 0.028;
    shadow.scale.setScalar(scale);
    root.add(shadow);
    return shadow;
  };

  // --- 1. BOSS BADGER — Cute, chubby, rosy-cheeked crowned badger! ---
  const buildBadgerRig = (): BossRig => {
    const root = new THREE.Group();
    root.visible = false;
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);
    const flashTargets: FlashTarget[] = [];

    const furMat = makeMat(0x524c48, 0.8);
    flashTargets.push({ mat: furMat, baseHex: 0x524c48 });
    const creamMat = makeMat(0xf7f2e7, 0.78);
    flashTargets.push({ mat: creamMat, baseHex: 0xf7f2e7 });
    const darkMat = makeMat(0x23201e, 0.65);
    const cheekMat = makeMat(0xf59ea8, 0.75);
    const crownMat = makeMat(0xf8c83c, 0.35, 0.25);

    const bodyGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(1.52, 16, 12).scale(1.14, 1.0, 0.94).translate(0, 1.48, 0),
        new THREE.SphereGeometry(0.48, 10, 8).scale(1.0, 0.85, 1.1).translate(-1.35, 1.15, 0.58),
        new THREE.SphereGeometry(0.48, 10, 8).scale(1.0, 0.85, 1.1).translate(1.35, 1.15, 0.58),
        new THREE.SphereGeometry(0.42, 10, 8).scale(1.1, 0.65, 1.35).translate(-0.78, 0.3, 0.28),
        new THREE.SphereGeometry(0.42, 10, 8).scale(1.1, 0.65, 1.35).translate(0.78, 0.3, 0.28),
      ]),
    );
    const faceGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.96, 14, 12).scale(1.04, 0.96, 0.98).translate(0, 2.86, 0.22),
        new THREE.SphereGeometry(0.32, 10, 8).translate(-0.76, 3.56, 0.12),
        new THREE.SphereGeometry(0.32, 10, 8).translate(0.76, 3.56, 0.12),
        new THREE.SphereGeometry(0.95, 12, 10).scale(0.86, 0.82, 0.55).translate(0, 1.38, 1.02),
      ]),
    );
    const stripesGeo = trackGeo(
      mergeParts([
        new THREE.CapsuleGeometry(0.18, 0.72, 6, 8).rotateZ(0.14).translate(-0.42, 2.98, 0.95),
        new THREE.CapsuleGeometry(0.18, 0.72, 6, 8).rotateZ(-0.14).translate(0.42, 2.98, 0.95),
        new THREE.SphereGeometry(0.24, 10, 8).scale(1.1, 0.85, 0.95).translate(0, 2.66, 1.16),
        new THREE.SphereGeometry(0.15, 8, 8).translate(-0.36, 3.04, 1.13),
        new THREE.SphereGeometry(0.15, 8, 8).translate(0.36, 3.04, 1.13),
      ]),
    );
    const cheeksGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.18, 8, 6).scale(1.2, 0.75, 0.6).translate(-0.66, 2.68, 0.98),
        new THREE.SphereGeometry(0.18, 8, 6).scale(1.2, 0.75, 0.6).translate(0.66, 2.68, 0.98),
        // Cute specular eye highlights
        new THREE.SphereGeometry(0.055, 6, 6).translate(-0.31, 3.1, 1.26),
        new THREE.SphereGeometry(0.055, 6, 6).translate(0.41, 3.1, 1.26),
      ]),
    );

    const bodyMesh = new THREE.Mesh(bodyGeo, furMat);
    const faceMesh = new THREE.Mesh(faceGeo, creamMat);
    const stripesMesh = new THREE.Mesh(stripesGeo, darkMat);
    const cheeksMesh = new THREE.Mesh(cheeksGeo, cheekMat);
    bodyMesh.castShadow = !isSoftwareGl;
    faceMesh.castShadow = !isSoftwareGl;
    bodyGroup.add(bodyMesh, faceMesh, stripesMesh, cheeksMesh);

    // Articulated golden crown so it bounces on entrance & pops off on defeat!
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 3.74, 0.18);
    const crownGeo = trackGeo(
      mergeParts([
        new THREE.CylinderGeometry(0.62, 0.52, 0.34, 12).translate(0, 0.17, 0),
        new THREE.SphereGeometry(0.14, 8, 6).translate(-0.4, 0.44, 0.12),
        new THREE.SphereGeometry(0.17, 8, 6).translate(0, 0.52, 0.14),
        new THREE.SphereGeometry(0.14, 8, 6).translate(0.4, 0.44, 0.12),
      ]),
    );
    crownGroup.add(new THREE.Mesh(crownGeo, crownMat));
    bodyGroup.add(crownGroup);

    const shadow = buildShadow(root, 2.45);
    const hp = buildHpBar(root, 4.9);
    scene.add(root);
    return {
      kind: 'badger',
      root,
      bodyGroup,
      shadow,
      ...hp,
      flashTargets,
      crownGroup,
    };
  };

  // --- 2. GRUMPY GOOSE — Plump snow-white goose with blossom hat & flapping wings! ---
  const buildGooseRig = (): BossRig => {
    const root = new THREE.Group();
    root.visible = false;
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);
    const flashTargets: FlashTarget[] = [];

    const featherMat = makeMat(0xfffdf8, 0.72);
    flashTargets.push({ mat: featherMat, baseHex: 0xfffdf8 });
    const wingMat = makeMat(0xf5f0e6, 0.76);
    flashTargets.push({ mat: wingMat, baseHex: 0xf5f0e6 });
    const beakMat = makeMat(0xff8e2b, 0.48);
    const darkMat = makeMat(0x1f1c24, 0.5);
    const blossomMat = makeMat(0xff9ec4, 0.65);

    // Plump rounded goose body + puffy tail + webbed feet
    const bodyGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(1.42, 16, 12).scale(1.06, 0.94, 1.24).translate(0, 1.48, -0.1),
        // Cute upturned fluffy tail tuft
        new THREE.SphereGeometry(0.62, 10, 8).scale(0.9, 0.85, 1.15).translate(0, 1.98, -1.52),
      ]),
    );
    const feetGeo = trackGeo(
      mergeParts([
        new THREE.CylinderGeometry(0.14, 0.12, 0.66, 8).translate(-0.56, 0.36, 0.1),
        new THREE.CylinderGeometry(0.14, 0.12, 0.66, 8).translate(0.56, 0.36, 0.1),
        new THREE.SphereGeometry(0.46, 10, 6).scale(1.05, 0.25, 1.35).translate(-0.56, 0.1, 0.32),
        new THREE.SphereGeometry(0.46, 10, 6).scale(1.05, 0.25, 1.35).translate(0.56, 0.1, 0.32),
      ]),
    );
    const bodyMesh = new THREE.Mesh(bodyGeo, featherMat);
    bodyMesh.castShadow = !isSoftwareGl;
    const feetMesh = new THREE.Mesh(feetGeo, beakMat);
    bodyGroup.add(bodyMesh, feetMesh);

    // Articulated S-neck + grumpy head + blossom flower stuck on head!
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 1.95, 0.85);
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.72, 0.35),
      new THREE.Vector3(0, 1.42, 0.08),
      new THREE.Vector3(0, 1.82, 0.25),
    ]);
    const neckHeadGeo = trackGeo(
      mergeParts([
        new THREE.TubeGeometry(neckCurve, 12, 0.34, 10, false),
        new THREE.SphereGeometry(0.66, 14, 12).scale(1.0, 0.96, 1.06).translate(0, 2.02, 0.36),
      ]),
    );
    const beakGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.42, 10, 8).scale(0.95, 0.44, 1.48).translate(0, 1.92, 1.08),
        new THREE.SphereGeometry(0.32, 10, 8).scale(0.85, 0.3, 1.15).translate(0, 1.74, 0.96),
      ]),
    );
    const eyesBrowsGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.13, 8, 8).translate(-0.36, 2.16, 0.88),
        new THREE.SphereGeometry(0.13, 8, 8).translate(0.36, 2.16, 0.88),
        // Hilarious grumpy V-eyebrows!
        new THREE.CapsuleGeometry(0.065, 0.28, 4, 6).rotateZ(1.18).translate(-0.34, 2.34, 0.95),
        new THREE.CapsuleGeometry(0.065, 0.28, 4, 6).rotateZ(-1.18).translate(0.34, 2.34, 0.95),
      ]),
    );
    const petalCrownGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.24, 8, 6).scale(1.2, 0.38, 1.0).translate(-0.26, 2.62, 0.34),
        new THREE.SphereGeometry(0.24, 8, 6).scale(1.2, 0.38, 1.0).translate(0.26, 2.62, 0.34),
        new THREE.SphereGeometry(0.24, 8, 6).scale(1.0, 0.38, 1.2).translate(0, 2.62, 0.6),
        new THREE.SphereGeometry(0.24, 8, 6).scale(1.0, 0.38, 1.2).translate(0, 2.62, 0.08),
      ]),
    );
    const neckMesh = new THREE.Mesh(neckHeadGeo, featherMat);
    neckMesh.castShadow = !isSoftwareGl;
    neckGroup.add(
      neckMesh,
      new THREE.Mesh(beakGeo, beakMat),
      new THREE.Mesh(eyesBrowsGeo, darkMat),
      new THREE.Mesh(petalCrownGeo, blossomMat),
    );
    bodyGroup.add(neckGroup);

    // Big flapping rounded Left & Right wings
    const wingGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.92, 12, 10).scale(1.38, 0.34, 0.96).translate(0.92, 0, -0.05),
        new THREE.SphereGeometry(0.56, 10, 8).scale(1.2, 0.26, 0.72).translate(1.85, -0.04, -0.2),
      ]),
    );
    const leftWing = new THREE.Group();
    leftWing.position.set(-1.12, 1.72, 0.0);
    const lwMesh = new THREE.Mesh(wingGeo, wingMat);
    lwMesh.scale.x = -1;
    lwMesh.castShadow = !isSoftwareGl;
    leftWing.add(lwMesh);

    const rightWing = new THREE.Group();
    rightWing.position.set(1.12, 1.72, 0.0);
    const rwMesh = new THREE.Mesh(wingGeo, wingMat);
    rwMesh.castShadow = !isSoftwareGl;
    rightWing.add(rwMesh);
    bodyGroup.add(leftWing, rightWing);

    const shadow = buildShadow(root, 2.4);
    const hp = buildHpBar(root, 4.9);
    scene.add(root);
    return {
      kind: 'goose',
      root,
      bodyGroup,
      shadow,
      ...hp,
      flashTargets,
      neckGroup,
      leftWing,
      rightWing,
    };
  };

  const bossRigs: Record<BossKind, BossRig> = { badger: buildBadgerRig(), goose: buildGooseRig() };

  const resetRigPose = (rig: BossRig) => {
    rig.bodyGroup.position.set(0, 0, 0);
    rig.bodyGroup.rotation.set(0, 0, 0);
    rig.bodyGroup.scale.set(1, 1, 1);
    rig.shadow.scale.setScalar(2.4);
    if (rig.crownGroup) {
      rig.crownGroup.position.set(0, 3.74, 0.18);
      rig.crownGroup.rotation.set(0, 0, 0);
    }
    rig.leftWing?.rotation.set(0, 0, 0);
    rig.rightWing?.rotation.set(0, 0, 0);
    rig.neckGroup?.rotation.set(0, 0, 0);
  };

  const sync: BrigadeBossManager['sync'] = ({ timeSec, scale, active, falling }) => {
    for (const rig of Object.values(bossRigs)) rig.root.visible = false;
    const shown = active ?? falling;
    if (!shown) return;
    const rig = bossRigs[shown.kind];
    rig.root.visible = true;
    rig.root.position.set(shown.x, 0, shown.z);
    rig.root.scale.setScalar(scale);
    resetRigPose(rig);
    rig.hpBarGroup.visible = Boolean(active);

    if (active) {
      if (active.kind === 'badger') {
        rig.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 5)) * 0.24;
        rig.bodyGroup.rotation.z = Math.sin(timeSec * 5) * 0.08;
      } else {
        // Indignant waddle
        const flap = Math.sin(timeSec * 7.2) * 0.22;
        rig.bodyGroup.position.y = Math.abs(flap) * 0.8;
        rig.bodyGroup.rotation.z = flap * 0.4;
        if (rig.leftWing) rig.leftWing.rotation.z = 0.28 - flap;
        if (rig.rightWing) rig.rightWing.rotation.z = -0.28 + flap;
        if (rig.neckGroup) rig.neckGroup.rotation.x = flap * 0.6;
      }
      for (const f of rig.flashTargets) f.mat.color.setHex(active.flashing ? 0xfff5d0 : f.baseHex);
      const pct = Math.max(0.02, Math.min(1, active.health));
      rig.hpFillMesh.scale.x = pct;
      rig.hpFillMesh.position.x = -(1 - pct) * 0.71;
      rig.hpFillMat.color.setHex(0xff5548);
      return;
    }

    const t = falling ? falling.t : 1;
    rig.bodyGroup.rotation.y = t * Math.PI * 5;
    rig.bodyGroup.position.y = Math.sin(t * Math.PI) * 2.4;
    rig.bodyGroup.position.z = -t * 5;
    rig.bodyGroup.scale.setScalar(Math.max(0.05, 1 - t * 0.85));
    if (rig.crownGroup) {
      rig.crownGroup.position.y = 3.74 + t * 5.2;
      rig.crownGroup.rotation.z = t * Math.PI * 6;
    }
    if (rig.leftWing) rig.leftWing.rotation.z = -Math.sin(t * 36) * 1.1;
    if (rig.rightWing) rig.rightWing.rotation.z = Math.sin(t * 36) * 1.1;
    rig.shadow.scale.setScalar(Math.max(0.05, (1 - t) * 2.2));
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return { sync, dispose };
}
