import * as THREE from 'three';

export interface ProceduralMaterialSet {
  woodBark: THREE.MeshStandardMaterial;
  woodTimber: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  cottageWall: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  thatchWarm: THREE.MeshStandardMaterial;
  furTex: THREE.CanvasTexture;
  grassTurfMap: THREE.CanvasTexture;
  terrainBumpMap: THREE.CanvasTexture;
  particleSprite: THREE.CanvasTexture;
  water: THREE.MeshPhysicalMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  setTime: (time: number) => void;
  dispose: () => void;
}

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeat = 1,
  maxAnisotropy = 4,
  isData = false,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 28, 18, 0.56)');
  grad.addColorStop(0.55, 'rgba(18, 28, 18, 0.22)');
  grad.addColorStop(1, 'rgba(18, 28, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSoftSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(255, 252, 235, 0.72)');
  grad.addColorStop(1, 'rgba(255, 252, 235, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSignLabelTexture(
  line1: string,
  line2?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Rich oak outer frame
  ctx.fillStyle = '#6b3f1d';
  ctx.fillRect(0, 0, 512, 192);

  // Warm sunlit cream parchment placard
  const g = ctx.createLinearGradient(0, 12, 0, 180);
  g.addColorStop(0, '#fffdf5');
  g.addColorStop(0.55, '#fff5dc');
  g.addColorStop(1, '#f7e5be');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 164, 16);
  ctx.fill();

  // Inner sage-gold trim line
  ctx.strokeStyle = '#c48f45';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(22, 22, 468, 148, 12);
  ctx.stroke();

  // Corner brass rivets
  ctx.fillStyle = '#d49a35';
  [
    [34, 34],
    [478, 34],
    [34, 158],
    [478, 158],
  ].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // High-contrast dark forest ink lettering
  ctx.fillStyle = '#183322';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 54px "Nunito", "Trebuchet MS", Georgia, sans-serif';
  ctx.fillText(line1, 256, line2 ? 70 : 96, 444);
  if (line2) {
    ctx.fillStyle = '#7c3f16';
    ctx.font = '800 44px "Nunito", "Trebuchet MS", Georgia, sans-serif';
    ctx.fillText(line2, 256, 128, 444);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralMaterials(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): ProceduralMaterialSet {
  const textures: THREE.Texture[] = [];

  // Smooth 512px warm oak wood grain
  const woodTex = makeCanvasTexture(
    512,
    (ctx, s) => {
      const baseGrad = ctx.createLinearGradient(0, 0, s, s);
      baseGrad.addColorStop(0, '#9c6e47');
      baseGrad.addColorStop(0.5, '#8c5f3b');
      baseGrad.addColorStop(1, '#986a43');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, s, s);

      for (let i = 0; i < 72; i++) {
        const y = (i / 72) * s;
        ctx.strokeStyle =
          i % 2 === 0 ? 'rgba(60, 34, 18, 0.14)' : 'rgba(204, 154, 108, 0.13)';
        ctx.lineWidth = 2.5 + (i % 4);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(
          s * 0.33,
          y + Math.sin(i) * 14,
          s * 0.66,
          y - Math.cos(i) * 14,
          s,
          y,
        );
        ctx.stroke();
      }
    },
    2,
    maxAnisotropy,
  );
  textures.push(woodTex);

  // Soft 512px warm thatched straw weave + depth shading
  const thatchTex = makeCanvasTexture(
    512,
    (ctx, s) => {
      const bg = ctx.createLinearGradient(0, 0, 0, s);
      bg.addColorStop(0, '#ddb062');
      bg.addColorStop(0.5, '#cfa052');
      bg.addColorStop(1, '#dfb468');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s, s);

      ctx.lineCap = 'round';
      for (let row = 0; row < 28; row++) {
        const baseY = (row / 28) * s;
        for (let i = 0; i < 42; i++) {
          const x = ((i * 37 + row * 19) % s);
          const tilt = ((i % 7) - 3) * 2.2;
          const len = 24 + (i % 16);
          ctx.strokeStyle =
            i % 3 === 0
              ? 'rgba(255, 234, 178, 0.35)'
              : i % 3 === 1
                ? 'rgba(145, 96, 36, 0.25)'
                : 'rgba(214, 166, 86, 0.3)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(x, baseY);
          ctx.quadraticCurveTo(x + tilt * 0.5, baseY + len * 0.5, x + tilt, baseY + len);
          ctx.stroke();
        }
      }
    },
    3,
    maxAnisotropy,
  );
  textures.push(thatchTex);

  // Plush directional fur micro-fiber map for soft animated-film bunny coat
  const furTex = makeCanvasTexture(
    512,
    (ctx, s) => {
      ctx.fillStyle = '#faf7f2';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 240; i++) {
        const x = (i * 139) % s;
        const y = (i * 251) % s;
        const r = 16 + (i % 24);
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(218,200,180,0.08)');
        g.addColorStop(1, 'rgba(250,247,242,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineCap = 'round';
      for (let i = 0; i < 1100; i++) {
        const x = (i * 83 + (i % 13) * 17) % s;
        const y = (i * 157 + (i % 11) * 19) % s;
        const len = 7 + (i % 9);
        const tilt = ((i % 5) - 2) * 1.1;
        ctx.strokeStyle =
          i % 2 === 0 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(186, 164, 140, 0.1)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + tilt * 0.5, y + len * 0.5, x + tilt, y + len);
        ctx.stroke();
      }
    },
    3,
    maxAnisotropy,
  );
  textures.push(furTex);

  // Smooth 512px painterly warm lime-washed cottage stucco
  const plasterTex = makeCanvasTexture(
    512,
    (ctx, s) => {
      ctx.fillStyle = '#f8f0df';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 240; i++) {
        const x = (i * 157) % s;
        const y = (i * 293) % s;
        const r = 18 + (i % 26);
        const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(
          0,
          i % 2 === 0 ? 'rgba(216, 198, 166, 0.15)' : 'rgba(255, 253, 248, 0.2)',
        );
        grad.addColorStop(1, 'rgba(248, 240, 223, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    maxAnisotropy,
  );
  textures.push(plasterTex);

  // Crisp 512px hand-laid natural slate flagstones & rocky stone slabs
  const stoneTex = makeCanvasTexture(
    512,
    (ctx, s) => {
      // Deep earthy-slate mortar & crevice bed
      ctx.fillStyle = '#4f5653';
      ctx.fillRect(0, 0, s, s);

      // Subtle mossy pockets in crevices
      for (let i = 0; i < 45; i++) {
        const mx = (i * 173) % s;
        const my = (i * 269) % s;
        ctx.fillStyle = 'rgba(92, 118, 76, 0.28)';
        ctx.beginPath();
        ctx.arc(mx, my, 10 + (i % 12), 0, Math.PI * 2);
        ctx.fill();
      }

      // Interlocking irregular-feeling hand-laid stone slabs across 5 courses
      const courses = [
        { y: 0, h: 102, widths: [132, 98, 152, 130] },
        { y: 102, h: 96, widths: [94, 158, 116, 144] },
        { y: 198, h: 112, widths: [148, 122, 106, 136] },
        { y: 310, h: 98, widths: [112, 138, 154, 108] },
        { y: 408, h: 104, widths: [136, 118, 124, 134] },
      ];
      const palette = [
        ['#b8b5ab', '#929088'],
        ['#a4aaa8', '#7e8684'],
        ['#b2aa9c', '#8b8378'],
        ['#99a1a4', '#747d81'],
        ['#c1bdb2', '#9b978c'],
      ];

      courses.forEach((course, row) => {
        let curX = 0;
        course.widths.forEach((w, col) => {
          const pad = 5;
          const sx = curX + pad;
          const sy = course.y + pad;
          const sw = w - pad * 2;
          const sh = course.h - pad * 2;
          const rad = 11 + ((row * 3 + col * 5) % 6);
          const [topCol, botCol] = palette[(row * 3 + col * 2) % palette.length];

          // Stone slab gradient fill
          const g = ctx.createLinearGradient(sx, sy, sx + sw * 0.3, sy + sh);
          g.addColorStop(0, topCol);
          g.addColorStop(1, botCol);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(sx, sy, sw, sh, rad);
          ctx.fill();

          // Top-left sunlit bevel highlight
          ctx.strokeStyle = 'rgba(255, 252, 242, 0.34)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(sx + 2, sy + 2, sw - 4, sh - 4, Math.max(4, rad - 2));
          ctx.stroke();

          // Bottom-right carved shadow rim
          ctx.strokeStyle = 'rgba(42, 48, 46, 0.42)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(sx + 1, sy + 1, sw - 2, sh - 2, rad);
          ctx.stroke();

          // Mineral flecks & natural rock hairline grain inside slab
          for (let f = 0; f < 14; f++) {
            const fx = sx + 8 + ((f * 37 + row * 23 + col * 41) % Math.max(10, sw - 16));
            const fy = sy + 8 + ((f * 53 + col * 19 + row * 31) % Math.max(10, sh - 16));
            ctx.fillStyle = f % 2 === 0 ? 'rgba(255, 255, 248, 0.22)' : 'rgba(54, 58, 56, 0.22)';
            ctx.beginPath();
            ctx.arc(fx, fy, 1.5 + (f % 3), 0, Math.PI * 2);
            ctx.fill();
          }

          curX += w;
        });
      });
    },
    2,
    maxAnisotropy,
  );
  textures.push(stoneTex);

  // Rich 512px seamless painted countryside turf & clover detail map
  const grassTurfMap = makeCanvasTexture(
    512,
    (ctx, s) => {
      ctx.fillStyle = '#d8eac4';
      ctx.fillRect(0, 0, s, s);

      for (let i = 0; i < 220; i++) {
        const x = (i * 193) % s;
        const y = (i * 317) % s;
        const rad = 20 + (i % 34);
        const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
        grad.addColorStop(
          0,
          i % 2 === 0 ? 'rgba(170, 208, 138, 0.34)' : 'rgba(244, 248, 224, 0.22)',
        );
        grad.addColorStop(1, 'rgba(216, 234, 196, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft painterly grass strokes
      ctx.lineCap = 'round';
      for (let i = 0; i < 640; i++) {
        const x = (i * 97 + (i % 7) * 19) % s;
        const y = (i * 179 + (i % 5) * 23) % s;
        const len = 8 + (i % 10);
        const tilt = ((i % 9) - 4) * 1.4;
        ctx.strokeStyle =
          i % 3 === 0 ? 'rgba(138, 184, 108, 0.42)' : 'rgba(248, 250, 226, 0.28)';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + tilt * 0.5, y - len * 0.5, x + tilt, y - len);
        ctx.stroke();
      }

      // Subtle tiny ground clover leaflets for organic foreground richness
      for (let i = 0; i < 70; i++) {
        const cx = (i * 163 + 29) % s;
        const cy = (i * 271 + 41) % s;
        ctx.fillStyle = 'rgba(116, 168, 92, 0.32)';
        for (let l = 0; l < 3; l++) {
          const a = (l * Math.PI * 2) / 3 + i;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    38,
    maxAnisotropy,
  );
  textures.push(grassTurfMap);

  // Subtle organic bump map for smooth turf & path relief
  const terrainBumpMap = makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 240; i++) {
        const x = (i * 97) % s;
        const y = (i * 149) % s;
        const r = 6 + (i % 14);
        const g = ctx.createRadialGradient(x, y, 1, x, y, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(210,210,210,0.28)' : 'rgba(55,55,55,0.22)');
        g.addColorStop(1, 'rgba(128,128,128,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    38,
    maxAnisotropy,
    true,
  );
  textures.push(terrainBumpMap);

  const shadowTex = createContactShadowTexture();
  const particleSprite = createSoftSpriteTexture();
  textures.push(shadowTex, particleSprite);

  const woodBark = new THREE.MeshStandardMaterial({
    color: 0x724c32,
    roughness: 0.9,
    metalness: 0.0,
    map: woodTex,
  });

  const woodTimber = new THREE.MeshStandardMaterial({
    color: 0x6f4729,
    roughness: 0.82,
    metalness: 0.02,
    map: woodTex,
  });

  const woodPlank = new THREE.MeshStandardMaterial({
    color: 0xad7a4d,
    roughness: 0.76,
    metalness: 0.02,
    map: woodTex,
  });

  const cottageWall = new THREE.MeshStandardMaterial({
    color: 0xf8f1e2,
    roughness: 0.86,
    metalness: 0.0,
    map: plasterTex,
  });

  const stone = new THREE.MeshStandardMaterial({
    color: 0x949c98,
    roughness: 0.84,
    metalness: 0.04,
    map: stoneTex,
    bumpMap: stoneTex,
    bumpScale: 0.035,
  });

  const thatchWarm = new THREE.MeshStandardMaterial({
    color: 0xe3b868,
    roughness: 0.92,
    metalness: 0.0,
    map: thatchTex,
    bumpMap: thatchTex,
    bumpScale: 0.045,
  });

  const waterTimeUniform = { value: 0 };
  const water = new THREE.MeshPhysicalMaterial({
    color: 0x1a96e0,
    roughness: 0.12,
    metalness: 0.06,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: isSoftwareGl ? 0.92 : 0.94,
    side: THREE.DoubleSide,
  });
  water.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = waterTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWaterTime;
        varying vec3 vWaterWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 wpPre = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float wWave = sin(wpPre.z * 0.85 - uWaterTime * 2.8 + wpPre.x * 0.35) * 0.065
                    + cos(wpPre.x * 1.1 + uWaterTime * 2.1 - wpPre.z * 0.45) * 0.04;
        transformed.z += wWave;
        vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWaterTime;
        varying vec3 vWaterWorldPos;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float w1 = sin(vWaterWorldPos.z * 1.9 - uWaterTime * 3.1 + sin(vWaterWorldPos.x * 1.1) * 1.4);
        float w2 = cos(vWaterWorldPos.x * 1.6 + uWaterTime * 2.4 + cos(vWaterWorldPos.z * 1.2) * 1.2);
        float swell = (w1 + w2) * 0.5;
        vec3 deepBlue = vec3(0.05, 0.44, 0.78);
        vec3 brightAqua = vec3(0.18, 0.74, 0.94);
        diffuseColor.rgb = mix(deepBlue, brightAqua, smoothstep(-0.65, 0.7, swell));
        float crest = smoothstep(0.62, 0.94, swell);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.98, 1.0), crest * 0.72);`,
      );
  };

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });

  const mats = [
    woodBark,
    woodTimber,
    woodPlank,
    cottageWall,
    stone,
    thatchWarm,
    water,
    contactShadow,
  ];

  return {
    woodBark,
    woodTimber,
    woodPlank,
    cottageWall,
    stone,
    thatchWarm,
    furTex,
    grassTurfMap,
    terrainBumpMap,
    particleSprite,
    water,
    contactShadow,
    setTime: (time: number) => {
      waterTimeUniform.value = time;
    },
    dispose: () => {
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
