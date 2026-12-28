import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BossDefeatAnim,
  BossHazard,
  BossKind,
  BossWarningZone,
  EnemyEntity,
} from './types';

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
  headGroup?: THREE.Group;
  shellGroup?: THREE.Group;
  shellMat?: THREE.MeshStandardMaterial;
  eyelidsGroup?: THREE.Group;
  nightcapGroup?: THREE.Group;
}

export interface BrigadeBossManager {
  sync: (params: {
    timeSec: number;
    phase: string;
    activeBoss: EnemyEntity | null;
    defeatAnim: BossDefeatAnim | null;
    warningZone: BossWarningZone;
    hazards: BossHazard[];
    simToWorldX: (u: number) => number;
    simToWorldZ: (z: number) => number;
  }) => void;
  dispose: () => void;
}

export function createBrigadeBossManager(
  scene: THREE.Scene,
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

  // --- 1. BOSS BADGER (Clover Brook Bridge) — Cute, chubby, rosy-cheeked crowned badger! ---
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

  // --- 2. GRUMPY GOOSE (Blossom Crossing) — Plump snow-white goose with blossom hat & flapping wings! ---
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

  // --- 3. GIANT SNAIL (Mushroom Causeway) — Cute pastel slug + mushroom-spotted spiral shell + retractable eye-stalks! ---
  const buildSnailRig = (): BossRig => {
    const root = new THREE.Group();
    root.visible = false;
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);
    const flashTargets: FlashTarget[] = [];

    const slugMat = makeMat(0x9ee6c2, 0.72);
    flashTargets.push({ mat: slugMat, baseHex: 0x9ee6c2 });
    const shellMat = makeMat(0xc4694e, 0.42, 0.08);
    flashTargets.push({ mat: shellMat, baseHex: 0xc4694e });
    const spiralSpotMat = makeMat(0xfff1cc, 0.65);
    const eyeWhiteMat = makeMat(0xffffff, 0.4);
    const pupilMat = makeMat(0x1f1d28, 0.4);
    const cheekMat = makeMat(0xf79cb6, 0.75);

    // Chubby rounded slug base
    const baseGeo = trackGeo(
      new THREE.CapsuleGeometry(0.95, 1.85, 10, 14).rotateX(Math.PI / 2).scale(1.18, 0.66, 1.0).translate(0, 0.6, 0.1),
    );
    const baseMesh = new THREE.Mesh(baseGeo, slugMat);
    baseMesh.castShadow = !isSoftwareGl;
    bodyGroup.add(baseMesh);

    // Oversized glossy spiral mushroom-spotted shell
    const shellGroup = new THREE.Group();
    shellGroup.position.set(0, 1.65, -0.35);
    const shellGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(1.52, 18, 14).scale(0.94, 1.06, 1.04),
        new THREE.TorusGeometry(0.98, 0.34, 10, 18).rotateY(Math.PI / 2).translate(-0.74, 0, 0),
        new THREE.TorusGeometry(0.98, 0.34, 10, 18).rotateY(Math.PI / 2).translate(0.74, 0, 0),
      ]),
    );
    const spotsGeo = trackGeo(
      mergeParts([
        new THREE.TorusGeometry(0.54, 0.16, 8, 16).rotateY(Math.PI / 2).translate(-1.08, 0, 0),
        new THREE.TorusGeometry(0.54, 0.16, 8, 16).rotateY(Math.PI / 2).translate(1.08, 0, 0),
        new THREE.SphereGeometry(0.32, 10, 8).scale(1.0, 0.55, 1.0).translate(0, 1.54, 0.12),
        new THREE.SphereGeometry(0.26, 8, 6).scale(1.0, 0.65, 1.0).translate(0, 1.1, 1.15),
        new THREE.SphereGeometry(0.28, 8, 6).scale(1.0, 0.65, 1.0).translate(0, 1.06, -1.16),
      ]),
    );
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.castShadow = !isSoftwareGl;
    shellGroup.add(shellMesh, new THREE.Mesh(spotsGeo, spiralSpotMat));
    bodyGroup.add(shellGroup);

    // Retractable goofy head + tall wiggly eye-stalks!
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.02, 1.35);
    const headGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.84, 14, 12).scale(1.08, 0.95, 1.02).translate(0, 0.25, 0.1),
        // Two cute rounded eye-stalks
        new THREE.CapsuleGeometry(0.14, 0.78, 6, 8).rotateZ(0.22).translate(-0.46, 1.12, 0.22),
        new THREE.CapsuleGeometry(0.14, 0.78, 6, 8).rotateZ(-0.22).translate(0.46, 1.12, 0.22),
      ]),
    );
    const eyeWhitesGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.32, 10, 8).translate(-0.6, 1.66, 0.28),
        new THREE.SphereGeometry(0.32, 10, 8).translate(0.6, 1.66, 0.28),
      ]),
    );
    const pupilsGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.16, 8, 8).translate(-0.56, 1.68, 0.54),
        new THREE.SphereGeometry(0.16, 8, 8).translate(0.56, 1.68, 0.54),
      ]),
    );
    const cheeksGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.2, 8, 6).scale(1.2, 0.7, 0.6).translate(-0.66, 0.22, 0.72),
        new THREE.SphereGeometry(0.2, 8, 6).scale(1.2, 0.7, 0.6).translate(0.66, 0.22, 0.72),
      ]),
    );
    const headMesh = new THREE.Mesh(headGeo, slugMat);
    headMesh.castShadow = !isSoftwareGl;
    headGroup.add(
      headMesh,
      new THREE.Mesh(eyeWhitesGeo, eyeWhiteMat),
      new THREE.Mesh(pupilsGeo, pupilMat),
      new THREE.Mesh(cheeksGeo, cheekMat),
    );
    bodyGroup.add(headGroup);

    const shadow = buildShadow(root, 2.55);
    const hp = buildHpBar(root, 4.75);
    scene.add(root);
    return {
      kind: 'snail',
      root,
      bodyGroup,
      shadow,
      ...hp,
      flashTargets,
      headGroup,
      shellGroup,
      shellMat,
    };
  };

  // --- 4. SLEEPY OWL (Starlight Viaduct) — Chubby round indigo puffball owl with crooked nightcap & swooping wings! ---
  const buildOwlRig = (): BossRig => {
    const root = new THREE.Group();
    root.visible = false;
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);
    const flashTargets: FlashTarget[] = [];

    const indigoMat = makeMat(0x525ea8, 0.78);
    flashTargets.push({ mat: indigoMat, baseHex: 0x525ea8 });
    const creamMat = makeMat(0xf8f0dc, 0.8);
    flashTargets.push({ mat: creamMat, baseHex: 0xf8f0dc });
    const eyeGoldMat = makeMat(0xffdf6b, 0.35);
    const darkMat = makeMat(0x1f1c2e, 0.5);
    const capMat = makeMat(0x9b6be8, 0.72);
    const starMat = makeMat(0xffe054, 0.3, 0.25);

    const owlBodyGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(1.52, 16, 14).scale(1.06, 1.12, 0.96).translate(0, 1.95, 0),
        // Cute ear tufts
        new THREE.ConeGeometry(0.32, 0.68, 8).rotateZ(0.45).translate(-0.96, 3.38, 0.14),
        new THREE.ConeGeometry(0.32, 0.68, 8).rotateZ(-0.45).translate(0.96, 3.38, 0.14),
      ]),
    );
    const bellyFaceGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(1.16, 14, 12).scale(0.94, 1.0, 0.54).translate(0, 1.65, 1.02),
        new THREE.SphereGeometry(0.54, 12, 10).scale(1.0, 1.0, 0.45).translate(-0.56, 2.58, 1.18),
        new THREE.SphereGeometry(0.54, 12, 10).scale(1.0, 1.0, 0.45).translate(0.56, 2.58, 1.18),
      ]),
    );
    const eyesBeakGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.34, 10, 8).translate(-0.56, 2.58, 1.32),
        new THREE.SphereGeometry(0.34, 10, 8).translate(0.56, 2.58, 1.32),
        // Little rounded yellow beak & stubby toes
        new THREE.ConeGeometry(0.24, 0.46, 8).rotateX(Math.PI * 0.65).translate(0, 2.26, 1.54),
        new THREE.SphereGeometry(0.26, 8, 6).scale(1.2, 0.55, 1.3).translate(-0.52, 0.38, 0.35),
        new THREE.SphereGeometry(0.26, 8, 6).scale(1.2, 0.55, 1.3).translate(0.52, 0.38, 0.35),
      ]),
    );
    const pupilsGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.18, 8, 8).translate(-0.56, 2.58, 1.58),
        new THREE.SphereGeometry(0.18, 8, 8).translate(0.56, 2.58, 1.58),
      ]),
    );
    const owlBodyMesh = new THREE.Mesh(owlBodyGeo, indigoMat);
    owlBodyMesh.castShadow = !isSoftwareGl;
    bodyGroup.add(
      owlBodyMesh,
      new THREE.Mesh(bellyFaceGeo, creamMat),
      new THREE.Mesh(eyesBeakGeo, eyeGoldMat),
      new THREE.Mesh(pupilsGeo, darkMat),
    );

    // Expressive sleepy eyelids that snap WIDE OPEN before swooping!
    const eyelidsGroup = new THREE.Group();
    eyelidsGroup.position.set(0, 2.74, 1.34);
    const lidsGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(0.37, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52).translate(-0.56, 0, 0),
        new THREE.SphereGeometry(0.37, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52).translate(0.56, 0, 0),
      ]),
    );
    eyelidsGroup.add(new THREE.Mesh(lidsGeo, indigoMat));
    bodyGroup.add(eyelidsGroup);

    // Crooked sleeping nightcap with dangling golden star pom-pom!
    const nightcapGroup = new THREE.Group();
    nightcapGroup.position.set(0.15, 3.45, 0.05);
    const capCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.38, 0.66, -0.08),
      new THREE.Vector3(0.95, 0.84, -0.14),
      new THREE.Vector3(1.22, 0.38, 0.08),
    ]);
    const capGeo = trackGeo(
      mergeParts([
        new THREE.TorusGeometry(0.68, 0.16, 8, 16).rotateX(Math.PI / 2).translate(0, 0.04, 0),
        new THREE.TubeGeometry(capCurve, 12, 0.28, 8, false),
      ]),
    );
    const pomGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8).translate(1.24, 0.24, 0.1));
    nightcapGroup.add(new THREE.Mesh(capGeo, capMat), new THREE.Mesh(pomGeo, starMat));
    bodyGroup.add(nightcapGroup);

    // Wide rounded swooping wings
    const wingGeo = trackGeo(
      mergeParts([
        new THREE.SphereGeometry(1.04, 12, 10).scale(1.48, 0.3, 1.05).translate(1.05, 0, -0.06),
        new THREE.SphereGeometry(0.62, 10, 8).scale(1.25, 0.24, 0.85).translate(2.08, -0.05, -0.18),
      ]),
    );
    const leftWing = new THREE.Group();
    leftWing.position.set(-1.24, 2.15, 0.0);
    const lwMesh = new THREE.Mesh(wingGeo, indigoMat);
    lwMesh.scale.x = -1;
    lwMesh.castShadow = !isSoftwareGl;
    leftWing.add(lwMesh);

    const rightWing = new THREE.Group();
    rightWing.position.set(1.24, 2.15, 0.0);
    const rwMesh = new THREE.Mesh(wingGeo, indigoMat);
    rwMesh.castShadow = !isSoftwareGl;
    rightWing.add(rwMesh);
    bodyGroup.add(leftWing, rightWing);

    const shadow = buildShadow(root, 2.35);
    const hp = buildHpBar(root, 5.1);
    scene.add(root);
    return {
      kind: 'owl',
      root,
      bodyGroup,
      shadow,
      ...hp,
      flashTargets,
      eyelidsGroup,
      nightcapGroup,
      leftWing,
      rightWing,
    };
  };

  const bossRigs: Record<BossKind, BossRig> = {
    badger: buildBadgerRig(),
    goose: buildGooseRig(),
    snail: buildSnailRig(),
    owl: buildOwlRig(),
  };

  // --- 5. 3D Bridge Telegraph Warning Strip (2 draw calls total, hidden when idle!) ---
  const warningGroup = new THREE.Group();
  warningGroup.visible = false;
  const warnBaseGeo = trackGeo(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const warnBaseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff9f2e,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const warnFillMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4d4d,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const warnBaseMesh = new THREE.Mesh(warnBaseGeo, warnBaseMat);
  const warnFillMesh = new THREE.Mesh(warnBaseGeo, warnFillMat);
  warnFillMesh.position.y = 0.015;
  warningGroup.add(warnBaseMesh, warnFillMesh);
  scene.add(warningGroup);

  // --- 6. Avoidable Boss Hazards InstancedMesh (1 draw call for Snail slime orbs & Badger stomp ripples!) ---
  const maxHazards = 12;
  const hazardGeo = trackGeo(new THREE.SphereGeometry(0.62, 12, 10).scale(1.15, 0.85, 1.15));
  const hazardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x3b3b12,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.05,
    }),
  );
  const hazardMesh = new THREE.InstancedMesh(hazardGeo, hazardMat, maxHazards);
  hazardMesh.count = 0;
  hazardMesh.frustumCulled = false;
  scene.add(hazardMesh);

  const _dummy = new THREE.Object3D();
  const _color = new THREE.Color();

  const resetRigPose = (rig: BossRig) => {
    rig.bodyGroup.position.set(0, 0, 0);
    rig.bodyGroup.rotation.set(0, 0, 0);
    rig.bodyGroup.scale.set(1, 1, 1);
    rig.shadow.scale.setScalar(2.4);
    if (rig.crownGroup) {
      rig.crownGroup.position.set(0, 3.74, 0.18);
      rig.crownGroup.rotation.set(0, 0, 0);
    }
    if (rig.leftWing) rig.leftWing.rotation.set(0, 0, 0);
    if (rig.rightWing) rig.rightWing.rotation.set(0, 0, 0);
    if (rig.neckGroup) rig.neckGroup.rotation.set(0, 0, 0);
    if (rig.headGroup) {
      rig.headGroup.position.set(0, 1.02, 1.35);
      rig.headGroup.scale.set(1, 1, 1);
      rig.headGroup.rotation.set(0, 0, 0);
    }
    if (rig.shellGroup) {
      rig.shellGroup.position.set(0, 1.65, -0.35);
      rig.shellGroup.rotation.set(0, 0, 0);
      rig.shellGroup.scale.set(1, 1, 1);
    }
    if (rig.shellMat) {
      rig.shellMat.emissive.setHex(0x000000);
      rig.shellMat.emissiveIntensity = 0;
    }
    if (rig.eyelidsGroup) {
      rig.eyelidsGroup.position.set(0, 2.74, 1.34);
      rig.eyelidsGroup.scale.set(1, 1, 1);
    }
    if (rig.nightcapGroup) {
      rig.nightcapGroup.rotation.set(0, 0, 0);
    }
  };

  const sync: BrigadeBossManager['sync'] = ({
    timeSec,
    phase,
    activeBoss,
    defeatAnim,
    warningZone,
    hazards,
    simToWorldX,
    simToWorldZ,
  }) => {
    // Hide all bosses initially
    (Object.keys(bossRigs) as BossKind[]).forEach((k) => {
      bossRigs[k].root.visible = false;
    });

    // 1. Animate Active Boss (with unique entrance, idle, warning & action poses!)
    if (activeBoss && phase !== 'ready') {
      const kind = activeBoss.kind as BossKind;
      const rig = bossRigs[kind];
      rig.root.visible = true;
      resetRigPose(rig);

      const ex = simToWorldX(activeBoss.u);
      const ez = simToWorldZ(activeBoss.z);
      rig.root.position.set(ex, 0, ez);

      const bPhase = activeBoss.bossPhase ?? 'idle';
      const dur = Math.max(0.01, activeBoss.bossPhaseDuration ?? 1.0);
      const rem = Math.max(0, activeBoss.bossTimer ?? 0);
      const t = Math.max(0, Math.min(1, 1 - rem / dur));

      if (kind === 'badger') {
        if (bPhase === 'entrance') {
          // Bouncy leap onto the bridge + crown hops up and lands!
          const hop = Math.sin(Math.min(1, t * 1.45) * Math.PI) * 5.2;
          const settleBounce = t > 0.68 ? Math.sin(((t - 0.68) / 0.32) * Math.PI) * 0.45 : 0;
          rig.bodyGroup.position.y = hop + settleBounce;
          const squash = t > 0.64 && t < 0.78 ? 0.84 : 1;
          rig.bodyGroup.scale.set(1 / squash, squash, 1 / squash);
          if (rig.crownGroup) {
            rig.crownGroup.position.y = 3.74 + Math.max(0, Math.sin(t * Math.PI) * 1.15);
            rig.crownGroup.rotation.z = Math.sin(t * Math.PI * 3) * 0.25;
          }
        } else if (bPhase === 'warning') {
          // Puffs up wiggling before stomping!
          const puff = 1 + t * 0.16;
          rig.bodyGroup.scale.set(puff, 1 - t * 0.08, puff);
          rig.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 18)) * 0.35;
          rig.bodyGroup.rotation.z = Math.sin(timeSec * 22) * 0.1;
        } else if (bPhase === 'action') {
          const slam = Math.sin(t * Math.PI);
          rig.bodyGroup.scale.set(1 + slam * 0.24, 1 - slam * 0.22, 1 + slam * 0.24);
          rig.bodyGroup.position.y = 0;
        } else {
          rig.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 6.5)) * 0.24;
          rig.bodyGroup.rotation.z = Math.sin(timeSec * 4.2) * 0.06;
        }
      } else if (kind === 'goose') {
        if (bPhase === 'entrance') {
          // Flaps frantically down from the blossom sky!
          const desc = Math.pow(1 - t, 2) * 7.8;
          rig.bodyGroup.position.y = desc;
          rig.bodyGroup.rotation.x = (1 - t) * 0.35;
          const flap = Math.sin(timeSec * 24) * 0.85;
          if (rig.leftWing) rig.leftWing.rotation.z = -flap;
          if (rig.rightWing) rig.rightWing.rotation.z = flap;
          if (rig.neckGroup) rig.neckGroup.rotation.x = 0.28 + Math.sin(timeSec * 16) * 0.12;
        } else if (bPhase === 'warning') {
          // Hunkers low, extends neck, flares wings wide with angry honk shake!
          const dir = activeBoss.bossActionDir ?? 1;
          rig.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 16)) * 0.2;
          rig.bodyGroup.rotation.y = dir * 0.45;
          if (rig.neckGroup) rig.neckGroup.rotation.x = 0.52 + Math.sin(timeSec * 26) * 0.14;
          if (rig.leftWing) rig.leftWing.rotation.z = -0.55 - Math.sin(timeSec * 22) * 0.25;
          if (rig.rightWing) rig.rightWing.rotation.z = 0.55 + Math.sin(timeSec * 22) * 0.25;
        } else if (bPhase === 'action') {
          // Sweeping sideways across the bridge with frantic flapping!
          const dir = activeBoss.bossActionDir ?? 1;
          rig.bodyGroup.position.y = 0.45 + Math.sin(t * Math.PI) * 0.55;
          rig.bodyGroup.rotation.y = dir * 0.72;
          rig.bodyGroup.rotation.z = -dir * 0.24;
          const flap = Math.sin(timeSec * 28) * 0.9;
          if (rig.leftWing) rig.leftWing.rotation.z = -flap;
          if (rig.rightWing) rig.rightWing.rotation.z = flap;
          if (rig.neckGroup) rig.neckGroup.rotation.x = 0.62;
        } else {
          // Indignant waddle-strut
          rig.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 7.2)) * 0.18;
          rig.bodyGroup.rotation.z = Math.sin(timeSec * 7.2) * 0.09;
          const flap = Math.sin(timeSec * 7.2) * 0.22;
          if (rig.leftWing) rig.leftWing.rotation.z = 0.28 - flap;
          if (rig.rightWing) rig.rightWing.rotation.z = -0.28 + flap;
          if (rig.neckGroup) rig.neckGroup.rotation.x = Math.sin(timeSec * 7.2) * 0.14;
        }
      } else if (kind === 'snail') {
        if (bPhase === 'entrance') {
          // Pops up smoothly from mossy floor with bouncy stretch as eye-stalks unfurl!
          const pop = Math.min(1, t * 1.25);
          const easeOut = 1 - Math.pow(1 - pop, 3);
          rig.bodyGroup.scale.set(0.6 + 0.4 * easeOut, 0.2 + 0.8 * easeOut, 0.6 + 0.4 * easeOut);
          if (rig.headGroup) {
            rig.headGroup.scale.setScalar(0.25 + 0.75 * easeOut);
            rig.headGroup.rotation.z = Math.sin(t * Math.PI * 3) * 0.18;
          }
        } else if (bPhase === 'warning') {
          // Retracting eye-stalks & shimmering shell warning!
          if (rig.headGroup) {
            const tuck = 1 - t * 0.65;
            rig.headGroup.scale.setScalar(tuck);
            rig.headGroup.position.z = 1.35 - t * 0.9;
            rig.headGroup.rotation.z = Math.sin(timeSec * 24) * 0.16;
          }
          if (rig.shellMat) {
            rig.shellMat.emissive.setHex(0xd99b26);
            rig.shellMat.emissiveIntensity = 0.25 + Math.sin(timeSec * 18) * 0.18;
          }
        } else if (bPhase === 'action' || activeBoss.bossShelled) {
          // Completely tucked inside glossy shell!
          if (rig.headGroup) {
            rig.headGroup.scale.setScalar(0.01);
            rig.headGroup.position.set(0, 0.9, 0.0);
          }
          if (rig.shellGroup) {
            rig.shellGroup.position.set(0, 1.32, 0.05);
            rig.shellGroup.rotation.z = Math.sin(timeSec * 5) * 0.05;
            rig.shellGroup.scale.setScalar(1.08);
          }
          if (rig.shellMat) {
            rig.shellMat.emissive.setHex(0x88b04b);
            rig.shellMat.emissiveIntensity = 0.22;
          }
        } else if (bPhase === 'recover' || activeBoss.bossOpened) {
          // Popped wide open looking goofy & dizzy!
          if (rig.headGroup) {
            rig.headGroup.position.set(0, 1.15, 1.58);
            rig.headGroup.scale.setScalar(1.16);
            rig.headGroup.rotation.z = Math.sin(timeSec * 10) * 0.22;
          }
          rig.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 6)) * 0.12;
        } else {
          // Gentle bouncy glide
          rig.bodyGroup.position.y = Math.sin(timeSec * 4.2) * 0.08;
          if (rig.shellGroup) rig.shellGroup.rotation.z = Math.sin(timeSec * 3.1) * 0.05;
          if (rig.headGroup) rig.headGroup.rotation.z = Math.sin(timeSec * 5.2) * 0.1;
        }
      } else if (kind === 'owl') {
        if (bPhase === 'entrance') {
          // Floats softly down from the starlight sky!
          const hoverY = 1.05 + Math.pow(1 - t, 2) * 8.2;
          rig.bodyGroup.position.y = hoverY;
          const flap = Math.sin(timeSec * 10) * 0.55;
          if (rig.leftWing) rig.leftWing.rotation.z = -flap;
          if (rig.rightWing) rig.rightWing.rotation.z = flap;
          if (rig.nightcapGroup) rig.nightcapGroup.rotation.z = Math.sin(timeSec * 5) * 0.15;
        } else if (bPhase === 'warning') {
          // Eyes snap WIDE OPEN! Wings cock back ready to swoop!
          rig.bodyGroup.position.y = 1.35 + Math.sin(timeSec * 18) * 0.16;
          rig.bodyGroup.rotation.x = 0.24 + t * 0.25;
          if (rig.eyelidsGroup) rig.eyelidsGroup.scale.set(1, 0.05, 1);
          if (rig.leftWing) rig.leftWing.rotation.z = -0.68;
          if (rig.rightWing) rig.rightWing.rotation.z = 0.68;
          if (rig.nightcapGroup) rig.nightcapGroup.rotation.z = -0.25 + Math.sin(timeSec * 20) * 0.12;
        } else if (bPhase === 'action') {
          // Swooping low down the bridge!
          const diveLow = Math.sin(t * Math.PI);
          rig.bodyGroup.position.y = 1.45 - diveLow * 1.15;
          rig.bodyGroup.rotation.x = 0.55 * Math.cos(t * Math.PI);
          if (rig.eyelidsGroup) rig.eyelidsGroup.scale.set(1, 0.05, 1);
          if (rig.leftWing) {
            rig.leftWing.rotation.z = -0.22;
            rig.leftWing.rotation.y = 0.45;
          }
          if (rig.rightWing) {
            rig.rightWing.rotation.z = 0.22;
            rig.rightWing.rotation.y = -0.45;
          }
        } else {
          // Sleepy bobbing hover with drooping half-closed eyelids!
          rig.bodyGroup.position.y = 1.05 + Math.sin(timeSec * 3.4) * 0.34;
          rig.bodyGroup.rotation.z = Math.sin(timeSec * 2.1) * 0.08;
          const flap = Math.sin(timeSec * 5.2) * 0.36;
          if (rig.leftWing) rig.leftWing.rotation.z = -flap;
          if (rig.rightWing) rig.rightWing.rotation.z = flap;
          if (rig.eyelidsGroup) rig.eyelidsGroup.scale.set(1, 0.95 + Math.sin(timeSec * 2.2) * 0.12, 1);
          if (rig.nightcapGroup) rig.nightcapGroup.rotation.z = Math.sin(timeSec * 3.4) * 0.16;
        }
        // Keep shadow scaled gently with hover altitude
        rig.shadow.scale.setScalar(Math.max(1.2, 2.4 - rig.bodyGroup.position.y * 0.16));
      }

      // Hit flash feedback
      const flashing = activeBoss.hitFlash > 0;
      for (let f = 0; f < rig.flashTargets.length; f++) {
        const ft = rig.flashTargets[f];
        ft.mat.color.setHex(flashing ? 0xfff5d0 : ft.baseHex);
      }

      // Boss overhead health bar
      rig.hpBarGroup.visible = true;
      const pct = Math.max(0.02, Math.min(1, activeBoss.hp / Math.max(1, activeBoss.maxHp)));
      rig.hpFillMesh.scale.x = pct;
      rig.hpFillMesh.position.x = -(1 - pct) * 0.71;
      rig.hpFillMat.color.setHex(
        activeBoss.bossShelled
          ? 0x94a3b8
          : pct > 0.45
            ? 0x52e068
            : pct > 0.22
              ? 0xffc83d
              : 0xff5a52,
      );
    } else if (defeatAnim && phase !== 'ready') {
      // 2. Unique Comedic Defeat Animation per Boss during the 1.05s clear breather!
      const rig = bossRigs[defeatAnim.kind];
      rig.root.visible = true;
      resetRigPose(rig);
      rig.hpBarGroup.visible = false;

      const t = Math.max(0, Math.min(1, defeatAnim.age / Math.max(0.01, defeatAnim.duration)));
      const ex = simToWorldX(defeatAnim.u);
      const ez = simToWorldZ(defeatAnim.z);
      rig.root.position.set(ex, 0, ez);

      if (defeatAnim.kind === 'badger') {
        // Dizzy spin + crown launches spinning skyward + flops backward!
        rig.bodyGroup.rotation.y = t * Math.PI * 5;
        rig.bodyGroup.rotation.x = -t * 1.4;
        rig.bodyGroup.position.y = Math.sin(t * Math.PI) * 1.8;
        rig.bodyGroup.position.z = -t * 4.5;
        rig.bodyGroup.scale.setScalar(Math.max(0.05, 1 - t * 0.85));
        if (rig.crownGroup) {
          rig.crownGroup.position.y = 3.74 + t * 5.2;
          rig.crownGroup.rotation.z = t * Math.PI * 6;
        }
      } else if (defeatAnim.kind === 'goose') {
        // Pinwheel spin flapping wings wildly off into the blossom sky!
        rig.bodyGroup.rotation.y = t * Math.PI * 6;
        rig.bodyGroup.rotation.z = t * Math.PI * 2.5;
        rig.bodyGroup.position.y = t * 6.5;
        rig.bodyGroup.position.z = -t * 7.0;
        rig.bodyGroup.scale.setScalar(Math.max(0.05, 1 - t * 0.75));
        const flap = Math.sin(t * 36) * 1.1;
        if (rig.leftWing) rig.leftWing.rotation.z = -flap;
        if (rig.rightWing) rig.rightWing.rotation.z = flap;
      } else if (defeatAnim.kind === 'snail') {
        // Tucks into shell and zooms away spinning like a cartoon top!
        if (rig.headGroup) rig.headGroup.scale.setScalar(0.01);
        rig.bodyGroup.rotation.y = t * Math.PI * 10;
        rig.bodyGroup.position.y = t * t * 8.5;
        rig.bodyGroup.position.z = -t * 5.5;
        rig.bodyGroup.scale.setScalar(Math.max(0.05, 1 - t * 0.72));
      } else {
        // Sleepy Owl: nightcap flops down and floats drowsily upward tumbling in stars!
        rig.bodyGroup.rotation.x = t * Math.PI * 2.4;
        rig.bodyGroup.rotation.z = Math.sin(t * Math.PI * 4) * 0.5;
        rig.bodyGroup.position.y = 1.1 + t * 7.8;
        rig.bodyGroup.position.z = -t * 5.0;
        rig.bodyGroup.scale.setScalar(Math.max(0.05, 1 - t * 0.75));
        if (rig.nightcapGroup) rig.nightcapGroup.rotation.x = t * 1.2;
      }
      rig.shadow.scale.setScalar(Math.max(0.05, (1 - t) * 2.2));
    }

    // 3. Sync 3D Bridge Telegraph Warning Strip
    if (warningZone.active && phase === 'playing') {
      warningGroup.visible = true;
      const zWorldStart = simToWorldZ(warningZone.zStart);
      const zWorldEnd = simToWorldZ(warningZone.zEnd);
      const lenZ = Math.max(2.5, Math.abs(zWorldEnd - zWorldStart));
      const midZ = (zWorldStart + zWorldEnd) * 0.5;
      const worldCenterX = simToWorldX(warningZone.centerU);
      const worldWidth = Math.max(
        1.8,
        Math.abs(simToWorldX(warningZone.halfWidthU) - simToWorldX(-warningZone.halfWidthU)),
      );

      warningGroup.position.set(worldCenterX, 0.055, midZ);
      warnBaseMesh.scale.set(worldWidth, 1, lenZ);

      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 16);
      const baseHex =
        warningZone.kind === 'owl'
          ? 0xa78bfa
          : warningZone.kind === 'snail'
            ? 0x4ade80
            : warningZone.kind === 'goose'
              ? 0xfb923c
              : 0xfacc15;
      const strikeHex = warningZone.isStriking ? 0xff4545 : 0xff7b29;

      warnBaseMat.color.setHex(baseHex);
      warnBaseMat.opacity = 0.24 + pulse * 0.16;

      warnFillMat.color.setHex(strikeHex);
      warnFillMat.opacity = warningZone.isStriking ? 0.52 + pulse * 0.18 : 0.34 + pulse * 0.2;

      const fillFrac = Math.max(0.08, Math.min(1, warningZone.progress));
      if (warningZone.sweepDir !== 0) {
        // Horizontal fill sweeping left-to-right or right-to-left for Grumpy Goose!
        warnFillMesh.scale.set(worldWidth * fillFrac, 1, lenZ);
        warnFillMesh.position.x =
          warningZone.sweepDir > 0
            ? -worldWidth * 0.5 * (1 - fillFrac)
            : worldWidth * 0.5 * (1 - fillFrac);
        warnFillMesh.position.z = 0;
      } else {
        // Forward-advancing runway fill for Owl swoop, Snail slime, and Badger stomp!
        warnFillMesh.scale.set(worldWidth, 1, lenZ * fillFrac);
        warnFillMesh.position.x = 0;
        warnFillMesh.position.z = -lenZ * 0.5 * (1 - fillFrac);
      }
    } else {
      warningGroup.visible = false;
    }

    // 4. Sync Avoidable Boss Hazards (InstancedMesh — 1 draw call!)
    const hCount = phase === 'ready' ? 0 : Math.min(maxHazards, hazards.length);
    for (let i = 0; i < hCount; i++) {
      const h = hazards[i];
      const hx = simToWorldX(h.u);
      const hz = simToWorldZ(h.z);
      const bounce = h.kind === 'slime' ? Math.abs(Math.sin(h.phase)) * 0.52 : 0.12;
      const sx = h.kind === 'shock' ? 1.65 : 1.15;
      const sy = h.kind === 'shock' ? 0.42 : 0.95 + Math.sin(h.phase * 2) * 0.15;
      _dummy.position.set(hx, 0.48 + bounce, hz);
      _dummy.rotation.set(h.phase * 0.8, h.phase * 0.5, 0);
      _dummy.scale.set(sx, sy, sx);
      _dummy.updateMatrix();
      hazardMesh.setMatrixAt(i, _dummy.matrix);
      hazardMesh.setColorAt(i, _color.setHex(h.kind === 'slime' ? 0x86efac : 0xfde047));
    }
    hazardMesh.count = hCount;
    if (hCount > 0) {
      hazardMesh.instanceMatrix.needsUpdate = true;
      if (hazardMesh.instanceColor) hazardMesh.instanceColor.needsUpdate = true;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return { sync, dispose };
}
