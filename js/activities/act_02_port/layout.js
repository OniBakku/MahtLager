/* Раскладка порта в логических координатах 1600×900 (вид сверху с наклоном камеры).

   Центр пирса (containerArea) делится между контейнерами текущей партии: 1 просторный,
   2 рядом или 4 сеткой 2×2. Размер клетки один на всю партию и подбирается так, чтобы
   контейнеры с бортами и табло веса над каждым поместились целиком (waveLayout).
   Справа — легенда разрядов и площадка сортировки (или полоса грузовиков экспресса). */

export const LAYOUT = {
  hudHeight: 70,
  water: { x: 0, w: 300 },
  quayX: 300,
  /* Корабль у левого края; слоты погрузки — 2 колонки, рядов столько, сколько контейнеров в этапе */
  ship: { x: 26, y: 96, w: 252, h: 790 },
  shipSlots: { cols: 2, x: 52, y: 326, w: 200, h: 440, gap: 10 },
  /* Центр пирса: зона контейнеров партии (вместе с бортами и табло веса) */
  containerArea: { x: 340, y: 78, w: 766, h: 762 },
  /* Табло веса над контейнером: высота (1 контейнер / несколько) и зазор до верхней кромки */
  board: { h1: 100, h2: 88, h4: 76, gap: 10, maxW: 520 },
  /* Легенда разрядов над площадкой */
  legend: { x: 1112, y: 80, w: 464, h: 52 },
  /* Справа: площадка сортировки (своя сетка; клетка подбирается под груз) */
  yard: { x: 1112, y: 150, w: 464, h: 610, cell: 58, minCell: 32 },
  rails: { left: 318, right: 1588 },
  magnet: { minX: 336, maxX: 1580, minY: 112, maxY: 872, speed: 600, accel: 3400 },
  tilt: 0.94,            // сжатие клетки по вертикали (наклон камеры ~18°)
  beamLift: 128,
  magnetLift: 66,
  carryLift: 40,
};

export const TIMINGS = {
  arrive: 0.9,           // подача партии пустых/гружёных контейнеров на пирс
  ship: 1.7,             // перенос партии на корабль
  resultHold: 0.9,
};

/* Цвета бортов контейнеров (каждый контейнер партии — свой) */
export const CONTAINER_COLORS = ['#D96B43', '#3F7CAC', '#589A58', '#E0A030', '#8C5A9C', '#CF6140'];

/** Пропорции бортов в долях клетки. */
export const WALL = { side: 0.5, height: 0.46, front: 0.5 };

/**
 * Геометрия контейнеров партии. sizes — [[cols, rows], …] (1, 2 или 4 контейнера).
 * @returns [{ cols, rows, cell, cellH, x, y, w, h, board: { x, y, w, h } }]
 */
export function waveLayout(sizes) {
  const A = LAYOUT.containerArea, n = sizes.length;
  const perRow = n <= 2 ? n : 2;
  const rowsOfBlocks = [];
  for (let i = 0; i < n; i += perRow) rowsOfBlocks.push(sizes.slice(i, i + perRow).map((s, k) => ({ s, i: i + k })));
  const bh = n === 1 ? LAYOUT.board.h1 : n === 2 ? LAYOUT.board.h2 : LAYOUT.board.h4;
  const gx = 44, gy = 22, top = bh + LAYOUT.board.gap;
  const tilt = LAYOUT.tilt;
  const vCells = sz => sz[1] * tilt + WALL.height + WALL.front;

  let cell = 84;
  for (const row of rowsOfBlocks) {
    const sumW = row.reduce((s, b) => s + b.s[0] + WALL.side * 2, 0);
    cell = Math.min(cell, (A.w - gx * (row.length - 1)) / sumW);
  }
  const sumV = rowsOfBlocks.reduce((s, row) => s + Math.max(...row.map(b => vCells(b.s))), 0);
  cell = Math.floor(Math.min(cell, (A.h - gy * (rowsOfBlocks.length - 1) - top * rowsOfBlocks.length) / sumV));
  const cellH = cell * tilt;

  const rowH = row => top + Math.max(...row.map(b => vCells(b.s))) * cell;
  const totalH = rowsOfBlocks.reduce((s, row) => s + rowH(row), 0) + gy * (rowsOfBlocks.length - 1);
  let y0 = A.y + (A.h - totalH) / 2;
  const out = new Array(n);
  for (const row of rowsOfBlocks) {
    const widths = row.map(b => (b.s[0] + WALL.side * 2) * cell);
    const rowW = widths.reduce((s, w) => s + w, 0) + gx * (row.length - 1);
    let x0 = A.x + (A.w - rowW) / 2;
    row.forEach((b, k) => {
      const [cols, rows] = b.s;
      const gxPos = Math.round(x0 + WALL.side * cell);
      const gyPos = Math.round(y0 + top + WALL.height * cell);
      const outerW = widths[k];
      const bw = Math.min(LAYOUT.board.maxW, Math.max(outerW, 250));
      out[b.i] = {
        cols, rows, cell, cellH, x: gxPos, y: gyPos, w: cols * cell, h: rows * cellH,
        board: { x: Math.round(x0 + outerW / 2 - bw / 2), y: Math.round(y0), w: Math.round(bw), h: bh },
      };
      x0 += outerW + gx;
    });
    y0 += rowH(row) + gy;
  }
  return out;
}

/** Видимая высота стенок контейнера. */
export const wallHeight = cell => Math.round(cell * WALL.height);

/** Геометрия площадки сортировки при заданном размере клетки. */
export function yardGeometry(cell = LAYOUT.yard.cell) {
  const y = LAYOUT.yard, cellH = cell * LAYOUT.tilt;
  const cols = Math.floor(y.w / cell), rows = Math.floor(y.h / cellH);
  const w = cols * cell, h = rows * cellH;
  return { cols, rows, cell, cellH, x: Math.round(y.x + (y.w - w) / 2), y: Math.round(y.y + (y.h - h) / 2), w, h };
}

/** Прямоугольник слота корабля i из total: 2 колонки, рядов — сколько нужно (минимум 4). */
export function shipSlotRect(i, total = 8) {
  const s = LAYOUT.shipSlots;
  const rows = Math.max(4, Math.ceil(total / s.cols));
  const col = i % s.cols, row = Math.floor(i / s.cols);
  const w = (s.w - s.gap * (s.cols - 1)) / s.cols, h = (s.h - s.gap * (rows - 1)) / rows;
  return { x: s.x + col * (w + s.gap), y: s.y + row * (h + s.gap), w, h };
}

/* Экспресс-погрузка: два кузова грузовиков на месте площадки сортировки (5×4 клеток). */
export const EXPRESS = { cols: 5, rows: 4, cell: 54, x: 1140, ys: [226, 494], cabW: 118, timerY: 146 };

export function expressSlotGeometry(i) {
  const e = EXPRESS, cellH = e.cell * LAYOUT.tilt;
  return { cols: e.cols, rows: e.rows, cell: e.cell, cellH, x: e.x, y: e.ys[i], w: e.cols * e.cell, h: e.rows * cellH };
}
