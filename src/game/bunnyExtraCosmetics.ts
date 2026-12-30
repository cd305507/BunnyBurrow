import * as THREE from 'three';
import { BunnyAppearance } from './types';

export interface ExtraBunnyCosmetics {
  apply: (appearance: BunnyAppearance) => void;
  update: (time: number) => void;
  baconTex: THREE.CanvasTexture;
  rainbowBoaTex: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvasTex(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  if (ctx) draw(ctx, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds all 24 creative new bunny outfits, hats, ear accessories, packs,
 * glasses, and special scarf accessories in one clean, zero-leak module.
 */
export function createExtraBunnyCosmetics(
  bodyPivot: THREE.Group,
  headGroup: THREE.Group,
): ExtraBunnyCosmetics {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const g = <T extends THREE.BufferGeometry>(geo: T): T => {
    geos.push(geo);
    return geo;
  };
  const m = <T extends THREE.Material>(mat: T): T => {
    mats.push(mat);
    return mat;
  };
  const std = (color: number, roughness = 0.65, metalness = 0.04, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    m(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...opts }));

  const torsoGeo = g(
    new THREE.SphereGeometry(0.382, 22, 16, 0, Math.PI * 2, Math.PI * 0.18, Math.PI * 0.64),
  );
  const collarGeo = g(new THREE.TorusGeometry(0.24, 0.042, 8, 22));
  const hemGeo = g(new THREE.TorusGeometry(0.31, 0.036, 8, 24));
  const makeTorsoMesh = (mat: THREE.Material) => {
    const mesh = new THREE.Mesh(torsoGeo, mat);
    mesh.scale.set(0.99, 1.15, 1.08);
    mesh.castShadow = true;
    return mesh;
  };

  // --- Shared Special Scarf Textures ---
  const baconTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#b93b2e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f7e0be';
    for (let y = 10; y < h; y += 22) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const wy = y + Math.sin((x / w) * Math.PI * 4) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      for (let x = w; x >= 0; x -= 8) {
        const wy = y + 7 + Math.sin((x / w) * Math.PI * 4) * 4;
        ctx.lineTo(x, wy);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#8d241c';
    ctx.fillRect(0, h - 5, w, 5);
  });
  texs.push(baconTex);

  const rainbowBoaTex = makeCanvasTex((ctx, w, h) => {
    const cols = ['#ff5f96', '#ff9d42', '#ffe04d', '#62d982', '#52b8ff', '#a773ff'];
    const band = w / cols.length;
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(i * band, 0, band + 1, h);
    });
  });
  texs.push(rainbowBoaTex);

  // --- Animated handles ---
  let propSpinPivot: THREE.Group | null = null;
  let bflyWingL: THREE.Mesh | null = null;
  let bflyWingR: THREE.Mesh | null = null;
  let bflyWingL2: THREE.Mesh | null = null;
  let bflyWingR2: THREE.Mesh | null = null;
  let beeWingL: THREE.Mesh | null = null;
  let beeWingR: THREE.Mesh | null = null;
  let frogEyesPivot: THREE.Group | null = null;
  const nyeSequinSparkles: THREE.Mesh[] = [];
  const nyeFireworkSparkles: THREE.Mesh[] = [];
  const nyeGlassesStars: THREE.Mesh[] = [];

  // =========================================================================
  // OUTFITS (6) — attach to bodyPivot at y = 0.53
  // =========================================================================
  const outfits: Record<string, THREE.Group> = {};

  // 1. Frog Raincoat (FREE)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const coatMat = std(0x4cb050, 0.35, 0.05);
    const pocketMat = std(0xffcf40, 0.48, 0.04);
    const body = makeTorsoMesh(coatMat);
    const collar = new THREE.Mesh(collarGeo, pocketMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.25, 0);
    const hem = new THREE.Mesh(hemGeo, coatMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.set(0, -0.22, 0);
    const pockGeo = g(new THREE.BoxGeometry(0.14, 0.12, 0.06));
    const pL = new THREE.Mesh(pockGeo, pocketMat);
    pL.position.set(-0.2, -0.07, 0.35);
    pL.rotation.y = -0.35;
    const pR = pL.clone();
    pR.position.x = 0.2;
    pR.rotation.y = 0.35;
    const btnGeo = g(new THREE.SphereGeometry(0.032, 8, 8));
    [0.13, 0.01, -0.11].forEach((by) => {
      const btn = new THREE.Mesh(btnGeo, pocketMat);
      btn.position.set(0, by, 0.415);
      grp.add(btn);
    });
    grp.add(body, collar, hem, pL, pR);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.frog_raincoat = grp;
  }

  // 2. Buzzy Bee Suit (BUY)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const beeTex = makeCanvasTex((ctx, w, h) => {
      ctx.fillStyle = '#ffd230';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#262120';
      ctx.fillRect(0, 12, w, 12);
      ctx.fillRect(0, 38, w, 12);
    });
    texs.push(beeTex);
    const beeMat = std(0xffffff, 0.72, 0.02, { map: beeTex });
    const wingMat = m(new THREE.MeshBasicMaterial({ color: 0xf0f8ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    const body = makeTorsoMesh(beeMat);
    const collar = new THREE.Mesh(collarGeo, std(0x262120, 0.8));
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.24, 0);
    const wingGeo = g(new THREE.CircleGeometry(0.18, 12));
    beeWingL = new THREE.Mesh(wingGeo, wingMat);
    beeWingL.position.set(-0.18, 0.14, -0.39);
    beeWingL.scale.set(1.2, 0.75, 1);
    beeWingL.rotation.set(0.25, -0.35, 0.45);
    beeWingR = new THREE.Mesh(wingGeo, wingMat);
    beeWingR.position.set(0.18, 0.14, -0.39);
    beeWingR.scale.set(1.2, 0.75, 1);
    beeWingR.rotation.set(0.25, 0.35, -0.45);
    grp.add(body, collar, beeWingL, beeWingR);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.bee_costume = grp;
  }

  // 3. Tiny Dino Onesie (EARN)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const tealMat = std(0x3ba89e, 0.78);
    const bellyMat = std(0xfff1c9, 0.8);
    const spikeMat = std(0xff785a, 0.6);
    const body = makeTorsoMesh(tealMat);
    const belly = new THREE.Mesh(g(new THREE.SphereGeometry(0.25, 12, 10)), bellyMat);
    belly.position.set(0, -0.02, 0.24);
    belly.scale.set(0.85, 1.05, 0.78);
    const spikeGeo = g(new THREE.ConeGeometry(0.065, 0.18, 6));
    [0.2, 0.04, -0.12].forEach((sy) => {
      const sp = new THREE.Mesh(spikeGeo, spikeMat);
      sp.position.set(0, sy, -0.41);
      sp.rotation.x = -Math.PI * 0.42;
      grp.add(sp);
    });
    grp.add(body, belly);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.dino_onesie = grp;
  }

  // 4. Strawberry Shortcake Tunic (BUY)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const berryTex = makeCanvasTex((ctx, w, h) => {
      ctx.fillStyle = '#e8435b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe57a';
      for (let y = 10; y < h; y += 18) {
        for (let x = ((y / 18) % 2) * 12 + 8; x < w; x += 24) {
          ctx.beginPath();
          ctx.ellipse(x, y, 2.5, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
    texs.push(berryTex);
    const body = makeTorsoMesh(std(0xffffff, 0.62, 0.04, { map: berryTex }));
    const creamMat = std(0xfffaf2, 0.78);
    const collar = new THREE.Mesh(collarGeo, creamMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.25, 0);
    const leafGeo = g(new THREE.ConeGeometry(0.09, 0.16, 4));
    const leafMat = std(0x4ca64e, 0.65);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lf = new THREE.Mesh(leafGeo, leafMat);
      lf.position.set(Math.sin(a) * 0.24, 0.21, Math.cos(a) * 0.24);
      lf.rotation.set(Math.cos(a) * 0.75 + Math.PI, 0, -Math.sin(a) * 0.75);
      grp.add(lf);
    }
    const hem = new THREE.Mesh(hemGeo, creamMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.set(0, -0.22, 0);
    grp.add(body, collar, hem);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.strawberry_dress = grp;
  }

  // 5. Master Baker Apron (EARN)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const whiteMat = std(0xfaf7f2, 0.75);
    const stripeMat = std(0xd96e52, 0.68);
    const body = makeTorsoMesh(whiteMat);
    const bib = new THREE.Mesh(g(new THREE.BoxGeometry(0.28, 0.36, 0.08)), stripeMat);
    bib.position.set(0, -0.02, 0.38);
    const croissant = new THREE.Mesh(g(new THREE.TorusGeometry(0.075, 0.032, 6, 12, Math.PI * 1.15)), std(0xe5a44c, 0.55));
    croissant.position.set(0, -0.04, 0.43);
    croissant.rotation.z = Math.PI * 0.9;
    const strap = new THREE.Mesh(collarGeo, stripeMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.24, 0);
    grp.add(body, bib, croissant, strap);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.chef_apron = grp;
  }

  // 6. Disco Sparkle Jacket (BUY — 2 Golden Carrots)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const discoMat = std(0xa838c9, 0.22, 0.68, { emissive: 0x3b0f4a, emissiveIntensity: 0.32 });
    const goldMat = std(0xffcf40, 0.22, 0.85);
    const body = makeTorsoMesh(discoMat);
    const collar = new THREE.Mesh(collarGeo, goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.25, 0);
    const hem = new THREE.Mesh(hemGeo, goldMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.set(0, -0.22, 0);
    const seqGeo = g(new THREE.OctahedronGeometry(0.035, 0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const s = new THREE.Mesh(seqGeo, i % 2 === 0 ? goldMat : std(0x63f5ff, 0.15, 0.8));
      s.position.set(Math.sin(a) * 0.37, i % 2 === 0 ? 0.08 : -0.06, Math.cos(a) * 0.39);
      grp.add(s);
    }
    grp.add(body, collar, hem);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.disco_jacket = grp;
  }

  // 7. Midnight Gala Tuxedo (FREE — New Year!)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const tuxMat = std(0x161b2a, 0.46, 0.14);
    const satinLapelMat = std(0x0c101b, 0.2, 0.38);
    const shirtMat = std(0xfaf8f2, 0.72, 0.02);
    const champGoldMat = std(0xffd45c, 0.2, 0.88, { emissive: 0x3b2a04, emissiveIntensity: 0.22 });
    const body = makeTorsoMesh(tuxMat);

    // Crisp white dress-shirt front bib
    const shirtShape = new THREE.Shape();
    shirtShape.moveTo(-0.11, 0.24);
    shirtShape.lineTo(0.11, 0.24);
    shirtShape.lineTo(0.055, -0.14);
    shirtShape.lineTo(-0.055, -0.14);
    shirtShape.closePath();
    const shirtMesh = new THREE.Mesh(
      g(new THREE.ExtrudeGeometry(shirtShape, { depth: 0.04, bevelEnabled: false })),
      shirtMat,
    );
    shirtMesh.position.set(0, 0.01, 0.355);

    // Sculpted satin peak lapels flanking the shirt front
    const lapelGeo = g(new THREE.BoxGeometry(0.068, 0.31, 0.052));
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(lapelGeo, satinLapelMat);
      lapel.position.set(side * 0.105, 0.065, 0.37);
      lapel.rotation.z = side * -0.22;
      lapel.rotation.y = side * 0.24;
      grp.add(lapel);
    });

    // Gold tuxedo shirt studs
    const studGeo = g(new THREE.SphereGeometry(0.019, 8, 8));
    [0.12, 0.03, -0.06].forEach((sy) => {
      const stud = new THREE.Mesh(studGeo, champGoldMat);
      stud.position.set(0, sy, 0.405);
      grp.add(stud);
    });

    // Champagne-gold bow tie at collar
    const bowKnot = new THREE.Mesh(g(new THREE.SphereGeometry(0.036, 10, 8)), champGoldMat);
    bowKnot.position.set(0, 0.215, 0.39);
    const bowWingGeo = g(new THREE.ConeGeometry(0.062, 0.11, 8));
    const bowL = new THREE.Mesh(bowWingGeo, champGoldMat);
    bowL.position.set(-0.068, 0.215, 0.388);
    bowL.rotation.z = -Math.PI / 2;
    const bowR = new THREE.Mesh(bowWingGeo, champGoldMat);
    bowR.position.set(0.068, 0.215, 0.388);
    bowR.rotation.z = Math.PI / 2;

    // Gold pocket square
    const pocketSq = new THREE.Mesh(g(new THREE.ConeGeometry(0.042, 0.065, 4)), champGoldMat);
    pocketSq.position.set(0.185, 0.085, 0.36);
    pocketSq.rotation.set(0.15, 0.35, -0.28);

    // Cummerbund waist sash & crisp collar
    const collar = new THREE.Mesh(collarGeo, shirtMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.255, 0);
    const cummerbund = new THREE.Mesh(hemGeo, champGoldMat);
    cummerbund.rotation.x = Math.PI / 2;
    cummerbund.position.set(0, -0.175, 0);
    cummerbund.scale.set(1.06, 1.06, 1.2);

    // Twin tuxedo coattails at the back
    const tailGeo = g(new THREE.BoxGeometry(0.14, 0.22, 0.045));
    [-0.085, 0.085].forEach((tx) => {
      const tail = new THREE.Mesh(tailGeo, tuxMat);
      tail.position.set(tx, -0.22, -0.34);
      tail.rotation.x = 0.26;
      grp.add(tail);
    });

    grp.add(body, shirtMesh, bowKnot, bowL, bowR, pocketSq, collar, cummerbund);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.nye_tuxedo = grp;
  }

  // 8. Champagne Sequin Gala Dress (FREE — New Year!)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const sequinTex = makeCanvasTex((ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#f7d58b');
      grad.addColorStop(0.5, '#e6b15c');
      grad.addColorStop(1, '#d98c72');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        const y = row * 8 + 4;
        const offset = (row % 2) * 5;
        for (let x = offset; x < w + 8; x += 10) {
          ctx.fillStyle = (x + row) % 3 === 0 ? '#fff6d1' : (x + row) % 2 === 0 ? '#ffcf56' : '#f29f88';
          ctx.beginPath();
          ctx.arc(x, y, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(130, 74, 24, 0.28)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    });
    texs.push(sequinTex);

    const sequinMat = std(0xffffff, 0.22, 0.65, {
      map: sequinTex,
      emissive: 0x3d2808,
      emissiveIntensity: 0.24,
    });
    const champagneTrimMat = std(0xfff4d6, 0.3, 0.25);
    const goldShineMat = std(0xffdf6b, 0.16, 0.9, { emissive: 0x523905, emissiveIntensity: 0.3 });
    const diamondMat = std(0xf2fbff, 0.1, 0.4, { emissive: 0x99e6ff, emissiveIntensity: 0.45 });

    const body = makeTorsoMesh(sequinMat);
    const collar = new THREE.Mesh(collarGeo, champagneTrimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.25, 0);

    // Flared festive party skirt ruffle
    const skirt = new THREE.Mesh(
      g(new THREE.CylinderGeometry(0.32, 0.46, 0.22, 24, 1, false)),
      sequinMat,
    );
    skirt.position.set(0, -0.21, 0);
    skirt.scale.set(1.0, 1.0, 1.08);
    skirt.castShadow = true;

    const skirtHem = new THREE.Mesh(g(new THREE.TorusGeometry(0.45, 0.032, 8, 26)), goldShineMat);
    skirtHem.rotation.x = Math.PI / 2;
    skirtHem.position.set(0, -0.31, 0);
    skirtHem.scale.set(1.0, 1.08, 1.0);

    // Pearl-cream satin waist sash + back ribbon bow
    const sash = new THREE.Mesh(g(new THREE.TorusGeometry(0.34, 0.042, 8, 24)), champagneTrimMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.set(0, -0.09, 0);
    sash.scale.set(1.02, 1.1, 1.0);

    const bowLoopGeo = g(new THREE.ConeGeometry(0.075, 0.13, 8));
    const backBowL = new THREE.Mesh(bowLoopGeo, champagneTrimMat);
    backBowL.position.set(-0.08, -0.09, -0.4);
    backBowL.rotation.z = -Math.PI / 2;
    const backBowR = new THREE.Mesh(bowLoopGeo, champagneTrimMat);
    backBowR.position.set(0.08, -0.09, -0.4);
    backBowR.rotation.z = Math.PI / 2;
    const backKnot = new THREE.Mesh(g(new THREE.SphereGeometry(0.042, 8, 8)), goldShineMat);
    backKnot.position.set(0, -0.09, -0.41);

    // Animated twinkling sequins around the bodice & skirt
    const sparkGeo = g(new THREE.OctahedronGeometry(0.032, 0));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spark = new THREE.Mesh(sparkGeo, i % 2 === 0 ? goldShineMat : diamondMat);
      spark.position.set(
        Math.sin(a) * (i % 2 === 0 ? 0.37 : 0.42),
        i % 2 === 0 ? 0.09 : -0.2,
        Math.cos(a) * (i % 2 === 0 ? 0.4 : 0.45),
      );
      grp.add(spark);
      nyeSequinSparkles.push(spark);
    }

    grp.add(body, collar, skirt, skirtHem, sash, backBowL, backBowR, backKnot);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.nye_sequin_gown = grp;
  }

  // 9. Fireworks Countdown Sweater (FREE — New Year!)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.53, 0);
    const fireworkTex = makeCanvasTex((ctx, w, h) => {
      // Midnight sky knit background
      ctx.fillStyle = '#161e4a';
      ctx.fillRect(0, 0, w, h);
      // Celebratory gold trim stripes
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(0, 7, w, 3);
      ctx.fillRect(0, h - 10, w, 3);
      // Bursting fireworks around the sweater
      const bursts = [
        { x: 24, y: 28, col: '#ffd54f', r: 12 },
        { x: 64, y: 24, col: '#ff66a3', r: 13 },
        { x: 104, y: 30, col: '#5ce6ff', r: 12 },
        { x: 44, y: 46, col: '#7ef29d', r: 9 },
        { x: 88, y: 45, col: '#ffd54f', r: 9 },
      ];
      for (const b of bursts) {
        ctx.strokeStyle = b.col;
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(b.x + Math.cos(a) * 2.5, b.y + Math.sin(a) * 2.5);
          ctx.lineTo(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Festive confetti dots
      const confCols = ['#ffd54f', '#ff66a3', '#5ce6ff', '#ffffff'];
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = confCols[i % confCols.length];
        ctx.fillRect((i * 19 + 7) % w, (i * 13 + 12) % (h - 22) + 10, 2.5, 2.5);
      }
    });
    texs.push(fireworkTex);

    const knitMat = std(0xffffff, 0.72, 0.06, {
      map: fireworkTex,
      emissive: 0x0b1030,
      emissiveIntensity: 0.25,
    });
    const goldKnitMat = std(0xffcf40, 0.28, 0.72, { emissive: 0x3b2904, emissiveIntensity: 0.2 });
    const pinkGlowMat = std(0xff66a3, 0.22, 0.5, { emissive: 0x7a123f, emissiveIntensity: 0.4 });
    const cyanGlowMat = std(0x5ce6ff, 0.22, 0.5, { emissive: 0x0f5870, emissiveIntensity: 0.4 });

    const body = makeTorsoMesh(knitMat);
    const collar = new THREE.Mesh(collarGeo, goldKnitMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.255, 0);
    const hem = new THREE.Mesh(hemGeo, goldKnitMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.set(0, -0.21, 0);

    // Twinkling firework charms on front & shoulders
    const charmGeo = g(new THREE.OctahedronGeometry(0.036, 0));
    const charmCoords: Array<[number, number, number]> = [
      [0, 0.13, 0.415],
      [-0.19, 0.06, 0.365],
      [0.19, 0.06, 0.365],
      [-0.13, -0.08, 0.385],
      [0.13, -0.08, 0.385],
      [0, 0.08, -0.405],
    ];
    const charmMats = [goldKnitMat, pinkGlowMat, cyanGlowMat];
    charmCoords.forEach(([x, y, z], idx) => {
      const ch = new THREE.Mesh(charmGeo, charmMats[idx % charmMats.length]);
      ch.position.set(x, y, z);
      grp.add(ch);
      nyeFireworkSparkles.push(ch);
    });

    grp.add(body, collar, hem);
    grp.visible = false;
    bodyPivot.add(grp);
    outfits.nye_firework_sweater = grp;
  }

  // =========================================================================
  // HATS (6) — attach to headGroup
  // =========================================================================
  const hats: Record<string, THREE.Group> = {};

  // 1. Googly Frog Hat (FREE)
  {
    const grp = new THREE.Group();
    const greenMat = std(0x52b84e, 0.62);
    const whiteMat = std(0xffffff, 0.25);
    const darkMat = std(0x141414, 0.2);
    const cap = new THREE.Mesh(g(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), greenMat);
    cap.position.set(0, 0.21, -0.02);
    cap.scale.set(1.06, 0.72, 1.05);
    frogEyesPivot = new THREE.Group();
    for (const sx of [-0.17, 0.17]) {
      const bump = new THREE.Mesh(g(new THREE.SphereGeometry(0.115, 12, 10)), greenMat);
      bump.position.set(sx, 0.42, 0.08);
      const eye = new THREE.Mesh(g(new THREE.SphereGeometry(0.082, 10, 8)), whiteMat);
      eye.position.set(sx, 0.43, 0.14);
      const pupil = new THREE.Mesh(g(new THREE.SphereGeometry(0.042, 8, 8)), darkMat);
      pupil.position.set(sx, 0.43, 0.21);
      frogEyesPivot.add(bump, eye, pupil);
    }
    const blushGeo = g(new THREE.SphereGeometry(0.045, 8, 8));
    const blushMat = std(0xff8fa3, 0.75);
    [-0.24, 0.24].forEach((sx) => {
      const bl = new THREE.Mesh(blushGeo, blushMat);
      bl.position.set(sx, 0.28, 0.24);
      bl.scale.set(1.2, 0.65, 0.45);
      grp.add(bl);
    });
    grp.add(cap, frogEyesPivot);
    grp.visible = false;
    headGroup.add(grp);
    hats.frog_hood = grp;
  }

  // 2. Tiny Cardboard Crown (FREE)
  {
    const grp = new THREE.Group();
    grp.position.set(0.03, 0.30, 0.02);
    grp.rotation.z = -0.18;
    const goldMat = std(0xf5c842, 0.55, 0.25);
    const band = new THREE.Mesh(g(new THREE.CylinderGeometry(0.18, 0.16, 0.14, 16, 1, true)), m(new THREE.MeshStandardMaterial({ color: 0xf5c842, roughness: 0.5, metalness: 0.25, side: THREE.DoubleSide })));
    const spikeGeo = g(new THREE.ConeGeometry(0.06, 0.12, 4));
    const gemGeo = g(new THREE.SphereGeometry(0.026, 8, 8));
    const gemCols = [0xff476f, 0x45d1ff, 0x62ed85];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, goldMat);
      sp.position.set(Math.sin(a) * 0.175, 0.12, Math.cos(a) * 0.175);
      const gm = new THREE.Mesh(gemGeo, std(gemCols[i % gemCols.length], 0.18, 0.2));
      gm.position.set(Math.sin(a) * 0.185, 0, Math.cos(a) * 0.185);
      grp.add(sp, gm);
    }
    grp.add(band);
    grp.visible = false;
    headGroup.add(grp);
    hats.dino_crown = grp;
  }

  // 3. Head-Sitting Rubber Duck (BUY)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.34, 0.02);
    const yelMat = std(0xffe033, 0.28, 0.08);
    const orgMat = std(0xf27024, 0.35);
    const body = new THREE.Mesh(g(new THREE.SphereGeometry(0.16, 12, 10)), yelMat);
    body.scale.set(1.0, 0.85, 1.25);
    const head = new THREE.Mesh(g(new THREE.SphereGeometry(0.115, 12, 10)), yelMat);
    head.position.set(0, 0.17, 0.09);
    const bill = new THREE.Mesh(g(new THREE.SphereGeometry(0.055, 8, 8)), orgMat);
    bill.position.set(0, 0.145, 0.21);
    bill.scale.set(1.3, 0.45, 1.0);
    const hat = new THREE.Mesh(g(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 12)), std(0xffffff, 0.55));
    hat.position.set(0, 0.275, 0.09);
    const brim = new THREE.Mesh(g(new THREE.CylinderGeometry(0.09, 0.09, 0.018, 12)), std(0x1f3666, 0.5));
    brim.position.set(0, 0.258, 0.09);
    const eyeGeo = g(new THREE.SphereGeometry(0.018, 6, 6));
    const eyeMat = std(0x111111, 0.2);
    [-0.048, 0.048].forEach((sx) => {
      const e = new THREE.Mesh(eyeGeo, eyeMat);
      e.position.set(sx, 0.19, 0.19);
      grp.add(e);
    });
    grp.add(body, head, bill, hat, brim);
    grp.visible = false;
    headGroup.add(grp);
    hats.rubber_duck_hat = grp;
  }

  // 4. Spinning Propeller Cap (BUY)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.24, 0.0);
    const capTex = makeCanvasTex((ctx, w, h) => {
      const cols = ['#ff5a5f', '#ffca3a', '#8ac926', '#1982c4'];
      const bw = w / cols.length;
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(i * bw, 0, bw + 1, h);
      });
    });
    texs.push(capTex);
    const dome = new THREE.Mesh(g(new THREE.SphereGeometry(0.29, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)), std(0xffffff, 0.55, 0.04, { map: capTex }));
    dome.scale.set(1.06, 0.78, 1.04);
    const visor = new THREE.Mesh(g(new THREE.CylinderGeometry(0.28, 0.30, 0.028, 16, 1, false, -Math.PI * 0.4, Math.PI * 0.8)), std(0x2d7bd6, 0.5));
    visor.position.set(0, 0.02, 0.08);
    visor.rotation.x = 0.08;
    const pole = new THREE.Mesh(g(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8)), std(0xf2c249, 0.3, 0.7));
    pole.position.set(0, 0.26, 0);
    propSpinPivot = new THREE.Group();
    propSpinPivot.position.set(0, 0.32, 0);
    const blade = new THREE.Mesh(g(new THREE.BoxGeometry(0.46, 0.018, 0.07)), std(0xffcf3d, 0.3, 0.2));
    const hub = new THREE.Mesh(g(new THREE.SphereGeometry(0.036, 8, 8)), std(0xe63946, 0.3));
    propSpinPivot.add(blade, hub);
    grp.add(dome, visor, pole, propSpinPivot);
    grp.visible = false;
    headGroup.add(grp);
    hats.propeller_cap = grp;
  }

  // 5. Giant Carrot Top Hat (EARN — Level 8)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.26, -0.02);
    grp.rotation.x = -0.06;
    const orgMat = std(0xf07d24, 0.55);
    const greenMat = std(0x4ba346, 0.65);
    const brim = new THREE.Mesh(g(new THREE.CylinderGeometry(0.35, 0.36, 0.04, 22)), orgMat);
    const crown = new THREE.Mesh(g(new THREE.CylinderGeometry(0.24, 0.21, 0.44, 20)), orgMat);
    crown.position.y = 0.23;
    const band = new THREE.Mesh(g(new THREE.CylinderGeometry(0.218, 0.214, 0.07, 20)), greenMat);
    band.position.y = 0.06;
    const leafGeo = g(new THREE.ConeGeometry(0.06, 0.26, 6));
    [-0.08, 0, 0.08].forEach((lx, i) => {
      const lf = new THREE.Mesh(leafGeo, greenMat);
      lf.position.set(lx, 0.54, 0);
      lf.rotation.z = (i - 1) * -0.45;
      grp.add(lf);
    });
    grp.add(brim, crown, band);
    grp.visible = false;
    headGroup.add(grp);
    hats.carrot_top_hat = grp;
  }

  // 6. Pancake Stack Hat (FIND — Village gift bubble!)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.28, 0);
    const cakeCols = [0xd99442, 0xe8ad5e, 0xd48e3d];
    cakeCols.forEach((col, i) => {
      const disc = new THREE.Mesh(g(new THREE.CylinderGeometry(0.25 - i * 0.015, 0.26 - i * 0.015, 0.068, 20)), std(col, 0.72));
      disc.position.y = i * 0.072;
      grp.add(disc);
    });
    const syrup = new THREE.Mesh(g(new THREE.CylinderGeometry(0.2, 0.22, 0.025, 16)), std(0x6e3112, 0.2, 0.1));
    syrup.position.y = 0.19;
    const butter = new THREE.Mesh(g(new THREE.BoxGeometry(0.11, 0.055, 0.11)), std(0xffe86e, 0.35));
    butter.position.set(0.02, 0.23, 0.01);
    butter.rotation.y = 0.42;
    grp.add(syrup, butter);
    grp.visible = false;
    headGroup.add(grp);
    hats.pancake_hat = grp;
  }

  // =========================================================================
  // EAR ACCESSORIES (3) — attach to headGroup
  // =========================================================================
  const ears: Record<string, THREE.Group> = {};

  // 1. Hovering Ear Butterflies (FREE)
  {
    const grp = new THREE.Group();
    const wGeo = g(new THREE.CircleGeometry(0.085, 10));
    const mPeach = m(new THREE.MeshBasicMaterial({ color: 0xffa685, side: THREE.DoubleSide }));
    const mSky = m(new THREE.MeshBasicMaterial({ color: 0x7fd8ff, side: THREE.DoubleSide }));
    bflyWingL = new THREE.Mesh(wGeo, mPeach);
    bflyWingL.position.set(-0.27, 0.46, 0.04);
    bflyWingR = new THREE.Mesh(wGeo, mPeach);
    bflyWingR.position.set(-0.17, 0.46, 0.04);
    bflyWingL2 = new THREE.Mesh(wGeo, mSky);
    bflyWingL2.position.set(0.17, 0.46, 0.04);
    bflyWingR2 = new THREE.Mesh(wGeo, mSky);
    bflyWingR2.position.set(0.27, 0.46, 0.04);
    grp.add(bflyWingL, bflyWingR, bflyWingL2, bflyWingR2);
    grp.visible = false;
    headGroup.add(grp);
    ears.tiny_butterflies = grp;
  }

  // 2. Golden Ear Bells (BUY)
  {
    const grp = new THREE.Group();
    const goldMat = std(0xffcf40, 0.22, 0.85);
    const ribMat = std(0xd93855, 0.55);
    [-0.19, 0.19].forEach((sx) => {
      const bell = new THREE.Mesh(g(new THREE.SphereGeometry(0.068, 12, 10)), goldMat);
      bell.position.set(sx, 0.27, 0.08);
      const bow = new THREE.Mesh(g(new THREE.TorusGeometry(0.055, 0.018, 6, 12)), ribMat);
      bow.position.set(sx, 0.34, 0.08);
      bow.rotation.x = Math.PI * 0.4;
      grp.add(bell, bow);
    });
    grp.visible = false;
    headGroup.add(grp);
    ears.jingle_bells = grp;
  }

  // 3. Sprouting Ear Leaves (FIND — Meadows gift bubble!)
  {
    const grp = new THREE.Group();
    const leafMat = std(0x66c44f, 0.58);
    [-0.17, 0.17].forEach((sx, idx) => {
      const stem = new THREE.Mesh(g(new THREE.CylinderGeometry(0.016, 0.02, 0.18, 6)), leafMat);
      stem.position.set(sx, 0.35, 0.02);
      stem.rotation.z = idx === 0 ? 0.28 : -0.28;
      const leaf = new THREE.Mesh(g(new THREE.SphereGeometry(0.085, 8, 8)), leafMat);
      leaf.position.set(sx + (idx === 0 ? -0.06 : 0.06), 0.45, 0.02);
      leaf.scale.set(1.3, 0.32, 0.72);
      leaf.rotation.z = idx === 0 ? 0.45 : -0.45;
      grp.add(stem, leaf);
    });
    grp.visible = false;
    headGroup.add(grp);
    ears.mini_sprouts = grp;
  }

  // =========================================================================
  // PACKS (3) — attach to bodyPivot at (0, 0.55, -0.32)
  // =========================================================================
  const packs: Record<string, THREE.Group> = {};

  // 1. Giant Berry Bag (FREE)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.56, -0.34);
    grp.rotation.x = 0.14;
    const redMat = std(0xe63c55, 0.55);
    const leafMat = std(0x4ba84b, 0.62);
    const seedMat = std(0xffe066, 0.4);
    const body = new THREE.Mesh(g(new THREE.SphereGeometry(0.24, 14, 12)), redMat);
    body.scale.set(1.02, 1.15, 0.85);
    const topLeaf = new THREE.Mesh(g(new THREE.CylinderGeometry(0.18, 0.06, 0.08, 6)), leafMat);
    topLeaf.position.set(0, 0.25, 0);
    const sGeo = g(new THREE.SphereGeometry(0.02, 6, 6));
    [[-0.1, 0.06, -0.18], [0.1, 0.04, -0.18], [0, -0.09, -0.19], [-0.08, -0.12, -0.17], [0.09, -0.1, -0.17]].forEach(([x, y, z]) => {
      const s = new THREE.Mesh(sGeo, seedMat);
      s.position.set(x, y, z);
      grp.add(s);
    });
    grp.add(body, topLeaf);
    grp.visible = false;
    bodyPivot.add(grp);
    packs.strawberry_bag = grp;
  }

  // 2. Cozy Turtle Shell (BUY)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.55, -0.30);
    grp.rotation.x = 0.14;
    const shell = new THREE.Mesh(g(new THREE.SphereGeometry(0.28, 14, 12)), std(0x3a8c4e, 0.55));
    shell.scale.set(1.05, 1.15, 0.62);
    const rim = new THREE.Mesh(g(new THREE.TorusGeometry(0.27, 0.045, 8, 18)), std(0xdba866, 0.68));
    rim.scale.set(1.04, 1.14, 0.72);
    const spotGeo = g(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 6));
    const spotMat = std(0x286638, 0.6);
    [[0, 0.02, -0.16], [-0.11, 0.12, -0.13], [0.11, -0.1, -0.13]].forEach(([x, y, z]) => {
      const sp = new THREE.Mesh(spotGeo, spotMat);
      sp.position.set(x, y, z);
      sp.rotation.x = Math.PI / 2;
      grp.add(sp);
    });
    grp.add(shell, rim);
    grp.visible = false;
    bodyPivot.add(grp);
    packs.turtle_shell = grp;
  }

  // 3. Cardboard Carrot Rocket Pack (BUY — 3 Golden Carrots)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.56, -0.35);
    grp.rotation.x = 0.15;
    const orgMat = std(0xf27b26, 0.45);
    const metalMat = std(0x8896a6, 0.3, 0.7);
    const flameMat = m(new THREE.MeshBasicMaterial({ color: 0xffaa2b }));
    [-0.14, 0.14].forEach((sx) => {
      const tube = new THREE.Mesh(g(new THREE.CylinderGeometry(0.085, 0.10, 0.46, 12)), orgMat);
      tube.position.set(sx, 0, 0);
      const cone = new THREE.Mesh(g(new THREE.ConeGeometry(0.085, 0.16, 12)), metalMat);
      cone.position.set(sx, 0.31, 0);
      const flame = new THREE.Mesh(g(new THREE.ConeGeometry(0.068, 0.22, 8)), flameMat);
      flame.position.set(sx, -0.32, 0);
      flame.rotation.x = Math.PI;
      grp.add(tube, cone, flame);
    });
    grp.visible = false;
    bodyPivot.add(grp);
    packs.rocket_pack = grp;
  }

  // =========================================================================
  // GLASSES (3) — attach to headGroup at (0, 0.055, 0.32)
  // =========================================================================
  const glasses: Record<string, THREE.Group> = {};

  // 1. Fancy Gold Monocle (BUY)
  {
    const grp = new THREE.Group();
    grp.position.set(0.115, 0.055, 0.325);
    const goldMat = std(0xf2c249, 0.22, 0.85);
    const lensMat = m(new THREE.MeshBasicMaterial({ color: 0xcceeff, transparent: true, opacity: 0.35 }));
    const rim = new THREE.Mesh(g(new THREE.TorusGeometry(0.072, 0.013, 8, 18)), goldMat);
    const lens = new THREE.Mesh(g(new THREE.CircleGeometry(0.066, 16)), lensMat);
    const chain = new THREE.Mesh(g(new THREE.CylinderGeometry(0.007, 0.007, 0.18, 6)), goldMat);
    chain.position.set(0.065, -0.11, -0.02);
    chain.rotation.z = -0.25;
    grp.add(rim, lens, chain);
    grp.visible = false;
    headGroup.add(grp);
    glasses.monocle = grp;
  }

  // 2. Deal-With-It Pixel Shades (FIND — Ridge gift bubble!)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.06, 0.33);
    const blkMat = std(0x16191f, 0.25, 0.2);
    const whtMat = m(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const bar = new THREE.Mesh(g(new THREE.BoxGeometry(0.42, 0.048, 0.036)), blkMat);
    bar.position.y = 0.03;
    [-0.115, 0.115].forEach((sx) => {
      const len = new THREE.Mesh(g(new THREE.BoxGeometry(0.15, 0.088, 0.038)), blkMat);
      len.position.set(sx, -0.015, 0);
      const gl = new THREE.Mesh(g(new THREE.BoxGeometry(0.036, 0.018, 0.042)), whtMat);
      gl.position.set(sx - 0.035, 0.01, 0);
      grp.add(len, gl);
    });
    grp.add(bar);
    grp.visible = false;
    headGroup.add(grp);
    glasses.pixel_shades = grp;
  }

  // 3. Mega Googly Specs (BUY)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.055, 0.328);
    const whiteMat = std(0xffffff, 0.25);
    const blkMat = std(0x111111, 0.2);
    const bridge = new THREE.Mesh(g(new THREE.BoxGeometry(0.08, 0.025, 0.025)), std(0x2a2a2a, 0.5));
    [-0.115, 0.115].forEach((sx, idx) => {
      const rim = new THREE.Mesh(g(new THREE.TorusGeometry(0.088, 0.016, 8, 18)), std(0xff6b8b, 0.4));
      rim.position.x = sx;
      const eye = new THREE.Mesh(g(new THREE.SphereGeometry(0.075, 10, 8)), whiteMat);
      eye.position.set(sx, 0, -0.005);
      eye.scale.set(1, 1, 0.45);
      const pup = new THREE.Mesh(g(new THREE.SphereGeometry(0.034, 8, 8)), blkMat);
      pup.position.set(sx + (idx === 0 ? -0.022 : 0.022), idx === 0 ? 0.022 : -0.022, 0.03);
      grp.add(rim, eye, pup);
    });
    grp.add(bridge);
    grp.visible = false;
    headGroup.add(grp);
    glasses.googly_glasses = grp;
  }

  // 4. 2027 New Year's Party Glasses (FREE — New Year!)
  {
    const grp = new THREE.Group();
    grp.position.set(0, 0.056, 0.33);

    const goldFrameMat = std(0xffd75e, 0.16, 0.9, {
      emissive: 0x4f3606,
      emissiveIntensity: 0.3,
    });
    const darkBackingMat = std(0x161b33, 0.45, 0.25);
    const lensMat = m(
      new THREE.MeshStandardMaterial({
        color: 0x2a236b,
        roughness: 0.14,
        metalness: 0.3,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
      }),
    );
    const starSparkMat = std(0xfff5b8, 0.12, 0.7, {
      emissive: 0xffd24d,
      emissiveIntensity: 0.6,
    });

    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.0035,
      bevelSegments: 2,
    };

    // Sculpted bold numeral "2"
    const shape2 = new THREE.Shape();
    shape2.moveTo(-0.048, -0.076);
    shape2.lineTo(0.048, -0.076);
    shape2.lineTo(0.048, -0.05);
    shape2.lineTo(-0.017, -0.05);
    shape2.lineTo(-0.017, -0.011);
    shape2.lineTo(0.048, -0.011);
    shape2.lineTo(0.048, 0.076);
    shape2.lineTo(-0.048, 0.076);
    shape2.lineTo(-0.048, 0.05);
    shape2.lineTo(0.019, 0.05);
    shape2.lineTo(0.019, 0.015);
    shape2.lineTo(-0.048, 0.015);
    shape2.closePath();

    // Sculpted bold numeral "0" with see-through center hole
    const shape0 = new THREE.Shape();
    shape0.moveTo(-0.05, -0.076);
    shape0.lineTo(0.05, -0.076);
    shape0.lineTo(0.05, 0.076);
    shape0.lineTo(-0.05, 0.076);
    shape0.closePath();
    const hole0 = new THREE.Path();
    hole0.moveTo(-0.023, -0.048);
    hole0.lineTo(-0.023, 0.048);
    hole0.lineTo(0.023, 0.048);
    hole0.lineTo(0.023, -0.048);
    hole0.closePath();
    shape0.holes.push(hole0);

    // Sculpted bold numeral "7"
    const shape7 = new THREE.Shape();
    shape7.moveTo(-0.048, 0.076);
    shape7.lineTo(0.048, 0.076);
    shape7.lineTo(0.048, 0.048);
    shape7.lineTo(0.002, -0.076);
    shape7.lineTo(-0.028, -0.076);
    shape7.lineTo(0.014, 0.05);
    shape7.lineTo(-0.048, 0.05);
    shape7.closePath();

    const geo2 = g(new THREE.ExtrudeGeometry(shape2, extrudeOpts));
    const geo0 = g(new THREE.ExtrudeGeometry(shape0, extrudeOpts));
    const geo7 = g(new THREE.ExtrudeGeometry(shape7, extrudeOpts));

    // Place "2 0 2 7" left-to-right across the front of the bunny's face
    const digits: Array<{ geo: THREE.BufferGeometry; x: number }> = [
      { geo: geo2, x: -0.174 },
      { geo: geo0, x: -0.058 },
      { geo: geo2, x: 0.058 },
      { geo: geo7, x: 0.174 },
    ];
    for (const d of digits) {
      // Dark midnight backing offset slightly behind for sharp readability against any fur color
      const back = new THREE.Mesh(d.geo, darkBackingMat);
      back.position.set(d.x, 0, -0.012);
      back.scale.set(1.06, 1.06, 0.65);
      // Shiny gold 3D numeral in front
      const front = new THREE.Mesh(d.geo, goldFrameMat);
      front.position.set(d.x, 0, -0.002);
      grp.add(back, front);
    }

    // Sleek dark-gold connector bar & nose bridge behind the digits
    const connector = new THREE.Mesh(g(new THREE.BoxGeometry(0.42, 0.022, 0.014)), goldFrameMat);
    connector.position.set(0, 0.004, -0.01);
    grp.add(connector);

    // Translucent midnight-indigo party lenses tucked cleanly behind the eye zones
    const lensGeo = g(new THREE.CircleGeometry(0.074, 18));
    [-0.12, 0.12].forEach((lx) => {
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(lx, 0, -0.013);
      grp.add(lens);
    });

    // Gold temple arms wrapping neatly to the sides of the head
    const templeGeo = g(new THREE.BoxGeometry(0.016, 0.018, 0.25));
    [-1, 1].forEach((side) => {
      const temple = new THREE.Mesh(templeGeo, goldFrameMat);
      temple.position.set(side * 0.236, 0.016, -0.125);
      grp.add(temple);

      // Animated celebratory corner sparkle star!
      const star = new THREE.Mesh(g(new THREE.OctahedronGeometry(0.028, 0)), starSparkMat);
      star.position.set(side * 0.242, 0.082, 0.014);
      grp.add(star);
      nyeGlassesStars.push(star);
    });

    grp.visible = false;
    headGroup.add(grp);
    glasses.nye_2027 = grp;
  }

  // =========================================================================
  // SPECIAL 3D NECK BOWTIE (carrot_bowtie — FREE!)
  // =========================================================================
  const bowtieGroup = new THREE.Group();
  bowtieGroup.position.set(0, 0.80, 0.275);
  {
    const orgMat = std(0xf07d2b, 0.52);
    const greenMat = std(0x4ba346, 0.58);
    const knot = new THREE.Mesh(g(new THREE.SphereGeometry(0.055, 10, 8)), greenMat);
    const loopGeo = g(new THREE.ConeGeometry(0.095, 0.16, 8));
    const lL = new THREE.Mesh(loopGeo, orgMat);
    lL.position.set(-0.1, 0, 0);
    lL.rotation.z = -Math.PI / 2;
    const lR = new THREE.Mesh(loopGeo, orgMat);
    lR.position.set(0.1, 0, 0);
    lR.rotation.z = Math.PI / 2;
    bowtieGroup.add(knot, lL, lR);
    bowtieGroup.visible = false;
    bodyPivot.add(bowtieGroup);
  }

  return {
    baconTex,
    rainbowBoaTex,
    apply(appearance: BunnyAppearance) {
      const o = appearance.outfit ?? 'none';
      Object.entries(outfits).forEach(([k, grp]) => (grp.visible = k === o));
      const h = appearance.hatStyle ?? 'none';
      Object.entries(hats).forEach(([k, grp]) => (grp.visible = k === h));
      const e = appearance.earAccessory ?? 'none';
      Object.entries(ears).forEach(([k, grp]) => (grp.visible = k === e));
      const p = appearance.packStyle ?? 'explorer';
      Object.entries(packs).forEach(([k, grp]) => (grp.visible = k === p));
      const gl = appearance.glasses ?? 'none';
      Object.entries(glasses).forEach(([k, grp]) => (grp.visible = k === gl));
      bowtieGroup.visible = appearance.scarfColor === 'carrot_bowtie';
    },
    update(time: number) {
      if (propSpinPivot && hats.propeller_cap.visible) {
        propSpinPivot.rotation.y = time * 14;
      }
      if (ears.tiny_butterflies.visible && bflyWingL && bflyWingR && bflyWingL2 && bflyWingR2) {
        const fl = Math.sin(time * 12) * 0.55;
        bflyWingL.rotation.y = fl;
        bflyWingR.rotation.y = -fl;
        bflyWingL2.rotation.y = fl;
        bflyWingR2.rotation.y = -fl;
      }
      if (outfits.bee_costume.visible && beeWingL && beeWingR) {
        const bz = Math.sin(time * 24) * 0.25;
        beeWingL.rotation.z = 0.45 + bz;
        beeWingR.rotation.z = -0.45 - bz;
      }
      if (hats.frog_hood.visible && frogEyesPivot) {
        frogEyesPivot.position.y = Math.sin(time * 3.2) * 0.014;
      }
      if (outfits.nye_sequin_gown?.visible) {
        for (let i = 0; i < nyeSequinSparkles.length; i++) {
          const sp = nyeSequinSparkles[i];
          const pulse = 0.78 + Math.sin(time * 7.2 + i * 1.15) * 0.42;
          sp.scale.setScalar(pulse);
          sp.rotation.y = time * 2.5 + i;
        }
      }
      if (outfits.nye_firework_sweater?.visible) {
        for (let i = 0; i < nyeFireworkSparkles.length; i++) {
          const ch = nyeFireworkSparkles[i];
          const pulse = 0.8 + Math.sin(time * 8.4 + i * 1.35) * 0.45;
          ch.scale.setScalar(pulse);
          ch.rotation.y = time * 2.8 + i;
          ch.rotation.z = time * 1.4;
        }
      }
      if (glasses.nye_2027?.visible) {
        for (let i = 0; i < nyeGlassesStars.length; i++) {
          const st = nyeGlassesStars[i];
          const pulse = 0.85 + Math.sin(time * 6.5 + i * Math.PI) * 0.32;
          st.scale.setScalar(pulse);
          st.rotation.y = time * 3.0;
          st.rotation.z = time * 1.6;
        }
      }
    },
    dispose() {
      for (const geo of geos) geo.dispose();
      for (const mat of mats) mat.dispose();
      for (const tx of texs) tx.dispose();
    },
  };
}
