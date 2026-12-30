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
