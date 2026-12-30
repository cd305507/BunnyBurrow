import { SoftBoxGeometry, SoftCylinderGeometry } from './softShapes';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch, C, M, canvasTexture, grainPaint, rbox } from './storybookKit';
import { GeoWriter, makeRng, writeFoliage } from './foliage';
import type { HouseDoorDef } from '../worldData';

/** Paint and parts shared by every storybook room. */
export interface RoomKit {
  floorMap: THREE.Texture;
  wallpaper: (theme: HouseDoorDef['theme']) => THREE.Texture;
  dress: (room: THREE.Group, theme: HouseDoorDef['theme'], accent: number, wainscot: number, half: number, height: number) => THREE.Group[];
  dispose: () => void;
}

const floorPaint = (ctx: CanvasRenderingContext2D, rnd: () => number, S: number) => {
  const rows = 8;
  const h = S / rows;
  for (let r = 0; r < rows; r++) {
    const cut = rnd() * S;
    for (const [x0, w] of [[cut - S, S], [cut, S]]) {
      const l = 74 + rnd() * 15;
      ctx.fillStyle = `hsl(${28 + rnd() * 6} 32% ${l}%)`;
      ctx.fillRect(x0, r * h, w, h);
      for (let i = 0; i < 16; i++) {
        const y = r * h + rnd() * h;
        ctx.strokeStyle = rnd() > 0.45 ? `rgba(110,66,34,${0.08 + rnd() * 0.16})` : `rgba(255,240,214,${0.12 + rnd() * 0.2})`;
        ctx.lineWidth = 0.8 + rnd() * 1.8;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.bezierCurveTo(x0 + w * 0.3, y + (rnd() - 0.5) * 9, x0 + w * 0.6, y + (rnd() - 0.5) * 9, x0 + w, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(70,38,18,0.55)';
      ctx.fillRect(x0, r * h, 2.5, h);
    }
    ctx.fillStyle = 'rgba(70,38,18,0.5)';
    ctx.fillRect(0, r * h, S, 2.5);
    ctx.fillStyle = 'rgba(255,244,222,0.35)';
    ctx.fillRect(0, r * h + 2.5, S, 1.5);
  }
};

/** Small repeating prints, light enough to take the wall's own colour. */
const paperPaint = (kind: number) => (ctx: CanvasRenderingContext2D, rnd: () => number, S: number) => {
  ctx.fillStyle = '#f7f3ea';
  ctx.fillRect(0, 0, S, S);
  if (kind !== 2) for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(190,150,100,0.13)';
    ctx.fillRect((i * S) / 4, 0, S / 8, S);
  }
  const petal = (x: number, y: number, r: number, col: string, n: number) => {
    ctx.fillStyle = col;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, r * 0.5, a, 0, 6.3);
      ctx.fill();
    }
  };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = ((i + 0.5 + (j % 2) * 0.5) * S) / 4;
    const y = ((j + 0.5) * S) / 4;
    for (const ox of [0, -S]) {
      if (kind === 2) {
        ctx.fillStyle = 'rgba(255,238,170,0.95)';
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * 6.283;
          const r = k % 2 ? 3 : 8 + ((i + j) % 2) * 4;
          ctx.lineTo(x + ox + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        ctx.fill();
        continue;
      }
      ctx.strokeStyle = 'rgba(96,140,84,0.7)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + 6);
      ctx.quadraticCurveTo(x + ox + 9, y + 20, x + ox - 3, y + 31);
      ctx.stroke();
      petal(x + ox + 7, y + 20, 4, 'rgba(110,158,92,0.75)', 2);
      petal(x + ox, y, 7, kind === 0 ? 'rgba(226,128,140,0.72)' : 'rgba(214,150,70,0.6)', 6);
      ctx.fillStyle = 'rgba(244,190,80,0.95)';
      ctx.beginPath();
      ctx.arc(x + ox, y, 4, 0, 6.3);
      ctx.fill();
    }
  }
  void rnd;
};

export const viewPaint = (night: boolean) => (ctx: CanvasRenderingContext2D, rnd: () => number, S: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, S * 0.7);
  g.addColorStop(0, night ? '#1b2561' : '#4aa0ea');
  g.addColorStop(1, night ? '#5a57a8' : '#cdeaff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  if (night) {
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,250,220,${0.4 + rnd() * 0.6})`;
      ctx.fillRect(rnd() * S, rnd() * S * 0.6, 1.5 + rnd() * 2, 1.5 + rnd() * 2);
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(S * 0.7, S * 0.22, S * 0.07, 0, 6.3);
    ctx.fill();
  } else {
    for (let c = 0; c < 3; c++) for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i < 6 ? 'rgba(214,226,246,0.9)' : 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(S * (0.18 + c * 0.33) + (rnd() - 0.5) * S * 0.24, S * (0.27 + (c % 2) * 0.09) - rnd() * S * 0.07 + (i < 6 ? 9 : 0), S * (0.022 + rnd() * 0.03), 0, 6.3);
      ctx.fill();
    }
  }
  const hill = (y: number, amp: number, col: string, ph: number) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, S);
    for (let x = 0; x <= S; x += 8) ctx.lineTo(x, y + Math.sin((x / S) * 5 + ph) * amp);
    ctx.lineTo(S, S);
    ctx.fill();
  };
  const dim = night ? 0.45 : 1;
  const rgb = (r: number, g2: number, b: number) => `rgb(${r * dim},${g2 * dim},${b * (night ? 0.75 : 1)})`;
  hill(S * 0.55, S * 0.05, rgb(140, 182, 196), 1);
  hill(S * 0.64, S * 0.04, rgb(104, 172, 92), 3);
  for (let i = 0; i < 11; i++) {
    const x = rnd() * S;
    const y = S * (0.6 + rnd() * 0.07);
    ctx.fillStyle = [rgb(226, 132, 52), rgb(60, 134, 66), rgb(196, 66, 58)][i % 3];
    ctx.beginPath();
    ctx.arc(x, y, S * (0.03 + rnd() * 0.03), 0, 6.3);
    ctx.fill();
  }
  hill(S * 0.75, S * 0.03, rgb(74, 146, 58), 5);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = [rgb(255, 255, 255), rgb(255, 206, 60), rgb(242, 110, 150)][i % 3];
    ctx.beginPath();
    ctx.arc(rnd() * S, S * (0.78 + rnd() * 0.22), 2 + rnd() * 3, 0, 6.3);
    ctx.fill();
  }
};

export function createRoomKit(): RoomKit {
  const trash: Array<{ dispose: () => void }> = [];
  const keep = <T extends { dispose: () => void }>(o: T): T => {
    trash.push(o);
    return o;
  };
  const floorMap = keep(canvasTexture(512, floorPaint, 5));
  floorMap.repeat.set(2.6, 2.6);
  const papers = [0, 1, 2].map((k) => {
    const t = keep(canvasTexture(256, paperPaint(k), 6 + k));
    t.repeat.set(7, 2.3);
    return t;
  });
  const day = keep(canvasTexture(512, viewPaint(false), 21));
  const night = keep(canvasTexture(512, viewPaint(true), 22));
  const wood = keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: keep(canvasTexture(256, grainPaint, 71)) }));
  const plain = keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const glow = keep(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const dayMat = keep(new THREE.MeshBasicMaterial({ map: day }));
  const nightMat = keep(new THREE.MeshBasicMaterial({ map: night }));

  // One leafy pot plant and one trailing plant, reused everywhere
  const plantGeo = (seed: number, trailing: boolean) => {
    const w = new GeoWriter();
    writeFoliage(w, trailing
      ? [[0, 0.12, 0, 0.22, 0.14, 0.2], [0.14, -0.12, 0.12, 0.12, 0.22, 0.1], [-0.12, -0.2, 0.13, 0.11, 0.3, 0.1]]
      : [[0, 0.2, 0, 0.24, 0.22, 0.22], [0.1, 0.36, 0, 0.16, 0.16, 0.15]],
      { leaves: 80, leafSize: 0.13, seed, coreDetail: 0, droop: trailing ? 0.9 : 0.3, coreShade: 0.5, coreFit: 0.7, simple: true });
    const g = w.build();
    const c = g.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.09, c.getY(i) * 0.36, c.getZ(i) * 0.08);
    return keep(g);
  };
  const plants = [plantGeo(1, false), plantGeo(2, true), plantGeo(3, true)];

  const dress: RoomKit['dress'] = (room, theme, accent, wainscot, half, height) => {
    const rnd = makeRng(theme.length * 31 + theme.charCodeAt(1));
    const timber = C('#7d4520');
    const shelf = C('#a8652e');
    const panel = new THREE.Color(wainscot);
    const accentC = new THREE.Color(accent);
    const starry = theme === 'observatory' || theme === 'chalet';
    const pots = ['#c96f4b', '#e8e0d0', '#5b8fb0', '#e0a83a'].map(C);
    const spines = ['#c94a4a', '#3b8ec2', '#4ca368', '#e8a825', '#8b6bc4', '#d97d42', '#efe2c4'].map(C);
    const walls: THREE.Group[] = [];

    // Wall space: x runs along the wall, y is up, z points into the room
    for (let side = 0; side < 4; side++) {
      const g = new THREE.Group();
      g.rotation.y = [0, Math.PI / 2, -Math.PI / 2, Math.PI][side];
      g.position.set([0, -half, half, 0][side], 0, [-half, 0, 0, half][side]);
      const w = new Batch(0.55);
      const p = new Batch(1);
      const l = new Batch(1);
      const green: THREE.BufferGeometry[] = [];
      const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, col: THREE.Color, rz = 0, r = 0.03) =>
        w.add(rbox(sx, sy, sz, r), col, M(x, y, z, 0, 0, rz), 0.1);
      const front = side === 3;
      const gapDoor = (x: number) => front && Math.abs(x) < 1.35;

      // Board panelling, chair rail and skirting
      const boards = Math.round((half * 2) / 0.56);
      const boardGeo = new SoftBoxGeometry(0.5, 1.2, 0.05);
      for (let i = 0; i < boards; i++) {
        const x = -half + ((i + 0.5) / boards) * half * 2;
        if (gapDoor(x)) continue;
        w.add(boardGeo, panel, M(x, 0.7, 0.045), 0.13);
      }
      for (const s of front ? [-1, 1] : [0]) {
        const len = front ? half - 1.35 : half * 2;
        const cx = front ? s * (1.35 + len / 2) : 0;
        box(cx, 0.7, 0.018, len, 1.24, 0.03, panel.clone().multiplyScalar(0.4));
        box(cx, 1.34, 0.08, len, 0.13, 0.17, timber);
        box(cx, 0.1, 0.07, len, 0.2, 0.12, timber);
      }
      // Timber frame with curved-looking braces
      for (const x of front ? [-half + 0.2, -4.6, 4.6, half - 0.2] : [-half + 0.2, -2.7, 2.7, half - 0.2]) {
        box(x, height / 2, 0.07, 0.24, height, 0.16, timber);
        for (const s of [-1, 1]) if (Math.abs(x + s * 0.5) < half) box(x + s * 0.42, height - 0.62, 0.07, 1.05, 0.15, 0.13, timber, s * -0.86);
      }
      box(0, height - 0.12, 0.1, half * 2, 0.26, 0.2, timber);

      // High shelf crowded with books, jars and plants
      if (!front) {
        const y = side === 0 ? 4.32 : 4.42;
        box(0, y, 0.24, half * 2 - 0.5, 0.09, 0.44, shelf);
        for (let x = -half + 1; x < half - 0.5; x += 1.9) box(x, y - 0.2, 0.17, 0.09, 0.32, 0.26, timber);
        let x = -half + 0.7;
        while (x < half - 0.8) {
          const pick = rnd();
          if (pick < 0.42) {
            const n = 3 + Math.floor(rnd() * 5);
            for (let i = 0; i < n; i++) {
              const h = 0.34 + rnd() * 0.2;
              const t = 0.07 + rnd() * 0.05;
              const lean = i === n - 1 ? -0.16 : 0;
              p.add(rbox(t, h, 0.26, 0.012), spines[Math.floor(rnd() * spines.length)], M(x, y + 0.05 + h / 2, 0.24, 0, 0, lean), 0.08);
              x += t + 0.012;
            }
            x += 0.18;
          } else if (pick < 0.76) {
            const pot = pots[Math.floor(rnd() * pots.length)];
            p.add(new SoftCylinderGeometry(0.17, 0.12, 0.24, 12), pot, M(x + 0.18, y + 0.17, 0.25), 0.05);
            p.add(new SoftCylinderGeometry(0.19, 0.19, 0.05, 12), pot, M(x + 0.18, y + 0.29, 0.25), 0.05);
            const trail = rnd() > 0.45;
            green.push(plants[trail ? 1 + Math.floor(rnd() * 2) : 0].clone().applyMatrix4(M(x + 0.18, y + 0.32, 0.27, 0, trail ? (rnd() - 0.5) * 0.6 : rnd() * 6, 0, 1.25)));
            x += 0.62;
          } else {
            const jar = [accentC, C('#e9b44c'), C('#b9d8c4')][Math.floor(rnd() * 3)];
            p.add(new SoftCylinderGeometry(0.12, 0.13, 0.26, 12), jar, M(x + 0.14, y + 0.18, 0.24), 0.08);
            w.add(new SoftCylinderGeometry(0.1, 0.1, 0.07, 10), C('#caa06a'), M(x + 0.14, y + 0.34, 0.24), 0.05);
            x += 0.4;
          }
        }
      }

      // Big sunny window: round on the far wall, arched pairs on the sides
      if (side === 0) {
        const ring = (r: number, t: number, z: number, col: THREE.Color) => w.add(new THREE.TorusGeometry(r, t, 8, 40), col, M(0, 2.98, z), 0.04);
        ring(1.12, 0.15, 0.12, C('#94562a'));
        ring(0.97, 0.05, 0.16, timber);
        box(0, 2.98, 0.14, 0.08, 2.0, 0.08, timber);
        box(0, 2.98, 0.14, 2.0, 0.08, 0.08, timber);
        const pane = new THREE.Mesh(keep(new THREE.CircleGeometry(1.02, 36)), starry ? nightMat : dayMat);
        pane.position.set(0, 2.98, 0.07);
        g.add(pane);
      } else if (!front) {
        const cx = side === 1 ? 1.0 : -1.0;
        for (const off of [-4.3, 0]) {
          const wx = cx + (side === 1 ? off : -off);
          for (const [dx, dy, sx, sy] of [[0, 0.84, 2.2, 0.17], [0, -0.84, 2.4, 0.15], [-1.02, 0, 0.17, 1.7], [1.02, 0, 0.17, 1.7], [0, 0, 0.08, 1.6], [0, 0.1, 1.95, 0.07]]) box(wx + dx, 3.0 + dy, 0.13, sx, sy, dy < -0.5 ? 0.42 : 0.15, dy < -0.5 ? shelf : timber);
          const pane = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.95, 1.6)), starry ? nightMat : dayMat);
          pane.position.set(wx, 3.0, 0.08);
          g.add(pane);
          // Gathered curtains on a brass rod
          const rod = new SoftCylinderGeometry(0.035, 0.035, 2.9, 8);
          rod.rotateZ(Math.PI / 2);
          p.add(rod, C('#e6b34a'), M(wx, 4.02, 0.24), 0);
          for (const s of [-1, 1]) {
            const cur = new THREE.PlaneGeometry(0.62, 1.95, 18, 8);
            const cp = cur.attributes.position;
            for (let i = 0; i < cp.count; i++) {
              const u = cp.getX(i) / 0.62;
              const v = 0.5 - cp.getY(i) / 1.95;
              const tie = 1 - 0.5 * Math.exp(-Math.pow((v - 0.68) / 0.16, 2));
              cp.setXYZ(i, s * (0.31 - (0.5 + s * u) * 0.62 * tie), cp.getY(i), Math.sin(u * 26) * 0.045 * tie);
            }
            cur.computeVertexNormals();
            p.add(cur, accentC, M(wx + s * 1.02, 3.02, 0.25), 0.02);
            p.add(new THREE.TorusGeometry(0.14, 0.025, 6, 12), C('#f2d27a'), M(wx + s * 1.16, 2.72, 0.25, Math.PI / 2), 0);
          }
          // Flowering sill
          for (const px of [-0.6, 0.55]) {
            p.add(new SoftCylinderGeometry(0.15, 0.11, 0.2, 12), pots[Math.floor(rnd() * 4)], M(wx + px, 2.34, 0.22), 0.05);
            green.push(plants[0].clone().applyMatrix4(M(wx + px, 2.42, 0.22, 0, rnd() * 6, 0, 0.95)));
            for (let b = 0; b < 5; b++) p.add(new THREE.IcosahedronGeometry(0.045, 0), [C('#ff7fa6'), C('#ffd04a'), C('#ffffff')][b % 3], M(wx + px + (rnd() - 0.5) * 0.34, 2.7 + rnd() * 0.28, 0.26 + rnd() * 0.14), 0);
          }
        }
      }

      // Fairy lights looping along the top beam
      const bulbs = [C('#ffe9a8'), C('#ffd27a'), C('#ffc4a0')];
      const loops = 5;
      for (let k = 0; k < loops; k++) {
        const x0 = -half + 0.4 + (k / loops) * (half * 2 - 0.8);
        const x1 = -half + 0.4 + ((k + 1) / loops) * (half * 2 - 0.8);
        const a = new THREE.Vector3(x0, height - 0.24, 0.24);
        const b = new THREE.Vector3(x1, height - 0.24, 0.24);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        mid.y -= 0.62;
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        p.add(new THREE.TubeGeometry(curve, 10, 0.011, 4), C('#4a5a34'), M(0, 0, 0), 0);
        for (let i = 1; i < 8; i++) {
          const q = curve.getPoint(i / 8);
          l.add(new THREE.IcosahedronGeometry(0.052, 1), bulbs[i % 3], M(q.x, q.y - 0.05, q.z), 0);
        }
      }

      // Tall leafy plants in the corners by the door
      if (front) for (const s of [-1, 1]) {
        p.add(new SoftCylinderGeometry(0.44, 0.31, 0.62, 18), pots[s > 0 ? 0 : 2], M(s * (half - 0.85), 0.32, 0.85), 0.02);
        p.add(new THREE.TorusGeometry(0.44, 0.045, 8, 20), pots[s > 0 ? 0 : 2], M(s * (half - 0.85), 0.62, 0.85, Math.PI / 2), 0);
        for (let k = 0; k < 4; k++) green.push(plants[0].clone().applyMatrix4(M(s * (half - 0.85) + (rnd() - 0.5) * 0.35, 0.55 + k * 0.38, 0.85 + (rnd() - 0.5) * 0.3, 0, rnd() * 6, 0, 2.1 - k * 0.22)));
      }

      const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
        const m = new THREE.Mesh(keep(geo), mat);
        m.receiveShadow = mat !== glow;
        g.add(m);
      };
      add(w.merge(), wood);
      add(p.merge(), plain);
      add(l.merge(), glow);
      if (green.length) {
        const merged = mergeGeometries(green, false)!;
        green.forEach((x) => x.dispose());
        add(merged, plain);
      }
      room.add(g);
      walls.push(g);
    }
    return walls;
  };

  return {
    floorMap,
    wallpaper: (theme) => papers[theme === 'observatory' || theme === 'chalet' ? 2 : theme === 'explorer' || theme === 'cabin' || theme === 'barn' || theme === 'millhouse' ? 1 : 0],
    dress,
    dispose: () => trash.forEach((t) => t.dispose()),
  };
}

/** Braided wool rings around a flower medallion, on a 256-unit canvas. */
export function paintBraidedRug(ctx: CanvasRenderingContext2D, outCol: string, inCol: string) {
  ctx.fillStyle = outCol;
  ctx.fillRect(0, 0, 256, 256);
    // Braided wool rings around a flower medallion
    const shade = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
    const rings = [shade(outCol, 0.72), outCol, '#fff1d6', outCol, shade(inCol, 0.95), outCol, shade(outCol, 0.72), '#fff1d6', inCol];
    rings.forEach((col, k) => {
      const r = 124 - k * 8.4;
      ctx.lineWidth = 8.6;
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
      const n = Math.round(r * 0.62);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(70,40,20,0.3)';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(a) * (r - 4), 128 + Math.sin(a) * (r - 4));
        ctx.lineTo(128 + Math.cos(a + 0.075) * (r + 4), 128 + Math.sin(a + 0.075) * (r + 4));
        ctx.stroke();
      }
    });
    ctx.fillStyle = inCol;
    ctx.beginPath();
    ctx.arc(128, 128, 49, 0, Math.PI * 2);
    ctx.fill();
    for (const [n, rad, size, col] of [[12, 36, 8, '#fff1d6'], [8, 20, 9, outCol], [6, 7, 6, '#fff1d6']] as Array<[number, number, number, string]>) {
      ctx.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(128 + Math.cos(a) * rad, 128 + Math.sin(a) * rad, size, size * 0.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
}
