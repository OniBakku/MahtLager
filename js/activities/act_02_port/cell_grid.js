/* Сетка из клеток, в которую кладутся фигуры (прямоугольные грузы и любые полимино).
   Используется для контейнеров, площадки сортировки и кузовов экспресса. Без отрисовки.

   Фигура (piece): { id, cells: [[x, y]] относительно своей опорной клетки, cat, unit, … }
   В сетке у фигуры появляется pos: { c, r } — куда легла опорная клетка [0, 0]. */

const BLOCKED = '#blocked';

export class CellGrid {
  /**
   * @param cols, rows
   * @param opts.accepts — (piece) → можно ли класть эту фигуру в сетку (категории контейнера)
   */
  constructor(cols, rows, opts = {}) {
    this.cols = cols;
    this.rows = rows;
    this.accepts = opts.accepts || null;
    this.owner = new Array(cols * rows).fill(null);
    this.pieces = new Map();
  }

  /** Непроходимая клетка (препятствие): на неё нельзя ставить груз, магнит её не берёт. */
  block(c, r) { if (this.inBounds(c, r)) this.owner[r * this.cols + c] = BLOCKED; }
  isBlocked(c, r) { return this.at(c, r) === BLOCKED; }

  inBounds(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  at(c, r) { return this.inBounds(c, r) ? this.owner[r * this.cols + c] : undefined; }
  pieceAt(c, r) { const id = this.at(c, r); return id == null || id === BLOCKED ? null : this.pieces.get(id) || null; }

  /** Абсолютные клетки фигуры, если её опорная клетка лежит в (c, r). */
  cellsAt(cells, c, r) { return cells.map(([x, y]) => [x + c, y + r]); }

  /**
   * Проверка укладки. @returns { ok, cells, reason } — reason: 'category' | 'wall' | 'blocked' | 'busy'
   */
  check(piece, c, r, margin = 0) {
    const abs = this.cellsAt(piece.cells, c, r);
    let reason = this.accepts && !this.accepts(piece) ? 'category' : null;
    if (!reason) {
      for (const [x, y] of abs) {
        if (!this.inBounds(x, y)) { reason = 'wall'; break; }
        const o = this.at(x, y);
        if (o === BLOCKED) { reason = 'blocked'; break; }
        if (o !== null && o !== piece.id) { reason = 'busy'; break; }
      }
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

  /** Положить без проверки категории (стартовая загрузка контейнера генератором). */
  placeRaw(piece, c, r) {
    const acc = this.accepts;
    this.accepts = null;
    const ok = this.place(piece, c, r);
    this.accepts = acc;
    return ok;
  }

  remove(piece) {
    if (!this.pieces.has(piece.id)) return false;
    for (let i = 0; i < this.owner.length; i++) if (this.owner[i] === piece.id) this.owner[i] = null;   // препятствия не трогаем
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
