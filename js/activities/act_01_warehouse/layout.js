/* Раскладка склада в логических координатах 1600×900.
   Слева направо: стена со стеллажом → симметричная сетка паллет → зона погрузки →
   правая стена с воротами → дорога с грузовиком. Сверху — задняя стена склада. */

/* Паллеты: симметричная сетка с одинаковыми промежутками 150 px по горизонтали и вертикали */
const PAL_W = 150, PAL_H = 100, PAL_GAP = 150;
const PAL_CX = 581, PAL_CY = 530;                      // центр сетки паллет

/**
 * Сетка паллет под число видов товара — без пустых поддонов:
 * до 4 видов — 2×2, до 6 — 3×2, больше — 3×3 (лишние места повторяют первые виды).
 * @returns {{ pallets: {x, y, slot}[], start: {x, y} }} — slot по порядку чтения; start — свободный проход
 */
export function palletLayout(types) {
  const cols = types <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(types / cols));
  const px = PAL_W + PAL_GAP, py = PAL_H + PAL_GAP;
  const pallets = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    pallets.push({ x: PAL_CX + (c - (cols - 1) / 2) * px, y: PAL_CY + (r - (rows - 1) / 2) * py, slot: r * cols + c });
  }
  // старт героя — посередине между первыми двумя столбцами, на высоте центра сетки
  const start = { x: (pallets[0].x + pallets[1].x) / 2, y: PAL_CY };
  return { pallets, start };
}
const palletGrid = () => palletLayout(9).pallets;

export const LAYOUT = {
  hudHeight: 70,
  backWall: { y: 70, h: 80 },             // задняя стена (видна её лицевая сторона)
  leftWall: { x: 0, w: 14 },
  road: { x: 1370, w: 230 },
  wallX: 1352, wallW: 18,                 // правая стена с воротами к грузовику
  floor: { x: 14, y: 150, w: 1338, h: 730 },
  gate: { top: 300, bottom: 720 },
  /* Прямоугольник зоны погрузки; сетка ячеек — WAREHOUSE_CONFIG.zone (4 столбца × 10 ячеек) */
  zoneRect: { x: 1080, y: 372, w: 236, h: 468 },
  zoneBorder: 12,       // ширина рамки (ячейки — внутри неё)
  zoneSplitGap: 12,     // зазор-разделитель между 5-й и 6-й ячейкой столбца
  truck: { x: 1490, parkY: 318, startY: -480, exitY: 1020 },
  driver: { stand: { x: 1278, y: 362 }, door: { x: 1400, y: 650 } },   // стоит у верхнего края зоны
  /* Компактная накладная в правом верхнем углу зала: над водителем, не перекрывает паллеты и зону */
  bubble: { x: 976, y: 80, w: 366, h: 140 },
  playerStart: { x: 731, y: 530 },
  // наибольшая сетка (3×3); фактическую раскладку под этап даёт palletLayout(types)
  pallets: palletGrid(),
  palletSize: { w: PAL_W, h: PAL_H },
  /* Один ряд стеллажей строго вдоль левой стены */
  racks: [{ x: 18, y: 160, w: 64, h: 710 }],
  interactRange: 60,
};

export const TIMINGS = {
  truckArrive: 2.2,
  truckLeave: 1.9,
  truckLeaveAngry: 1.2,
  driverWalk: 0.5,
  loadFlight: 0.55,
  loadStagger: 0.1,
  resultHold: 1.6,
  nextTruckDelay: 1.4,
};

export const TRUCK_COLORS = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#00897b', '#3949ab'];

/** Сетка зоны погрузки: позиции ячеек и размер ящика.
    Ячейки нумеруются ПО СТОЛБЦАМ: слот i → столбец floor(i / rows), строка i % rows (сверху вниз),
    поэтому «первый свободный слот» заполняет сначала 1-й столбец (1–10), затем 2-й (11–20) и т.д.
    splitEvery — после каждых N строк добавляется зазор-разделитель (5 + 5). */
export function buildZone(cfg = { cols: 4, rows: 10, splitEvery: 5 }) {
  const r = LAYOUT.zoneRect, b = LAYOUT.zoneBorder;
  const cols = cfg.cols, rows = cfg.rows, split = cfg.splitEvery || 0;
  const gaps = split > 0 ? Math.ceil(rows / split) - 1 : 0;
  const gap = gaps ? LAYOUT.zoneSplitGap : 0;
  const inner = { x: r.x + b, y: r.y + b, w: r.w - b * 2, h: r.h - b * 2 };
  const cellW = inner.w / cols, cellH = (inner.h - gap * gaps) / rows;
  const size = Math.min(54, Math.min(cellW, cellH) - 6);
  const rowY = row => inner.y + cellH * (row + 0.5) + (split ? Math.floor(row / split) : 0) * gap;
  const slots = [];
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      slots.push({ x: inner.x + cellW * (col + 0.5), y: rowY(row), col, row });
    }
  }
  /* Линии-разделители десятка: по одной на каждый зазор, в каждом столбце */
  const dividers = [];
  for (let k = 1; k <= gaps; k++) {
    const y = inner.y + cellH * split * k + gap * (k - 0.5);
    for (let col = 0; col < cols; col++) dividers.push({ x1: inner.x + cellW * col + 6, x2: inner.x + cellW * (col + 1) - 6, y });
  }
  return { ...r, cols, rows, splitEvery: split, cellW, cellH, inner, size, slots, dividers, capacity: slots.length };
}
