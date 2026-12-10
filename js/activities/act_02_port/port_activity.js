/* Профессия «Портовый оператор»: игрок управляет портальным краном с электромагнитом
   (героя на экране нет — outfit: null). Блоки-полимино с площадки сортировки нужно уложить
   в открытый контейнер без дыр; 1 клетка = 1 тонна. Заполненный контейнер с проверенной
   накладной большой кран переносит на корабль (8 слотов). Этап = 8 контейнеров.

   Управление: WASD / стрелки / джойстик — магнит; Пробел — «Магнит» (взять/опустить);
   R — повернуть удерживаемый блок по часовой; Enter — открыть накладную.

   Вопрос накладной (stage.question) задаётся один раз на контейнер:
     'sum' и 'sections' — после заполнения; 'area' и 'remain' — до начала погрузки. */

import { BaseActivity } from '../base_activity.js';
import { TouchControls } from '../../shared_gameplay/touch_controls.js';
import { readMoveVector } from '../../shared_gameplay/player_controller.js';
import { CalculatorModal } from '../../shared_gameplay/calculator_modal.js';
import { Effects } from '../../shared_gameplay/effects.js';
import { keyboard } from '../../core/device_input.js';
import { registerLocales, t } from '../../core/i18n.js';
import { storage } from '../../core/storage.js';
import { bus, EVENTS } from '../../core/event_bus.js';
import { approach, clamp, pick, shuffle, randInt } from '../../core/utils.js';
import { PORT_LOCALES } from './locales.js';
import { LAYOUT as L, TIMINGS as T, MASS_COLORS, SECTION_COLORS, CONTAINER_COLORS, containerGeometry, yardGeometry } from './layout.js';
import { SHAPE_SETS, tileRegion, randomExtra, randomRotation, rotateCW, normalize } from './polyomino.js';
import { CellGrid } from './cell_grid.js';
import { renderPort, drawQuestion } from './port_render.js';

registerLocales(PORT_LOCALES);

const BEFORE = new Set(['area', 'remain']);

let nextId = 1;

export default class PortActivity extends BaseActivity {
  async init() {
    this.createCanvas(1600, 900);
    const stage = this.stage;
    this.fx = new Effects();
    this.index = 0;                 // номер текущего контейнера (с 0)
    this.history = [];              // верно/неверно по контейнерам
    this.shipped = [];              // [{ color, ok }] — слоты корабля
    this.hint = null;
    this.hudPulse = 0;
    this.points = storage.getPoints();
    this.addCleanup(bus.on(EVENTS.POINTS_CHANGED, ({ points }) => { this.points = points; }));

    this.yardGeo = yardGeometry();
    this.magnet = { x: 1300, y: 480, vx: 0, vy: 0, pulse: 0 };
    this.held = null;               // фигура на магните (клетки относительно захваченной клетки)
    this.heldScale = 0;             // 0 — размер площадки, 1 — размер контейнера
    this.aim = null;

    this.controls = new TouchControls(this.container, {
      joystick: true,
      moveLabel: 'keyMoveCrane',
      buttons: [
        { id: 'invoice', keyLabel: 'keyEnter', icon: 'doc', variant: 'blue', onPress: () => this.openInvoice() },
        { id: 'rotate', keyLabel: 'keyR', icon: 'rotate', variant: 'blue', onPress: () => this.rotateHeld() },
        { id: 'magnet', keyLabel: 'keySpace', icon: 'magnet', variant: 'green', size: 'big', onPress: () => this.pressMagnet() },
      ],
    });
    this.calc = new CalculatorModal(this.container, {
      maxDigits: stage.calcDigits || 2,
      title: () => t('port.calcTitle'),
      question: () => t(this.question ? this.question.qKey : 'port.qSum'),
      drawPrompt: (c, w, h, value, time) => drawQuestion(c, w, h, this.question, value, time),
      onSubmit: v => this.answer(v),
      onCancel: () => {},
    });
    this.addCleanup(() => { this.controls.destroy(); this.calc.destroy(); });

    this.newContainer();
    this.showHint(t('port.hStart'), 4);
  }

  /* ===================== жизненный цикл ===================== */
  pause() {
    super.pause();
    if (this.calc?.isOpen) this.calc.close();
    this.controls?.resetJoystick();
    if (this.magnet) { this.magnet.vx = 0; this.magnet.vy = 0; }
  }

  onLangChange() { this.controls.refreshTexts(); }

  onKeyDown(e) {
    if (e.repeat || this.calc.isOpen) return;
    if (e.code === 'Space') this.pressMagnet();
    else if (e.code === 'KeyR') this.rotateHeld();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') this.openInvoice();
  }

  showHint(text, dur) { this.hint = { text, t: 0, dur: dur || 2.4 }; }
  setPhase(p) { this.phase = p; this.phaseT = 0; }

  /* ===================== контейнеры ===================== */
  makePiece(cells, opts = {}) {
    const n = normalize(cells);
    const mass = n.length;
    const region = opts.region ?? null;
    return {
      id: 'b' + nextId++, cells: n, mass, region, locked: !!opts.locked,
      color: opts.locked ? null : (region != null ? SECTION_COLORS[region] : MASS_COLORS[mass] || MASS_COLORS[5]),
    };
  }

  newContainer() {
    const st = this.stage;
    const [cols, rows] = pick(st.sizes);
    const half = cols / 2;
    const regionOf = st.sections ? (c => (c < half ? 0 : 1)) : null;
    this.geo = containerGeometry(cols, rows);
    this.cont = new CellGrid(cols, rows, { regionOf });
    this.yard = new CellGrid(this.yardGeo.cols, this.yardGeo.rows);
    this.held = null;
    this.containerColor = CONTAINER_COLORS[(this.index * 3 + randInt(0, 7)) % CONTAINER_COLORS.length];

    // нарезаем весь контейнер на фигуры — набор гарантированно складывается без дыр
    const all = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) all.push([c, r]);
    const tiles = tileRegion(all, SHAPE_SETS[st.shapes] || SHAPE_SETS.all, regionOf || (() => 0));

    // часть фигур — уже погруженный чужой груз (этапы «остаток»)
    const locked = new Set();
    if (st.preload) {
      const [mn, mx] = st.preload;
      let sum = 0;
      for (const tl of shuffle(tiles.slice())) {
        if (sum >= mn) break;
        if (sum + tl.cells.length <= mx) { locked.add(tl); sum += tl.cells.length; }
      }
    }

    const yardPieces = [];
    for (const tl of tiles) {
      const region = regionOf ? regionOf(tl.cells[0][0], tl.cells[0][1]) : null;
      if (locked.has(tl)) {
        const p = this.makePiece(tl.cells, { locked: true });
        const c0 = Math.min(...tl.cells.map(c => c[0])), r0 = Math.min(...tl.cells.map(c => c[1]));
        this.cont.place(p, c0, r0);
      } else {
        yardPieces.push(this.makePiece(st.rotateYard ? randomRotation(tl.cells) : tl.cells, { region }));
      }
    }
    for (let i = 0; i < (st.extras || 0); i++) {
      const ex = randomExtra(SHAPE_SETS[st.shapes] || SHAPE_SETS.all);
      yardPieces.push(this.makePiece(st.rotateYard ? randomRotation(ex.cells) : ex.cells, { region: regionOf ? randInt(0, 1) : null }));
    }
    this.layoutYard(yardPieces);

    this.lockedMass = this.cont.list().reduce((s, p) => s + p.mass, 0);
    this.question = null;
    this.answered = false;
    this.slide = 1;
    this.setPhase('arrive');
    this.sound('engine');
  }

  /** Разложить детали по площадке: крупные первыми, по возможности с зазором в клетку. */
  layoutYard(pieces) {
    const list = shuffle(pieces).sort((a, b) => b.mass - a.mass);
    for (const p of list) {
      const spot = this.yard.findFit(p, 1) || this.yard.findFit(p, 0);
      if (spot) this.yard.place(p, spot.c, spot.r);
    }
  }

  buildQuestion() {
    const st = this.stage, g = this.geo;
    const placed = this.cont.list().filter(p => !p.locked)
      .sort((a, b) => (a.pos.r - b.pos.r) || (a.pos.c - b.pos.c));
    const total = g.cols * g.rows;
    switch (st.question) {
      case 'area':
        return { kind: 'area', qKey: 'port.qArea', a: g.cols, b: g.rows, answer: total };
      case 'remain':
        return { kind: 'remain', qKey: 'port.qRemain', a: total, b: this.lockedMass, answer: total - this.lockedMass };
      case 'sections': {
        const groups = [0, 1].map(reg => placed.filter(p => p.region === reg).map(p => ({ mass: p.mass, color: p.color })));
        return { kind: 'sections', qKey: 'port.qSections', groups, answer: placed.reduce((s, p) => s + p.mass, 0) };
      }
      default:
        return { kind: 'sum', qKey: 'port.qSum', groups: [placed.map(p => ({ mass: p.mass, color: p.color }))], answer: placed.reduce((s, p) => s + p.mass, 0) };
    }
  }

  openInvoice() {
    if (this.paused || this.finished || this.calc.isOpen) return;
    if (this.phase === 'askBefore' || this.phase === 'askAfter') {
      if (!this.question) this.question = this.buildQuestion();
      this.calc.open();
    } else if (this.phase === 'load') {
      this.sound('nope'); this.showHint(t('port.hFill'));
    }
  }

  answer(v) {
    const q = this.question;
    if (!q) return;
    const ok = v === q.answer;
    this.answered = true;
    this.containerOk = ok;
    this.reportAnswer(ok);
    this.history.push(ok);
    const cx = this.geo.x + this.geo.w / 2, cy = this.geo.y + this.geo.h / 2;
    if (ok) {
      const reward = this.stage.reward || 10;
      this.addPoints(reward);
      this.hudPulse = 1;
      this.sound('success');
      this.fx.floater(t('port.ok') + ' +' + reward, cx, cy - 40, '#ffd740', 54);
      this.fx.confetti(cx, cy - 60, 40);
    } else {
      this.sound('fail');
      this.fx.floater(t('port.wrong', { n: q.answer }), cx, cy - 40, '#ff5252', 46);
    }
    if (this.phase === 'askBefore') {
      this.setPhase('load');
      const st = this.stage;
      this.showHint(t(st.question === 'remain' ? 'port.hRemain' : 'port.hFill'), 3);
    } else {
      this.setPhase('ship');
      this.sound('engine');
    }
  }

  onContainerFull() {
    this.sound('coin');
    if (BEFORE.has(this.stage.question)) { this.setPhase('ship'); this.sound('engine'); return; }
    this.setPhase('askAfter');
    this.question = this.buildQuestion();
    this.calc.open();
  }

  /* ===================== магнит ===================== */
  /** Клетка сетки под точкой (x, y); null, если точка далеко от сетки. */
  cellUnder(g, x, y, slack = 0) {
    const gy = g.y + (g === this.geo ? this.slideOffset() : 0);
    if (x < g.x - slack * g.cell || x > g.x + g.w + slack * g.cell || y < gy - slack * g.cellH || y > gy + g.h + slack * g.cellH) return null;
    return { c: Math.floor((x - g.x) / g.cell), r: Math.floor((y - gy) / g.cellH) };
  }

  slideOffset() { return this.phase === 'arrive' ? this.slide * 760 : 0; }

  computeAim() {
    const m = this.magnet;
    const canTouch = this.phase === 'load' || this.phase === 'askAfter';
    if (this.held) {
      const inC = canTouch && this.cellUnder(this.geo, m.x, m.y, 0.5);
      if (inC) {
        const ch = this.cont.check(this.held, inC.c, inC.r);
        return { where: 'cont', c: inC.c, r: inC.r, ok: ch.ok, reason: ch.reason, cells: ch.cells };
      }
      const inY = this.cellUnder(this.yardGeo, m.x, m.y, 0.5);
      if (inY) {
        const ch = this.yard.check(this.held, inY.c, inY.r);
        return { where: 'yard', c: inY.c, r: inY.r, ok: ch.ok, reason: ch.reason, cells: ch.cells };
      }
      return null;
    }
    const inC = canTouch && this.cellUnder(this.geo, m.x, m.y);
    if (inC) {
      const p = this.cont.pieceAt(inC.c, inC.r);
      return p ? { where: 'cont', piece: p, grab: [inC.c - p.pos.c, inC.r - p.pos.r] } : null;
    }
    const g = this.yardGeo;
    if (this.cellUnder(g, m.x, m.y, 0.6)) {
      // ближайшая клетка детали в радиусе ~клетки (магнит «притягивает»)
      let best = null, bd = (g.cell * 0.95) ** 2;
      for (const p of this.yard.list()) {
        for (const [c, r] of this.yard.absCells(p)) {
          const d = (g.x + (c + 0.5) * g.cell - m.x) ** 2 + (g.y + (r + 0.5) * g.cellH - m.y) ** 2;
          if (d < bd) { bd = d; best = { where: 'yard', piece: p, grab: [c - p.pos.c, r - p.pos.r] }; }
        }
      }
      return best;
    }
    return null;
  }

  busy() { return this.phase === 'arrive' || this.phase === 'ship' || this.phase === 'done'; }

  pressMagnet() {
    if (this.paused || this.finished || this.calc.isOpen) return;
    if (this.busy()) { this.sound('nope'); this.showHint(t('port.hWait')); return; }
    if (this.phase === 'askBefore') { this.sound('nope'); this.showHint(t('port.hInvoiceFirst')); this.openInvoice(); return; }
    const a = this.aim;
    this.magnet.pulse = 1;

    if (this.held) {
      if (!a) { this.sound('nope'); this.showHint(t('port.hDropHere')); return; }
      if (!a.ok) {
        this.sound('nope');
        const key = a.where === 'yard' ? 'port.hYardFull' : a.reason === 'wall' ? 'port.hWall' : a.reason === 'section' ? 'port.hSection' : 'port.hBusy';
        this.showHint(t(key));
        return;
      }
      const grid = a.where === 'cont' ? this.cont : this.yard;
      grid.place(this.held, a.c, a.r);
      this.held = null;
      this.sound('thump');
      const g = a.where === 'cont' ? this.geo : this.yardGeo;
      this.fx.puff(g.x + (a.c + 0.5) * g.cell, g.y + (a.r + 1) * g.cellH, 2, false);
      if (a.where === 'cont' && this.cont.isFull()) this.onContainerFull();
      return;
    }

    if (!a || !a.piece) { this.sound('nope'); this.showHint(t('port.hNoPiece')); return; }
    if (a.piece.locked) { this.sound('nope'); this.showHint(t('port.hLocked')); return; }
    const p = a.piece;
    (a.where === 'cont' ? this.cont : this.yard).remove(p);
    const [gx, gy] = a.grab;
    p.cells = p.cells.map(([x, y]) => [x - gx, y - gy]);   // магнит держит фигуру за захваченную клетку
    p.pos = null;
    this.held = p;
    this.heldScale = a.where === 'cont' ? 1 : 0;
    if (this.phase === 'askAfter') { this.setPhase('load'); this.question = null; }   // контейнер снова не полный
    this.sound('pick', p.mass);
  }

  rotateHeld() {
    if (this.paused || this.finished || this.calc.isOpen) return;
    if (!this.held) { this.sound('nope'); this.showHint(t('port.hRotateEmpty')); return; }
    this.held.cells = rotateCW(this.held.cells);
    this.sound('click');
  }

  /* ===================== обновление ===================== */
  update(dt) {
    this.phaseT += dt;
    const m = this.magnet, cfg = L.magnet;
    const v = this.calc.isOpen ? { x: 0, y: 0 } : readMoveVector(keyboard, this.controls.vector);
    m.vx = approach(m.vx, v.x * cfg.speed, cfg.accel * dt);
    m.vy = approach(m.vy, v.y * cfg.speed, cfg.accel * dt);
    m.x = clamp(m.x + m.vx * dt, cfg.minX, cfg.maxX);
    m.y = clamp(m.y + m.vy * dt, cfg.minY, cfg.maxY);
    if (m.x === cfg.minX || m.x === cfg.maxX) m.vx = 0;
    if (m.y === cfg.minY || m.y === cfg.maxY) m.vy = 0;
    m.pulse = approach(m.pulse, 0, dt * 4);

    this.aim = this.computeAim();
    const overCont = !!this.cellUnder(this.geo, m.x, m.y, 0.8);
    this.heldScale = approach(this.heldScale, overCont ? 1 : 0, dt * 4);

    switch (this.phase) {
      case 'arrive':
        this.slide = approach(this.slide, 0, dt / T.arrive);
        if (this.slide <= 0) {
          this.sound('thump');
          if (BEFORE.has(this.stage.question)) {
            this.setPhase('askBefore');
            this.question = this.buildQuestion();
            this.calc.open();
          } else {
            this.setPhase('load');
            if (this.stage.sections && this.index === 0) this.showHint(t('port.hSections'), 3.5);
          }
        }
        break;
      case 'ship':
        if (this.phaseT >= T.ship) {
          this.shipped.push({ color: this.containerColor, ok: this.containerOk });
          this.sound('thump');
          this.index++;
          if (this.index >= this.stage.containers) this.setPhase('done');
          else this.newContainer();
        }
        break;
      case 'done':
        if (this.phaseT >= T.resultHold) this.complete();
        break;
    }

    this.fx.update(dt);
    if (this.hint) { this.hint.t += dt; if (this.hint.t > this.hint.dur) this.hint = null; }
    this.hudPulse = approach(this.hudPulse, 0, dt * 2);
    this.updateControls();
  }

  updateControls() {
    const asking = this.phase === 'askBefore' || this.phase === 'askAfter';
    this.controls.setButton('invoice', { label: t('port.invoice'), enabled: asking, pulse: asking && !this.calc.isOpen });
    this.controls.setButton('rotate', { label: t('port.rotate'), enabled: !!this.held, pulse: false });
    const a = this.aim;
    const canAct = !this.busy() && !!a && (this.held ? a.ok : !a.piece.locked);
    this.controls.setButton('magnet', {
      label: t(this.held ? 'port.magnetOff' : 'port.magnetOn'),
      variant: this.held ? 'orange' : 'green',
      pulse: canAct,
    });
  }

  /* ===================== отрисовка ===================== */
  render() {
    this.beginFrame('#4FA8C8');
    renderPort(this);
    this.endFrame();
  }
}
