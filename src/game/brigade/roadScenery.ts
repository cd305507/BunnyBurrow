import * as THREE from 'three';
import {
  LeafPile,
  Scatter,
  createFlagstoneTextures,
  createFlowerGeometry,
  createGlowTexture,
  createGrassTexture,
  createLampPostGeometry,
  createMushroomGeometry,
  createStoneGeometry,
  mergeParts,
  seededRandom,
} from './art';
import { Grove } from './trees';
import { LIGHTS, World, pickLeafColor } from './worlds';

export const ROAD_HALF = 4.6;
export const ROAD_LENGTH = 62;

/**
 * The meadow and stone road. It is drawn once into a still picture, so it can be far more
 * detailed than anything that has to be drawn every frame.
 */
export function buildRoadScenery(camera: THREE.Camera, world: World): THREE.Scene {
  const { place } = world;
  const light = LIGHTS[world.time];
  const night = world.time === 'night';
  // Only plant what this screen can see, which keeps phones from holding a whole forest in memory
  const view = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  const spot = new THREE.Sphere();
  const inView = (x: number, z: number, r: number) => {
    spot.center.set(x, r * 0.6, z);
    spot.radius = r;
    return view.intersectsSphere(spot);
  };
  const scene = new THREE.Scene();
  const random = seededRandom(2026 + world.num * 31);
  scene.background = new THREE.Color(light.sky);
  scene.fog = new THREE.Fog(light.fog, 70, 190);

  scene.add(new THREE.HemisphereLight(light.hemiSky, light.hemiGround, light.hemi));
  const sun = new THREE.DirectionalLight(light.sun, light.sunPower);
  sun.position.set(-26, 40, -14);
  sun.target.position.set(0, 0, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera;
  cam.left = -48;
  cam.right = 48;
  cam.top = 52;
  cam.bottom = -52;
  cam.near = 5;
  cam.far = 130;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const grass = createGrassTexture(place.ground);
  grass.repeat.set(26, 26);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: new THREE.Color().setScalar(place.shine), map: grass, roughness: 0.95 }),
  );
  ground.position.set(0, -0.03, -80);
  ground.receiveShadow = true;
  scene.add(ground);

  const stones = createFlagstoneTextures();
  const roadLength = 230;
  stones.map.repeat.set(1, roadLength / 20);
  stones.bump.repeat.copy(stones.map.repeat);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_HALF * 2 + 0.5, roadLength).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: place.road, map: stones.map, bumpMap: stones.bump, bumpScale: 1.5, roughness: 0.82 }),
  );
  road.position.set(0, 0, 30 - roadLength / 2);
  road.receiveShadow = true;
  scene.add(road);

  const leaves = new LeafPile(random);
  const flowers = new Scatter(createFlowerGeometry());
  const mushrooms = new Scatter(createMushroomGeometry());
  const pebbles = new Scatter(createStoneGeometry());
  const grove = new Grove(place, leaves, random);
  // Plain grass takes its color from the ground, so edges blend in everywhere
  const grass3 = place.ground.map((hex) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }));
  const tuft = (x: number, z: number, size: number, count: number, dark = false) => {
    const { h, s, l } = grass3[dark ? 2 : 0];
    leaves.tuft(x, z, size, count, h, Math.min(0.8, l * (dark ? 0.95 : 0.85)), s * 0.9);
  };

  // Soft, uneven edge where the grass creeps over the stones
  for (let z = 14; z > -135; z -= 0.3) {
    const far = z < -45;
    for (const side of [-1, 1]) {
      const wobble = Math.sin(z * 0.55 + side) * 0.2 + Math.sin(z * 1.7) * 0.1;
      const edge = ROAD_HALF + 0.12 + wobble;
      if (!inView(side * edge, z, 2)) continue;
      if (!far || random() > 0.5) {
        tuft(side * (edge + random() * 0.3), z, far ? 0.6 : 0.36, far ? 4 : 7, random() > 0.5);
      }
      if (random() > 0.55) {
        const tone = [place.rocks, place.rocks, 0xe9dfc9][Math.floor(random() * 3)];
        pebbles.add(side * (edge - 0.1 + random() * 0.8), 0.02, z, 0.14 + random() * 0.26, random() * 6, tone);
      }
      if (random() > 0.6) tuft(side * (edge + 0.5 + random() * 1.5), z, 0.45, 6);
      if (random() < 0.28 * place.blooms) {
        const hex = place.flowers[Math.floor(random() * place.flowers.length)];
        for (let i = 0; i < 3; i++) {
          flowers.add(side * (edge + 0.4 + random() * 1.3), 0, z + random(), 0.8 + random() * 0.5, random() * 6, hex);
        }
      }
      if (random() < 0.045 * place.mushrooms) {
        mushrooms.add(side * (edge + 0.7 + random() * 0.8), 0, z, 0.9 + random() * 0.9, random() * 6);
      }
    }
  }

  const bush = (x: number, z: number, r: number) => {
    if (!inView(x, z, r * 1.8)) return;
    const far = Math.max(1, (12 - z) / 34);
    if (place.bushes === 'rock') {
      for (let i = 0; i < 2; i++) {
        pebbles.add(x + (random() - 0.5) * r * 1.6, r * 0.2, z + (random() - 0.5) * r, r * (0.9 + random() * 0.9), random() * 6, place.rocks);
      }
      if (random() > 0.5) return;
    }
    const { hue, saturation, light } = pickLeafColor(place, random);
    const lumps = 3;
    for (let i = 0; i < lumps; i++) {
      const lr = r * (0.65 + random() * 0.4);
      const count = Math.round((300 * lr * lr) / (far * far * 0.9) + 40);
      leaves.clump(
        x + (random() - 0.5) * r * 1.3,
        lr * 0.42,
        z + (random() - 0.5) * r * 1.1,
        lr,
        0.86,
        count,
        0.34 * Math.min(2.6, 0.75 + far * 0.35),
        hue,
        saturation,
        light,
      );
    }
    if (random() < 0.45 * place.blooms) {
      const hex = place.flowers[Math.floor(random() * place.flowers.length)];
      for (let i = 0; i < 7; i++) {
        const a = random() * 6.28;
        flowers.add(x + Math.cos(a) * r * 0.8, r * 0.75 + random() * 0.3, z + Math.sin(a) * r * 0.6 + r * 0.3, 0.9, a, hex);
      }
    }
  };
  const tree = (x: number, z: number, s: number) => {
    if (!inView(x, z, s * 4.6)) return;
    const far = Math.max(1, (12 - z) / 34);
    grove.add(x, z, s, far);
  };

  for (let z = 13; z > -140; z -= z > -45 ? 2.1 : 3.4) {
    for (const side of [-1, 1]) {
      const grow = z > -45 ? 1 : 1.5;
      bush(side * (7 + random() * 1.4), z + random(), (0.75 + random() * 0.5) * grow);
      if (random() > 0.35) bush(side * (9.4 + random() * 2), z + random(), (1 + random() * 0.6) * grow);
      if (random() > 0.3) tree(side * (11 + random() * 4), z + random() * 2, (0.95 + random() * 0.4) * grow);
      tree(side * (17 + random() * 6), z + random() * 2, (1.1 + random() * 0.4) * grow);
      if (random() > 0.25) tree(side * (25 + random() * 10), z + random() * 2, (1.2 + random() * 0.5) * grow);
    }
  }

  // Two little burrows with round doors tucked beside the road
  for (const [x, z, door] of [
    [-7.6, -15, 0xf0a032],
    [7.9, -31, 0x3f9fe0],
  ]) {
    const mound = new THREE.Mesh(
      mergeParts([
        [new THREE.SphereGeometry(1.9, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.92, 1), new THREE.Color(place.ground[1]).getHex()],
        [new THREE.CylinderGeometry(0.86, 0.86, 0.3, 26).rotateX(Math.PI / 2).translate(0, 0.78, 1.72), 0xf6e3c0],
        [new THREE.CylinderGeometry(0.7, 0.7, 0.36, 26).rotateX(Math.PI / 2).translate(0, 0.76, 1.74), door],
        [new THREE.SphereGeometry(0.08, 8, 6).translate(0.38, 0.76, 1.96), 0xffdf6b],
        [new THREE.CylinderGeometry(0.2, 0.24, 0.8, 12).translate(-0.8, 1.9, -0.2), 0xd98a5c],
        [new THREE.CylinderGeometry(0.27, 0.27, 0.14, 12).translate(-0.8, 2.3, -0.2), 0xb96a40],
      ]),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    );
    mound.position.set(x, 0, z);
    mound.rotation.y = x < 0 ? 0.55 : -0.55;
    mound.castShadow = mound.receiveShadow = true;
    scene.add(mound);
  }

  if (night) {
    // Warm lamps along the road
    const posts = new Scatter(createLampPostGeometry());
    const bulbs: THREE.Mesh[] = [];
    const bulbGeo = new THREE.SphereGeometry(0.34, 16, 12);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false, fog: false });
    const glowGeo = new THREE.PlaneGeometry(1, 1);
    const glowMat = new THREE.MeshBasicMaterial({
      map: createGlowTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });
    for (let z = 8, i = 0; z > -110; z -= 12, i++) {
      for (const side of [-1, 1]) {
        const x = side * (ROAD_HALF + 0.95);
        const at = z - (side > 0 ? 6 : 0);
        posts.add(x, 0, at, 1);
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(x, 2.66, at);
        const halo = new THREE.Mesh(glowGeo, glowMat);
        halo.position.set(x, 2.66, at + 0.4);
        halo.quaternion.copy(camera.quaternion);
        halo.scale.setScalar(3.4);
        const pool = new THREE.Mesh(glowGeo, glowMat);
        pool.position.set(x - side * 0.8, 0.04, at);
        pool.rotation.x = -Math.PI / 2;
        pool.scale.setScalar(8);
        bulbs.push(bulb, halo, pool);
      }
    }
    scene.add(posts.build(), ...bulbs);
  }

  scene.add(leaves.build(), flowers.build(), mushrooms.build(), pebbles.build(), ...grove.build());
  return scene;
}
