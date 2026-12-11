/* Локация «Склад»: герой носит ящики с паллет в зону погрузки по накладной
   водителя и вводит ответ на калькуляторе. Счёт строго до 20.

   Правила переноски:
   - в руках только один вид предметов, от 0 до 5 штук (WAREHOUSE_CONFIG.carryMax в stages.js);
   - зона погрузки 4×10 заполняется по столбцам (1–10, 11–20, …);
   - у паллеты «Взять» добавляет по одному ящику; ящики, взятые из зоны погрузки
     (возврат лишнего), у паллеты своего вида возвращаются всей стопкой;
   - у зоны погрузки ящики со склада выкладываются всей стопкой за одно нажатие;
     пустыми руками (или продолжая набирать из зоны) — «Взять» по одному. */

import { BaseActivity } from '../base_activity.js';
import { TouchControls } from '../../shared_gameplay/touch_controls.js';
import { PlayerController, CarryStack, readMoveVector } from '../../shared_gameplay/player_controller.js';
import { CalculatorModal } from '../../shared_gameplay/calculator_modal.js';
import { Effects } from '../../shared_gameplay/effects.js';
import { keyboard } from '../../core/device_input.js';
import { registerLocales, t, tr } from '../../core/i18n.js';
import { storage } from '../../core/storage.js';
import { bus, EVENTS } from '../../core/event_bus.js';
import { getTheme, DEFAULT_THEME } from '../../data/items.js';
import { approach, clamp, lerp, easeOutCubic, easeInCubic, easeInOut, dist, distToRect, pick } from '../../core/utils.js';
import { WAREHOUSE_LOCALES } from './locales.js';
import { WAREHOUSE_CONFIG, carryCapacityFor } from './stages.js';
import { LAYOUT as L, TIMINGS as T, TRUCK_COLORS, buildZone, palletLayout } from './layout.js';
import { makeOrder, checkOrder, hasMinus } from './order_generator.js';
import { renderWarehouse, drawFormula } from './warehouse_render.js';

registerLocales(WAREHOUSE_LOCALES);

export default class WarehouseActivity extends BaseActivity {
  async init() {
    this.createCanvas(1600, 900);
    const stage = this.stage;

    this.theme = getTheme(this.params.theme || DEFAULT_THEME);
    this.items = this.theme.items.slice(0, Math.min(8, stage.typesInPlay || 8));
    this.zoneGrid = buildZone(stage.zone || WAREHOUSE_CONFIG.zone);
    this.buildPallets();

    this.zone = [];                                   // [{ item, slot, pop }]
    this.carry = new CarryStack(carryCapacityFor(stage));
    this.player = new PlayerController({ speed: 340, accel: 2600, radius: 22 });
    this.player.setPosition(this.palletPlan.start.x, this.palletPlan.start.y);
    this.fx = new Effects();
    this.flying = []; this.fading = [];
    this.history = [];
    this.truckIndex = 0;
    this.round = null;
    this.hint = null;
    this.target = null;
    this.hudPulse = 0;
    this.minusHintShown = false;
    this.points = storage.getPoints();
    this.addCleanup(bus.on(EVENTS.POINTS_CHANGED, ({ points }) => { this.points = points; }));

    this.controls = new TouchControls(this.container, {
      joystick: true,
      buttons: [
        { id: 'submit', keyLabel: 'keyEnter', icon: 'truck', variant: 'blue', onPress: () => this.submitOrder() },
        { id: 'action', keyLabel: 'keySpace', icon: 'up', variant: 'green', size: 'big', onPress: () => this.pressAction() },
      ],
    });
    this.calc = new CalculatorModal(this.container, {
      maxDigits: stage.calcDigits || 2,
      title: () => t('wh.calcTitle'),
      question: () => t('wh.calcQ'),
      drawPrompt: (c, w, h, value, time) => {
        c.fillStyle = '#f3f6fb'; c.fillRect(0, 0, w, h);
        drawFormula(c, this.round.order, w / 2, h / 2, w - 30, { numSize: 76, iconSize: 74, gap: 14, box: { w: 128, h: 100, text: value } }, time);
      },
      onSubmit: v => this.finishOrder(v),
      onCancel: () => {},
    });
    this.addCleanup(() => { this.controls.destroy(); this.calc.destroy(); });

    this.startRound();
    this.showHint(t('wh.hLook'), 3);
    this.stepPhase = 0;
    this.music('cozy');
  }

  buildPallets() {
    // сетка паллет под число видов: все поддоны заполнены, лишние места повторяют первые виды
    const ps = L.palletSize;
    this.palletPlan = palletLayout(this.items.length);
    this.pallets = this.palletPlan.pallets.map((p, i) => ({
      x: p.x, y: p.y,
      rect: { x: p.x - ps.w / 2, y: p.y - ps.h / 2, w: ps.w, h: ps.h },
      item: this.items[i % this.items.length],
      glow: 0,
    }));
  }

  /* ===================== жизненный цикл ===================== */
  pause() {
    super.pause();
    if (this.calc?.isOpen) this.calc.close();
    this.controls?.resetJoystick();
    this.player?.stop();
  }

  onLangChange() { this.controls.refreshTexts(); }

  onKeyDown(e) {
    if (e.repeat || this.calc.isOpen) return;
    if (e.code === 'Space') this.pressAction();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') this.submitOrder();
  }

  /* ===================== раунды ===================== */
  startRound() {
    this.round = {
      phase: 'arriving', t: 0,
      order: makeOrder(this.stage, this.items, this.round && this.round.order),
      result: null, mood: 'neutral',
      truckY: L.truck.startY,
      driverT: 0, bubbleT: 0, rampT: 0,
      color: pick(TRUCK_COLORS),
      number: this.truckIndex + 1,
    };
    this.sound('engine');
  }

  setPhase(p) { this.round.phase = p; this.round.t = 0; }

  showHint(text, dur) { this.hint = { text, t: 0, dur: dur || 2.2 }; }

  zoneLocked() {
    const r = this.round;
    return r && (r.phase === 'loading' || r.phase === 'result' || r.phase === 'driverIn' || r.phase === 'leaving');
  }

  findTarget() {
    const p = this.player, z = this.zoneGrid;
    let best = null, bestD = Infinity;
    const dz = distToRect(p.x, p.y, z);
    if (dz <= 30) { best = { kind: 'zone' }; bestD = dz; }
    for (const pal of this.pallets) {
      if (!pal.item) continue;
      const d = distToRect(p.x, p.y, pal.rect);
      if (d <= L.interactRange && d < bestD) { best = { kind: 'pallet', pallet: pal }; bestD = d; }
    }
    return best;
  }

  itemName(item) { return tr(item.names); }

  /** Что сделает кнопка действия сейчас. label — ключ перевода. */
  resolveAction() {
    const tg = this.target, c = this.carry, n = c.count, cap = c.capacity;
    const type = c.type;
    if (!tg) {
      return {
        kind: 'none', label: n ? 'wh.put' : 'wh.take',
        hint: n ? (c.source === 'zone' ? t('wh.hToPallet', { item: this.itemName(type) }) : t('wh.hToZone')) : t('wh.hGoPallet'),
      };
    }
    if (tg.kind === 'pallet') {
      const it = tg.pallet.item;
      if (!n) return { kind: 'takePallet', label: 'wh.take' };
      if (type.id !== it.id) {
        return {
          kind: 'blocked', label: 'wh.take',
          hint: c.source === 'zone' ? t('wh.hRightPallet', { item: this.itemName(type) }) : t('wh.hBusy', { item: this.itemName(type) }),
        };
      }
      if (c.source === 'zone') return { kind: 'returnAll', label: 'wh.ret' };
      if (n >= cap) return { kind: 'blocked', label: 'wh.take', hint: t('wh.hFull') };
      return { kind: 'takePallet', label: 'wh.take' };
    }
    if (this.zoneLocked()) return { kind: 'blocked', label: n ? 'wh.put' : 'wh.take', hint: t('wh.hLoading') };
    if (!n) {
      return this.zone.length ? { kind: 'takeZone', label: 'wh.take' } : { kind: 'blocked', label: 'wh.take', hint: t('wh.hZoneEmpty') };
    }
    if (c.source === 'zone' && n < cap && this.zone.some(z => z.item.id === type.id)) return { kind: 'takeZone', label: 'wh.take' };
    if (this.zone.length >= this.zoneGrid.capacity) return { kind: 'blocked', label: 'wh.put', hint: t('wh.hZoneFull') };
    return { kind: 'putAll', label: 'wh.put' };
  }

  pressAction() {
    if (this.paused || this.finished || this.calc.isOpen) return;
    const a = this.resolveAction();
    const tg = this.target, p = this.player, c = this.carry;
    switch (a.kind) {
      case 'none':
      case 'blocked':
        this.sound('nope'); this.showHint(a.hint);
        return;
      case 'takePallet':
        c.push(tg.pallet.item, 'pallet');
        p.kick(); this.sound('boxPick', c.count);
        return;
      case 'returnAll': {
        const n = c.count;
        c.clear();
        p.kick(); this.sound('boxDrop');
        this.fx.floater(t('wh.hReturned', { n }), tg.pallet.x, tg.pallet.y - 90, '#fff', 28);
        return;
      }
      case 'takeZone': {
        const want = c.isEmpty ? null : c.type.id;
        let bi = -1, bd = Infinity;
        this.zone.forEach((z, i) => {
          if (want && z.item.id !== want) return;
          const sp = this.zoneGrid.slots[z.slot];
          const d = dist(sp.x, sp.y, p.x, p.y);
          if (d < bd) { bd = d; bi = i; }
        });
        if (bi < 0) return;
        c.push(this.zone.splice(bi, 1)[0].item, 'zone');
        p.kick(); this.sound('boxPick', c.count);
        return;
      }
      case 'putAll': {
        const used = new Set(this.zone.map(z => z.slot));
        const free = [];
        for (let i = 0; i < this.zoneGrid.capacity; i++) if (!used.has(i)) free.push(i);
        const k = Math.min(free.length, c.count);
        for (let i = 0; i < k; i++) this.zone.push({ item: c.pop(), slot: free[i], pop: -i * 0.12 });
        if (!c.isEmpty) this.showHint(t('wh.hZoneFull'));
        p.kick(); this.sound('boxDrop');
        return;
      }
    }
  }

  /** «Отдать заказ» → калькулятор для ввода ответа. */
  submitOrder() {
    if (this.paused || this.finished || this.calc.isOpen) return;
    const r = this.round;
    if (!r) return;
    if (r.phase !== 'waiting') {
      if (r.phase === 'arriving' || r.phase === 'driverOut' || r.phase === 'gap') { this.sound('nope'); this.showHint(t('wh.hWaitTruck')); }
      return;
    }
    if (!this.zone.length) { this.sound('nope'); this.showHint(t('wh.hZoneFirst')); return; }
    this.player.stop();
    this.controls.resetJoystick();
    this.calc.open();
  }

  /** Итоговая проверка: верны и ящики в зоне, и введённое число. */
  finishOrder(answer) {
    const r = this.round;
    if (!r || r.phase !== 'waiting') return;
    const itemsOk = checkOrder(r.order, this.zone);
    const answerOk = answer === r.order.total;
    const ok = itemsOk && answerOk;
    r.result = ok ? 'ok' : 'fail';
    r.answer = answer;
    this.history.push(ok);
    this.reportAnswer(ok);
    const ds = L.driver.stand;

    if (ok) {
      const reward = this.stage.reward || 10;
      this.addPoints(reward);
      this.hudPulse = 1;
      r.mood = 'happy';
      this.fx.floater('+' + reward, ds.x + 60, ds.y - 130, '#ffd740', 56);
      this.fx.confetti(ds.x + 20, ds.y - 100, 50);
      const tx = L.truck.x + 10, ty = L.truck.parkY + 140;
      this.zone.slice().sort((a, b) => a.slot - b.slot).forEach((z, i) => {
        const sp = this.zoneGrid.slots[z.slot];
        this.flying.push({ item: z.item, x0: sp.x, y0: sp.y, x1: tx, y1: ty, t: -i * T.loadStagger, dur: T.loadFlight });
      });
      this.zone = [];
      this.setPhase('loading');
      this.sound('deliver');
    } else {
      r.mood = 'angry';
      this.fx.floater(itemsOk ? t('wh.wrongAnswer') : t('wh.wrongItems'), ds.x + 90, ds.y - 130, '#ff5252', 40);
      this.fading = this.zone.map(z => { const sp = this.zoneGrid.slots[z.slot]; return { item: z.item, x: sp.x, y: sp.y, t: 0 }; });
      this.zone = [];
      this.setPhase('result');
      this.sound('fail');
    }
  }

  driverState() {
    const r = this.round;
    if (!r || r.driverT <= 0) return null;
    const a = L.driver.door, b = L.driver.stand, k = easeInOut(r.driverT);
    const moving = (r.phase === 'driverOut' || r.phase === 'driverIn') && r.driverT > 0 && r.driverT < 1;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const dir = r.phase === 'driverIn' ? -1 : 1;
    return {
      x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k),
      moving, walkT: this.time, time: this.time,
      fx: moving ? dir * dx / d : 0.3,
      outfit: 'driver',
      mood: r.mood, scale: 1.08,
    };
  }

  /* ===================== обновление ===================== */
  update(dt) {
    if (this.calc.isOpen) this.player.stop();
    else {
      const v = readMoveVector(keyboard, this.controls.vector);
      const f = L.floor, r = this.player.cfg.radius;
      this.player.update(dt, v, {
        obstacles: this.pallets.map(p => p.rect).concat(L.racks),
        bounds: { minX: f.x + r, maxX: f.x + f.w - r, minY: f.y + 34, maxY: f.y + f.h - 8 },
      });
      // мягкие шаги — в такт анимации ходьбы героя (полупериод sin(walkT·14))
      const ph = Math.floor(this.player.walkT * 14 / Math.PI);
      if (this.player.moving && ph !== this.stepPhase) this.sound('step', ph & 1);
      this.stepPhase = ph;
    }
    this.target = this.findTarget();
    this.pallets.forEach(p => { p.glow = approach(p.glow, this.target && this.target.pallet === p ? 1 : 0, dt * 6); });
    this.zone.forEach(z => { z.pop = approach(z.pop, 1, dt * 5); });
    this.updateRound(dt);
    this.updateFlying(dt);
    this.fading.forEach(f => { f.t += dt; });
    this.fading = this.fading.filter(f => f.t < 0.7);
    this.fx.update(dt);
    if (this.hint) { this.hint.t += dt; if (this.hint.t > this.hint.dur) this.hint = null; }
    this.hudPulse = approach(this.hudPulse, 0, dt * 2);
    this.updateControls();
  }

  updateControls() {
    const act = this.resolveAction();
    const down = act.label !== 'wh.take';
    const canAct = act.kind !== 'none' && act.kind !== 'blocked';
    this.controls.setButton('action', {
      label: t(act.label),
      icon: act.label === 'wh.ret' ? 'back' : down ? 'down' : 'up',
      variant: down ? 'orange' : 'green',
      pulse: canAct,
    });
    const r = this.round;
    const canSubmit = !!r && r.phase === 'waiting';
    this.controls.setButton('submit', {
      label: t('wh.submit'), enabled: canSubmit, pulse: canSubmit && this.zone.length > 0,
    });
  }

  updateRound(dt) {
    const r = this.round;
    if (!r) return;
    r.t += dt;
    const showBubble = r.phase === 'waiting' || r.phase === 'loading' || r.phase === 'result' || r.phase === 'driverIn';
    r.bubbleT = approach(r.bubbleT, showBubble ? 1 : 0, dt * (showBubble ? 3 : 5));
    const rampOn = r.phase !== 'arriving' && r.phase !== 'leaving' && r.phase !== 'gap';
    r.rampT = approach(r.rampT, rampOn ? 1 : 0, dt * 4);

    switch (r.phase) {
      case 'arriving': {
        const k = clamp(r.t / T.truckArrive, 0, 1);
        r.truckY = lerp(L.truck.startY, L.truck.parkY, easeOutCubic(k));
        if (Math.random() < dt * 10) this.fx.puff(L.truck.x, r.truckY - 4, 1, false);
        if (k >= 1) { this.setPhase('driverOut'); this.sound('horn'); }
        break;
      }
      case 'driverOut':
        r.driverT = clamp(r.t / T.driverWalk, 0, 1);
        if (r.driverT >= 1) {
          this.setPhase('waiting'); this.sound('paper');
          if (hasMinus(r.order) && !this.minusHintShown) { this.minusHintShown = true; this.showHint(t('wh.hMinus'), 4); }
        }
        break;
      case 'loading':
        if (!this.flying.length && r.t > 0.2) this.setPhase('result');
        break;
      case 'result':
        if (r.t >= T.resultHold) this.setPhase('driverIn');
        break;
      case 'driverIn':
        r.driverT = 1 - clamp(r.t / T.driverWalk, 0, 1);
        if (r.driverT <= 0) { this.setPhase('leaving'); this.sound('engine'); }
        break;
      case 'leaving': {
        const dur = r.result === 'ok' ? T.truckLeave : T.truckLeaveAngry;
        const k = clamp(r.t / dur, 0, 1);
        r.truckY = lerp(L.truck.parkY, L.truck.exitY, easeInCubic(k));
        const angry = r.result !== 'ok';
        if (Math.random() < dt * (angry ? 30 : 10)) this.fx.puff(L.truck.x + (Math.random() - 0.5) * 60, r.truckY - 4, angry ? 2 : 1, angry);
        if (k >= 1) this.setPhase('gap');
        break;
      }
      case 'gap':
        if (r.t >= T.nextTruckDelay) {
          this.truckIndex++;
          if (this.truckIndex >= this.stage.orders) { this.round = null; this.finishStage(); }
          else this.startRound();
        }
        break;
    }
  }

  finishStage() {
    this.carry.clear();
    this.complete();
  }

  updateFlying(dt) {
    for (const f of this.flying) {
      f.t += dt;
      if (f.t >= f.dur && !f.done) {
        f.done = true;
        this.sound('thump');
        this.fx.puff(f.x1, f.y1, 2, false);
      }
    }
    this.flying = this.flying.filter(f => !f.done);
  }

  /* ===================== отрисовка ===================== */
  render() {
    this.beginFrame('#DDD8D0');
    renderWarehouse(this);
    this.endFrame();
  }
}
