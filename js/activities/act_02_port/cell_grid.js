/* Сетка из клеток, в которую кладутся фигуры произвольной формы (полимино).
   Используется и для контейнера, и для площадки сортировки. Без отрисовки.

   Фигура (piece): { id, cells: [[x, y]] относительно своей опорной клетки, mass, color, region, locked }
   В сетке у фигуры появляется pos: { c, r } — куда легла опорная клетка [0, 0]. */

export class CellGrid {
  /**
   * @param cols, rows
   * @param opts.regionOf — (c, r) → номер секции (или null, если секций нет)
   */
  constructor(cols, rows, opts = {}) {
    this.cols = cols;
    this.rows = rows;
    this.regionOf = opts.regionOf || null;
    this.owner = new Array(cols * rows).fill(null);
    this.pieces = new Map();
  }

  inBounds(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  at(c, r) { return this.inBounds(c, r) ? this.owner[r * this.cols + c] : undefined; }
  pieceAt(c, r) { const id = this.at(c, r); return id == null ? null : this.pieces.get(id) || null; }

  /** Абсолютные клетки фигуры, если её опорная клетка лежит в (c, r). */
  cellsAt(cells, c, r) { return cells.map(([x, y]) => [x + c, y + r]); }

  /**
   * Проверка укладки. @returns { ok, cells, reason } — reason: 'wall' | 'busy' | 'section'
   */
  check(piece, c, r, margin = 0) {
    const abs = this.cellsAt(piece.cells, c, r);
    let reason = null;
    for (const [x, y] of abs) {
      if (!this.inBounds(x, y)) { reason = 'wall'; break; }
      const o = this.at(x, y);
      if (o !== null && o !== piece.id) { reason = 'busy'; break; }
      if (this.regionOf && piece.region != null && this.regionOf(x, y) !== piece.region) { reason = 'section'; break; }
    }
    if (!reason && margin) {
      const own = new Set(abs.map(a => a.join(',')));
      for (const [x, y] of abs) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (own.has(nx + ',' + ny)) continue;
          const o = this.at(nx, ny);
          if (o != null && o !== piece.id) { reason = 'busy'; break; }
        }
        if (reason) break;
      }
    }
    return { ok: !reason, cells: abs, reason };
  }

  place(piece, c, r) {
    if (!this.check(piece, c, r).ok) return false;
    for (const [x, y] of this.cellsAt(piece.cells, c, r)) this.owner[y * this.cols + x] = piece.id;
    piece.pos = { c, r };
    this.pieces.set(piece.id, piece);
    return true;
  }

  remove(piece) {
    if (!this.pieces.has(piece.id)) return false;
    for (let i = 0; i < this.owner.length; i++) if (this.owner[i] === piece.id) this.owner[i] = null;
    this.pieces.delete(piece.id);
    return true;
  }

  /** Первое место (по строкам), куда фигура помещается. */
  findFit(piece, margin = 0) {
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.cols; c++)
        if (this.check(piece, c, r, margin).ok) return { c, r };
    return null;
  }

  freeCount() { return this.owner.filter(o => o === null).length; }
  isFull() { return this.freeCount() === 0; }
  list() { return [...this.pieces.values()]; }

  /** Абсолютные клетки уложенной фигуры. */
  absCells(piece) { return piece.pos ? this.cellsAt(piece.cells, piece.pos.c, piece.pos.r) : []; }
}
