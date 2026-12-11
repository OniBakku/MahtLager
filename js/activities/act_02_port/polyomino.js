/* Геометрия фигур-грузов. Чистая логика без отрисовки. Клетка фигуры — [x, y].
   Грузы порта — прямоугольники w×h клеток (см. cargo_catalog.js); поворот клавишей R
   меняет местами ширину и высоту. */

/** Клетки прямоугольника w×h. */
export function rectCells(w, h) {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push([x, y]);
  return out;
}

/** Сдвинуть клетки так, чтобы минимальные x и y были 0, и отсортировать в порядке чтения. */
export function normalize(cells) {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

/** Поворот на 90° по часовой стрелке (экранные координаты, y вниз) вокруг клетки [0,0]. */
export const rotateCW = cells => cells.map(([x, y]) => [-y, x]);

/** Габариты фигуры: { minX, minY, w, h } в клетках. */
export function bounds(cells) {
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  return { minX, minY, w: Math.max(...xs) - minX + 1, h: Math.max(...ys) - minY + 1 };
}
