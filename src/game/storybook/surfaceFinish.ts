import * as THREE from 'three';
import { makeRng } from './foliage';

/**
 * The storybook surface finish, applied to one room at a time.
 *
 * It looks at each surface's colour to tell what it is made of, then paints it: brown gets wood grain, grey gets
 * stone, everything else gets soft cloth or painted clay. It happens while a surface is being coloured in, so it adds
 * no draw calls. Never pass it a material shared with the rest of the game: that would restyle other places too.
 */
const phone = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
let sheet: THREE.DataTexture | null = null;

/** R wood grain, G stone, B painterly mottling, A woven cloth. All tile. */
function finishSheet(): THREE.DataTexture {
  if (sheet) return sheet;
  const S = 256;
  const rnd = makeRng(314);
  const lattice = Array.from({ length: 4 }, () => Float32Array.from({ length: 64 * 64 }, () => rnd()));
  const noise = (l: number, x: number, y: number, fx: number, fy: number) => {
    const u = (x / S) * fx;
    const v = (y / S) * fy;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const a = u - i;
    const b = v - j;
    const s = a * a * (3 - 2 * a);
    const t = b * b * (3 - 2 * b);
    const g = (p: number, q: number) => lattice[l][(((q % fy) + fy) % fy) * 64 + (((p % fx) + fx) % fx)];
    return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t;
  };
  const px = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = (y * S + x) * 4;
    const warp = noise(0, x, y, 3, 5) * 26;
    const line = 0.5 + 0.5 * Math.sin((((y + warp) * 9) / S) * Math.PI * 2);
    const fine = noise(1, x, y, 5, 60);
    const wood = 0.42 * Math.pow(line, 0.6) + 0.38 * fine + 0.2 * noise(2, x, y, 4, 24);
    const stone = 0.45 * noise(3, x, y, 7, 7) + 0.33 * noise(0, x, y, 21, 21) + 0.22 * noise(1, x, y, 60, 60);
    const paint = 0.6 * noise(2, x, y, 4, 4) + 0.4 * noise(3, x, y, 11, 11);
    const wa = Math.sin((x / S) * Math.PI * 64);
    const wb = Math.sin((y / S) * Math.PI * 64);
    const weave = 0.5 + 0.32 * ((x >> 2) + (y >> 2) & 2 ? wa : wb) + (noise(1, x, y, 40, 40) - 0.5) * 0.3;
    px[k] = wood * 255;
    px[k + 1] = stone * 255;
    px[k + 2] = paint * 255;
    px[k + 3] = Math.max(0, Math.min(1, weave)) * 255;
  }
  sheet = new THREE.DataTexture(px, S, S, THREE.RGBAFormat);
  sheet.wrapS = sheet.wrapT = THREE.RepeatWrapping;
  sheet.minFilter = THREE.LinearMipmapLinearFilter;
  sheet.magFilter = THREE.LinearFilter;
  sheet.generateMipmaps = true;
  sheet.anisotropy = phone ? 2 : 6;
  sheet.needsUpdate = true;
  return sheet;
}

type Solid = THREE.MeshStandardMaterial;
const wants = (m: Solid) =>
  (m.isMeshStandardMaterial || (m as unknown as THREE.MeshLambertMaterial).isMeshLambertMaterial) &&
  !m.userData.noFinish && !(m.transparent && m.opacity < 0.96) && !(m.metalness > 0.5);

function finishKey(m: Solid) {
  // Pictures, signs and fur already carry their own texture: they only get the shading, not the grain
  return wants(m) ? (m.map || (m as unknown as THREE.MeshPhysicalMaterial).sheen > 0 ? 'fin-light' : 'fin-full') : 'fin-none';
}

function paint(this: Solid, sh: THREE.WebGLProgramParametersWithUniforms) {
  const kind = finishKey(this);
  if (kind === 'fin-none') return;
  const full = kind === 'fin-full';
  if (full) sh.uniforms.uFinish = { value: finishSheet() };
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vFinP;\nvarying vec3 vFinN;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 finS = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
      #ifdef USE_INSTANCING
        finS *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      #endif
      vFinP = position * finS;
      vFinN = normal;`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vFinP;\nvarying vec3 vFinN;\n${full ? 'uniform sampler2D uFinish;' : ''}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 fc = diffuseColor.rgb;
        ${full ? `
        float mx = max(fc.r, max(fc.g, fc.b)) + 1e-4;
        float mn = min(fc.r, min(fc.g, fc.b));
        float sat = (mx - mn) / mx;
        float gr = fc.g / mx;
        float isWood = step(fc.g, fc.r) * step(fc.b, fc.g + 0.01) * smoothstep(0.42, 0.6, sat) * smoothstep(0.16, 0.26, gr) * (1.0 - smoothstep(0.72, 0.82, gr)) * (1.0 - smoothstep(0.6, 0.74, mx));
        float isStone = (1.0 - smoothstep(0.2, 0.34, sat)) * smoothstep(0.03, 0.09, mx) * (1.0 - smoothstep(0.5, 0.68, mx));
        vec3 an = abs(vFinN);
        // Grain runs up tall faces and along flat ones
        vec2 fuv = an.y > max(an.x, an.z) ? vFinP.xz : (an.x > an.z ? vFinP.yz : vFinP.yx);
        fuv *= 0.62;
        vec4 ft = texture2D(uFinish, fuv);
        float cloth = (1.0 - isWood) * (1.0 - isStone);
        // Only matte things are woven; glossy ones are paint, enamel or glaze
        #ifdef STANDARD
          float woven = smoothstep(0.52, 0.8, roughness);
        #else
          float woven = 0.3;
        #endif
        // Pale plaster, paper and lamps stay smooth
        woven *= smoothstep(0.1, 0.4, sat) * 0.75;
        float close = 1.0 - smoothstep(5.0, 13.0, length(vViewPosition));
        float tone = isWood * (ft.r - 0.5) * 0.78 + isStone * (ft.g - 0.5) * 0.85
          + cloth * ((ft.b - 0.5) * 0.24 + (ft.a - 0.5) * 0.12 * close * woven);
        fc *= 1.0 + tone;
        fc = mix(fc, fc * vec3(1.1, 0.98, 0.84), isWood * smoothstep(0.45, 0.75, ft.b));
        // Rounded edges catch the light, as if worn or polished
        float bend = length(fwidth(normal)) / (length(fwidth(vFinP)) + 1e-4);
        fc *= 1.0 + smoothstep(9.0, 30.0, bend) * (0.32 * isWood + 0.24 * isStone + 0.1 * cloth) * close;` : ''}
        // Undersides cool and darken; soft velvet light around the silhouette
        float upY = inverseTransformDirection(normal, viewMatrix).y;
        fc *= mix(vec3(1.0), vec3(0.66, 0.68, 0.8), smoothstep(0.15, -0.9, upY));
        float graze = 1.0 - abs(dot(normal, normalize(vViewPosition)));
        fc += fc * vec3(1.0, 0.92, 0.8) * graze * graze * graze * 0.34;
        diffuseColor.rgb = fc;
      }`);
}

/** Paints wood grain, stone, cloth and soft shading onto every matte surface in this room, and nothing outside it. */
export function applyRoomFinish(room: THREE.Object3D) {
  room.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const solid = m as Solid;
      if (!wants(solid)) continue;
      solid.onBeforeCompile = paint;
      solid.customProgramCacheKey = () => finishKey(solid);
      solid.needsUpdate = true;
    }
  });
}
