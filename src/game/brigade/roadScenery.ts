import * as THREE from 'three';
import {
  LeafPile,
  Scatter,
  createFlagstoneTextures,
  createFlowerGeometry,
  createGrassTexture,
  createMushroomGeometry,
  createStoneGeometry,
  mergeParts,
  seededRandom,
} from './art';

export const ROAD_HALF = 4.6;
export const ROAD_LENGTH = 62;

/**
 * The meadow and stone road. It is drawn once into a still picture, so it can be far more
 * detailed than anything that has to be drawn every frame.
 */
export function buildRoadScenery(camera: THREE.Camera): THREE.Scene {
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
  const random = seededRandom(2026);
  scene.background = new THREE.Color(0xa9dcf5);
  scene.fog = new THREE.Fog(0xbfe6d0, 70, 190);

  scene.add(new THREE.HemisphereLight(0xdff2ff, 0x6f9a4a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0cf, 3.1);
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

  const grass = createGrassTexture();
  grass.repeat.set(26, 26);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }),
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
    new THREE.MeshStandardMaterial({ map: stones.map, bumpMap: stones.bump, bumpScale: 1.5, roughness: 0.82 }),
  );
  road.position.set(0, 0, 30 - roadLength / 2);
  road.receiveShadow = true;
  scene.add(road);

  const leaves = new LeafPile(random);
  const flowers = new Scatter(createFlowerGeometry());
  const mushrooms = new Scatter(createMushroomGeometry());
  const pebbles = new Scatter(createStoneGeometry());
  const trunks = new Scatter(
    mergeParts([
      [new THREE.CylinderGeometry(0.22, 0.4, 2.6, 9).translate(0, 1.3, 0), 0x8a5a34],
      [new THREE.CylinderGeometry(0.1, 0.16, 1.2, 7).rotateZ(0.8).translate(-0.45, 2.1, 0), 0x7c4f2c],
    ]),
  );

  // Soft, uneven edge where the grass creeps over the stones
  for (let z = 14; z > -135; z -= 0.3) {
    const far = z < -45;
    for (const side of [-1, 1]) {
      const wobble = Math.sin(z * 0.55 + side) * 0.2 + Math.sin(z * 1.7) * 0.1;
      const edge = ROAD_HALF + 0.12 + wobble;
      if (!inView(side * edge, z, 2)) continue;
      if (!far || random() > 0.5) {
        leaves.tuft(side * (edge + random() * 0.3), z, far ? 0.6 : 0.36, far ? 4 : 7, 0.25, 0.32);
      }
      if (random() > 0.55) {
        const tone = [0xe9dfc9, 0xcfc4b4, 0xf5ead2][Math.floor(random() * 3)];
        pebbles.add(side * (edge - 0.1 + random() * 0.8), 0.02, z, 0.14 + random() * 0.26, random() * 6, tone);
      }
      if (random() > 0.6) leaves.tuft(side * (edge + 0.5 + random() * 1.5), z, 0.45, 6, 0.27, 0.34);
      if (random() > 0.72) {
        const hex = [0xffffff, 0xff8fb6, 0xffd84d, 0xb79bff, 0xff7a5c][Math.floor(random() * 5)];
        for (let i = 0; i < 3; i++) {
          flowers.add(side * (edge + 0.4 + random() * 1.3), 0, z + random(), 0.8 + random() * 0.5, random() * 6, hex);
        }
      }
      if (random() > 0.955) {
        mushrooms.add(side * (edge + 0.7 + random() * 0.8), 0, z, 0.9 + random() * 0.9, random() * 6);
      }
    }
  }

  const hues = [0.27, 0.3, 0.33, 0.24, 0.36];
  const bush = (x: number, z: number, r: number) => {
    if (!inView(x, z, r * 1.8)) return;
    const far = Math.max(1, (12 - z) / 34);
    const hue = hues[Math.floor(random() * hues.length)];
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
      );
    }
    if (random() > 0.55) {
      const hex = [0xff8fc0, 0xffffff, 0xffc93c][Math.floor(random() * 3)];
      for (let i = 0; i < 7; i++) {
        const a = random() * 6.28;
        flowers.add(x + Math.cos(a) * r * 0.8, r * 0.75 + random() * 0.3, z + Math.sin(a) * r * 0.6 + r * 0.3, 0.9, a, hex);
      }
    }
  };
  const tree = (x: number, z: number, s: number) => {
    if (!inView(x, z, s * 4.6)) return;
    const far = Math.max(1, (12 - z) / 34);
    trunks.add(x, 0, z, s, random() * 6);
    const pink = random() > 0.88;
    const hue = pink ? 0.93 : hues[Math.floor(random() * hues.length)];
    for (const [dx, dy, dz, r] of [
      [0, 3.5, 0, 1.5],
      [-1, 2.8, 0.3, 1.15],
      [1.05, 2.9, 0.1, 1.2],
      [0.1, 2.7, 0.95, 1.1],
    ]) {
      const count = Math.round((210 * r * r * s * s) / (far * far * 0.9) + 45);
      leaves.clump(
        x + dx * s,
        dy * s,
        z + dz * s,
        r * s,
        0.9,
        count,
        0.44 * Math.min(2.6, 0.75 + far * 0.35),
        hue,
        pink ? 0.75 : 0.6,
        pink ? 0.68 : 0.35,
      );
    }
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
        [new THREE.SphereGeometry(1.9, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.92, 1), 0x7cc24a],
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

  scene.add(leaves.build(), flowers.build(), mushrooms.build(), pebbles.build(), trunks.build());
  return scene;
}
