/* Модуль упаковки/размещения предметов на сетке.
   Фигуры: 1x1, 2x1, 3x1 (и любые w×h), с поворотом на 90°.
   Чистая логика без отрисовки — механика сама решает, как показывать сетку.

   Многоярусность (задел под 3D-уровни): new GridPacker(cols, rows, layers = 1).
   Фигура может иметь высоту в ярусах d (по умолчанию 1). Все методы принимают
   номер яруса `layer` последним аргументом (по умолчанию 0), поэтому 2D-активности
   пишут код так, будто ярусов нет:

   const g = new GridPacker(6, 4);
   g.place('a', SHAPES['3x1'], 0, 0);
   g.findFirstFit(SHAPES['2x1'])  → { col, row, layer, rotated, shape } | null
   g.fillRatio()                   → 0..1

   const g3 = new GridPacker(6, 4, 3);              // 3 яруса
   g3.place('b', { w: 2, h: 1, d: 2 }, 0, 0, null, 1);  // занимает ярусы 1–2
   g3.findFirstFit(SHAPES['1x1'], { supported: true }) — только на опоре (ярус 0 или ящик снизу) */

export const SHAPES = Object.freeze({
  '1x1': { w: 1, h: 1 },
  '2x1': { w: 2, h: 1 },
  '3x1': { w: 3, h: 1 },
  '2x2': { w: 2, h: 2 },
});

/** Поворот в плоскости яруса (высота d сохраняется). */
export const rotateShape = s => ({ ...s, w: s.h, h: s.w });

const depthOf = s => Math.max(1, s.d || 1);

export class GridPacker {
  constructor(cols, rows, layers = 1) {
    this.cols = cols;
    this.rows = rows;
    this.layers = Math.max(1, layers | 0);
    this.cells = new Array(cols * rows * this.layers).fill(null);   // id занявшего предмета или null
    this.pieces = new Map();                          // id → { id, col, row, layer, w, h, d, data }
  }

  idx(col, row, layer = 0) { return (layer * this.rows + row) * this.cols + col; }
  inBounds(col, row, layer = 0) {
    return col >= 0 && row >= 0 && layer >= 0 && col < this.cols && row < this.rows && layer < this.layers;
  }
  cellAt(col, row, layer = 0) { return this.inBounds(col, row, layer) ? this.cells[this.idx(col, row, layer)] : undefined; }

  canPlace(shape, col, row, ignoreId = null, layer = 0) {
    const d = depthOf(shape);
    for (let dz = 0; dz < d; dz++) {
      for (let dy = 0; dy < shape.h; dy++) {
        for (let dx = 0; dx < shape.w; dx++) {
          const c = col + dx, r = row + dy, z = layer + dz;
          if (!this.inBounds(c, r, z)) return false;
          const v = this.cells[this.idx(c, r, z)];
          if (v !== null && v !== ignoreId) return false;
        }
      }
    }
    return true;
  }

  /** Фигура стоит на опоре: нижний ярус или под каждой её клеткой что-то есть. */
  isSupported(shape, col, row, layer = 0, ignoreId = null) {
    if (layer === 0) return true;
    for (let dy = 0; dy < shape.h; dy++)
      for (let dx = 0; dx < shape.w; dx++) {
        const v = this.cellAt(col + dx, row + dy, layer - 1);
        if (v === null || v === undefined || v === ignoreId) return false;
      }
    return true;
  }

  place(id, shape, col, row, data = null, layer = 0) {
    if (this.pieces.has(id)) this.remove(id);
    if (!this.canPlace(shape, col, row, null, layer)) return false;
    const d = depthOf(shape);
    for (let dz = 0; dz < d; dz++)
      for (let dy = 0; dy < shape.h; dy++)
        for (let dx = 0; dx < shape.w; dx++) this.cells[this.idx(col + dx, row + dy, layer + dz)] = id;
    this.pieces.set(id, { id, col, row, layer, w: shape.w, h: shape.h, d, data });
    return true;
  }

  move(id, col, row, rotate = false, layer) {
    const p = this.pieces.get(id);
    if (!p) return false;
    const z = layer === undefined ? p.layer : layer;
    const shape = rotate ? { w: p.h, h: p.w, d: p.d } : { w: p.w, h: p.h, d: p.d };
    if (!this.canPlace(shape, col, row, id, z)) return false;
    const data = p.data;
    this.remove(id);
    return this.place(id, shape, col, row, data, z);
  }

  remove(id) {
    const p = this.pieces.get(id);
    if (!p) return null;
    for (let dz = 0; dz < p.d; dz++)
      for (let dy = 0; dy < p.h; dy++)
        for (let dx = 0; dx < p.w; dx++) this.cells[this.idx(p.col + dx, p.row + dy, p.layer + dz)] = null;
    this.pieces.delete(id);
    return p;
  }

  /**
   * Первая подходящая позиция (снизу вверх по ярусам, сверху-вниз, слева-направо), с учётом поворота.
   * allowRotate — boolean (как раньше) или объект { allowRotate = true, layer, supported = false }:
   * layer — искать только на этом ярусе; supported — только позиции с опорой снизу.
   */
  findFirstFit(shape, allowRotate = true) {
    const opt = typeof allowRotate === 'object' && allowRotate ? allowRotate : { allowRotate };
    const rot = opt.allowRotate !== false;
    const variants = rot && shape.w !== shape.h ? [shape, rotateShape(shape)] : [shape];
    const z0 = opt.layer ?? 0, z1 = opt.layer ?? this.layers - 1;
    for (let layer = z0; layer <= z1; layer++) {
      for (let row = 0; row < this.rows; row++) {
        for (let col = 0; col < this.cols; col++) {
          for (let i = 0; i < variants.length; i++) {
            if (!this.canPlace(variants[i], col, row, null, layer)) continue;
            if (opt.supported && !this.isSupported(variants[i], col, row, layer)) continue;
            return { col, row, layer, rotated: i === 1, shape: variants[i] };
          }
        }
      }
    }
    return null;
  }

  /** Клетки одного яруса или (layer не задан) всей сетки. */
  _slice(layer) {
    if (layer === undefined) return this.cells;
    const n = this.cols * this.rows;
    return this.cells.slice(layer * n, (layer + 1) * n);
  }
  freeCells(layer) { return this._slice(layer).filter(c => c === null).length; }
  usedCells(layer) { return this._slice(layer).length - this.freeCells(layer); }
  fillRatio(layer) { return this.usedCells(layer) / this._slice(layer).length; }
  isFull(layer) { return this.freeCells(layer) === 0; }
  clear() { this.cells.fill(null); this.pieces.clear(); }

  /** Предметы, у которых есть клетка на ярусе layer. */
  piecesOnLayer(layer = 0) {
    return [...this.pieces.values()].filter(p => layer >= p.layer && layer < p.layer + p.d);
  }

  /** Сумма значений (value) уложенных предметов — для разрядных заданий. */
  totalValue() {
    let s = 0;
    for (const p of this.pieces.values()) s += (p.data && p.data.value) || 0;
    return s;
  }

  toJSON() { return { cols: this.cols, rows: this.rows, layers: this.layers, pieces: [...this.pieces.values()] }; }
}
