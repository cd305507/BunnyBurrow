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

  actx.fillStyle = '#8b5428';
  actx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, w, h);

  const plankPalette = [
    '#9a5e30',
    '#8b5126',
    '#a36636',
    '#864d23',
    '#955a2d',
    '#8f5429',
    '#9f6233',
    '#885026',
  ];
  const plankRows = 8;
  const rowH = h / plankRows;

  for (let i = 0; i < plankRows; i++) {
    const y = i * rowH;
    // Rich toasted cedar planks with warm sunlit center grain and deep timber edge shadow
    const plankGrad = actx.createLinearGradient(0, y, w, y);
    const base = plankPalette[i % plankPalette.length];
    plankGrad.addColorStop(0, '#5e3516');
    plankGrad.addColorStop(0.14, base);
    plankGrad.addColorStop(0.5, '#b87842');
    plankGrad.addColorStop(0.86, base);
    plankGrad.addColorStop(1, '#5e3516');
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
        g % 2 === 0 ? 'rgba(54, 28, 9, 0.28)' : 'rgba(255, 224, 175, 0.14)';
      actx.lineWidth = 1.6;
      actx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const yy = gy + Math.sin(x * 0.022 + phase) * amp;
        if (x === 0) actx.moveTo(x, yy);
        else actx.lineTo(x, yy);
      }
      actx.stroke();

      bctx.strokeStyle = g % 2 === 0 ? '#7c7c7c' : '#cccccc';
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
      actx.strokeStyle = 'rgba(58, 30, 10, 0.36)';
      actx.lineWidth = 2;
      actx.beginPath();
      actx.ellipse(kx, ky, 14, 5.5, 0.08, 0, Math.PI * 2);
      actx.stroke();
      actx.fillStyle = 'rgba(46, 22, 8, 0.44)';
      actx.beginPath();
      actx.ellipse(kx, ky, 5, 2.5, 0.08, 0, Math.PI * 2);
      actx.fill();
    }

    // Vertical end-joint split offset per plank
    const splitX = 110 + ((i * 163) % 292);
    actx.fillStyle = 'rgba(42, 20, 6, 0.58)';
    actx.fillRect(splitX, y + 2, 2.5, rowH - 4);
    bctx.fillStyle = '#2e2e2e';
    bctx.fillRect(splitX, y + 2, 3, rowH - 4);

    // Warm sunlit top bevel + deep shadow seam between planks
    actx.fillStyle = 'rgba(255, 226, 176, 0.28)';
    actx.fillRect(0, y + 3.5, w, 2.2);
    actx.fillStyle = 'rgba(34, 16, 5, 0.80)';
    actx.fillRect(0, y, w, 3.5);
    bctx.fillStyle = '#161616';
    bctx.fillRect(0, y, w, 3.8);

    // Forged iron nail heads near bridge edges
    for (const bx of [22, 36, w - 36, w - 22]) {
      actx.fillStyle = '#31231b';
      actx.beginPath();
      actx.arc(bx, y + rowH * 0.5, 3.6, 0, Math.PI * 2);
      actx.fill();
      actx.fillStyle = 'rgba(255, 218, 170, 0.36)';
      actx.beginPath();
      actx.arc(bx - 1, y + rowH * 0.5 - 1, 1.3, 0, Math.PI * 2);
      actx.fill();
    }
  }

  // Deep mossy patina & ambient occlusion shadow along wooden curbs
  const leftMoss = actx.createLinearGradient(0, 0, 56, 0);
  leftMoss.addColorStop(0, 'rgba(32, 74, 24, 0.62)');
  leftMoss.addColorStop(0.42, 'rgba(44, 24, 10, 0.26)');
  leftMoss.addColorStop(1, 'rgba(44, 24, 10, 0)');
  actx.fillStyle = leftMoss;
  actx.fillRect(0, 0, 56, h);

  const rightMoss = actx.createLinearGradient(w, 0, w - 56, 0);
  rightMoss.addColorStop(0, 'rgba(32, 74, 24, 0.62)');
  rightMoss.addColorStop(0.42, 'rgba(44, 24, 10, 0.26)');
  rightMoss.addColorStop(1, 'rgba(44, 24, 10, 0)');
  actx.fillStyle = rightMoss;
  actx.fillRect(w - 56, 0, 56, h);

  // Subtle brass-painted center trail chevrons so left/right gate lanes read instantly
  actx.fillStyle = 'rgba(255, 224, 146, 0.26)';
  for (let y = 18; y < h; y += 64) {
    actx.beginPath();
    actx.roundRect(w * 0.5 - 3.5, y, 7, 28, 3.5);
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
  ctx.fillStyle = '#bd9257';
  ctx.fillRect(0, 0, 128, 128);

  // Diagonal braided strands
  for (let i = -128; i < 256; i += 16) {
    ctx.strokeStyle = '#755326';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.strokeStyle = '#dfc08b';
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
  ctx.fillStyle = '#d9e6cf';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const x = (i * 73) % 256;
    const y = (i * 131) % 256;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(116, 152, 98, 0.45)'
        : i % 3 === 1
          ? 'rgba(235, 245, 200, 0.34)'
          : 'rgba(84, 122, 74, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x, y, 11 + (i % 7), 6 + (i % 5), (i % 5) * 0.4, 0, Math.PI * 2);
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

/** Rich animated-film sky dome with deep atmospheric zenith, warm horizon glow & crisp sun disc */
function createStorybookSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSkyZenith: { value: new THREE.Color('#1c6ee0') },
      uSkyMid: { value: new THREE.Color('#58b4f8') },
      uSkyHorizon: { value: new THREE.Color('#b9e3df') },
      uSunColor: { value: new THREE.Color('#ffe8b0') },
      uSunDir: { value: new THREE.Vector3(0.32, 0.34, -0.88).normalize() },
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
        vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uSkyZenith, smoothstep(0.18, 0.72, h));
        float sunDot = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
        // Focused warm golden halo & crisp storybook sun disc (without washing out the sky!)
        col += uSunColor * pow(sunDot, 16.0) * 0.38;
        col += vec3(1.0, 0.97, 0.84) * smoothstep(0.9935, 0.9978, sunDot) * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Animated jewel-toned Clover Brook water shader:
 * deep sapphire under the bridge, luminous turquoise shallows, flowing caustics & crisp golden glints.
 */
function createBrookWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uDeepColor: { value: new THREE.Color('#0f73b8') },
      uShallowColor: { value: new THREE.Color('#2fc4d6') },
      uFogColor: { value: new THREE.Color('#b9e3df') },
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
        float w1 = wave(uv + vec2(0.0, uTime * 0.9));
        float w2 = wave(uv * 1.65 - vec2(uTime * 0.42, -uTime * 1.2));
        float caustic = smoothstep(0.62, 0.93, w1 * 0.55 + w2 * 0.45);

        // Deep cool reflection shadow directly under the bridge deck, bright turquoise near banks
        float underBridge = 1.0 - smoothstep(3.8, 6.2, abs(vWorldXZ.x));
        float bankProx = smoothstep(5.0, 11.4, abs(vWorldXZ.x));
        vec3 col = mix(uDeepColor, uShallowColor, bankProx * 0.78 + w1 * 0.14);
        col *= mix(1.0, 0.62, underBridge);

        // Sunlit caustic ribbons & crisp water sparkles
        col = mix(col, vec3(0.84, 0.98, 1.0), caustic * 0.42 * (1.0 - underBridge * 0.6));
        float sparkle = smoothstep(0.92, 0.988, sin(uv.x * 5.2 + uTime * 2.2) * cos(uv.y * 4.7 - uTime * 2.5) * 0.5 + 0.5);
        col += vec3(1.0, 0.97, 0.82) * sparkle * 0.65 * (1.0 - underBridge * 0.7);

        // Crisp shoreline foam ribbon along grassy banks
        float foamEdge = smoothstep(9.4, 11.0, abs(vWorldXZ.x));
        float foamRipple = sin(vWorldXZ.y * 0.95 - uScroll * 11.0 + uTime * 2.2) * 0.5 + 0.5;
        col = mix(col, vec3(0.94, 0.99, 1.0), foamEdge * (0.42 + foamRipple * 0.34));

        // Lighter atmospheric horizon blend so water stays jewel-toned far down the bridge
        float fogAmt = clamp(1.0 - exp(-pow(vDist * 0.0052, 2.0)), 0.0, 0.72);
        col = mix(col, uFogColor, fogAmt);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Crisp, animated-film quality portal banner for Carved Clover (good), Golden Power-Up,
 * and Crimson Thorn (hazard) gates, including live shoot-to-upgrade progress indicator!
 */
export function drawCarvedGateSignCanvas(ctx: CanvasRenderingContext2D, opt: GateOption): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  const isSpecial = Boolean(opt.special || opt.kind === 'fire' || opt.kind === 'spread' || opt.kind === 'shield');

  // Rich luminous magic portal field inside the carved arch
  const grad = ctx.createLinearGradient(0, 12, 0, h - 8);
  if (isSpecial) {
    grad.addColorStop(0, 'rgba(255, 224, 102, 0.96)');
    grad.addColorStop(0.45, 'rgba(232, 138, 18, 0.92)');
    grad.addColorStop(1, 'rgba(176, 86, 12, 0.68)');
  } else if (opt.positive) {
    grad.addColorStop(0, 'rgba(72, 232, 198, 0.95)');
    grad.addColorStop(0.48, 'rgba(16, 148, 178, 0.92)');
    grad.addColorStop(1, 'rgba(14, 108, 134, 0.66)');
  } else {
    grad.addColorStop(0, 'rgba(255, 98, 86, 0.95)');
    grad.addColorStop(0.48, 'rgba(192, 28, 46, 0.92)');
    grad.addColorStop(1, 'rgba(128, 14, 30, 0.68)');
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(10, 14, w - 20, h - 22, [106, 106, 14, 14]);
  ctx.fillStyle = grad;
  ctx.fill();

  // Inner luminous rim glow
  ctx.strokeStyle = isSpecial ? '#fff5c2' : opt.positive ? '#d9fff6' : '#ffd4cc';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Subtle top specular sheen arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(w * 0.5, 108, 86, Math.PI * 1.16, Math.PI * 1.84);
  ctx.stroke();

  // Top storybook emblem
  const cx = w * 0.5;
  const cy = 48;
  if (opt.kind === 'shield') {
    // Crisp Clover Shield emblem
    ctx.fillStyle = '#fff5b8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 19);
    ctx.lineTo(cx + 16, cy - 11);
    ctx.lineTo(cx + 13, cy + 8);
    ctx.lineTo(cx, cy + 19);
    ctx.lineTo(cx - 13, cy + 8);
    ctx.lineTo(cx - 16, cy - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isSpecial) {
    // Radiant 4-point Golden Starburst emblem
    ctx.fillStyle = '#fffbe0';
    ctx.strokeStyle = '#7c3f00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 - Math.PI / 2;
      const r = k % 2 === 0 ? 19 : 8;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (opt.positive) {
    ctx.fillStyle = '#4be87d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 11.5, cy + Math.sin(ang) * 11.5, 10, 0, Math.PI * 2);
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
    ctx.moveTo(cx - 16, cy - 11);
    ctx.lineTo(cx + 16, cy + 11);
    ctx.moveTo(cx + 16, cy - 11);
    ctx.lineTo(cx - 16, cy + 11);
    ctx.stroke();
  }

  // Ultra-legible high-contrast storybook numbers
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  setFittedFont(ctx, signFont, opt.labelTop, 94, w - 38);
  ctx.lineWidth = 11;
  ctx.strokeStyle = isSpecial
    ? 'rgba(84, 38, 0, 0.92)'
    : opt.positive
      ? 'rgba(6, 52, 64, 0.90)'
      : 'rgba(72, 8, 16, 0.92)';
  ctx.strokeText(opt.labelTop, w * 0.5, h * 0.51);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(opt.labelTop, w * 0.5, h * 0.51);

  const bottomLabel = toTitleCase(opt.labelBottom);
  setFittedFont(ctx, signTextFont, bottomLabel, 35, w - 38);
  ctx.lineWidth = 6.5;
  ctx.strokeText(bottomLabel, w * 0.5, h * 0.74);
  ctx.fillStyle = isSpecial ? '#fff9d6' : opt.positive ? '#e8fffb' : '#ffe8e3';
  ctx.fillText(bottomLabel, w * 0.5, h * 0.74);

  // Interactive shoot-to-upgrade progress bar along bottom edge when shootable!
  if (opt.shootable && (opt.hitsPerStep ?? 0) > 0) {
    const pct = Math.max(0, Math.min(1, (opt.chargeHits ?? 0) / (opt.hitsPerStep ?? 4)));
    const barW = w - 68;
    const barH = 12;
    const bx = 34;
    const by = h - 32;
    ctx.fillStyle = 'rgba(14, 18, 22, 0.62)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 6);
    ctx.fill();
    if (pct > 0.01) {
      ctx.fillStyle = opt.positive ? '#ffe066' : '#6ef5a4';
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 2, Math.max(6, (barW - 4) * pct), barH - 4, 4);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 6);
    ctx.stroke();
  }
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
