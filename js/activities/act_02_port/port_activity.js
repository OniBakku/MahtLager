/* Профессия «Портовый оператор»: игрок управляет портальным краном с электромагнитом
   (героя на экране нет — outfit: null). Механика «Разрядный вес».

   На пирс подаётся партия из 1, 2 или 4 контейнеров (weight_task.js). У каждого — категории
   груза (значки на табло), целевой вес и шкала с зелёной отметкой:
     '+' недогруз — доложи недостающие грузы с площадки сортировки;
     '−' перегруз — сними лишние грузы на площадку или сразу в соседний контейнер своей категории.
   Грузы весят 1 / 10 / 100 / 1 000 кг (цвет поддона и гиря с 1–4 точками, легенда справа вверху);
   объём с массой не связан. Кнопка «НА СУДНО» [Enter] загорается, когда ВСЕ контейнеры партии
   стоят ровно на отметке, — и вся партия уходит на судно разом. За этап — stage.waves партий.

   Ошибка контейнера — «перебор»: недогруженный контейнер ушёл выше цели или перегруженный —
   ниже цели (значит, посчитал разницу неверно). Контейнер без перебора приносит stage.reward.

   Спецрейсы (extra_stages.js): 'fill' — ещё и 100% клеток, 'obstacles' — препятствия в
   контейнере, 'express' — грузы подвозят два грузовика (express_feed.js) + таймер смены.

   Управление: WASD / стрелки / джойстик — магнит; «МАГНИТ» [Пробел] — взять/опустить,
   «ПОВЕРНУТЬ» [R], «НА СУДНО» [Enter]. */

import { BaseActivity } from '../base_activity.js';
import { TouchControls } from '../../shared_gameplay/touch_controls.js';
import { readMoveVector } from '../../shared_gameplay/player_controller.js';
import { Effects } from '../../shared_gameplay/effects.js';
import { keyboard } from '../../core/device_input.js';
import { registerLocales, t, tr, getLang } from '../../core/i18n.js';
import { storage } from '../../core/storage.js';
import { bus, EVENTS } from '../../core/event_bus.js';
import { approach, clamp, shuffle, randInt } from '../../core/utils.js';
import { PORT_LOCALES } from './locales.js';
import { LAYOUT as L, TIMINGS as T, CONTAINER_COLORS, EXPRESS, waveLayout, yardGeometry, expressSlotGeometry } from './layout.js';
import { rectCells, rotateCW, normalize, bounds } from './polyomino.js';
import { CellGrid } from './cell_grid.js';
import { buildWave } from './weight_task.js';
import { KIND_BY_ID, CATEGORIES, UNIT_COLORS } from './cargo_catalog.js';
import { ExpressFeed } from './express_feed.js';
import { getTheme } from './port_themes.js';
import { renderPort } from './port_render.js';

registerLocales(PORT_LOCALES);

let nextId = 1;

/** Число с разделителем тысяч по языку: 1 543 / 1.543 / 1,543. */
export function fmtNum(n) {
  const sep = { de: '.', en: ',' }[getLang()] || ' ';
  const s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return (n < 0 ? '−' : '') + s;
}

export default class PortActivity extends BaseActivity {
  async init() {
    this.createCanvas(1600, 900);
    this.fx = new Effects();
    const st = this.stage;
    this.wave = 0;
    this.waves = st.waves || 2;
    this.perWave = st.containers || 1;
    this.totalContainers = this.waves * this.perWave;
    this.history = [];              // по контейнерам: без перебора / с перебором
    this.shipped = [];              // [{ color, ok, weight }] — слоты корабля
    this.hint = null;
    this.hudPulse = 0;
    this.points = storage.getPoints();
    this.addCleanup(bus.on(EVENTS.POINTS_CHANGED, ({ points }) => { this.points = points; }));

    this.magnet = { x: 1300, y: 480, vx: 0, vy: 0, pulse: 0 };
    this.held = null;
    this.heldScale = 0;
    this.aim = null;
    this.fmt = fmtNum;
    this.unitColors = UNIT_COLORS;
    this.categories = CATEGORIES;

    this.mode = st.mode || 'weight';
    this.theme = getTheme(st.theme);
    this.extraNum = this.stageIndex >= this.entry.stages.length ? this.stageIndex - this.entry.stages.length + 1 : 0;
    if (this.mode === 'express') {
      this.timeLimit = st.timeLimit || 120;
      this.shiftLeft = this.timeLimit;
      this.elapsed = 0;
      this.queue = [];
      this.prevBest = storage.getStageRecord(this.entry.id, this.stageIndex)?.bestTime || 0;
    }

    this.controls = new TouchControls(this.container, {
      joystick: true,
      layout: 'panel',
      moveLabel: 'keyMoveCrane',
      buttons: [
        { id: 'send', keyLabel: 'keyEnter', icon: 'ship', variant: 'grey', size: 'wide', onPress: () => this.sendToShip() },
        { id: 'rotate', keyLabel: 'keyR', icon: 'rotate', variant: 'blue', onPress: () => this.rotateHeld() },
        { id: 'magnet', keyLabel: 'keySpace', icon: 'magnet', variant: 'green', size: 'big', onPress: () => this.pressMagnet() },
      ],
    });
    this.addCleanup(() => this.controls.destroy());

    this.newWave();
    this.showHint(t(this.mode === 'express' ? 'port.hExpressStart' : 'port.hStart'), 4.5);

    this.music({ storm: 'storm', oldpier: 'oldpier', express: 'rush' }[st.theme] || 'seaside');
    this.musicParam('urgency', 0);
  }

  /* ===================== жизненный цикл ===================== */
  pause() {
    super.pause();
    this.controls?.resetJoystick();
    if (this.magnet) { this.magnet.vx = 0; this.magnet.vy = 0; }
  }

  onLangChange() { this.controls.refreshTexts(); }

  onKeyDown(e) {
    if (e.repeat) return;
    if (e.code === 'Space') this.pressMagnet();
    else if (e.code === 'KeyR') this.rotateHeld();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); this.sendToShip(); }
  }

  showHint(text, dur) { this.hint = { text, t: 0, dur: dur || 2.6 }; }
  setPhase(p) { this.phase = p; this.phaseT = 0; }

  /* ===================== грузы ===================== */
  /** Груз по предмету каталога; w×h — размер в текущем положении (по умолчанию канонический).
      У нужных грузов генератор ещё задаёт home — место в гарантированном решении (для отладки). */
  makePiece(kind, w = kind.w, h = kind.h, need = false) {
    return {
      id: 'g' + nextId++, kindId: kind.id, cat: kind.cat, unit: kind.unit,
      name: kind.name, cells: rectCells(w, h), need,
    };
  }

  /** Случайный поворот груза (площадка на старших этапах). */
  randomTurn(p) {
    if (Math.random() < 0.5) p.cells = normalize(rotateCW(p.cells));
    return p;
  }

  /* ===================== партии ===================== */
  newWave() {
    const st = this.stage;
    // редкий случай «не уложилось»: повторить с более свободной раскладкой и без переноса
    const task = buildWave(st, this.wave)
      || buildWave({ ...st, fillMax: 0.95, transfer: false }, this.wave)
      || buildWave({ ...st, fillMax: 1, transfer: false, pairs: 0, decoys: 0, sizes: st.sizes.slice(-1) }, this.wave);
    if (!task) { this.setPhase('done'); return; }
    const geos = waveLayout(task.containers.map(c => [c.cols, c.rows]));
    const colors = this.theme.containers || CONTAINER_COLORS;
    const shift = randInt(0, colors.length - 1);
    this.boxes = task.containers.map((c, i) => {
      const grid = new CellGrid(c.cols, c.rows, { accepts: p => c.cats.includes(p.cat) });
      for (const o of c.obstacles) grid.block(o.c, o.r);
      for (const pl of c.placed) grid.placeRaw(Object.assign(this.makePiece(pl.kind, pl.w, pl.h), { home: pl.home }), pl.c, pl.r);
      const box = {
        i, geo: { ...geos[i], isBox: true }, grid, cats: c.cats, dir: c.dir, target: c.target,
        exactFill: c.exactFill, obstacles: c.obstacles, color: colors[(shift + i) % colors.length],
        mistake: false, exact: false, pulse: 0,
      };
      box.weight = this.weightOf(box);
      box.initial = box.weight;
      // шкала: зелёная отметка в «расчётной точке», полоса может уйти за неё в красную зону
      box.scaleMax = Math.max(box.target * 1.3, box.initial * 1.12, box.target + 4);
      box.side = Math.sign(box.weight - box.target);
      return box;
    });
    this.cell = geos[0].cell;
    this.held = null;
    this.transfer = task.containers.some(c => c.transferFrom != null);

    if (this.mode === 'express') {
      this.queue = this.expressQueue(task.yard);
      if (!this.feed) {
        this.feed = new ExpressFeed({
          geos: [expressSlotGeometry(0), expressSlotGeometry(1)],
          life: st.slotLife || 6,
          next: () => this.queue.shift() || null,
          onExpire: p => { if (p.need) this.queue.push(p); },
        });
      } else {
        for (const s of this.feed.slots) { if (s.piece) { s.grid.remove(s.piece); s.piece = null; } }
        this.feed.refill();
      }
      this.pads = this.feed.slots.map(slot => ({ kind: 'slot', slot, grid: slot.grid, geo: slot.geo }));
    } else {
      const pieces = task.yard.map(y => {
        const p = Object.assign(this.makePiece(y.kind, y.kind.w, y.kind.h, y.need), { home: y.home });
        return st.rotateYard ? this.randomTurn(p) : p;
      });
      const overArea = task.containers.reduce((s, c) => s + c.placed.filter(p => p.over).reduce((a, p) => a + p.w * p.h, 0), 0);
      this.layoutYard(pieces, overArea);
      this.pads = [{ kind: 'yard', grid: this.yard, geo: this.yardGeo }];
    }
    this.updateWeights(true);
    this.slide = 1;
    this.setPhase('arrive');
    this.sound('engine');
  }

  /** Очередь подачи экспресса: нужные грузы, приманки — вперемешку (приманка не первой). */
  expressQueue(yard) {
    const need = shuffle(yard.filter(y => y.need)).map(y => Object.assign(this.makePiece(y.kind, y.kind.w, y.kind.h, true), { home: y.home }));
    const dec = yard.filter(y => !y.need).map(y => this.makePiece(y.kind));
    const q = need.slice();
    dec.forEach((d, i) => q.splice(Math.min(q.length, 1 + Math.floor((i + 1) * q.length / (dec.length + 1))), 0, d));
    return q.map(p => (this.stage.rotateYard ? this.randomTurn(p) : p));
  }

  /** Разложить грузы по площадке; клетка уменьшается, пока всё не поместится с запасом места
      под снятый перегруз (overArea клеток). */
  layoutYard(pieces, overArea = 0) {
    const order = shuffle(pieces).sort((a, b) => b.cells.length - a.cells.length);
    const tryLayout = (cell, margin) => {
      const geo = yardGeometry(cell), grid = new CellGrid(geo.cols, geo.rows);
      for (const p of order) {
        const spot = (margin ? grid.findFit(p, 1) : null) || grid.findFit(p, 0);
        if (!spot) return null;
        grid.place(p, spot.c, spot.r);
      }
      if (margin && grid.freeCount() < overArea * 2 + 6) return null;
      return { geo, grid };
    };
    let res = null;
    const start = Math.min(L.yard.cell, Math.max(this.cell + 4, 44));
    for (let cell = start; cell >= L.yard.minCell && !res; cell -= 2) res = tryLayout(cell, true);
    if (!res) res = tryLayout(L.yard.minCell, false);
    if (!res) console.warn('[port] yard overflow');
    this.yardGeo = res ? res.geo : yardGeometry(L.yard.minCell);
    this.yard = res ? res.grid : new CellGrid(this.yardGeo.cols, this.yardGeo.rows);
  }

  weightOf(box) { return box.grid.list().reduce((s, p) => s + p.unit, 0); }

  /** Размер клетки там, откуда берут груз (площадка или кузов экспресса). */
  padCell() { return this.mode === 'express' ? EXPRESS.cell : this.yardGeo.cell; }

  /** Пересчитать вес контейнеров: точное попадание, перебор (ошибка), готовность партии. */
  updateWeights(silent = false) {
    let newlyExact = null, crossed = null;
    for (const b of this.boxes) {
      b.weight = this.weightOf(b);
      const free = b.grid.freeCount();
      b.freeCells = free;
      b.cellsTotal = b.grid.cols * b.grid.rows - b.obstacles.length;
      const exact = b.weight === b.target && (!b.exactFill || free === 0);
      if (exact && !b.exact && !silent) newlyExact = b;
      b.exact = exact;
      const side = Math.sign(b.weight - b.target);
      // перебор: недогруз ушёл выше цели, перегруз — ниже цели
      if (!silent && side !== 0 && side !== b.side && b.side !== 0 && !b.mistake) { b.mistake = true; crossed = b; }
      if (side !== 0) b.side = side;
    }
    this.readyCount = this.boxes.filter(b => b.exact).length;
    this.allReady = this.readyCount === this.boxes.length;
    if (silent) return;
    if (crossed) {
      this.sound('nope');
      const d = Math.abs(crossed.weight - crossed.target);
      this.showHint(t(crossed.weight > crossed.target ? 'port.hOver' : 'port.hUnder', { d: fmtNum(d) }), 3);
    } else if (this.allReady && newlyExact) {
      this.sound('coin');
      this.showHint(t('port.hAllReady'), 3.5);
    } else if (newlyExact) {
      this.sound('coin');
      newlyExact.pulse = 1;
      const g = newlyExact.geo;
      this.fx.floater('✓ ' + t('port.ok'), g.x + g.w / 2, g.y + g.h * 0.4, '#7CFF8A', 40);
    }
  }

  /** Отправить всю партию на судно (Enter / кнопка «НА СУДНО»). */
  sendToShip() {
    if (this.paused || this.finished) return;
    if (this.phase !== 'load') { this.sound('nope'); this.showHint(t('port.hWait')); return; }
    if (this.held) { this.sound('nope'); this.showHint(t('port.hDropFirst')); return; }
    if (!this.allReady) {
      this.sound('nope');
      const notFull = this.boxes.find(b => b.exactFill && b.weight === b.target && b.freeCells > 0);
      if (notFull) this.showHint(t('port.hNotFull', { d: notFull.freeCells }), 3);
      else this.showHint(t('port.hNotYet', { n: this.readyCount, m: this.boxes.length }), 3);
      return;
    }
    const reward = this.stage.reward || 10;
    let earned = 0;
    for (const b of this.boxes) {
      const ok = !b.mistake;
      this.reportAnswer(ok);
      this.history.push(ok);
      b.ok = ok;
      if (ok) earned += reward;
    }
    const A = L.containerArea, cx = A.x + A.w / 2, cy = A.y + A.h / 2;
    if (earned) {
      this.addPoints(earned);
      this.hudPulse = 1;
      this.sound('success');
      this.fx.floater(t('port.ok') + ' +' + earned, cx, cy - 40, '#ffd740', 54);
      this.fx.confetti(cx, cy - 60, 50);
    } else {
      this.sound('coin');
      this.fx.floater(t('port.sent'), cx, cy - 40, '#ffffff', 46);
    }
    this.setPhase('ship');
    this.sound('shipHorn');
  }

  /* ===================== магнит ===================== */
  slideOffset() { return this.phase === 'arrive' ? this.slide * 820 : 0; }

  /** Клетка сетки под точкой (x, y); null, если точка далеко от сетки. */
  cellUnder(g, x, y, slack = 0) {
    const gy = g.y + (g.isBox ? this.slideOffset() : 0);
    if (x < g.x - slack * g.cell || x > g.x + g.w + slack * g.cell || y < gy - slack * g.cellH || y > gy + g.h + slack * g.cellH) return null;
    return { c: Math.floor((x - g.x) / g.cell), r: Math.floor((y - gy) / g.cellH) };
  }

  /** Контейнер под магнитом: сначала точное попадание, потом ближайший в полклетки. */
  boxUnder(x, y, slack) {
    for (const s of [0, slack]) {
      for (const b of this.boxes) {
        const c = this.cellUnder(b.geo, x, y, s);
        if (c) return { box: b, ...c };
      }
    }
    return null;
  }

  computeAim() {
    const m = this.magnet;
    const canTouch = this.phase === 'load';
    if (this.held) {
      const inC = canTouch && this.boxUnder(m.x, m.y, 0.5);
      if (inC) {
        const ch = inC.box.grid.check(this.held, inC.c, inC.r);
        return { where: 'cont', box: inC.box, c: inC.c, r: inC.r, ok: ch.ok, reason: ch.reason, cells: ch.cells };
      }
      for (const pad of this.pads) {
        const inP = this.cellUnder(pad.geo, m.x, m.y, 0.5);
        if (!inP) continue;
        if (pad.kind === 'slot') return { where: 'pad', pad, ok: canTouch && this.feed.canDrop(pad.slot), reason: 'slot', cells: [] };
        const ch = pad.grid.check(this.held, inP.c, inP.r);
        return { where: 'pad', pad, c: inP.c, r: inP.r, ok: ch.ok, reason: ch.reason, cells: ch.cells };
      }
      return null;
    }
    const inC = canTouch && this.boxUnder(m.x, m.y, 0);
    if (inC) {
      const p = inC.box.grid.pieceAt(inC.c, inC.r);
      return p ? { where: 'cont', box: inC.box, piece: p, grab: [inC.c - p.pos.c, inC.r - p.pos.r] } : null;
    }
    for (const pad of this.pads) {
      const g = pad.geo;
      if (!this.cellUnder(g, m.x, m.y, 0.6)) continue;
      if (pad.kind === 'slot' && (!canTouch || !this.feed.ready(pad.slot))) continue;
      let best = null, bd = (g.cell * (pad.kind === 'slot' ? 1.6 : 0.95)) ** 2;
      for (const p of pad.grid.list()) {
        for (const [c, r] of pad.grid.absCells(p)) {
          const d = (g.x + (c + 0.5) * g.cell - m.x) ** 2 + (g.y + (r + 0.5) * g.cellH - m.y) ** 2;
          if (d < bd) { bd = d; best = { where: 'pad', pad, piece: p, grab: [c - p.pos.c, r - p.pos.r] }; }
        }
      }
      return best;
    }
    return null;
  }

  busy() { return this.phase === 'arrive' || this.phase === 'ship' || this.phase === 'done'; }

  pressMagnet() {
    if (this.paused || this.finished) return;
    if (this.busy()) { this.sound('nope'); this.showHint(t('port.hWait')); return; }
    const a = this.aim;
    this.magnet.pulse = 1;

    if (this.held) {
      if (!a) { this.sound('nope'); this.showHint(t('port.hDropHere')); return; }
      if (!a.ok) {
        this.sound('nope');
        const key = a.reason === 'slot' ? 'port.hSlotBusy'
          : a.reason === 'category' ? 'port.hCategory'
            : a.where === 'pad' ? 'port.hYardFull'
              : a.reason === 'wall' ? 'port.hWall' : a.reason === 'blocked' ? 'port.hBlocked' : 'port.hBusy';
        this.showHint(t(key), 2.8);
        return;
      }
      const g = a.where === 'cont' ? a.box.geo : a.pad.geo;
      if (a.where === 'pad' && a.pad.kind === 'slot') {
        this.feed.drop(a.pad.slot, this.held);
        this.fx.puff(g.x + g.w / 2, g.y + g.h, 2, false);
      } else {
        (a.where === 'cont' ? a.box.grid : a.pad.grid).place(this.held, a.c, a.r);
        this.fx.puff(g.x + (a.c + 0.5) * g.cell, g.y + (a.r + 1) * g.cellH, 2, false);
      }
      const unit = this.held.unit;
      this.held = null;
      this.sound('cargoLand', this.stage.theme === 'oldpier' || unit <= 10);
      if (a.where === 'cont') this.updateWeights();
      return;
    }

    if (!a || !a.piece) { this.sound('nope'); this.showHint(t('port.hNoPiece')); return; }
    const p = a.piece;
    if (a.where === 'cont') a.box.grid.remove(p);
    else if (a.pad.kind === 'slot') this.feed.take(a.pad.slot);
    else a.pad.grid.remove(p);
    const [gx, gy] = a.grab;
    p.cells = p.cells.map(([x, y]) => [x - gx, y - gy]);   // магнит держит груз за захваченную клетку
    p.pos = null;
    this.held = p;
    this.heldScale = a.where === 'cont' ? 1 : 0;
    if (a.where === 'cont') this.updateWeights();
    this.sound('magnet', Math.log10(p.unit) + 1);
  }

  rotateHeld() {
    if (this.paused || this.finished) return;
    if (!this.held) { this.sound('nope'); this.showHint(t('port.hRotateEmpty')); return; }
    this.held.cells = rotateCW(this.held.cells);
    this.sound('ratchet');
  }

  /** Повёрнут ли груз поперёк своего канонического положения (для рисунка). */
  isVertical(p) {
    const k = KIND_BY_ID[p.kindId];
    if (!k || k.w === k.h) return false;
    const b = bounds(p.cells);
    return b.w < b.h;
  }

  /** Подпись груза для всплывающей таблички: «Стальной рулон · 1 000 кг». */
  pieceLabel(p) { return tr(p.name) + ' · ' + fmtNum(p.unit) + ' ' + t('port.kg'); }

  /* ===================== обновление ===================== */
  update(dt) {
    this.phaseT += dt;
    const m = this.magnet, cfg = L.magnet;
    const v = readMoveVector(keyboard, this.controls.vector);
    m.vx = approach(m.vx, v.x * cfg.speed, cfg.accel * dt);
    m.vy = approach(m.vy, v.y * cfg.speed, cfg.accel * dt);
    m.x = clamp(m.x + m.vx * dt, cfg.minX, cfg.maxX);
    m.y = clamp(m.y + m.vy * dt, cfg.minY, cfg.maxY);
    if (m.x === cfg.minX || m.x === cfg.maxX) m.vx = 0;
    if (m.y === cfg.minY || m.y === cfg.maxY) m.vy = 0;
    m.pulse = approach(m.pulse, 0, dt * 4);

    this.aim = this.computeAim();
    const overCont = !!(this.boxes && this.boxUnder(m.x, m.y, 0.8));
    this.heldScale = approach(this.heldScale, overCont ? 1 : 0, dt * 4);
    for (const b of this.boxes || []) b.pulse = approach(b.pulse, 0, dt * 1.5);

    switch (this.phase) {
      case 'arrive':
        this.slide = approach(this.slide, 0, dt / T.arrive);
        if (this.slide <= 0) {
          this.sound('containerLand');
          this.setPhase('load');
          this.arrivalHint();
        }
        break;
      case 'load':
        if (this.mode === 'express') {
          this.feed.update(dt);
          this.elapsed += dt;
          this.shiftLeft -= dt;
          if (this.feed.expired !== this.seenExpired) {
            if (this.seenExpired != null) { this.sound('engine'); this.showHint(t('port.expired'), 1.4); }
            this.seenExpired = this.feed.expired;
          }
          this.musicParam('urgency', this.shiftLeft < 10 ? Math.round((1 - Math.max(0, this.shiftLeft) / 10) * 20) / 20 : 0);
          if (this.shiftLeft <= 0) this.timeUp();
        }
        break;
      case 'ship':
        if (this.mode === 'express') { this.feed.update(dt); this.elapsed += dt; this.shiftLeft -= dt; }
        if (this.phaseT >= T.ship) {
          for (const b of this.boxes) this.shipped.push({ color: b.color, ok: b.ok, weight: b.weight });
          this.sound('thump');
          this.wave++;
          if (this.wave >= this.waves) this.setPhase('done');
          else { this.newWave(); this.showHint(t('port.hNextWave'), 1.6); }
        }
        break;
      case 'done':
        if (this.phaseT >= T.resultHold) this.complete(this.resultExtra());
        break;
    }
    this.fx.update(dt);
    if (this.hint) { this.hint.t += dt; if (this.hint.t > this.hint.dur) this.hint = null; }
    this.hudPulse = approach(this.hudPulse, 0, dt * 2);
    this.updateControls();
  }

  /** Подсказка, когда партия встала на пирс: что делать именно с этой партией. */
  arrivalHint() {
    if (this.wave > 0 && this.hint) return;
    const dirs = new Set(this.boxes.map(b => b.dir));
    let key, d = 0;
    if (this.mode === 'fill') key = 'port.hFill';
    else if (this.mode === 'obstacles' && this.wave === 0) key = 'port.hObstacles';
    else if (this.mode === 'express') key = 'port.hExpress';
    else if (this.transfer) key = 'port.hTransfer';
    else if (dirs.size > 1) key = 'port.hMixed';
    else {
      const b = this.boxes[0];
      key = b.dir === '+' ? 'port.hPlus' : 'port.hMinus';
      d = Math.abs(b.target - b.weight);
    }
    this.showHint(t(key, { d: fmtNum(d) }), 4);
  }

  /** Экспресс: смена закончилась раньше, чем погружены все партии. */
  timeUp() {
    this.shiftLeft = 0;
    this.held = null;
    this.failedShift = true;
    for (let i = this.history.length; i < this.totalContainers; i++) { this.reportAnswer(false); this.history.push(false); }
    this.sound('nope');
    this.musicParam('urgency', 0);
    this.showHint(t('port.timeUp'), 3);
    this.setPhase('done');
  }

  resultExtra() {
    if (this.mode !== 'express') return {};
    const extra = { time: Math.round(this.elapsed * 10) / 10, prevBest: this.prevBest };
    if (this.failedShift) extra.failKey = 'port.timeUp';
    else {
      const left = this.shiftLeft / this.timeLimit;
      extra.stars = left >= 0.35 ? 3 : left >= 0.15 ? 2 : 1;
    }
    return extra;
  }

  canSend() { return this.phase === 'load' && !this.held && !!this.allReady; }

  updateControls() {
    const ready = this.canSend();
    const sub = ready || !this.boxes ? '' : t('port.ready', { n: this.readyCount || 0, m: this.boxes.length });
    this.controls.setButton('send', { label: t('port.sendShort'), sub, variant: ready ? 'green' : 'grey', enabled: ready, pulse: ready });
    this.controls.setButton('rotate', { label: t('port.rotate'), enabled: !!this.held, pulse: false });
    const a = this.aim;
    const canAct = !this.busy() && !!a && (this.held ? a.ok : true);
    this.controls.setButton('magnet', {
      label: t(this.held ? 'port.magnetOff' : 'port.magnetOn'),
      variant: this.held ? 'orange' : 'green',
      pulse: canAct,
    });
  }

  /* ===================== отрисовка ===================== */
  render() {
    this.beginFrame(this.theme.bg);
    renderPort(this);
    this.endFrame();
  }
}

