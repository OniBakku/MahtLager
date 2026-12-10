/* Раскладка порта в логических координатах 1600×900 (вид сверху с наклоном камеры). */

export const LAYOUT = {
  hudHeight: 70,
  water: { x: 0, w: 300 },
  quayX: 300,
  /* Корабль у левого края: 8 слотов (2 ряда по 4) */
  ship: { x: 26, y: 96, w: 252, h: 790 },
  shipSlots: { cols: 2, rows: 4, x: 52, y: 330, w: 200, h: 440, gap: 14 },
  /* Центр: открытый контейнер; сетка вписывается в эту область */
  containerArea: { x: 350, y: 112, w: 710, h: 740 },
  maxCell: 132,
  /* Справа: площадка сортировки (своя сетка, блоки меньше) */
  yard: { x: 1108, y: 128, w: 468, h: 720, cell: 56 },
  /* Рельсы портального крана (по ним ездят опоры) */
  rails: { left: 318, right: 1588 },
  /* Магнит: границы движения точки прицела */
  magnet: { minX: 340, maxX: 1580, minY: 120, maxY: 860, speed: 560, accel: 3200 },
  /* Высоты (в экранных пикселях, на сколько объект «приподнят» над полом) */
  tilt: 0.94,            // сжатие клетки по вертикали (наклон камеры ~18°)
  beamLift: 128,         // балка крана над точкой прицела
  magnetLift: 66,        // магнит над точкой прицела
  carryLift: 46,         // груз на магните над точкой прицела (видны подсвеченные клетки под ним)
};

export const TIMINGS = {
  arrive: 0.9,           // подача пустого контейнера на пирс
  ship: 1.6,             // перенос контейнера на корабль большим краном
  resultHold: 0.9,
};

/* Цвета грузовых модулей по массе (1–5 т) и по секциям */
/* Палитра «деревянных ящиков»: жёлтый, красный, синий, фиолетовый, зелёный, оранжевый */
export const MASS_COLORS = { 1: '#E8B938', 2: '#589A58', 3: '#3F7CAC', 4: '#E07A35', 5: '#8C5A9C' };
export const SECTION_COLORS = ['#3F7CAC', '#C94A38'];
export const LOCKED_COLOR = '#9AA4AC';
/* Открытый контейнер — тёплый терракотово-оранжевый (близкие оттенки для разнообразия на палубе) */
export const CONTAINER_COLORS = ['#D96B43', '#D96B43', '#CF6140', '#D96B43', '#DB7347', '#D96B43', '#CF6140', '#D96B43'];

/** Геометрия сетки контейнера: размер клетки и левый верхний угол пола. */
export function containerGeometry(cols, rows) {
  const a = LAYOUT.containerArea;
  const cell = Math.floor(Math.min(LAYOUT.maxCell, (a.w - 60) / cols, (a.h - 110) / (rows * LAYOUT.tilt)));
  const cellH = cell * LAYOUT.tilt;
  const w = cell * cols, h = cellH * rows;
  return { cols, rows, cell, cellH, x: Math.round(a.x + (a.w - w) / 2), y: Math.round(a.y + (a.h - h) / 2 + 18), w, h };
}

/** Геометрия площадки сортировки. */
export function yardGeometry() {
  const y = LAYOUT.yard, cell = y.cell, cellH = cell * LAYOUT.tilt;
  const cols = Math.floor(y.w / cell), rows = Math.floor(y.h / cellH);
  const w = cols * cell, h = rows * cellH;
  return { cols, rows, cell, cellH, x: Math.round(y.x + (y.w - w) / 2), y: Math.round(y.y + (y.h - h) / 2), w, h };
}

/** Прямоугольник слота корабля i (0..7): два ряда по 4 вдоль корпуса. */
export function shipSlotRect(i) {
  const s = LAYOUT.shipSlots;
  const col = i % s.cols, row = Math.floor(i / s.cols);
  const w = (s.w - s.gap * (s.cols - 1)) / s.cols, h = (s.h - s.gap * (s.rows - 1)) / s.rows;
  return { x: s.x + col * (w + s.gap), y: s.y + row * (h + s.gap), w, h };
}
