import * as THREE from 'three';
import { setFittedFont, signFont, signTextFont, toTitleCase } from '../signLettering';
import { GateOption } from './types';

export interface BrigadeTextureBundle {
  contactShadowTex: THREE.CanvasTexture;
  plankAlbedoTex: THREE.CanvasTexture;
  plankBumpTex: THREE.CanvasTexture;
  meadowTex: THREE.CanvasTexture;
  ropeTex: THREE.CanvasTexture;
  skyDomeMat: THREE.ShaderMaterial;
  brookWaterMat: THREE.ShaderMaterial;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  grad.addColorStop(0, 'rgba(54, 34, 16, 0.44)');
  grad.addColorStop(0.62, 'rgba(54, 34, 16, 0.18)');
  grad.addColorStop(1, 'rgba(54, 34, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rich, warm storybook worn-timber bridge planks with organic wood grain,
 * knots, hand-forged bolts, subtle sunlit wear in the center, and mossy curb edges.
 */
function createWornPlankTextures(anisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const actx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d')!;

  actx.fillStyle = '#bd8750';
  actx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, w, h);

  const plankPalette = [
    '#c69058',
    '#b8814a',
    '#cc975e',
    '#b57c46',
    '#c38d55',
    '#bd854e',
    '#c9945b',
    '#b9824c',
  ];
  const plankRows = 8;
  const rowH = h / plankRows;

  for (let i = 0; i < plankRows; i++) {
    const y = i * rowH;
    // Slight individual plank warmth & sun-worn center brightness
    const plankGrad = actx.createLinearGradient(0, y, w, y);
    const base = plankPalette[i % plankPalette.length];
    plankGrad.addColorStop(0, '#9d6c3c');
    plankGrad.addColorStop(0.14, base);
    plankGrad.addColorStop(0.5, '#d6a56d');
    plankGrad.addColorStop(0.86, base);
    plankGrad.addColorStop(1, '#9d6c3c');
    actx.fillStyle = plankGrad;
    actx.fillRect(0, y, w, rowH);

    bctx.fillStyle = '#b4b4b4';
    bctx.fillRect(0, y + 3, w, rowH - 5);

    // Organic curved wood grain lines
    for (let g = 0; g < 9; g++) {
      const gy = y + 5 + g * ((rowH - 10) / 9);
      const amp = 1.5 + ((i + g) % 3) * 1.1;
      const phase = i * 1.7 + g * 0.9;

      actx.strokeStyle =
        g % 2 === 0 ? 'rgba(92, 54, 22, 0.16)' : 'rgba(255, 232, 192, 0.12)';
      actx.lineWidth = 1.6;
      actx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const yy = gy + Math.sin(x * 0.022 + phase) * amp;
        if (x === 0) actx.moveTo(x, yy);
        else actx.lineTo(x, yy);
      }
      actx.stroke();

      bctx.strokeStyle = g % 2 === 0 ? '#868686' : '#c8c8c8';
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const yy = gy + Math.sin(x * 0.022 + phase) * amp;
        if (x === 0) bctx.moveTo(x, yy);
        else bctx.lineTo(x, yy);
      }
      bctx.stroke();
    }

    // Subtle wood knot on alternating planks
    if (i % 2 === 0) {
      const kx = 86 + ((i * 117) % 340);
      const ky = y + rowH * (0.38 + (i % 3) * 0.12);
      actx.strokeStyle = 'rgba(84, 48, 20, 0.28)';
      actx.lineWidth = 2;
      actx.beginPath();
      actx.ellipse(kx, ky, 14, 5.5, 0.08, 0, Math.PI * 2);
      actx.stroke();
      actx.fillStyle = 'rgba(74, 42, 16, 0.34)';
      actx.beginPath();
      actx.ellipse(kx, ky, 5, 2.5, 0.08, 0, Math.PI * 2);
      actx.fill();
    }

    // Vertical end-joint split offset per plank
    const splitX = 110 + ((i * 163) % 292);
    actx.fillStyle = 'rgba(68, 39, 16, 0.42)';
    actx.fillRect(splitX, y + 2, 2.5, rowH - 4);
    bctx.fillStyle = '#383838';
    bctx.fillRect(splitX, y + 2, 3, rowH - 4);

    // Warm sunlit top bevel + deep shadow seam between planks
    actx.fillStyle = 'rgba(255, 236, 198, 0.32)';
    actx.fillRect(0, y + 3, w, 2.5);
    actx.fillStyle = 'rgba(62, 34, 14, 0.65)';
    actx.fillRect(0, y, w, 3);
    bctx.fillStyle = '#222222';
    bctx.fillRect(0, y, w, 3.5);

    // Forged iron nail heads near bridge edges
    for (const bx of [22, 36, w - 36, w - 22]) {
      actx.fillStyle = '#4e3e34';
      actx.beginPath();
      actx.arc(bx, y + rowH * 0.5, 3.4, 0, Math.PI * 2);
      actx.fill();
      actx.fillStyle = 'rgba(255, 232, 204, 0.32)';
      actx.beginPath();
      actx.arc(bx - 1, y + rowH * 0.5 - 1, 1.3, 0, Math.PI * 2);
      actx.fill();
    }
  }

  // Soft mossy patina & warm shadow near wooden curbs
  const leftMoss = actx.createLinearGradient(0, 0, 50, 0);
  leftMoss.addColorStop(0, 'rgba(72, 118, 44, 0.44)');
  leftMoss.addColorStop(0.45, 'rgba(64, 42, 18, 0.16)');
  leftMoss.addColorStop(1, 'rgba(64, 42, 18, 0)');
  actx.fillStyle = leftMoss;
  actx.fillRect(0, 0, 50, h);

  const rightMoss = actx.createLinearGradient(w, 0, w - 50, 0);
  rightMoss.addColorStop(0, 'rgba(72, 118, 44, 0.44)');
  rightMoss.addColorStop(0.45, 'rgba(64, 42, 18, 0.16)');
  rightMoss.addColorStop(1, 'rgba(64, 42, 18, 0)');
  actx.fillStyle = rightMoss;
  actx.fillRect(w - 50, 0, 50, h);

  // Subtle sunlit center lane inlay so gate halves read cleanly at a glance
  actx.fillStyle = 'rgba(255, 246, 218, 0.24)';
  for (let y = 16; y < h; y += 64) {
    actx.beginPath();
    actx.roundRect(w * 0.5 - 4, y, 8, 30, 4);
    actx.fill();
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.ClampToEdgeWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(1, 20);
  albedo.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.ClampToEdgeWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(1, 20);
  bump.anisotropy = anisotropy;

  return { albedo, bump };
}

/** Braided warm hemp rope texture for bridge railing ropes */
function createBraidedRopeTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4b17c';
  ctx.fillRect(0, 0, 128, 128);

  // Diagonal braided strands
  for (let i = -128; i < 256; i += 16) {
    ctx.strokeStyle = '#9e7844';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.strokeStyle = '#ebd0a2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(i + 6, 0);
    ctx.lineTo(i + 134, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = anisotropy;
  return tex;
}

/** Painterly sunlit clover meadow bank texture (neutral tinted so material color controls biome hue) */
function createMeadowBankTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2f7ec';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 220; i++) {
    const x = (i * 73) % 256;
    const y = (i * 131) % 256;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(182, 206, 168, 0.45)'
        : i % 3 === 1
          ? 'rgba(255, 255, 232, 0.38)'
          : 'rgba(156, 192, 146, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y, 10 + (i % 7), 6 + (i % 5), (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 14);
  tex.anisotropy = anisotropy;
  return tex;
}

/** Painterly animated-film sky dome with warm sunlit horizon glow & soft sun disc */
function createStorybookSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSkyZenith: { value: new THREE.Color('#3b9ef2') },
      uSkyMid: { value: new THREE.Color('#7ed2fb') },
      uSkyHorizon: { value: new THREE.Color('#e6f6dc') },
      uSunColor: { value: new THREE.Color('#fff5cc') },
      uSunDir: { value: new THREE.Vector3(0.32, 0.36, -0.87).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uSkyZenith, smoothstep(0.20, 0.78, h));
        float sunDot = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
        // Warm sunny bloom & crisp storybook sun disc
        col += uSunColor * pow(sunDot, 12.0) * 0.42;
        col += vec3(1.0, 0.99, 0.90) * smoothstep(0.993, 0.9975, sunDot) * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Animated sunlit Clover Brook water shader:
 * flowing turquoise stream with dual-wave sunlit caustics, bank foam & sparkles (1 draw call!).
 */
function createBrookWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uDeepColor: { value: new THREE.Color('#1f93d1') },
      uShallowColor: { value: new THREE.Color('#5cd6e8') },
      uFogColor: { value: new THREE.Color('#d8f3f8') },
    },
    vertexShader: `
      varying vec2 vWorldXZ;
      varying float vDist;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldXZ = worldPos.xz;
        vDist = length(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uScroll;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      varying vec2 vWorldXZ;
      varying float vDist;

      float wave(vec2 p) {
        return sin(p.x * 1.4 + sin(p.y * 0.9)) * 0.5 + 0.5;
      }

      void main() {
        vec2 uv = vec2(vWorldXZ.x * 0.34, vWorldXZ.y * 0.28 - uScroll * 5.4);
        float w1 = wave(uv + vec2(0.0, uTime * 0.85));
        float w2 = wave(uv * 1.65 - vec2(uTime * 0.4, -uTime * 1.15));
        float caustic = smoothstep(0.64, 0.94, w1 * 0.55 + w2 * 0.45);

        // Bright turquoise shallows near banks, rich sapphire beneath the bridge
        float bankProx = smoothstep(4.5, 11.5, abs(vWorldXZ.x));
        vec3 col = mix(uDeepColor, uShallowColor, bankProx * 0.72 + w1 * 0.14);

        // Sunlit caustic ribbons & crisp water sparkles
        col = mix(col, vec3(0.92, 0.99, 1.0), caustic * 0.48);
        float sparkle = smoothstep(0.91, 0.985, sin(uv.x * 5.2 + uTime * 2.1) * cos(uv.y * 4.7 - uTime * 2.4) * 0.5 + 0.5);
        col += vec3(1.0, 0.99, 0.90) * sparkle * 0.55;

        // Soft shoreline foam ribbon along grassy banks
        float foamEdge = smoothstep(9.2, 11.0, abs(vWorldXZ.x));
        float foamRipple = sin(vWorldXZ.y * 0.9 - uScroll * 11.0 + uTime * 2.0) * 0.5 + 0.5;
        col = mix(col, vec3(0.95, 0.99, 1.0), foamEdge * (0.38 + foamRipple * 0.32));

        // Gentle atmospheric horizon blend
        float fogAmt = clamp(1.0 - exp(-pow(vDist * 0.0072, 2.0)), 0.0, 0.88);
        col = mix(col, uFogColor, fogAmt);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Crisp, animated-film quality portal banner for Carved Clover (good) & Thorn (bad) gates.
 * Uses pure custom canvas vector emblems (zero emoji) and ultra-high contrast for far readability.
 */
export function drawCarvedGateSignCanvas(ctx: CanvasRenderingContext2D, opt: GateOption): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Translucent luminous magic portal field inside the carved arch
  const grad = ctx.createLinearGradient(0, 12, 0, h - 8);
  if (opt.positive) {
    grad.addColorStop(0, 'rgba(138, 245, 224, 0.92)');
    grad.addColorStop(0.45, 'rgba(36, 178, 212, 0.86)');
    grad.addColorStop(1, 'rgba(56, 214, 180, 0.48)');
  } else {
    grad.addColorStop(0, 'rgba(255, 134, 108, 0.93)');
    grad.addColorStop(0.48, 'rgba(204, 42, 56, 0.88)');
    grad.addColorStop(1, 'rgba(156, 26, 42, 0.50)');
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(10, 14, w - 20, h - 22, [106, 106, 14, 14]);
  ctx.fillStyle = grad;
  ctx.fill();

  // Inner luminous rim glow
  ctx.strokeStyle = opt.positive ? '#e8fffb' : '#ffe0da';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Soft sunlit specular sheen arc at top
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(w * 0.5, 108, 86, Math.PI * 1.16, Math.PI * 1.84);
  ctx.stroke();

  // Top storybook emblem: Four-Leaf Clover (positive) or Crossed Briar Thorns (hazard)
  const cx = w * 0.5;
  const cy = 50;
  if (opt.positive) {
    ctx.fillStyle = '#5ee886';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 12, cy + Math.sin(ang) * 12, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Bold stylized thorn-cross emblem
    ctx.strokeStyle = '#fff0ec';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 17, cy - 12);
    ctx.lineTo(cx + 17, cy + 12);
    ctx.moveTo(cx + 17, cy - 12);
    ctx.lineTo(cx - 17, cy + 12);
    ctx.stroke();
  }

  // Ultra-legible high-contrast storybook numbers (readable from 60m down the bridge!)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  setFittedFont(ctx, signFont, opt.labelTop, 96, w - 40);
  ctx.lineWidth = 10;
  ctx.strokeStyle = opt.positive ? 'rgba(12, 68, 76, 0.85)' : 'rgba(84, 12, 20, 0.88)';
  ctx.strokeText(opt.labelTop, w * 0.5, h * 0.54);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(opt.labelTop, w * 0.5, h * 0.54);

  const bottomLabel = toTitleCase(opt.labelBottom);
  setFittedFont(ctx, signTextFont, bottomLabel, 38, w - 40);
  ctx.lineWidth = 6;
  ctx.strokeText(bottomLabel, w * 0.5, h * 0.81);
  ctx.fillStyle = opt.positive ? '#f0fffa' : '#ffece8';
  ctx.fillText(bottomLabel, w * 0.5, h * 0.81);
  ctx.restore();
}

export function createBrigadeTextureBundle(anisotropy: number): BrigadeTextureBundle {
  const contactShadowTex = createContactShadowTexture();
  const planks = createWornPlankTextures(anisotropy);
  const meadowTex = createMeadowBankTexture(anisotropy);
  const ropeTex = createBraidedRopeTexture(anisotropy);
  const skyDomeMat = createStorybookSkyDomeMaterial();
  const brookWaterMat = createBrookWaterMaterial();

  return {
    contactShadowTex,
    plankAlbedoTex: planks.albedo,
    plankBumpTex: planks.bump,
    meadowTex,
    ropeTex,
    skyDomeMat,
    brookWaterMat,
    dispose: () => {
      contactShadowTex.dispose();
      planks.albedo.dispose();
      planks.bump.dispose();
      meadowTex.dispose();
      ropeTex.dispose();
      skyDomeMat.dispose();
      brookWaterMat.dispose();
    },
  };
}
