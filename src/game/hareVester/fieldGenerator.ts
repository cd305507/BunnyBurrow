import {
  CornCellState,
  FIELD_PATTERN_ORDER,
  FieldGrid,
  FieldPatternId,
  HARE_VESTER_COURSES,
  HareVesterConfig,
  MudPit,
  PondFeature,
  RockHazard,
  SiloZone,
  SpectatorBunny,
  SprinklerZone,
} from './types';

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function pickRandomPattern(exclude?: FieldPatternId): FieldPatternId {
  const pool = exclude
    ? FIELD_PATTERN_ORDER.filter((p) => p !== exclude)
    : FIELD_PATTERN_ORDER;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getNextPattern(current: FieldPatternId): FieldPatternId {
  const idx = FIELD_PATTERN_ORDER.indexOf(current);
  if (idx < 0) return FIELD_PATTERN_ORDER[0];
  return FIELD_PATTERN_ORDER[(idx + 1) % FIELD_PATTERN_ORDER.length];
}

export function createSiloZone(cfg: HareVesterConfig): SiloZone {
  const width = 188;
  const height = 112;
  const x = cfg.fieldWidth * 0.5 - width * 0.5;
  const y = 24;
  return {
    x,
    y,
    width,
    height,
    chuteX: cfg.fieldWidth * 0.5,
    chuteY: y + 20,
  };
}

export function isInsideSiloPad(silo: SiloZone, x: number, y: number, pad = 0): boolean {
  return (
    x >= silo.x - pad &&
    x <= silo.x + silo.width + pad &&
    y >= silo.y - pad &&
    y <= silo.y + silo.height + pad
  );
}

function subdividePolygon(
  verts: Array<{ x: number; y: number }>,
  stepsPerEdge = 6,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    for (let s = 0; s < stepsPerEdge; s++) {
      const t = s / stepsPerEdge;
      out.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
    }
  }
  return out;
}

/**
 * Builds a smooth clockwise polygon for each of the 8 shaped harvest courses.
 * Every course keeps a welcoming flat-ish northern bay around the Barn Silo (x: 500..740, y ~ 12..24).
 */
export function buildFieldShape(
  pattern: FieldPatternId,
  width: number,
  height: number,
): {
  perimeter: Array<{ x: number; y: number }>;
  pond?: PondFeature;
  spawnX: number;
  spawnY: number;
} {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rx = width * 0.485;
  const ry = height * 0.482;

  const ensureSiloCrown = (pts: Array<{ x: number; y: number }>) => {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.y < cy && Math.abs(p.x - cx) < 145) {
        const blend = Math.max(0, 1 - Math.abs(p.x - cx) / 145);
        const smooth = blend * blend * (3 - 2 * blend);
        p.y = Math.min(p.y, 14 + (1 - smooth) * 32);
      }
    }
    return pts;
  };

  if (pattern === 'meadow_oval') {
    const pts: Array<{ x: number; y: number }> = [];
    const n = 56;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const p = 0.92;
      pts.push({
        x: cx + Math.sign(c) * Math.pow(Math.abs(c), p) * rx,
        y: cy + Math.sign(s) * Math.pow(Math.abs(s), p) * ry,
      });
    }
    return { perimeter: ensureSiloCrown(pts), spawnX: cx, spawnY: height * 0.54 };
  }

  if (pattern === 'clover_patch') {
    const pts: Array<{ x: number; y: number }> = [];
    const n = 64;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      // 4 lush diagonal clover lobes with gentle side/bottom saddles
      const lobe = 0.87 + 0.145 * Math.cos(4 * (th - Math.PI * 0.25));
      pts.push({
        x: cx + Math.cos(th) * rx * lobe,
        y: cy + Math.sin(th) * ry * lobe,
      });
    }
    return { perimeter: ensureSiloCrown(pts), spawnX: cx, spawnY: height * 0.53 };
  }

  if (pattern === 'horseshoe_cove') {
    // Classic sweeping U-bend field carved around a bright southern Duck Pond cove!
    const keyVerts = [
      { x: 165, y: 20 },
      { x: width - 165, y: 20 },
      { x: width - 34, y: 120 },
      { x: width - 18, y: 390 },
      { x: width - 48, y: height - 95 },
      { x: width - 185, y: height - 18 },
      { x: width - 355, y: height - 22 },
      { x: cx + 195, y: height - 98 },
      { x: cx + 140, y: height - 225 },
      { x: cx, y: height - 258 },
      { x: cx - 140, y: height - 225 },
      { x: cx - 195, y: height - 98 },
      { x: 355, y: height - 22 },
      { x: 185, y: height - 18 },
      { x: 48, y: height - 95 },
      { x: 18, y: 390 },
      { x: 34, y: 120 },
    ];
    return {
      perimeter: subdividePolygon(keyVerts, 4),
      pond: {
        x: cx,
        y: height - 78,
        rx: 158,
        ry: 96,
        isInterior: false,
      },
      spawnX: cx,
      spawnY: 300,
    };
  }

  if (pattern === 'diamond_ridge') {
    const keyVerts = [
      { x: cx - 205, y: 14 },
      { x: cx + 205, y: 14 },
      { x: width - 22, y: cy - 82 },
      { x: width - 22, y: cy + 82 },
      { x: cx + 215, y: height - 14 },
      { x: cx - 215, y: height - 14 },
      { x: 22, y: cy + 82 },
      { x: 22, y: cy - 82 },
    ];
    return {
      perimeter: subdividePolygon(keyVerts, 7),
      spawnX: cx,
      spawnY: height * 0.54,
    };
  }

  if (pattern === 'bunny_ears') {
    // Wide twin harvest wings ("Butterfly / Bunny Ears") with a dramatic bottom pinch
    const pts: Array<{ x: number; y: number }> = [];
    const n = 64;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const cos = Math.cos(th);
      const sin = Math.sin(th);
      // Pinched waist at bottom-center, flared upper-left & upper-right ears
      const waistPinch = sin > 0 ? 1 - 0.32 * Math.pow(sin, 3) * (1 - Math.abs(cos)) : 1;
      const wingFlare = 0.88 + 0.13 * Math.cos(2 * th) + 0.06 * Math.sin(3 * th);
      pts.push({
        x: cx + cos * rx * Math.min(1.02, wingFlare),
        y: cy + sin * ry * waistPinch * (0.94 + 0.06 * Math.abs(cos)),
      });
    }
    return { perimeter: ensureSiloCrown(pts), spawnX: cx, spawnY: height * 0.48 };
  }

  if (pattern === 'sunburst_star') {
    // Playful scalloped 8-point harvest star
    const pts: Array<{ x: number; y: number }> = [];
    const n = 72;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const starR = 0.86 + 0.145 * Math.cos(8 * (th + Math.PI * 0.5));
      pts.push({
        x: cx + Math.cos(th) * rx * starR,
        y: cy + Math.sin(th) * ry * starR,
      });
    }
    return { perimeter: ensureSiloCrown(pts), spawnX: cx, spawnY: height * 0.54 };
  }

  if (pattern === 'creek_island') {
    // Wide stadium circuit with a scenic Central Lily Pond Island to loop around!
    const keyVerts = [
      { x: 205, y: 16 },
      { x: width - 205, y: 16 },
      { x: width - 58, y: 105 },
      { x: width - 16, y: cy },
      { x: width - 58, y: height - 105 },
      { x: width - 205, y: height - 16 },
      { x: 205, y: height - 16 },
      { x: 58, y: height - 105 },
      { x: 16, y: cy },
      { x: 58, y: 105 },
    ];
    return {
      perimeter: subdividePolygon(keyVerts, 6),
      pond: {
        x: cx,
        y: cy + 56,
        rx: 152,
        ry: 92,
        isInterior: true,
      },
      spawnX: cx,
      spawnY: 238,
    };
  }

  // county_fair_crown: Grand chamfered octagon arena with scalloped corner bays
  const keyVerts = [
    { x: 240, y: 14 },
    { x: width - 240, y: 14 },
    { x: width - 85, y: 92 },
    { x: width - 16, y: 230 },
    { x: width - 16, y: height - 230 },
    { x: width - 85, y: height - 92 },
    { x: width - 240, y: height - 14 },
    { x: 240, y: height - 14 },
    { x: 85, y: height - 92 },
    { x: 16, y: height - 230 },
    { x: 16, y: 230 },
    { x: 85, y: 92 },
  ];
  return {
    perimeter: subdividePolygon(keyVerts, 5),
    spawnX: cx,
    spawnY: height * 0.54,
  };
}

export function isPointInPolygon(
  x: number,
  y: number,
  poly: Array<{ x: number; y: number }>,
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function nearestPointOnPolygon(
  x: number,
  y: number,
  poly: Array<{ x: number; y: number }>,
): { x: number; y: number; dist: number; nx: number; ny: number } {
  let bestDistSq = Infinity;
  let bestX = x;
  let bestY = y;
  let bestNx = 0;
  let bestNy = 0;

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / lenSq)) : 0;
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const dx = x - px;
    const dy = y - py;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = px;
      bestY = py;
      const len = Math.sqrt(lenSq) || 1;
      // Clockwise polygon => inward normal is (-aby / len, abx / len)
      bestNx = -aby / len;
      bestNy = abx / len;
    }
  }
  return { x: bestX, y: bestY, dist: Math.sqrt(bestDistSq), nx: bestNx, ny: bestNy };
}

export function isInsidePlayableField(
  perimeter: Array<{ x: number; y: number }>,
  pond: PondFeature | undefined,
  x: number,
  y: number,
  margin = 24,
): boolean {
  if (!isPointInPolygon(x, y, perimeter)) return false;
  const near = nearestPointOnPolygon(x, y, perimeter);
  if (near.dist < margin) return false;
  if (pond && pond.isInterior) {
    const ex = (x - pond.x) / (pond.rx + margin);
    const ey = (y - pond.y) / (pond.ry + margin);
    if (ex * ex + ey * ey <= 1) return false;
  }
  return true;
}

/**
 * Smoothly slides the tractor along any curved/angled field perimeter or interior pond shore.
 */
export function clampInsideFieldShape(
  x: number,
  y: number,
  perimeter: Array<{ x: number; y: number }>,
  pond: PondFeature | undefined,
  margin = 34,
): { x: number; y: number } {
  let rx = x;
  let ry = y;
  const inside = isPointInPolygon(rx, ry, perimeter);
  const near = nearestPointOnPolygon(rx, ry, perimeter);

  if (!inside) {
    // Push smoothly back inside the nearest perimeter edge
    const dx = near.x - rx;
    const dy = near.y - ry;
    const d = Math.hypot(dx, dy);
    if (d > 0.001) {
      rx = near.x + (dx / d) * margin;
      ry = near.y + (dy / d) * margin;
    } else {
      rx = near.x + near.nx * margin;
      ry = near.y + near.ny * margin;
    }
  } else if (near.dist < margin) {
    const dx = rx - near.x;
    const dy = ry - near.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.001) {
      rx = near.x + (dx / d) * margin;
      ry = near.y + (dy / d) * margin;
    } else {
      rx = near.x + near.nx * margin;
      ry = near.y + near.ny * margin;
    }
  }

  if (pond && pond.isInterior) {
    const prx = pond.rx + 28;
    const pry = pond.ry + 28;
    const ex = (rx - pond.x) / prx;
    const ey = (ry - pond.y) / pry;
    const ed = Math.hypot(ex, ey);
    if (ed < 1) {
      const ang = ed > 0.001 ? Math.atan2(ey, ex) : -Math.PI * 0.5;
      rx = pond.x + Math.cos(ang) * prx;
      ry = pond.y + Math.sin(ang) * pry;
    }
  }

  return { x: rx, y: ry };
}

export function generateFieldGrid(
  cfg: HareVesterConfig,
  pattern: FieldPatternId,
  seedOffset = Math.random() * 1000,
): FieldGrid {
  const course = HARE_VESTER_COURSES[pattern] ?? HARE_VESTER_COURSES.meadow_oval;
  const { gridCols: cols, gridRows: rows, fieldWidth: width, fieldHeight: height } = cfg;
  const cellW = width / cols;
  const cellH = height / rows;
  const totalCells = cols * rows;
  const cells = new Uint8Array(totalCells);
  const windPhase = new Float32Array(totalCells);
  const tint = new Uint8Array(totalCells);
  const rattle = new Float32Array(totalCells);

  const silo = createSiloZone(cfg);
  const { perimeter, pond, spawnX, spawnY } = buildFieldShape(pattern, width, height);

  let totalInitialStalks = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const wx = (c + 0.5) * cellW;
      const wy = (r + 0.5) * cellH;

      windPhase[idx] = wx * 0.015 + wy * 0.01 + hash01(idx + seedOffset) * 1.4;
      tint[idx] = Math.floor(hash01(idx * 3.1 + seedOffset) * 3);

      // Only plant corn cleanly inside the shaped perimeter & outside any interior pond
      if (!isInsidePlayableField(perimeter, pond, wx, wy, 22)) {
        cells[idx] = CornCellState.Empty;
        continue;
      }

      if (isInsideSiloPad(silo, wx, wy, 24)) {
        cells[idx] = CornCellState.Empty;
        continue;
      }

      if (Math.hypot(wx - spawnX, wy - spawnY) < 60) {
        cells[idx] = CornCellState.Empty;
        continue;
      }

      // Tailored geometric corn planting matched to each course's field shape
      let planted = false;
      const nx = (wx - width * 0.5) / (width * 0.5);
      const ny = (wy - height * 0.5) / (height * 0.5);

      if (pattern === 'meadow_oval') {
        // Concentric crop circles
        const d = Math.hypot(nx * 1.15, ny);
        planted = Math.sin(d * 18.5) > -0.38;
      } else if (pattern === 'clover_patch') {
        // Crisp checkerboard patches with accent center stalks
        const bx = Math.floor(c / 4);
        const by = Math.floor(r / 3);
        const isPatch = (bx + by) % 2 === 0;
        planted = isPatch ? true : c % 4 === 1 && r % 3 === 1;
      } else if (pattern === 'horseshoe_cove') {
        // Sweeping U-bend concentric arcs wrapping around the duck pond
        const px = wx - width * 0.5;
        const py = wy - (height - 78);
        const d = Math.hypot(px * 0.78, py);
        planted = Math.sin(d * 0.052) > -0.45;
      } else if (pattern === 'diamond_ridge') {
        // Bold diagonal rows with cross-cut drift lanes
        const diag = Math.floor(wx * 0.017 + wy * 0.022);
        const crossCut = Math.abs(Math.sin((wx - wy) * 0.014)) > 0.14;
        planted = (diag % 2 === 0 || diag % 3 === 1) && crossCut;
      } else if (pattern === 'bunny_ears') {
        // Mirrored butterfly-wing chevrons & dual target rings in each wing
        const wingCx = wx < width * 0.5 ? width * 0.27 : width * 0.73;
        const wd = Math.hypot((wx - wingCx) * 0.9, wy - height * 0.48);
        planted = Math.sin(wd * 0.058) > -0.42;
      } else if (pattern === 'sunburst_star') {
        // 8-spoke sunburst rays + central harvest ring
        const dx = wx - width * 0.5;
        const dy = wy - height * 0.5;
        const ang = Math.atan2(dy, dx);
        const dist = Math.hypot(dx * 0.85, dy);
        const ray = Math.cos(ang * 8);
        const ring = Math.sin(dist * 0.042);
        planted = ray > -0.3 || ring > 0.18;
      } else if (pattern === 'creek_island') {
        // High-speed circuit rings wrapping around the central lily pond
        const px = wx - (pond?.x ?? width * 0.5);
        const py = wy - (pond?.y ?? height * 0.5);
        const d = Math.hypot(px * 0.74, py);
        planted = Math.sin(d * 0.056) > -0.46;
      } else {
        // Grand County Fair double-chevron championship rows
        const chev = Math.sin((Math.abs(wx - width * 0.5) * 0.024 + wy * 0.024) * Math.PI);
        const stripe = Math.cos(wy * 0.03);
        planted = chev > -0.42 || stripe > 0.35;
      }

      if (planted) {
        cells[idx] = CornCellState.Stalk;
        totalInitialStalks += 1;
      } else {
        cells[idx] = CornCellState.Empty;
      }
    }
  }

  // Field rocks tucked cleanly inside the shaped field
  const rocks: RockHazard[] = [];
  let attempts = 0;
  while (rocks.length < course.rockCount && attempts < 280) {
    attempts += 1;
    const rx = 85 + hash01(attempts * 7.3 + seedOffset) * (width - 170);
    const ry = 145 + hash01(attempts * 13.1 + seedOffset + 41) * (height - 205);
    if (!isInsidePlayableField(perimeter, pond, rx, ry, 58)) continue;
    if (isInsideSiloPad(silo, rx, ry, 80)) continue;
    if (Math.hypot(rx - spawnX, ry - spawnY) < 120) continue;
    if (rocks.some((rk) => Math.hypot(rk.x - rx, rk.y - ry) < 140)) continue;
    rocks.push({
      id: rocks.length + 1,
      x: rx,
      y: ry,
      radius: 17 + hash01(attempts * 19.7) * 4.5,
      variant: Math.floor(hash01(attempts * 5.9) * 3),
      hitFlash: 0,
    });
  }

  // Mud pits inside the shaped field
  const mudPits: MudPit[] = [];
  for (let i = 0; i < course.mudCount; i++) {
    for (let tries = 0; tries < 60; tries++) {
      const mx = 110 + hash01(i * 31 + tries * 3.7 + seedOffset) * (width - 220);
      const my = 155 + hash01(i * 47 + tries * 9.1 + seedOffset) * (height - 220);
      if (!isInsidePlayableField(perimeter, pond, mx, my, 68)) continue;
      if (isInsideSiloPad(silo, mx, my, 92)) continue;
      if (Math.hypot(mx - spawnX, my - spawnY) < 110) continue;
      if (rocks.some((rk) => Math.hypot(rk.x - mx, rk.y - my) < 72)) continue;
      if (mudPits.some((m) => Math.hypot(m.x - mx, m.y - my) < 210)) continue;
      mudPits.push({
        x: mx,
        y: my,
        rx: 42 + hash01(i * 11 + seedOffset) * 16,
        ry: 28 + hash01(i * 17 + seedOffset) * 10,
        angle: (hash01(i * 23 + seedOffset) - 0.5) * 0.8,
      });
      break;
    }
  }

  // Refreshing garden sprinkler zones inside the shaped field
  const sprinklers: SprinklerZone[] = [];
  for (let i = 0; i < course.sprinklerCount; i++) {
    const sideLeft = i % 2 === 0 ? hash01(seedOffset + 99) > 0.5 : !(hash01(seedOffset + 99) > 0.5);
    for (let tries = 0; tries < 45; tries++) {
      const spX = sideLeft
        ? width * (0.19 + hash01(i * 17 + tries * 5.1 + seedOffset) * 0.16)
        : width * (0.65 + hash01(i * 19 + tries * 6.3 + seedOffset) * 0.16);
      const spY = height * (0.32 + hash01(i * 29 + tries * 4.7 + seedOffset) * 0.36);
      if (!isInsidePlayableField(perimeter, pond, spX, spY, 64)) continue;
      if (isInsideSiloPad(silo, spX, spY, 75)) continue;
      if (rocks.some((rk) => Math.hypot(rk.x - spX, rk.y - spY) < 70)) continue;
      if (sprinklers.some((sp) => Math.hypot(sp.x - spX, sp.y - spY) < 240)) continue;
      sprinklers.push({
        x: spX,
        y: spY,
        radius: 56,
        angle: i * 1.4,
      });
      break;
    }
  }

  // Cheering farm bunny spectators placed neatly just OUTSIDE the shaped fence!
  const spectators: SpectatorBunny[] = [];
  const furColors = ['#fff5e4', '#e3b587', '#d8cfdc', '#f5d2be', '#ffffff'];
  const shirtColors = ['#e8625b', '#41a86d', '#3e8fd6', '#f0a630', '#b868c7'];
  const specStep = Math.max(2, Math.floor(perimeter.length / 22));
  let sIdx = 0;
  for (let i = 0; i < perimeter.length; i += specStep) {
    const a = perimeter[i];
    const b = perimeter[(i + 1) % perimeter.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // Outward normal for clockwise polygon is (dy / len, -dx / len)
    const outX = dy / len;
    const outY = -dx / len;
    const sx = a.x + outX * 32;
    const sy = a.y + outY * 32;
    // Keep Barn Silo doorway clear
    if (sy < 120 && Math.abs(sx - width * 0.5) < 145) continue;
    // Don't place bunnies standing in the southern duck pond
    if (pond && !pond.isInterior) {
      const ex = (sx - pond.x) / (pond.rx + 18);
      const ey = (sy - pond.y) / (pond.ry + 18);
      if (ex * ex + ey * ey <= 1) continue;
    }
    spectators.push({
      x: sx,
      y: sy,
      fur: furColors[sIdx % furColors.length],
      earTint: sIdx % 2 === 0 ? '#f6b3bf' : '#ebb6a2',
      shirt: shirtColors[(sIdx * 2 + 1) % shirtColors.length],
      phase: sIdx * 1.15,
    });
    sIdx += 1;
  }

  // Decorative hay bales outside the shaped corners
  const hayBales = [
    { x: -34, y: 42, angle: 0.22 },
    { x: width + 34, y: 48, angle: -0.35 },
    { x: -36, y: height - 56, angle: -0.18 },
    { x: width + 38, y: height - 48, angle: 0.3 },
    { x: width * 0.5 - 155, y: 26, angle: 0.08 },
    { x: width * 0.5 + 155, y: 26, angle: -0.1 },
  ].filter((hb) => !isPointInPolygon(hb.x, hb.y, perimeter));

  // Wildflowers dotting the lush grassy outer meadow (strictly outside the shaped field!)
  const wildflowers: Array<{ x: number; y: number; color: string; size: number }> = [];
  const flColors = ['#fff5b8', '#ffffff', '#ffd1dc', '#9ee6ff', '#ffc966'];
  for (let i = 0; i < 110 && wildflowers.length < 72; i++) {
    const fx = -90 + hash01(i * 19.3 + seedOffset) * (width + 180);
    const fy = -90 + hash01(i * 29.7 + seedOffset + 13) * (height + 180);
    if (isPointInPolygon(fx, fy, perimeter)) continue;
    if (pond && !pond.isInterior) {
      const ex = (fx - pond.x) / (pond.rx + 16);
      const ey = (fy - pond.y) / (pond.ry + 16);
      if (ex * ex + ey * ey <= 1) continue;
    }
    wildflowers.push({
      x: fx,
      y: fy,
      color: flColors[wildflowers.length % flColors.length],
      size: 3.5 + hash01(i * 5) * 3,
    });
  }

  return {
    cols,
    rows,
    cellW,
    cellH,
    width,
    height,
    pattern,
    courseLevel: course.level,
    rivalBenchmarkLb: course.rivalBenchmarkLb,
    soilColors: course.soilColors,
    perimeter,
    pond,
    spawnX,
    spawnY,
    cells,
    windPhase,
    tint,
    rattle,
    totalInitialStalks,
    remainingStalks: totalInitialStalks,
    silo,
    rocks,
    mudPits,
    sprinklers,
    spectators,
    hayBales,
    wildflowers,
  };
}

export function spawnGoldenCluster(
  grid: FieldGrid,
  tractorX: number,
  tractorY: number,
): { x: number; y: number; radius: number; cellIndices: number[] } | null {
  const radius = 64;
  let bestX = grid.spawnX;
  let bestY = grid.spawnY;
  let bestIndices: number[] = [];

  for (let tries = 0; tries < 36; tries++) {
    const cx = 95 + Math.random() * (grid.width - 190);
    const cy = 155 + Math.random() * (grid.height - 210);
    if (!isInsidePlayableField(grid.perimeter, grid.pond, cx, cy, 42)) continue;
    if (isInsideSiloPad(grid.silo, cx, cy, 70)) continue;
    if (Math.hypot(cx - tractorX, cy - tractorY) < 120) continue;

    const minC = Math.max(0, Math.floor((cx - radius) / grid.cellW));
    const maxC = Math.min(grid.cols - 1, Math.floor((cx + radius) / grid.cellW));
    const minR = Math.max(0, Math.floor((cy - radius) / grid.cellH));
    const maxR = Math.min(grid.rows - 1, Math.floor((cy + radius) / grid.cellH));
    const indices: number[] = [];

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const wx = (c + 0.5) * grid.cellW;
        const wy = (r + 0.5) * grid.cellH;
        if (Math.hypot(wx - cx, wy - cy) <= radius) {
          const idx = r * grid.cols + c;
          if (grid.cells[idx] === CornCellState.Stalk) {
            indices.push(idx);
          }
        }
      }
    }

    if (indices.length >= 6) {
      bestX = cx;
      bestY = cy;
      bestIndices = indices;
      break;
    }
    if (indices.length > bestIndices.length) {
      bestX = cx;
      bestY = cy;
      bestIndices = indices;
    }
  }

  if (bestIndices.length === 0) return null;
  for (let i = 0; i < bestIndices.length; i++) {
    grid.cells[bestIndices[i]] = CornCellState.Golden;
  }
  return { x: bestX, y: bestY, radius, cellIndices: bestIndices };
}
