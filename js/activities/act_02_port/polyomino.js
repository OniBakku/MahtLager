/* Фигуры-блоки (полимино) и генератор разбиения контейнера на фигуры.
   Чистая логика без отрисовки. Клетка фигуры — [x, y]; 1 клетка = 1 тонна.

   Разбиение строится от пустого контейнера («нарезка» свободных клеток на фигуры),
   поэтому набор деталей на площадке ВСЕГДА позволяет заполнить контейнер без дыр. */

import { shuffle, pick, randInt } from '../../core/utils.js';

export const SHAPES = {
  I1: [[0, 0]],
  I2: [[0, 0], [1, 0]],
  I3: [[0, 0], [1, 0], [2, 0]],
  I4: [[0, 0], [1, 0], [2, 0], [3, 0]],
  O4: [[0, 0], [1, 0], [0, 1], [1, 1]],
  L3: [[0, 0], [0, 1], [1, 1]],
  L4: [[0, 0], [0, 1], [0, 2], [1, 2]],
  T4: [[0, 0], [1, 0], [2, 0], [1, 1]],
  S4: [[1, 0], [2, 0], [0, 1], [1, 1]],
  P5: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  L5: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
  T5: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]],
  I5: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
};

/* Наборы фигур по этапам (I1 всегда остаётся запасным вариантом генератора). */
export const SHAPE_SETS = {
  line:   ['I2', 'I3', 'I1'],
  simple: ['I2', 'I3', 'O4', 'I1'],
  corner: ['I2', 'I3', 'L3', 'L4', 'O4'],
  lt:     ['I3', 'L3', 'L4', 'T4', 'O4', 'I2'],
  tetra:  ['L4', 'T4', 'S4', 'O4', 'I4', 'L3', 'I3'],
  penta:  ['P5', 'L5', 'T5', 'L4', 'T4', 'O4', 'L3', 'I3'],
  all:    ['P5', 'L5', 'T5', 'I5', 'L4', 'T4', 'S4', 'O4', 'I4', 'L3', 'I3', 'I2'],
};

/** Сдвинуть клетки так, чтобы минимальные x и y были 0, и отсортировать в порядке чтения. */
export function normalize(cells) {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

/** Поворот на 90° по часовой стрелке (экранные координаты, y вниз) вокруг клетки [0,0]. */
export const rotateCW = cells => cells.map(([x, y]) => [-y, x]);

const key = cells => cells.map(c => c.join(',')).join(';');

/** Все различные повороты и отражения фигуры (для генератора). */
export function variants(cells) {
  const out = new Map();
  let cur = cells;
  for (let m = 0; m < 2; m++) {
    for (let r = 0; r < 4; r++) {
      const n = normalize(cur);
      out.set(key(n), n);
      cur = rotateCW(cur);
    }
    cur = cells.map(([x, y]) => [-x, y]);
  }
  return [...out.values()];
}

const VARIANTS = Object.fromEntries(Object.entries(SHAPES).map(([k, v]) => [k, variants(v)]));

/**
 * Разбить свободные клетки на фигуры.
 * @param free      — массив [c, r] свободных клеток
 * @param shapeKeys — допустимые фигуры
 * @param regionOf  — (c, r) → номер секции; фигура не пересекает границу секций
 * @returns массив фигур: { cells: [[c, r] абсолютные], shape }
 */
export function tileRegion(free, shapeKeys, regionOf = () => 0) {
  const freeSet = new Set(free.map(c => c.join(',')));
  const order = free.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const keys = shapeKeys.filter(k => k !== 'I1');
  let best = null, bestScore = Infinity;
  for (let attempt = 0; attempt < 80; attempt++) {
    const used = new Set();
    const pieces = [];
    for (const [c, r] of order) {
      if (used.has(c + ',' + r)) continue;
      const reg = regionOf(c, r);
      let placed = null;
      for (const k of shuffle(keys.slice())) {
        for (const v of shuffle(VARIANTS[k].slice())) {
          const [ax, ay] = v[0];
          const abs = v.map(([x, y]) => [x - ax + c, y - ay + r]);
          if (abs.every(([x, y]) => freeSet.has(x + ',' + y) && !used.has(x + ',' + y) && regionOf(x, y) === reg)) { placed = { cells: abs, shape: k }; break; }
        }
        if (placed) break;
      }
      if (!placed) placed = { cells: [[c, r]], shape: 'I1' };
      placed.cells.forEach(([x, y]) => used.add(x + ',' + y));
      pieces.push(placed);
    }
    // меньше одиночных клеток — лучше; немного разнообразия размеров тоже ценим
    const singles = pieces.filter(p => p.cells.length === 1).length;
    const score = singles * 10 + (shapeKeys.includes('I1') ? 0 : singles * 20) + pieces.length * 0.1;
    if (score < bestScore) { bestScore = score; best = pieces; }
    if (singles === 0 || (shapeKeys.includes('I1') && singles <= 1 && attempt > 10)) break;
  }
  return best;
}

/** Случайная «лишняя» деталь из набора (без одиночных клеток, если можно). */
export function randomExtra(shapeKeys) {
  const keys = shapeKeys.filter(k => k !== 'I1');
  const k = pick(keys.length ? keys : shapeKeys);
  return { cells: normalize(SHAPES[k]), shape: k };
}

/** Повернуть фигуру случайное число раз (0–3) и нормализовать. */
export function randomRotation(cells) {
  let c = cells;
  for (let i = randInt(0, 3); i > 0; i--) c = rotateCW(c);
  return normalize(c);
}
