/* Профессия «Фруктовый сад»: десятки и единицы, сложение и вычитание до 100.

   Слева въезжает трактор с прицепом из 3 отделов. Над каждым отделом — табличка-заказ
   «Сейчас: X | Цель: Y» и плашка +N / −N / ✓. В отделе ящики-десятки стоят сеткой 3×3,
   рядом — корзинка с поштучными плодами и крупной цифрой.

   Источники: амбар (стопки ящиков «10» и корзина, в которой НЕ БОЛЬШЕ 9 плодов) и соседние
   отделы. Если в корзину амбара попадает десятый плод, фермер сам упаковывает десяток
   в ящик: 10 единиц = 1 десяток (корзина снова пуста, в стопке +1 ящик).
   Управление (палец и мышь равноценны, клавиатура — в фоне для ПК):
     • перетаскивание — из амбара в отдел, из отдела в амбар или в соседний отдел;
       бросок мимо — предмет возвращается на место;
     • тап — быстрый перенос: по ящику/плоду в отделе — снять в амбар; по амбару — положить
       в выбранный отдел; по табличке или полу отдела — выбрать его;
     • на этапах с переходом через десяток на борту каждого отдела две крупные кнопки:
       «ящик → плоды» (распаковать) и «плоды → ящик» (упаковать) — одно касание;
     • клавиши: 1 2 3 — отдел, ↑/↓ — ящик в отдел / из отдела, →/← — плод в отдел / из отдела,
       U — распаковать ящик, K — упаковать 10 плодов, Enter — отправить трактор.
   Кнопка «ОТПРАВИТЬ ТРАКТОР» горит, только когда во ВСЕХ трёх отделах число равно цели.

   Ошибка отдела:
     • этапы 1–20 — «перебор»: '+' ушёл выше цели или '−' ниже цели;
     • этапы с переходом через десяток (kind 'cross') — «лишний десяток»: число ушло за отрезок
       [старт…цель] больше чем на 9. Компенсация одним ящиком разрешена (49 → +10 → 59 → −8 → 51,
       53 → −20 → 33 → +5 → 38), а промах на целый десяток — нет. Число ходов не штрафуется:
       верная, но длинная стратегия не хуже короткой. */

import { BaseActivity } from '../base_activity.js';
import { TouchControls } from '../../shared_gameplay/touch_controls.js';
import { Effects } from '../../shared_gameplay/effects.js';
import { registerLocales, t } from '../../core/i18n.js';
import { storage } from '../../core/storage.js';
import { bus, EVENTS } from '../../core/event_bus.js';
import { clamp, easeOutCubic, easeInCubic } from '../../core/utils.js';
import { ORCHARD_LOCALES } from './locales.js';
import { buildWave, MAX_CRATES, MAX_LOOSE, BARN_LOOSE_MAX } from './orchard_task.js';
import { cropForWave, gardenOf } from './crops.js';
import {
  TIMINGS as T, S_START, S_PARK, S_GONE, TRACTOR_SCALE, rigPose, compRect, crateSlot, crateArea,
  basketRect, basketArea, basketFruitPos, boardRect, compButtons, BARN, BCRATE, barnCrateSlot,
  BARN_CRATES_AREA, BARN_BASKET, FARMER, FRUIT_R,
} from './layout.js';
import { TRACTOR_PIPE } from '../../../assets/drawers/orchard_art.js';
import { renderOrchard } from './orchard_render.js';

registerLocales(ORCHARD_LOCALES);

const CROSS_WINDOW = 9;                  // на этапах 'cross' можно отойти от отрезка старт…цель не больше чем на 9

const inRect = (p, r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + (r.h ?? 0) + pad;

export default class OrchardActivity extends BaseActivity {
  async init() {
    this.createCanvas(1600, 900);
    this.canvas.style.touchAction = 'none';
    this.fx = new Effects();
    const st = this.stage;
    this.garden = gardenOf(st);
    this.kind = st.kind || 'ones';
    this.regroup = this.kind === 'cross';
    this.strict = !this.regroup;
    this.waves = Math.max(2, st.waves || 2);
    this.wave = 0;
    this.history = [];                    // по отделам этапа: true / false
    this.rig = null;                      // текущий трактор
    this.oldRig = null;                   // уезжающий
    this.barn = { crates: 0, loose: 0, inCrates: 0, inLoose: 0, liftC: 0, liftL: 0 };
    this.flyers = [];
    this.drag = null;
    this.sel = 0;
    this.hint = null;
    this.farmer = { mood: 'neutral', t: 0, icon: null };
    this.btnPress = null;                 // нажатая кнопка на борту: { i, id, t }
    this.puffT = 0;
    this.points = storage.getPoints();
    this.hudPulse = 0;
    this.addCleanup(bus.on(EVENTS.POINTS_CHANGED, ({ points }) => { this.points = points; this.hudPulse = 1; }));

    // DOM — только крупная кнопка отправки; распаковка/упаковка — кнопки на бортах отделов (canvas)
    const buttons = [{ id: 'send', keyLabel: 'keyEnter', icon: 'tractor', variant: 'grey', size: 'wide', onPress: () => this.sendTractor() }];
    this.controls = new TouchControls(this.container, { joystick: false, layout: 'panel', buttons, moveHint: false });
    this.addCleanup(() => this.controls.destroy());

    this.listen(this.canvas, 'pointerdown', e => this.onPointerDown(e));
    this.listen(this.canvas, 'pointermove', e => this.onPointerMove(e));
    this.listen(this.canvas, 'pointerup', e => this.onPointerUp(e));
    this.listen(this.canvas, 'pointercancel', e => this.cancelDrag(e));
    this.listen(this.canvas, 'lostpointercapture', e => { if (this.drag && this.drag.id === e.pointerId) this.onPointerUp(e); });

    this.spawnRig();
    this.music('meadow');
  }

  /* ===================== жизненный цикл ===================== */
  pause() { super.pause(); this.cancelDrag(); }
  onLangChange() { this.controls.refreshTexts(); }

  onKeyDown(e) {
    if (this.phase !== 'load') { if (e.code === 'Enter') e.preventDefault(); return; }
    const k = e.code;
    if (k === 'Digit1' || k === 'Numpad1') this.select(0);
    else if (k === 'Digit2' || k === 'Numpad2') this.select(1);
    else if (k === 'Digit3' || k === 'Numpad3') this.select(2);
    else if (k === 'ArrowUp' || k === 'KeyW') { e.preventDefault(); this.quick('barn', 'crate'); }
    else if (k === 'ArrowDown' || k === 'KeyS') { e.preventDefault(); this.quick('comp', 'crate'); }
    else if (k === 'ArrowRight' || k === 'KeyD') { e.preventDefault(); this.quick('barn', 'fruit'); }
    else if (k === 'ArrowLeft' || k === 'KeyA') { e.preventDefault(); this.quick('comp', 'fruit'); }
    else if (k === 'KeyU') this.unpack();
    else if (k === 'KeyK') this.pack();
    else if (k === 'Enter' || k === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) this.sendTractor(); }
  }

  showHint(text, dur = 2.8) { this.hint = { text, t: 0, dur }; }
  setPhase(p) { this.phase = p; this.phaseT = 0; }

  /* ===================== тракторы ===================== */
  spawnRig() {
    const st = this.stage;
    const w = buildWave(st) || buildWave({ ...st, kind: 'ones', dirs: 'plus', pattern: null, tens: [2, 6], ones: [1, 5], add: { tens: [1, 2], ones: [1, 3] } });
    const crop = cropForWave(st, this.wave);
    this.crop = crop;
    this.rig = {
      s: S_START, crop, wave: this.wave,
      comps: w.comps.map(c => ({
        ...c, mistake: false, moves: 0, exact: false, pulse: 0, shake: 0,
        inCrates: 0, inLoose: 0, liftC: 0, liftL: 0,
      })),
    };
    // амбар пополняется к каждому трактору
    Object.assign(this.barn, { crates: w.barnCrates, loose: w.barnLoose, inCrates: 0, inLoose: 0, liftC: 0, liftL: 0 });
    this.setPhase('arrive');
    this.sound('tractorDrive', T.arrive);
    this.updateControls();
  }

  get comps() { return this.rig ? this.rig.comps : []; }

  arrivalHint() {
    const st = this.stage, dirs = new Set(this.comps.map(c => c.dir));
    let key;
    if (this.wave > 0) key = 'orch.hNextTractor';
    else if (this.kind === 'tens') key = dirs.has('+') ? 'orch.hStartTens' : 'orch.hStartMinus';
    else if (this.kind === 'cross') key = 'orch.hStartCross';
    else if (dirs.size > 1) key = 'orch.hStartMixed';
    else key = dirs.has('+') ? 'orch.hStartOnes' : 'orch.hStartOnesMinus';
    this.showHint(t(key), st.kind === 'tens' && this.wave === 0 ? 5 : 4);
  }

  /* ===================== значения ===================== */
  value(c) { return c.crates * 10 + c.loose; }
  /** Что видно на табличке: без поднятого пальцем предмета. */
  shownValue(c) { return c.crates * 10 + c.loose - c.liftC * 10 - c.liftL; }
  visCrates(c) { return Math.max(0, c.crates - c.inCrates - c.liftC); }
  visLoose(c) { return Math.max(0, c.loose - c.inLoose - c.liftL); }
  get readyCount() { return this.comps.filter(c => this.value(c) === c.target).length; }
  get allReady() { return !!this.rig && this.comps.every(c => this.value(c) === c.target); }
  canSend() { return this.phase === 'load' && this.allReady && !this.drag && !this.flyers.length; }

  /** Доступны ли кнопки на борту отдела. */
  canUnpack(c) { return !!c && this.regroup && this.phase === 'load' && this.visCrates(c) > 0 && c.loose + 10 <= MAX_LOOSE; }
  canPack(c) { return !!c && this.regroup && this.phase === 'load' && this.visLoose(c) >= 10 && c.crates < MAX_CRATES; }

  select(i) {
    if (this.sel !== i && this.phase === 'load') this.sound('click');
    this.sel = i;
    const c = this.comps[i];
    if (c) c.pulse = Math.max(c.pulse, 0.5);
  }

  /* ===================== позиции предметов ===================== */
  /** Вид предмета в месте: ящик — { kind:'crate', x, y, w, d, fh }, плод — { kind:'fruit', x, y, r }. */
  spotOf(place, type, index) {
    if (type === 'crate') {
      if (place.kind === 'comp') return { kind: 'crate', ...crateSlot(place.i, clamp(index, 0, MAX_CRATES - 1)) };
      return { kind: 'crate', ...barnCrateSlot(clamp(index, 0, BCRATE.cols * BCRATE.levels - 1)) };
    }
    if (place.kind === 'comp') return { kind: 'fruit', ...basketFruitPos(basketRect(place.i), clamp(index, 0, MAX_LOOSE - 1), FRUIT_R.comp), r: FRUIT_R.comp };
    return { kind: 'fruit', ...basketFruitPos(BARN_BASKET, clamp(index, 0, BARN_LOOSE_MAX - 1), FRUIT_R.barn), r: FRUIT_R.barn };
  }

  /* ===================== попадание пальцем ===================== */
  /** Что под точкой: кнопка на борту, источник предмета или отдел. */
  hitSource(p) {
    if (this.phase === 'load') {
      for (let i = 0; i < 3; i++) {
        const c = this.comps[i];
        if (this.regroup) {
          const b = compButtons(i);
          if (inRect(p, b.unpack, 4)) return { kind: 'btn', id: 'unpack', i };
          if (inRect(p, b.pack, 4)) return { kind: 'btn', id: 'pack', i };
        }
        if (inRect(p, basketArea(i)) && this.visLoose(c) > 0) return { kind: 'comp', i, type: 'fruit' };
        if (inRect(p, crateArea(i)) && this.visCrates(c) > 0) return { kind: 'comp', i, type: 'crate' };
        const r = compRect(i);
        if (inRect(p, { x: r.x, y: r.y - 10, w: r.w, h: r.h + 70 }) || inRect(p, boardRect(i), 6)) return { kind: 'compSel', i };
      }
    }
    if (inRect(p, { x: BARN_BASKET.x - 10, y: BARN_BASKET.y - 40, w: BARN_BASKET.w + 20, h: BARN_BASKET.h + 40 })) return { kind: 'barn', type: 'fruit' };
    if (inRect(p, BARN_CRATES_AREA, 6)) return { kind: 'barn', type: 'crate' };
    return null;
  }

  /** Куда бросили предмет. */
  hitTarget(p) {
    if (this.phase === 'load') {
      for (let i = 0; i < 3; i++) {
        const r = compRect(i);
        if (inRect(p, { x: r.x - 7, y: r.y - 30, w: r.w + 14, h: r.h + 110 }) || inRect(p, boardRect(i), 10)) return { kind: 'comp', i };
      }
    }
    if (inRect(p, BARN, 10)) return { kind: 'barn' };
    return null;
  }

  /* ===================== ввод ===================== */
  onPointerDown(e) {
    if (this.paused || this.drag || this.finished) return;
    if (this.phase !== 'load' && this.phase !== 'arrive') return;
    const p = this.toWorld(e);
    const src = this.hitSource(p);
    if (src && src.kind === 'btn') { e.preventDefault(); this.pressBtn(src.i, src.id); return; }
    this.drag = { id: e.pointerId, sx: p.x, sy: p.y, x: p.x, y: p.y, src, started: false };
    try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { /* нет захвата */ }
    e.preventDefault();
  }

  onPointerMove(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const p = this.toWorld(e);
    d.x = p.x; d.y = p.y;
    if (!d.started && d.src && d.src.type && Math.hypot(p.x - d.sx, p.y - d.sy) > 14) this.startDrag();
  }

  onPointerUp(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    try { this.canvas.releasePointerCapture(e.pointerId); } catch (_) { /* уже отпущен */ }
    if (d.started) this.dropDrag(d, { x: d.x, y: d.y });
    else if (d.src) this.tap(d.src);
  }

  cancelDrag() {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    if (d.started) this.unlift(d.src);
  }

  /** Поднять предмет из источника (пока только визуально). */
  startDrag() {
    const d = this.drag, s = d.src;
    if (this.phase !== 'load') { d.src = null; return; }
    if (s.kind === 'barn') {
      if (s.type === 'crate' && this.barn.crates - this.barn.inCrates <= 0) { this.showHint(t('orch.hBarnEmpty')); this.sound('nope'); d.src = null; return; }
      if (s.type === 'fruit' && this.barn.loose - this.barn.inLoose <= 0) { this.barnNoLoose(); d.src = null; return; }
      if (s.type === 'crate') this.barn.liftC++; else this.barn.liftL++;
    } else if (s.kind === 'comp') {
      const c = this.comps[s.i];
      if (s.type === 'crate') c.liftC++; else c.liftL++;
      this.select(s.i);
    }
    d.started = true;
    d.type = s.type;
    d.crop = this.crop;
    this.sound(s.type === 'crate' ? 'boxPick' : 'fruitPick');
  }

  unlift(s) {
    if (!s) return;
    if (s.kind === 'barn') { if (s.type === 'crate') this.barn.liftC = Math.max(0, this.barn.liftC - 1); else this.barn.liftL = Math.max(0, this.barn.liftL - 1); }
    else if (s.kind === 'comp') { const c = this.comps[s.i]; if (!c) return; if (s.type === 'crate') c.liftC = Math.max(0, c.liftC - 1); else c.liftL = Math.max(0, c.liftL - 1); }
  }

  dropDrag(d, at) {
    const s = d.src;
    const dst = this.hitTarget(at);
    this.unlift(s);
    const same = dst && dst.kind === s.kind && (dst.kind !== 'comp' || dst.i === s.i);
    if (!dst || same) { this.flyBack(s, at); return; }
    if (!this.move(s.type, s, dst, at)) this.flyBack(s, at);
  }

  /** Неудачный бросок — предмет плавно возвращается на место. */
  flyBack(s, at) {
    const type = s.type, b = this.barn;
    let dst, land;
    if (s.kind === 'barn') {
      dst = this.spotOf(s, type, type === 'crate' ? b.crates - 1 : b.loose - 1);
      if (type === 'crate') b.inCrates++; else b.inLoose++;
      land = () => { if (type === 'crate') b.inCrates = Math.max(0, b.inCrates - 1); else b.inLoose = Math.max(0, b.inLoose - 1); };
    } else {
      const c = this.comps[s.i];
      dst = this.spotOf(s, type, type === 'crate' ? c.crates - 1 : c.loose - 1);
      if (type === 'crate') c.inCrates++; else c.inLoose++;
      land = () => { if (type === 'crate') c.inCrates = Math.max(0, c.inCrates - 1); else c.inLoose = Math.max(0, c.inLoose - 1); };
    }
    this.fly(type, this.crop, this.dragSpot(type, at), dst, land, { quiet: true });
  }

  /** Вид предмета в руке (под пальцем). */
  dragSpot(type, at) {
    if (type === 'crate') return { kind: 'crate', x: at.x - 48, y: at.y - 40, w: 96, d: 40, fh: 30 };
    return { kind: 'fruit', x: at.x, y: at.y - 10, r: FRUIT_R.drag };
  }

  /** Тап без перетаскивания — быстрый перенос. */
  tap(s) {
    if (s.kind === 'compSel') { this.select(s.i); return; }
    if (s.kind === 'comp') { this.select(s.i); this.quick('comp', s.type); return; }
    if (s.kind === 'barn') this.quick('barn', s.type);
  }

  /** Кнопка на борту отдела: одно касание — сразу действие с этим отделом. */
  pressBtn(i, id) {
    this.select(i);
    this.btnPress = { i, id, t: 0.18 };
    if (id === 'unpack') this.unpack(); else this.pack();
  }

  /** Быстрый перенос между выбранным отделом и амбаром: from 'barn' → в отдел, 'comp' → из отдела. */
  quick(from, type) {
    if (this.phase !== 'load' || this.drag) return;
    const i = this.sel, c = this.comps[i];
    if (!c) return;
    if (from === 'barn') {
      if (type === 'crate' && this.barn.crates - this.barn.inCrates <= 0) { this.showHint(t('orch.hBarnEmpty')); this.sound('nope'); return; }
      if (type === 'fruit' && this.barn.loose - this.barn.inLoose <= 0) { this.barnNoLoose(); return; }
      const at = this.spotOf({ kind: 'barn' }, type, type === 'crate' ? this.barn.crates - 1 : this.barn.loose - 1);
      this.move(type, { kind: 'barn', type }, { kind: 'comp', i }, null, at);
    } else {
      if (type === 'crate' && this.visCrates(c) <= 0) { this.showHint(t('orch.hNoCrates')); this.sound('nope'); return; }
      if (type === 'fruit' && this.visLoose(c) <= 0) { this.showHint(t('orch.hNoLoose')); this.sound('nope'); return; }
      const at = this.spotOf({ kind: 'comp', i }, type, type === 'crate' ? c.crates - 1 : c.loose - 1);
      this.move(type, { kind: 'comp', i, type }, { kind: 'barn' }, null, at);
    }
  }

  barnNoLoose() {
    this.showHint(t(this.kind === 'tens' ? 'orch.hTensOnly' : this.regroup ? 'orch.hBarnNoLoose' : 'orch.hNoLoose'));
    this.sound('nope');
  }

  /* ===================== перенос предмета ===================== */
  /** Перенести один предмет type из src в dst. at — точка, откуда летит (палец),
      fromSpot — готовый вид источника (для тапа). Возвращает false, если положить нельзя. */
  move(type, src, dst, at, fromSpot) {
    if (dst.kind === 'comp' && this.phase !== 'load') return false;
    const crop = this.crop;
    // ёмкость назначения
    if (dst.kind === 'comp') {
      const c = this.comps[dst.i];
      if (type === 'crate' && c.crates >= MAX_CRATES) { this.showHint(t('orch.hCratesFull')); this.sound('nope'); c.shake = 0.4; return false; }
      if (type === 'fruit' && c.loose >= MAX_LOOSE) { this.showHint(t(this.regroup ? 'orch.hBasketFull' : 'orch.hCratesFull')); this.sound('nope'); c.shake = 0.4; return false; }
    }
    const from = fromSpot || (at ? this.dragSpot(type, at) : null);
    // снять из источника
    if (src.kind === 'comp') {
      const c = this.comps[src.i];
      if (type === 'crate') c.crates--; else c.loose--;
      c.moves++;
    } else {
      if (type === 'crate') this.barn.crates--; else this.barn.loose--;
    }
    // положить в назначение
    let to, land;
    const b = this.barn;
    if (dst.kind === 'comp') {
      const c = this.comps[dst.i];
      if (type === 'crate') { c.crates++; c.inCrates++; } else { c.loose++; c.inLoose++; }
      c.moves++;
      to = this.spotOf(dst, type, type === 'crate' ? c.crates - 1 : c.loose - 1);
      land = () => { if (type === 'crate') c.inCrates = Math.max(0, c.inCrates - 1); else c.inLoose = Math.max(0, c.inLoose - 1); };
      this.select(dst.i);
    } else if (type === 'fruit' && b.loose >= BARN_LOOSE_MAX) {
      // десятый плод в корзине амбара: все 10 упаковываются в ящик
      this.barnAutoPack(from);
      if (src.kind === 'comp') this.afterChange(src.i);
      return true;
    } else {
      if (type === 'crate') { b.crates++; b.inCrates++; } else { b.loose++; b.inLoose++; }
      to = this.spotOf(dst, type, type === 'crate' ? b.crates - 1 : b.loose - 1);
      land = () => { if (type === 'crate') b.inCrates = Math.max(0, b.inCrates - 1); else b.inLoose = Math.max(0, b.inLoose - 1); };
    }
    this.fly(type, crop, from || to, to, land);
    this.sound(type === 'crate' ? 'boxPick' : 'fruitPick');
    if (src.kind === 'comp') this.afterChange(src.i);
    if (dst.kind === 'comp' && !(src.kind === 'comp' && src.i === dst.i)) this.afterChange(dst.i);
    return true;
  }

  fly(type, crop, from, to, onLand, o = {}) {
    this.flyers.push({
      type, crop, from, to, onLand, t: 0, delay: o.delay || 0, quiet: !!o.quiet, pop: !!o.pop,
      dur: o.dur || (type === 'crate' ? T.flyCrate : T.fly) * (from === to ? 0.6 : 1),
    });
  }

  /** В корзине амбара 9 плодов и прилетает десятый: все 10 прыгают в новый ящик на стопке. */
  barnAutoPack(from) {
    const b = this.barn, crop = this.crop, fr = FRUIT_R.barn;
    const n = b.loose;                                   // 9 плодов в корзине
    b.loose = 0; b.inLoose = 0; b.liftL = 0;
    b.crates++; b.inCrates++;
    const slot = this.spotOf({ kind: 'barn' }, 'crate', b.crates - 1);
    const tx = j => slot.x + slot.w * (0.1 + (j % 5) * 0.2), ty = j => slot.y + slot.d * (j < 5 ? 0.3 : 0.7);
    const last = from || { kind: 'fruit', ...basketFruitPos(BARN_BASKET, 9, fr), r: fr };
    this.fly('fruit', crop, last, { kind: 'fruit', x: tx(9), y: ty(9), r: fr * 0.6 }, null, { dur: 0.44, quiet: true });
    for (let j = 0; j < n; j++) {
      const p = basketFruitPos(BARN_BASKET, n - 1 - j, fr);
      this.fly('fruit', crop, { kind: 'fruit', ...p, r: fr }, { kind: 'fruit', x: tx(j), y: ty(j), r: fr * 0.6 },
        null, { delay: 0.1 + j * 0.035, dur: 0.32, quiet: true });
    }
    this.fly('crate', crop, slot, slot, () => { b.inCrates = Math.max(0, b.inCrates - 1); }, { delay: 0.52, dur: 0.28, pop: true });
    this.fx.puff(BARN_BASKET.x + BARN_BASKET.w / 2, BARN_BASKET.y + 24, 5);
    this.sound('pack');
    this.showHint(t('orch.hBarnPacked'), 3.2);
    this.farmerMood('happy', 'check', 1.4);
  }

  /* ===================== распаковка и упаковка ===================== */
  unpack() {
    if (!this.regroup || this.phase !== 'load' || this.drag) return;
    const i = this.sel, c = this.comps[i];
    if (!c) return;
    if (this.visCrates(c) <= 0) { this.showHint(t('orch.hNoCrates')); this.sound('nope'); return; }
    if (c.loose + 10 > MAX_LOOSE) { this.showHint(t('orch.hBasketFull')); this.sound('nope'); c.shake = 0.4; return; }
    const from = this.spotOf({ kind: 'comp', i }, 'crate', c.crates - 1);
    const l0 = c.loose, fr = FRUIT_R.comp;
    c.crates--; c.loose += 10; c.inLoose += 10; c.moves++;
    const br = basketRect(i);
    this.fx.puff(from.x + from.w / 2, from.y + from.d / 2, 6);
    for (let j = 0; j < 10; j++) {
      const sx = from.x + from.w * (0.1 + (j % 5) * 0.2), sy = from.y + from.d * (j < 5 ? 0.3 : 0.7);
      const p = basketFruitPos(br, l0 + j, fr);
      this.fly('fruit', this.crop, { kind: 'fruit', x: sx, y: sy, r: fr * 0.6 }, { kind: 'fruit', ...p, r: fr },
        () => { c.inLoose = Math.max(0, c.inLoose - 1); }, { delay: j * 0.05, dur: 0.36, quiet: j % 3 !== 0 });
    }
    this.sound('unpack');
    this.showHint(t('orch.hUnpacked'), 2.6);
    this.afterChange(i);
  }

  pack() {
    if (!this.regroup || this.phase !== 'load' || this.drag) return;
    const i = this.sel, c = this.comps[i];
    if (!c) return;
    if (this.visLoose(c) < 10) { this.showHint(t('orch.hNeed10')); this.sound('nope'); return; }
    if (c.crates >= MAX_CRATES) { this.showHint(t('orch.hCratesFull')); this.sound('nope'); return; }
    const br = basketRect(i), fr = FRUIT_R.comp;
    const top = c.loose;
    c.loose -= 10; c.crates++; c.inCrates++; c.moves++;
    const slot = this.spotOf({ kind: 'comp', i }, 'crate', c.crates - 1);
    for (let j = 0; j < 10; j++) {
      const p = basketFruitPos(br, top - 1 - j, fr);
      const tx = slot.x + slot.w * (0.1 + (j % 5) * 0.2), ty = slot.y + slot.d * (j < 5 ? 0.3 : 0.7);
      this.fly('fruit', this.crop, { kind: 'fruit', ...p, r: fr }, { kind: 'fruit', x: tx, y: ty, r: fr * 0.6 },
        null, { delay: j * 0.04, dur: 0.3, quiet: true });
    }
    this.fly('crate', this.crop, slot, slot, () => { c.inCrates = Math.max(0, c.inCrates - 1); }, { delay: 0.42, dur: 0.25, pop: true });
    this.sound('pack');
    this.showHint(t('orch.hPacked'), 2.6);
    this.afterChange(i);
  }

  /* ===================== проверка отдела ===================== */
  afterChange(i) {
    const c = this.comps[i];
    if (!c) return;
    const v = this.value(c), wasExact = c.exact;
    c.exact = v === c.target;
    if (!c.mistake) {
      let key = null;
      if (this.strict) {
        if (c.dir === '+' && v > c.target) key = 'orch.hOver';
        else if (c.dir === '−' && v < c.target) key = 'orch.hUnder';
      } else {
        const lo = Math.min(c.start, c.target) - CROSS_WINDOW, hi = Math.max(c.start, c.target) + CROSS_WINDOW;
        if (v > hi || v < lo) key = 'orch.hFar';
      }
      if (key) {
        c.mistake = true;
        c.shake = 0.6;
        this.sound('nope');
        this.showHint(t(key, { n: i + 1, d: Math.abs(v - c.target) }), 3.2);
        this.farmerMood('neutral', 'cross', 1.4);
      }
    }
    if (c.exact && !wasExact) {
      c.pulse = 1;
      const r = compRect(i);
      this.fx.confetti(r.cx, r.y + 20, 14);
      if (this.allReady) {
        this.sound('fanfare');
        this.showHint(t('orch.hAllReady'), 4);
        this.farmerMood('wave', 'check', 3);
      } else {
        this.sound('chime');
        this.showHint(t('orch.hExact', { n: i + 1 }), 2.2);
        this.farmerMood('happy', 'check', 1.6);
      }
    }
    this.updateControls();
  }

  farmerMood(mood, icon, dur) { this.farmer = { mood, icon, t: dur }; }

  /* ===================== отправка ===================== */
  sendTractor() {
    if (this.phase !== 'load') return;
    if (!this.canSend()) {
      if (!this.allReady) { this.showHint(t('orch.hNotYet', { n: this.readyCount })); this.sound('nope'); }
      return;
    }
    const st = this.stage, reward = st.reward || 5;
    let ok = 0;
    this.comps.forEach((c, i) => {
      const good = !c.mistake;
      this.reportAnswer(good);
      this.history.push(good);
      if (good) { ok++; this.addPoints(reward); }
      const r = compRect(i);
      this.fx.floater(good ? '+' + reward : '✗', r.cx, r.y + 60, good ? '#FFD740' : '#FF8A80', 48);
    });
    // бонус за аккуратность: в каждой корзинке не больше 9 (лишние десятки упакованы)
    if (this.regroup && this.comps.every(c => c.loose <= 9)) {
      this.addPoints(3);
      this.showHint(t('orch.hTidy', { n: 3 }), 2.6);
    } else this.showHint(t('orch.sent'), 2);
    this.sound('tractorHorn');
    this.sound('tractorDrive', T.leave);
    this.fx.confetti(FARMER.x, FARMER.y - 200, ok * 8 + 6);
    this.oldRig = this.rig;
    this.oldRig.leaveT = 0;
    this.oldRig.s = S_PARK;
    this.rig = null;
    this.sel = 0;
    this.wave++;
    this.setPhase('leave');
    this.updateControls();
  }

  /* ===================== кадр ===================== */
  update(dt) {
    this.fx.update(dt);
    this.phaseT = (this.phaseT || 0) + dt;
    if (this.hint) { this.hint.t += dt; if (this.hint.t > this.hint.dur) this.hint = null; }
    this.hudPulse = Math.max(0, this.hudPulse - dt * 2);
    if (this.btnPress) { this.btnPress.t -= dt; if (this.btnPress.t <= 0) this.btnPress = null; }
    if (this.farmer.t > 0) { this.farmer.t -= dt; if (this.farmer.t <= 0) this.farmer = { mood: 'neutral', t: 0, icon: null }; }
    for (const c of this.comps) { c.pulse = Math.max(0, c.pulse - dt * 1.6); c.shake = Math.max(0, c.shake - dt); }

    // летящие предметы
    for (const f of this.flyers) {
      if (f.delay > 0) { f.delay -= dt; continue; }
      f.t += dt;
      if (f.t >= f.dur && !f.done) {
        f.done = true;
        f.onLand && f.onLand();
        if (!f.quiet) this.sound(f.type === 'crate' ? 'boxDrop' : 'fruitDrop');
      }
    }
    if (this.flyers.some(f => f.done)) this.flyers = this.flyers.filter(f => !f.done);

    // трактор
    if (this.phase === 'arrive' && this.rig) {
      const k = Math.min(1, this.phaseT / T.arrive);
      const prev = this.rig.s;
      this.rig.s = S_START + (S_PARK - S_START) * easeOutCubic(k);
      this.rig.speed = (this.rig.s - prev) / Math.max(dt, 1e-3);
      if (k >= 1) {
        this.rig.s = S_PARK; this.rig.speed = 0;
        this.setPhase('load');
        this.sound('thump');
        this.arrivalHint();
        this.updateControls();
      }
    }
    if (this.oldRig) {
      const o = this.oldRig;
      o.leaveT += dt;
      const k = Math.min(1, o.leaveT / T.leave);
      const prev = o.s;
      o.s = S_PARK + (S_GONE - S_PARK) * easeInCubic(k);
      o.speed = (o.s - prev) / Math.max(dt, 1e-3);
      if (k >= 1) this.oldRig = null;
    }
    if (this.phase === 'leave') {
      if (this.wave < this.waves && this.phaseT >= T.nextAfter && !this.oldRig) this.spawnRig();
      else if (this.wave >= this.waves && !this.oldRig) { this.setPhase('done'); this.complete(); }
    }

    // дым из трубы
    this.puffT -= dt;
    if (this.puffT <= 0) {
      for (const r of [this.rig, this.oldRig]) {
        if (!r) continue;
        const pose = rigPose(r.s).tractor;
        const px = pose.x + TRACTOR_PIPE.x * TRACTOR_SCALE, py = pose.y + TRACTOR_PIPE.y * TRACTOR_SCALE;
        if (px > -40 && px < 1640) this.fx.puff(px, py, Math.abs(r.speed || 0) > 30 ? 2 : 1, true);
      }
      this.puffT = (this.rig && Math.abs(this.rig.speed || 0) > 30) || this.oldRig ? 0.12 : 0.75;
    }
    this.updateControls();
  }

  updateControls() {
    if (!this.controls) return;
    const ready = this.canSend();
    const sub = ready || !this.rig || this.phase !== 'load' ? '' : t('orch.ready', { n: this.readyCount, m: 3 });
    this.controls.setButton('send', { label: t('orch.send'), sub, variant: ready ? 'green' : 'grey', enabled: ready, pulse: ready });
  }

  /* ===================== отрисовка ===================== */
  render() {
    this.beginFrame('#7DB446');
    renderOrchard(this);
    this.endFrame();
  }
}
