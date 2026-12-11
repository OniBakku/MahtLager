/* Подача груза в режиме «Экспресс-погрузка» (спецрейсы, ветка 3). Чистая логика без отрисовки.

   Справа два сменных грузовика. В каждом кузове одновременно стоит один груз; у кузова свой
   цикл длиной life секунд (по умолчанию 6), кузова сдвинуты на половину цикла (противофаза):
   новый груз приезжает в верхний кузов в 0, 6, 12 … с, в нижний — в 3, 9 …
   Если груз не забрали до конца цикла, грузовик увозит его и сразу привозит следующий.
   Забранный магнитом груз таймер больше не тратит; пустой кузов ждёт начала своего цикла.

   Что везти, решает активность: o.next() → piece | null (очередь нужных грузов партии и
   приманок), o.onExpire(piece) — груз увезли (нужный снова встаёт в очередь). */

import { CellGrid } from './cell_grid.js';
import { normalize } from './polyomino.js';

const DRIVE = 0.55;            // сколько секунд грузовик въезжает / уезжает

export class ExpressFeed {
  /**
   * @param o.geos     — геометрия двух кузовов (layout.expressSlotGeometry)
   * @param o.life     — сколько секунд груз ждёт в кузове
   * @param o.next     — () => piece | null
   * @param o.onExpire — (piece) => void
   */
  constructor(o) {
    this.o = o;
    this.life = o.life || 6;
    this.expired = 0;
    this.leaving = [];         // уезжающие грузовики: { piece, slot, k }
    this.slots = o.geos.map((geo, i) => ({
      i, geo, grid: new CellGrid(geo.cols, geo.rows),
      clock: i === 0 ? 0 : -this.life / 2, enter: 0, piece: null,
    }));
    for (const s of this.slots) this.deliver(s);
  }

  /** Сколько секунд осталось грузу в кузове (0..life). */
  remaining(s) { return Math.min(this.life, this.life - s.clock); }

  /** Грузовик доехал. */
  ready(s) { return s.enter >= 1; }

  update(dt) {
    for (const s of this.slots) {
      s.enter = Math.min(1, s.enter + dt / DRIVE);
      s.clock += dt;
      if (s.clock >= this.life) {
        s.clock -= this.life;
        if (s.piece) {               // не успели забрать — грузовик увозит груз
          const p = s.piece;
          this.leaving.push({ piece: p, slot: s, k: 0 });
          s.grid.remove(p);
          s.piece = null;
          this.expired++;
          this.o.onExpire?.(p);
          this.deliver(s, true);
        } else this.deliver(s);
      }
    }
    for (const l of this.leaving) l.k += dt / DRIVE;
    this.leaving = this.leaving.filter(l => l.k < 1);
  }

  /** Привезти следующий груз в пустой кузов (afterLeave — сначала дождаться отъезда старого). */
  deliver(s, afterLeave = false) {
    if (s.piece) return;
    const p = this.o.next();
    if (!p) return;
    if (!this.place(s, p)) { this.o.onExpire?.(p); return; }
    s.enter = afterLeave ? -1 : 0;   // enter: -1..0 — ждём, 0..1 — въезд, 1 — на месте
  }

  /** Положить груз в кузов по центру. */
  place(s, p) {
    p.cells = normalize(p.cells);
    const w = Math.max(...p.cells.map(c => c[0])) + 1, h = Math.max(...p.cells.map(c => c[1])) + 1;
    if (w > s.grid.cols || h > s.grid.rows) {             // длинный груз — поперёк кузова
      p.cells = normalize(p.cells.map(([x, y]) => [-y, x]));
      return this.place(s, p);
    }
    const c0 = Math.floor((s.grid.cols - w) / 2), r0 = Math.floor((s.grid.rows - h) / 2);
    if (!s.grid.place(p, c0, r0)) return false;
    s.piece = p;
    return true;
  }

  /** Забрать груз магнитом: его таймер больше не идёт. */
  take(s) {
    const p = s.piece;
    if (!p) return null;
    s.grid.remove(p);
    s.piece = null;
    return p;
  }

  /** Можно ли вернуть груз с магнита в этот кузов (он пуст и грузовик на месте). */
  canDrop(s) { return !s.piece && this.ready(s); }

  drop(s, p) { return this.place(s, p); }

  /** Новая партия: пустые кузова получают груз сразу. */
  refill() { for (const s of this.slots) if (!s.piece && s.enter >= 0) { this.deliver(s); } }

  pieces() { return this.slots.filter(s => s.piece).map(s => s.piece); }
}
