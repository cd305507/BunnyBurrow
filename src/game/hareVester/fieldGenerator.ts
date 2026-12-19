import {
  CornCellState,
  FIELD_PATTERN_ORDER,
  FieldGrid,
  FieldPatternId,
  HareVesterConfig,
  MudPit,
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

export function generateFieldGrid(
  cfg: HareVesterConfig,
  pattern: FieldPatternId,
  seedOffset = Math.random() * 1000,
): FieldGrid {
  const { gridCols: cols, gridRows: rows, fieldWidth: width, fieldHeight: height } = cfg;
  const cellW = width / cols;
  const cellH = height / rows;
  const totalCells = cols * rows;
  const cells = new Uint8Array(totalCells);
  const windPhase = new Float32Array(totalCells);
  const tint = new Uint8Array(totalCells);
  const rattle = new Float32Array(totalCells);

  const silo = createSiloZone(cfg);
  const spawnX = width * 0.5;
  const spawnY = height * 0.52;

  const borderPadX = 34;
  const borderPadY = 30;
  let totalInitialStalks = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const wx = (c + 0.5) * cellW;
      const wy = (r + 0.5) * cellH;

      windPhase[idx] = wx * 0.015 + wy * 0.01 + hash01(idx + seedOffset) * 1.4;
      tint[idx] = Math.floor(hash01(idx * 3.1 + seedOffset) * 3);

      // Keep clean dirt apron around farm fences, silo drop-off pad, and tractor spawn lane
      if (
        wx < borderPadX ||
        wx > width - borderPadX ||
        wy < borderPadY ||
        wy > height - borderPadY
      ) {
        cells[idx] = CornCellState.Empty;
        continue;
      }

      if (isInsideSiloPad(silo, wx, wy, 26)) {
        cells[idx] = CornCellState.Empty;
        continue;
      }

      if (Math.hypot(wx - spawnX, wy - spawnY) < 62) {
        cells[idx] = CornCellState.Empty;
        continue;
      }

      // Compute one of 4 distinct, inviting geometric corn patterns
      let planted = false;
      const nx = (wx - width * 0.5) / (width * 0.5);
      const ny = (wy - height * 0.5) / (height * 0.5);

      if (pattern === 'crop_circles') {
        const d = Math.hypot(nx * 1.15, ny);
        const ringBand = Math.sin(d * 18.5);
        planted = ringBand > -0.35;
      } else if (pattern === 'checkerboard') {
        const bx = Math.floor(c / 4);
        const by = Math.floor(r / 3);
        const isPatch = (bx + by) % 2 === 0;
        const innerC = c % 4;
        const innerR = r % 3;
        planted = isPatch ? true : innerC === 1 && innerR === 1;
      } else if (pattern === 'spiral') {
        const dx = wx - spawnX;
        const dy = wy - spawnY;
        const dist = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        const spiralWave = Math.sin(dist * 0.056 - ang * 2.0);
        planted = spiralWave > -0.45 && dist < Math.min(width, height) * 0.62;
      } else {
        // Wide diagonal rows with playful cross-cut lanes
        const diag = Math.floor((wx * 0.017 + wy * 0.022));
        const crossCut = Math.abs(Math.sin((wx - wy) * 0.014)) > 0.14;
        planted = (diag % 2 === 0 || (diag % 3 === 1)) && crossCut;
      }

      if (planted) {
        cells[idx] = CornCellState.Stalk;
        totalInitialStalks += 1;
      } else {
        cells[idx] = CornCellState.Empty;
      }
    }
  }

  // Hidden field rocks tucked slightly inside corn (never blocking spawn or silo!)
  const rocks: RockHazard[] = [];
  const targetRocks = 7;
  let attempts = 0;
  while (rocks.length < targetRocks && attempts < 220) {
    attempts += 1;
    const rx = 95 + hash01(attempts * 7.3 + seedOffset) * (width - 190);
    const ry = 165 + hash01(attempts * 13.1 + seedOffset + 41) * (height - 235);
    if (isInsideSiloPad(silo, rx, ry, 80)) continue;
    if (Math.hypot(rx - spawnX, ry - spawnY) < 125) continue;
    if (rocks.some((rk) => Math.hypot(rk.x - rx, rk.y - ry) < 145)) continue;
    rocks.push({
      id: rocks.length + 1,
      x: rx,
      y: ry,
      radius: 17 + hash01(attempts * 19.7) * 5,
      variant: Math.floor(hash01(attempts * 5.9) * 3),
      hitFlash: 0,
    });
  }

  // Occasional mud pits for playful slowdown drift spots
  const mudPits: MudPit[] = [];
  for (let i = 0; i < 3; i++) {
    for (let tries = 0; tries < 40; tries++) {
      const mx = 120 + hash01(i * 31 + tries * 3.7 + seedOffset) * (width - 240);
      const my = 175 + hash01(i * 47 + tries * 9.1 + seedOffset) * (height - 245);
      if (isInsideSiloPad(silo, mx, my, 95)) continue;
      if (Math.hypot(mx - spawnX, my - spawnY) < 115) continue;
      if (rocks.some((rk) => Math.hypot(rk.x - mx, rk.y - my) < 75)) continue;
      if (mudPits.some((m) => Math.hypot(m.x - mx, m.y - my) < 220)) continue;
      mudPits.push({
        x: mx,
        y: my,
        rx: 42 + hash01(i * 11 + seedOffset) * 18,
        ry: 28 + hash01(i * 17 + seedOffset) * 12,
        angle: (hash01(i * 23 + seedOffset) - 0.5) * 0.8,
      });
      break;
    }
  }

  // Refreshing garden sprinkler zone that washes mud off and gives dew shine bonus!
  const sprinklers: SprinklerZone[] = [];
  const spX = width * (hash01(seedOffset + 99) > 0.5 ? 0.23 : 0.77);
  const spY = height * 0.44 + (hash01(seedOffset + 123) - 0.5) * 110;
  sprinklers.push({
    x: spX,
    y: spY,
    radius: 56,
    angle: 0,
  });

  // Cheering farm bunny spectators outside the fence
  const spectators: SpectatorBunny[] = [];
  const furColors = ['#fff5e4', '#e3b587', '#d8cfdc', '#f5d2be', '#ffffff'];
  const shirtColors = ['#e8625b', '#41a86d', '#3e8fd6', '#f0a630', '#b868c7'];
  const addSpec = (sx: number, sy: number, i: number) => {
    spectators.push({
      x: sx,
      y: sy,
      fur: furColors[i % furColors.length],
      earTint: i % 2 === 0 ? '#f6b3bf' : '#ebb6a2',
      shirt: shirtColors[(i * 2 + 1) % shirtColors.length],
      phase: i * 1.15,
    });
  };
  let sIdx = 0;
  for (let x = 110; x < width - 90; x += 155) {
    if (Math.abs(x - width * 0.5) > 155) addSpec(x, -26, sIdx++);
    addSpec(x + 30, height + 24, sIdx++);
  }
  for (let y = 130; y < height - 120; y += 175) {
    addSpec(-30, y, sIdx++);
    addSpec(width + 30, y + 20, sIdx++);
  }

  // Decorative hay bales around the farm corners
  const hayBales = [
    { x: -34, y: 42, angle: 0.22 },
    { x: width + 34, y: 48, angle: -0.35 },
    { x: -36, y: height - 56, angle: -0.18 },
    { x: width + 38, y: height - 48, angle: 0.3 },
    { x: width * 0.5 - 155, y: 26, angle: 0.08 },
    { x: width * 0.5 + 155, y: 26, angle: -0.1 },
  ];

  // Wildflowers dotting the lush grassy outer meadow
  const wildflowers: Array<{ x: number; y: number; color: string; size: number }> = [];
  const flColors = ['#fff5b8', '#ffffff', '#ffd1dc', '#9ee6ff', '#ffc966'];
  for (let i = 0; i < 64; i++) {
    const side = i % 4;
    const t = hash01(i * 19.3 + seedOffset);
    let fx = 0;
    let fy = 0;
    if (side === 0) {
      fx = -80 + t * (width + 160);
      fy = -18 - hash01(i * 7) * 90;
    } else if (side === 1) {
      fx = -80 + t * (width + 160);
      fy = height + 16 + hash01(i * 9) * 90;
    } else if (side === 2) {
      fx = -18 - hash01(i * 11) * 90;
      fy = -60 + t * (height + 120);
    } else {
      fx = width + 18 + hash01(i * 13) * 90;
      fy = -60 + t * (height + 120);
    }
    wildflowers.push({
      x: fx,
      y: fy,
      color: flColors[i % flColors.length],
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
  let bestX = grid.width * 0.5;
  let bestY = grid.height * 0.5;
  let bestIndices: number[] = [];

  for (let tries = 0; tries < 28; tries++) {
    const cx = 110 + Math.random() * (grid.width - 220);
    const cy = 180 + Math.random() * (grid.height - 250);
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
