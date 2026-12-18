import * as THREE from 'three';
import { BunnyRig, createBunnyRig, createCurvedBunnyEarGeometries } from '../bunnyModel';
import { BunnyAppearance } from '../types';
import { HOP_RUN_JUDGES } from './judges';
import {
  HOP_RUN_LANE_WIDTH,
  HOP_RUN_ROAD_WIDTH,
  HopRunCollectibleKind,
  HopRunObstacleKind,
} from './types';

export interface JudgeStandActor {
  id: 'willow' | 'barnaby' | 'poppy';
  rig: BunnyRig;
  paddlePivot: THREE.Group;
  paddleCanvas: HTMLCanvasElement;
  paddleCtx: CanvasRenderingContext2D;
  paddleTex: THREE.CanvasTexture;
  currentLift: number;
  targetLift: number;
}

export interface SpectatorActor {
  group: THREE.Group;
  flagPivot?: THREE.Group;
  baseY: number;
  phase: number;
  speed: number;
}

export interface HopRunSceneAssets {
  scene: THREE.Scene;
  playerRig: BunnyRig;
  roadMat: THREE.MeshStandardMaterial;
  roadTex: THREE.CanvasTexture;
  grassTex: THREE.CanvasTexture;
  contactShadowMat: THREE.MeshBasicMaterial;
  sceneryTiles: THREE.Group[];
  finishArchGroup: THREE.Group;
  judgesStandGroup: THREE.Group;
  judgeActors: JudgeStandActor[];
  spectators: SpectatorActor[];
  buntingFlags: THREE.Mesh[];
  particlesGroup: THREE.Group;
  speedLinesGroup: THREE.Group;
  createObstacleMesh: (kind: HopRunObstacleKind) => THREE.Group;
  createCollectibleMesh: (kind: HopRunCollectibleKind) => THREE.Group;
  updateJudgePaddleScore: (judgeIdx: number, score: number) => void;
  dispose: () => void;
}

/** Procedural sunlit 3-lane dirt & grass-edged race road texture (tileable along V) */
function createRoadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Base warm packed-earth track
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, '#62a44c');
  grad.addColorStop(0.055, '#6eb554');
  grad.addColorStop(0.075, '#d7b47c');
  grad.addColorStop(0.5, '#e7c996');
  grad.addColorStop(0.925, '#d7b47c');
  grad.addColorStop(0.945, '#6eb554');
  grad.addColorStop(1.0, '#62a44c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sandy grain & pebbles so speed reads smoothly
  for (let i = 0; i < 620; i++) {
    const px = 42 + Math.random() * 428;
    const py = Math.random() * 512;
    const r = 1.2 + Math.random() * 2.8;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(155, 112, 58, 0.22)' : 'rgba(255, 244, 214, 0.22)';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft clover tufts along outer grass shoulders
  for (let i = 0; i < 42; i++) {
    const side = i % 2 === 0 ? 18 : 494;
    const py = (i / 42) * 512 + Math.random() * 14;
    ctx.fillStyle = i % 3 === 0 ? '#4d8d3b' : '#80c862';
    ctx.beginPath();
    ctx.arc(side + (Math.random() - 0.5) * 18, py, 6 + Math.random() * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp chalk edge rails
  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(42, 0, 8, 512);
  ctx.fillRect(462, 0, 8, 512);

  // Dashed lane dividers between the 3 lanes
  ctx.fillStyle = 'rgba(255, 250, 232, 0.92)';
  const d1 = 186;
  const d2 = 326;
  for (let y = 18; y < 512; y += 96) {
    ctx.fillRect(d1 - 5, y, 10, 56);
    ctx.fillRect(d2 - 5, y, 10, 56);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = 4;
  return tex;
}

/** Procedural soft clover meadow ground texture */
function createMeadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#73be59';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(94, 166, 70, 0.45)' : 'rgba(146, 214, 108, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + Math.random() * 6, 3 + Math.random() * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 18);
  return tex;
}

/** Procedural checkered finish line banner texture */
function createFinishBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const cell = 32;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#fff9ee' : '#2a221c';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.fillStyle = '#e05344';
  ctx.fillRect(108, 22, 296, 84);
  ctx.strokeStyle = '#ffd666';
  ctx.lineWidth = 6;
  ctx.strokeRect(114, 28, 284, 72);
  ctx.fillStyle = '#fffdf7';
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH!', 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawPaddleScore(
  ctx: CanvasRenderingContext2D,
  score: number,
  accentHex: string,
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Warm cream rounded paddle card
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 28, 32);
  ctx.fill();
  ctx.stroke();

  // Score number
  ctx.fillStyle = '#261c14';
  ctx.font = '900 112px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(score.toFixed(1), w / 2, h / 2 + 4);
}

/** Procedural plush sky gradient dome */
function createSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#4ca6e8');
  grad.addColorStop(0.38, '#87cef5');
  grad.addColorStop(0.68, '#d4f0fb');
  grad.addColorStop(0.86, '#fff4dc');
  grad.addColorStop(1.0, '#b7e09a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildHopRunScene(appearance: BunnyAppearance): HopRunSceneAssets {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ed8f5);
  scene.fog = new THREE.FogExp2(0xd8f0f9, 0.0092);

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

  // Studio-warm outdoor sunlit lighting rig
  const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x73b058, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4d6, 1.65);
  sun.position.set(22, 34, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 95;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -18;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xc2ebff, 0.45);
  rim.position.set(-16, 14, -24);
  scene.add(rim);

  // Soft gradient sky dome
  const skyTex = trackTex(createSkyTexture());
  const sky = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(210, 24, 16)),
    trackMat(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })),
  );
  scene.add(sky);

  // Fluffy distant clouds
  const cloudMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.95 }));
  const cloudGeo = trackGeo(new THREE.SphereGeometry(3.2, 10, 8));
  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const ang = (i / 12) * Math.PI * 2;
    const rad = 75 + (i % 3) * 24;
    cg.position.set(Math.cos(ang) * rad, 24 + (i % 4) * 5, -30 + Math.sin(ang) * rad * 0.7);
    [-2.4, 0, 2.5].forEach((ox, oi) => {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.scale.set(oi === 1 ? 1.35 : 0.95, oi === 1 ? 0.78 : 0.6, 0.85);
      puff.position.set(ox, oi === 1 ? 0.6 : 0, 0);
      cg.add(puff);
    });
    scene.add(cg);
  }

  // Rolling distant green meadow hills framing the horizon (natural outdoor perimeter!)
  const hillMatA = trackMat(new THREE.MeshStandardMaterial({ color: 0x6ec05a, roughness: 0.92 }));
  const hillMatB = trackMat(new THREE.MeshStandardMaterial({ color: 0x5aa84d, roughness: 0.94 }));
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (let i = 0; i < 18; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const hill = new THREE.Mesh(hillGeo, i % 3 === 0 ? hillMatB : hillMatA);
    const sx = 18 + (i % 4) * 8;
    const sy = 6 + (i % 5) * 3.4;
    hill.scale.set(sx, sy, 18 + (i % 3) * 6);
    hill.position.set(side * (32 + (i % 4) * 14), -1, -20 - i * 8.5);
    scene.add(hill);
  }

  // Contact shadow disc material (shared for bunny + obstacles!)
  const shadowC = document.createElement('canvas');
  shadowC.width = 64;
  shadowC.height = 64;
  const sCtx = shadowC.getContext('2d')!;
  const sg = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  sg.addColorStop(0, 'rgba(30, 46, 20, 0.48)');
  sg.addColorStop(0.65, 'rgba(30, 46, 20, 0.22)');
  sg.addColorStop(1, 'rgba(30, 46, 20, 0.0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 64, 64);
  const shadowTex = trackTex(new THREE.CanvasTexture(shadowC));
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  const shadowDiscGeo = trackGeo(new THREE.PlaneGeometry(1, 1));

  // Wide lush meadow floor extending cleanly to the horizon fog
  const grassTex = trackTex(createMeadowTexture());
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0.0 }),
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 260)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, -88);
  ground.receiveShadow = true;
  scene.add(ground);

  // Main long 3-lane straightaway road pointing straight down -Z toward vanishing point!
  const roadTex = trackTex(createRoadTexture());
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, metalness: 0.02 }),
  );
  const road = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(HOP_RUN_ROAD_WIDTH, 190)),
    roadMat,
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, -78);
  road.receiveShadow = true;
  scene.add(road);

  // Shared PBR prop materials
  const woodLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8955d, roughness: 0.82 }));
  const woodDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f4726, roughness: 0.86 }));
  const whitePaintMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.58 }));
  const redPaintMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdf4f41, roughness: 0.45 }));
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffcf45,
      emissive: 0xc97b06,
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.68,
    }),
  );
  const tealMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x208899, roughness: 0.48 }));
  const hayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebbb4d, roughness: 0.92 }));
  const hayBandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b5a28, roughness: 0.85 }));
  const hedgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8c42, roughness: 0.88 }));
  const hedgeDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c6e34, roughness: 0.9 }));
  const carrotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf47a22, roughness: 0.52 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3cb35a, roughness: 0.78 }));
  const mudMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.26, metalness: 0.1 }));
  const mudRimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5737, roughness: 0.85 }));
  const ribbonPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf45f89,
      emissive: 0xbe185d,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.35,
    }),
  );
  const flagPalette = [redPaintMat, goldMat, tealMat, ribbonPinkMat];

  // Shared spectator plush bunny ear geometries (reusing Bunnyburrow's signature curved ears!)
  const leftSpecEar = createCurvedBunnyEarGeometries({
    side: -1,
    length: 0.55,
    maxWidth: 0.16,
    maxDepth: 0.11,
  });
  const rightSpecEar = createCurvedBunnyEarGeometries({
    side: 1,
    length: 0.55,
    maxWidth: 0.16,
    maxDepth: 0.11,
  });
  trackGeo(leftSpecEar.outerGeo);
  trackGeo(leftSpecEar.innerGeo);
  trackGeo(rightSpecEar.outerGeo);
  trackGeo(rightSpecEar.innerGeo);

  const specFurColors = [0xfcf7ef, 0xd8b490, 0x9aa3ad, 0xf7d8df, 0xcab096];
  const specMats = specFurColors.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 })),
  );
  const pinkEarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6a9b6, roughness: 0.85 }));
  const specBodyGeo = trackGeo(new THREE.SphereGeometry(0.36, 10, 8));
  const specHeadGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const fencePostGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 1.35, 8));
  const fenceRailGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.12, 16.2));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8));
  const flagGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.6, 0.04));
  const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.45, 3.2, 8));
  const treeCrownGeo = trackGeo(new THREE.SphereGeometry(1.85, 10, 8));
  const standBenchGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.45, 12.8));

  // Build 10 seamlessly looping scenery tiles (16m each => 160m sightline!)
  const sceneryTiles: THREE.Group[] = [];
  const spectators: SpectatorActor[] = [];
  const buntingFlags: THREE.Mesh[] = [];
  const roadEdge = HOP_RUN_ROAD_WIDTH / 2 + 0.5;

  for (let t = 0; t < 10; t++) {
    const tile = new THREE.Group();
    tile.position.z = 8 - t * 16;

    // White & wood arena rails flanking BOTH sides
    ([-1, 1] as const).forEach((side) => {
      const fx = side * roadEdge;
      const railTop = new THREE.Mesh(fenceRailGeo, whitePaintMat);
      railTop.position.set(fx, 0.98, 0);
      const railMid = new THREE.Mesh(fenceRailGeo, woodLightMat);
      railMid.position.set(fx, 0.54, 0);
      tile.add(railTop, railMid);

      for (const pz of [-6, -2, 2, 6]) {
        const post = new THREE.Mesh(fencePostGeo, whitePaintMat);
        post.position.set(fx, 0.66, pz);
        post.castShadow = true;
        tile.add(post);
      }

      // Tall fluttering festival pennant flag pole on alternate tiles
      if ((t + (side > 0 ? 1 : 0)) % 2 === 0) {
        const px = side * (roadEdge + 1.05);
        const pole = new THREE.Mesh(poleGeo, woodDarkMat);
        pole.position.set(px, 2.3, 0);
        const flag = new THREE.Mesh(flagGeo, flagPalette[(t + (side > 0 ? 2 : 0)) % flagPalette.length]);
        flag.position.set(px - side * 0.55, 4.18, 0);
        buntingFlags.push(flag);
        tile.add(pole, flag);
      }

      // Cheering Spectator Grandstand Bleachers every other tile!
      if (t % 2 === 0) {
        const standX = side * (roadEdge + 3.4);
        for (let tier = 0; tier < 3; tier++) {
          const bench = new THREE.Mesh(standBenchGeo, tier % 2 === 0 ? woodLightMat : woodDarkMat);
          bench.position.set(standX + side * tier * 1.15, 0.35 + tier * 0.72, 0);
          bench.receiveShadow = true;
          tile.add(bench);

          // 3–4 colorful cheering bunny spectators on each tier
          for (let s = 0; s < 3; s++) {
            const bg = new THREE.Group();
            const bz = -4.2 + s * 4.2 + (tier % 2) * 0.8;
            const bx = standX + side * tier * 1.15 - side * 0.25;
            const by = 0.76 + tier * 0.72;
            bg.position.set(bx, by, bz);
            bg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;

            const mat = specMats[(t + tier + s + (side > 0 ? 2 : 0)) % specMats.length];
            const body = new THREE.Mesh(specBodyGeo, mat);
            body.scale.set(0.95, 1.1, 0.85);
            body.position.y = 0.32;
            const head = new THREE.Mesh(specHeadGeo, mat);
            head.position.y = 0.82;
            const lEar = new THREE.Group();
            lEar.position.set(-0.11, 1.02, 0);
            lEar.add(
              new THREE.Mesh(leftSpecEar.outerGeo, mat),
              new THREE.Mesh(leftSpecEar.innerGeo, pinkEarMat),
            );
            const rEar = new THREE.Group();
            rEar.position.set(0.11, 1.02, 0);
            rEar.add(
              new THREE.Mesh(rightSpecEar.outerGeo, mat),
              new THREE.Mesh(rightSpecEar.innerGeo, pinkEarMat),
            );
            bg.add(body, head, lEar, rEar);

            // Some bunnies wave cheering pennant flags!
            let flagPivot: THREE.Group | undefined;
            if ((tier + s + t) % 2 === 0) {
              flagPivot = new THREE.Group();
              flagPivot.position.set(0.32, 0.56, 0.12);
              const stick = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6)),
                woodDarkMat,
              );
              stick.position.y = 0.36;
              const pennant = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(0.38, 0.24, 0.03)),
                flagPalette[(tier + s + t) % flagPalette.length],
              );
              pennant.position.set(0.2, 0.58, 0);
              flagPivot.add(stick, pennant);
              bg.add(flagPivot);
            }

            tile.add(bg);
            spectators.push({
              group: bg,
              flagPivot,
              baseY: by,
              phase: Math.random() * Math.PI * 2,
              speed: 4.2 + Math.random() * 2.8,
            });
          }
        }
      } else {
        // Lush leafy shade trees & flowers on non-stand tiles for scenic depth
        const tx = side * (roadEdge + 4.8 + (t % 3) * 1.4);
        const trunk = new THREE.Mesh(treeTrunkGeo, woodDarkMat);
        trunk.position.set(tx, 1.5, 0);
        const crown = new THREE.Mesh(treeCrownGeo, t % 3 === 0 ? hedgeMat : hillMatA);
        crown.position.set(tx, 3.9, 0);
        const crown2 = new THREE.Mesh(treeCrownGeo, hillMatB);
        crown2.scale.setScalar(0.75);
        crown2.position.set(tx + side * 0.9, 4.6, -0.6);
        tile.add(trunk, crown, crown2);
      }
    });

    // Overhead festive bunting string every 3rd tile
    if (t % 3 === 1) {
      const span = roadEdge * 2 + 2.0;
      for (let bi = 0; bi < 9; bi++) {
        const u = (bi + 0.5) / 9;
        const bx = -span / 2 + u * span;
        const sag = Math.sin(u * Math.PI) * 0.65;
        const pennant = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.28, 0.55, 3)),
          flagPalette[(bi + t) % flagPalette.length],
        );
        pennant.rotation.x = Math.PI;
        pennant.position.set(bx, 5.2 - sag, 0);
        buntingFlags.push(pennant);
        tile.add(pennant);
      }
    }

    scene.add(tile);
    sceneryTiles.push(tile);
  }

  // Grand Checkered Finish Arch (moves into view during final stretch of Championship Heat!)
  const finishArchGroup = new THREE.Group();
  const finishBannerTex = trackTex(createFinishBannerTexture());
  const finishPillarGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 12));
  ([-1, 1] as const).forEach((side) => {
    const px = side * (roadEdge + 0.15);
    const pillar = new THREE.Mesh(finishPillarGeo, whitePaintMat);
    pillar.position.set(px, 3.1, 0);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 12, 10)), goldMat);
    cap.position.set(px, 6.4, 0);
    finishArchGroup.add(pillar, cap);
  });
  const archBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roadEdge * 2 + 1.1, 1.55, 0.42)),
    trackMat(new THREE.MeshStandardMaterial({ map: finishBannerTex, roughness: 0.45 })),
  );
  archBeam.position.set(0, 5.55, 0);
  finishArchGroup.add(archBeam);
  // Painted checkered stripe flat on the road under the arch
  const finishStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(HOP_RUN_ROAD_WIDTH - 0.5, 2.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: finishBannerTex, roughness: 0.85 })),
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.position.set(0, 0.025, 0);
  finishArchGroup.add(finishStrip);
  finishArchGroup.visible = false;
  scene.add(finishArchGroup);

  // --- PHYSICAL 3D JUDGES' STAND (revealed right on the canvas during post-run ceremony!) ---
  const judgesStandGroup = new THREE.Group();
  judgesStandGroup.position.set(0, 0, -14.5);

  const standDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.6, 0.9, 3.6)),
    woodDarkMat,
  );
  standDeck.position.set(0, 0.45, 0);
  standDeck.receiveShadow = true;
  judgesStandGroup.add(standDeck);

  // Carved Judge Desk with brass trim & colorful cloth runner
  const desk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.6, 1.12, 1.1)),
    woodLightMat,
  );
  desk.position.set(0, 1.46, 1.05);
  desk.castShadow = true;
  const deskCloth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.72, 0.24, 1.16)),
    redPaintMat,
  );
  deskCloth.position.set(0, 1.94, 1.05);
  const deskTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.78, 0.08, 1.2)),
    goldMat,
  );
  deskTrim.position.set(0, 1.81, 1.05);
  judgesStandGroup.add(desk, deskCloth, deskTrim);

  // Festive overhead Judges' Pavilion canopy
  const canopyPostGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 4.6, 10));
  ([-4.8, 4.8] as const).forEach((px) => {
    const post = new THREE.Mesh(canopyPostGeo, whitePaintMat);
    post.position.set(px, 3.05, -0.95);
    judgesStandGroup.add(post);
  });
  const canopyRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.8, 0.35, 3.8)),
    tealMat,
  );
  canopyRoof.position.set(0, 5.25, -0.15);
  const canopyTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.9, 0.16, 3.9)),
    goldMat,
  );
  canopyTrim.position.set(0, 5.05, -0.15);
  judgesStandGroup.add(canopyRoof, canopyTrim);

  // Spawn the 3 customized Bunny Judges behind the desk with physical raising scorecard paddles!
  const judgeActors: JudgeStandActor[] = [];
  const paddleHandleGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.15, 8));
  const paddleCardGeo = trackGeo(new THREE.BoxGeometry(1.48, 1.06, 0.08));

  HOP_RUN_JUDGES.forEach((judge, idx) => {
    const jx = (idx - 1) * 3.05;
    const jRig = createBunnyRig(judge.appearance, contactShadowMat);
    jRig.root.position.set(jx, 0.9, 0.02);
    jRig.root.scale.setScalar(1.25);
    // Judges face straight toward the camera (+Z)
    jRig.root.rotation.y = 0;
    judgesStandGroup.add(jRig.root);

    const paddleCanvas = document.createElement('canvas');
    paddleCanvas.width = 256;
    paddleCanvas.height = 192;
    const paddleCtx = paddleCanvas.getContext('2d')!;
    drawPaddleScore(paddleCtx, 0, judge.accentHex);
    const paddleTex = trackTex(new THREE.CanvasTexture(paddleCanvas));
    paddleTex.colorSpace = THREE.SRGBColorSpace;

    const paddlePivot = new THREE.Group();
    paddlePivot.position.set(jx + 0.78, 1.55, 1.38);
    // Starts lowered behind desk until revealed one by one!
    paddlePivot.rotation.x = Math.PI * 0.48;
    const handle = new THREE.Mesh(paddleHandleGeo, woodDarkMat);
    handle.position.y = 0.52;
    const cardMat = trackMat(new THREE.MeshStandardMaterial({ map: paddleTex, roughness: 0.4 }));
    const cardBackMat = trackMat(
      new THREE.MeshStandardMaterial({ color: judge.accentHex, roughness: 0.55 }),
    );
    const card = new THREE.Mesh(paddleCardGeo, [
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardMat,
      cardBackMat,
    ]);
    card.position.y = 1.48;
    paddlePivot.add(handle, card);
    judgesStandGroup.add(paddlePivot);

    judgeActors.push({
      id: judge.id,
      rig: jRig,
      paddlePivot,
      paddleCanvas,
      paddleCtx,
      paddleTex,
      currentLift: 0,
      targetLift: 0,
    });
  });

  judgesStandGroup.visible = false;
  scene.add(judgesStandGroup);

  // Player customized Bunny Rig (faces -Z down the straightaway!)
  const playerRig = createBunnyRig(appearance, contactShadowMat);
  playerRig.root.rotation.y = Math.PI;
  playerRig.root.scale.setScalar(1.06);
  scene.add(playerRig.root);

  // Subtle translucent speed-line streaks on the outer edges during high combo streaks!
  const speedLinesGroup = new THREE.Group();
  const speedLineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff8cf,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  const speedLineGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.06, 4.2));
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const line = new THREE.Mesh(speedLineGeo, speedLineMat);
    line.position.set(
      side * (4.4 + (i % 4) * 1.15),
      1.1 + (i % 5) * 0.85,
      -3 - (i * 2.4) % 24,
    );
    speedLinesGroup.add(line);
  }
  scene.add(speedLinesGroup);

  const particlesGroup = new THREE.Group();
  scene.add(particlesGroup);

  // --- Composite 3–12 Part Procedural Obstacle & Collectible Mesh Factories ---
  const addShadow = (g: THREE.Group, sx: number, sz: number) => {
    const sh = new THREE.Mesh(shadowDiscGeo, contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.02;
    sh.scale.set(sx, sz, 1);
    g.add(sh);
  };

  const createObstacleMesh = (kind: HopRunObstacleKind): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'hurdle') {
      addShadow(g, 2.5, 0.9);
      const postGeo = new THREE.BoxGeometry(0.14, 1.12, 0.14);
      const footGeo = new THREE.BoxGeometry(0.22, 0.12, 0.72);
      ([-0.92, 0.92] as const).forEach((px) => {
        const post = new THREE.Mesh(trackGeo(postGeo), whitePaintMat);
        post.position.set(px, 0.56, 0);
        post.castShadow = true;
        const foot = new THREE.Mesh(trackGeo(footGeo), woodDarkMat);
        foot.position.set(px, 0.06, 0);
        g.add(post, foot);
      });
      // Striped red & white jumpable crossbar
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.4, 0.22, 0.1)),
          i % 2 === 0 ? redPaintMat : whitePaintMat,
        );
        seg.position.set(-0.8 + i * 0.4, 0.92, 0);
        seg.castShadow = true;
        g.add(seg);
      }
      const lowBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.12, 0.08)), woodLightMat);
      lowBar.position.set(0, 0.45, 0);
      g.add(lowBar);
    } else if (kind === 'hay_bale') {
      addShadow(g, 2.4, 1.5);
      const bale = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 1.0, 1.18)), hayMat);
      bale.position.y = 0.5;
      bale.castShadow = true;
      g.add(bale);
      ([-0.55, 0.55] as const).forEach((sx) => {
        const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 1.04, 1.24)), hayBandMat);
        strap.position.set(sx, 0.5, 0);
        g.add(strap);
      });
      // Extra top bevel cushion for cute silhouette
      const topTuft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.12, 1.06)), hayMat);
      topTuft.position.y = 1.02;
      g.add(topTuft);
    } else if (kind === 'garden_fence') {
      addShadow(g, 2.5, 0.85);
      const picketGeo = new THREE.BoxGeometry(0.18, 1.06, 0.09);
      for (let i = 0; i < 6; i++) {
        const px = -0.95 + i * 0.38;
        const p = new THREE.Mesh(trackGeo(picketGeo), whitePaintMat);
        p.position.set(px, 0.53, 0);
        p.castShadow = true;
        const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.2, 4)), whitePaintMat);
        tip.rotation.y = Math.PI / 4;
        tip.position.set(px, 1.14, 0);
        g.add(p, tip);
      }
      [0.34, 0.78].forEach((ry) => {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.11, 0.08)), woodLightMat);
        rail.position.set(0, ry, -0.05);
        g.add(rail);
      });
    } else if (kind === 'crate_stack') {
      addShadow(g, 2.2, 1.4);
      const crateGeo = new THREE.BoxGeometry(0.92, 0.62, 0.88);
      [
        [-0.48, 0.31, 0],
        [0.48, 0.31, 0],
        [0.0, 0.86, 0.03],
      ].forEach(([cx, cy, cz]) => {
        const cr = new THREE.Mesh(trackGeo(crateGeo), woodLightMat);
        cr.position.set(cx, cy, cz);
        cr.castShadow = true;
        const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.1, 0.92)), woodDarkMat);
        band.position.set(cx, cy, cz);
        g.add(cr, band);
      });
    } else if (kind === 'carrot_cart') {
      // Tall unjumpable wooden cart heaped with giant bright carrots!
      addShadow(g, 2.6, 3.0);
      const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 1.35, 2.35)), woodLightMat);
      bed.position.y = 1.2;
      bed.castShadow = true;
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.16, 0.18, 2.45)), woodDarkMat);
      trim.position.y = 1.88;
      g.add(bed, trim);
      // 4 spoked wheels
      const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12);
      ([
        [-1.08, -0.78],
        [1.08, -0.78],
        [-1.08, 0.78],
        [1.08, 0.78],
      ] as const).forEach(([wx, wz]) => {
        const w = new THREE.Mesh(trackGeo(wheelGeo), woodDarkMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.55, wz);
        w.castShadow = true;
        g.add(w);
      });
      // Heap of oversized carrots peeking over the cart!
      for (let i = 0; i < 6; i++) {
        const carrot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 1.05, 8)), carrotMat);
        carrot.position.set(-0.55 + (i % 3) * 0.55, 2.25 + (i >= 3 ? 0.25 : 0), -0.4 + Math.floor(i / 3) * 0.8);
        carrot.rotation.z = (i - 2.5) * 0.22;
        const top = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 8, 6)), leafMat);
        top.position.set(carrot.position.x, carrot.position.y + 0.52, carrot.position.z);
        g.add(carrot, top);
      }
    } else if (kind === 'hedge_wall') {
      // Tall lush trimmed boxwood hedge barrier with blooming blossoms!
      addShadow(g, 2.65, 1.75);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.26, 2.75, 1.24)), hedgeMat);
      base.position.y = 1.38;
      base.castShadow = true;
      g.add(base);
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 0.45, 1.36)), hedgeDarkMat);
      top.position.y = 2.62;
      g.add(top);
      [
        [-0.7, 2.0, 0.64],
        [0.65, 1.65, 0.64],
        [0.0, 2.35, 0.64],
        [-0.4, 1.15, 0.64],
      ].forEach(([fx, fy, fz], fi) => {
        const fl = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.18, 8, 6)),
          fi % 2 === 0 ? ribbonPinkMat : goldMat,
        );
        fl.position.set(fx, fy, fz);
        g.add(fl);
      });
    } else if (kind === 'trophy_banner') {
      // Tall bright red-and-gold arena sponsor banner blocking a lane
      addShadow(g, 2.6, 1.0);
      ([-1.05, 1.05] as const).forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.25, 10)), woodDarkMat);
        post.position.set(px, 1.62, 0);
        post.castShadow = true;
        const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), goldMat);
        finial.position.set(px, 3.32, 0);
        g.add(post, finial);
      });
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 2.4, 0.16)), redPaintMat);
      panel.position.set(0, 1.78, 0);
      panel.castShadow = true;
      const border = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.14, 0.16, 0.22)), goldMat);
      border.position.set(0, 2.95, 0);
      const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.45, 0)), goldMat);
      star.position.set(0, 1.85, 0.14);
      g.add(panel, border, star);
    } else if (kind === 'rolling_wheel') {
      // Moving banded golden hay-wheel that rolls across the track!
      addShadow(g, 1.9, 1.3);
      const spinGroup = new THREE.Group();
      spinGroup.name = 'spinner';
      spinGroup.position.y = 0.72;
      const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 1.28, 16)), hayMat);
      drum.rotation.z = Math.PI / 2;
      drum.castShadow = true;
      spinGroup.add(drum);
      ([-0.42, 0.42] as const).forEach((bx) => {
        const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.71, 0.065, 8, 18)), redPaintMat);
        band.rotation.y = Math.PI / 2;
        band.position.x = bx;
        spinGroup.add(band);
      });
      // Center hub axle
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 1.46, 10)), woodDarkMat);
      hub.rotation.z = Math.PI / 2;
      spinGroup.add(hub);
      g.add(spinGroup);
    } else {
      // mud_patch: glossy puddle with earthy rim pebbles (slows down on hit!)
      const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.16, 1.22, 0.04, 18)), mudRimMat);
      rim.scale.set(1.0, 1, 1.55);
      rim.position.y = 0.02;
      const puddle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.0, 1.04, 0.05, 18)), mudMat);
      puddle.scale.set(0.95, 1, 1.5);
      puddle.position.y = 0.032;
      g.add(rim, puddle);
      [
        [-0.85, -0.9],
        [0.82, 0.65],
        [-0.78, 1.0],
        [0.72, -1.1],
      ].forEach(([px, pz]) => {
        const peb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 7, 5)), mudRimMat);
        peb.scale.set(1.2, 0.55, 1.0);
        peb.position.set(px, 0.05, pz);
        g.add(peb);
      });
    }
    return g;
  };

  const createCollectibleMesh = (kind: HopRunCollectibleKind): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'golden_carrot') {
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.92, 10)), goldMat);
      cone.rotation.x = Math.PI;
      cone.position.y = 0;
      const crown = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.2, 0.42, 6)), leafMat);
      crown.position.y = 0.58;
      g.add(cone, crown);
    } else {
      // Shiny pink-and-gold Champion Ribbon rosette!
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.12, 10, 18)), ribbonPinkMat);
      const center = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), goldMat);
      const tailL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.52, 0.05)), ribbonPinkMat);
      tailL.position.set(-0.18, -0.45, 0);
      tailL.rotation.z = 0.22;
      const tailR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.52, 0.05)), ribbonPinkMat);
      tailR.position.set(0.18, -0.45, 0);
      tailR.rotation.z = -0.22;
      g.add(ring, center, tailL, tailR);
    }
    return g;
  };

  const updateJudgePaddleScore = (judgeIdx: number, score: number) => {
    const actor = judgeActors[judgeIdx];
    const def = HOP_RUN_JUDGES[judgeIdx];
    if (!actor || !def) return;
    drawPaddleScore(actor.paddleCtx, score, def.accentHex);
    actor.paddleTex.needsUpdate = true;
  };

  const dispose = () => {
    playerRig.dispose();
    judgeActors.forEach((j) => j.rig.dispose());
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    scene,
    playerRig,
    roadMat,
    roadTex,
    grassTex,
    contactShadowMat,
    sceneryTiles,
    finishArchGroup,
    judgesStandGroup,
    judgeActors,
    spectators,
    buntingFlags,
    particlesGroup,
    speedLinesGroup,
    createObstacleMesh,
    createCollectibleMesh,
    updateJudgePaddleScore,
    dispose,
  };
}
