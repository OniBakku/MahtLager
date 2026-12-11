/* Профессия «Фруктовый сад»: десятки и единицы, сложение и вычитание до 100.

   Слева въезжает красный трактор с тремя прицепами, у каждого свой урожай (тройка — в crops.js).
   Над прицепом — табло «[плод] Сейчас X → Цель Y» и плашка ±N. В прицепе — высокие реечные
   ящики «10» (стопками) и лоток поштучных плодов. Когда трактор встал, опускаются пандусы.

   Фермер (герой в соломенной шляпе) ходит по двору: джойстик / WASD / стрелки, или тап/клик
   по месту — он сам дойдёт. Под каждым прицепом — склад того же урожая (ящики и лоток ≤ 9).
     • ВЗЯТЬ (E / Пробел) — один ящик или один плод: со склада или из прицепа, у которого стоит.
       В руках до 3 ящиков ИЛИ до 9 плодов; десятый плод — и корзинка в руках становится ящиком
       (10 единиц = 1 десяток).
     • ПОЛОЖИТЬ (Q / Пробел) — по одному: ящик в стопки, плод в лоток. Урожай должен совпадать.
       На складе десятый плод в лотке сам упаковывается в ящик.
     • Этапы с переходом через десяток: ящик, положенный в ЛОТОК прицепа, высыпается —
       +10 единиц («ВЫСЫПАТЬ»); кнопка «плоды → ящик» на пандусе (или K) упаковывает 10 плодов
       лотка в ящик прицепа.
     • Enter / «ОТПРАВИТЬ ТРАКТОР» — когда во всех трёх прицепах число равно цели.
   Каждое нажатие — ровно одна единица или один десяток: ребёнок считает действием.

   Ошибка прицепа:
     • этапы 1–20 — «перебор»: '+' ушёл выше цели или '−' ниже цели;
     • этапы с переходом через десяток (kind 'cross') — «лишний десяток»: число ушло за отрезок
       [старт…цель] больше чем на 9. Число ходов не штрафуется. */

import { BaseActivity } from '../base_activity.js';
import { TouchControls } from '../../shared_gameplay/touch_controls.js';
import { PlayerController, readMoveVector } from '../../shared_gameplay/player_controller.js';
import { Effects } from '../../shared_gameplay/effects.js';
import { keyboard } from '../../core/device_input.js';
import { registerLocales, t, tr } from '../../core/i18n.js';
import { storage } from '../../core/storage.js';
import { bus, EVENTS } from '../../core/event_bus.js';
import { approach, clamp, easeOutCubic, easeInCubic } from '../../core/utils.js';
import { ORCHARD_LOCALES } from './locales.js';
import { buildWave, MAX_CRATES, MAX_LOOSE, BARN_LOOSE_MAX } from './orchard_task.js';
import { CROPS, gardenOf } from './crops.js';
import {
  TIMINGS as T, S_START, S_PARK, S_GONE, TRACTOR_SCALE, TRACTOR_C, rigShift, trailerX, TRAILER, BED,
  trailerCrate, trailerTray, trayFruitPos, storeCrate, storeTray, packButton,
  SPLIT, YARD, REACH, FRUIT_R,
} from './layout.js';
import { TRACTOR_PIPE } from '../../../assets/drawers/orchard_art.js';
import { renderOrchard } from './orchard_render.js';

registerLocales(ORCHARD_LOCALES);

const CROSS_WINDOW = 9;          // на этапах 'cross' можно отойти от отрезка старт…цель не больше чем на 9
export const CARRY_MAX = { crate: 3, fruit: 9 };

const inRect = (p, r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

export default class OrchardActivity extends BaseActivity {
  async init() {
    this.createCanvas(1600, 900);
    this.canvas.style.touchAction = 'none';
    this.fx = new Effects();
    const st = this.stage;
    this.garden = gardenOf(st);
    this.crops = this.garden.trio.slice();
    this.kind = st.kind || 'ones';
    this.regroup = this.kind === 'cross';
    this.strict = !this.regroup;
    this.waves = Math.max(2, st.waves || 2);
    this.wave = 0;
    this.history = [];
    this.rig = null;
    this.oldRig = null;
    this.stores = [0, 1, 2].map(() => ({ crates: 0, loose: 0, inC: 0, inL: 0, glow: 0 }));
    this.carry = null;                    // { type: 'crate' | 'fruit', crop, n, inN }
    this.flyers = [];
    this.target = null;                   // { kind: 'trailer' | 'store', i, part: 'crates' | 'tray' }
    this.walkTo = null;
    this.hint = null;
    this.heroMood = null;
    this.btnPress = null;
    this.puffT = 0;
    this.stepPhase = 0;
    this.player = new PlayerController({ speed: 390, accel: 2800, radius: 22 });
    this.player.setPosition(650, 560);
    this.points = storage.getPoints();
    this.hudPulse = 0;
    this.addCleanup(bus.on(EVENTS.POINTS_CHANGED, ({ points }) => { this.points = points; this.hudPulse = 1; }));

    this.controls = new TouchControls(this.container, {
      joystick: true, layout: 'panel', moveHintTouch: false,
      joyZone: { w: '30%', h: '40%' }, joyGhost: true,   // выше и правее — касание сцены: идти, кнопка на пандусе
      buttons: [
        { id: 'take', keyLabel: 'orch.keyTake', icon: 'up', variant: 'green', size: 'round', onPress: () => this.take() },
        { id: 'put', keyLabel: 'orch.keyPut', icon: 'down', variant: 'orange', size: 'round', onPress: () => this.put() },
        { id: 'send', keyLabel: 'keyEnter', icon: 'tractor', variant: 'grey', size: 'wide', onPress: () => this.sendTractor() },
      ],
    });
    this.addCleanup(() => this.controls.destroy());
    this.listen(this.canvas, 'pointerdown', e => this.onPointerDown(e));

    this.spawnRig();
    this.music('meadow');
  }

  /* ===================== жизненный цикл ===================== */
  pause() { super.pause(); this.controls?.resetJoystick(); this.player?.stop(); this.walkTo = null; }
  onLangChange() { this.controls.refreshTexts(); }

  onKeyDown(e) {
    const k = e.code;
    if (k === 'Enter' || k === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) this.sendTractor(); return; }
    if (e.repeat) return;
    if (k === 'KeyE') this.take();
    else if (k === 'KeyQ') this.put();
    else if (k === 'Space') { e.preventDefault(); if (this.checkPut().ok) this.put(); else this.take(); }
    else if (k === 'KeyK') this.pack(this.target && this.target.kind === 'trailer' ? this.target.i : this.comps.findIndex(c => this.visLoose(c) >= 10));
  }

  showHint(text, dur = 2.8) { this.hint = { text, t: 0, dur }; }
  setPhase(p) { this.phase = p; this.phaseT = 0; }
  cropName(i, cap = false) { const s = tr(CROPS[this.crops[i]].name); return cap ? s[0].toUpperCase() + s.slice(1) : s; }

  /* ===================== тракторы ===================== */
  spawnRig() {
    const st = this.stage;
    const w = buildWave(st) || buildWave({ ...st, kind: 'ones', dirs: 'plus', pattern: null, tens: [2, 6], ones: [1, 5], add: { tens: [1, 2], ones: [1, 3] } });
    this.rig = {
      s: S_START, speed: 0, rampT: 0,
      comps: w.comps.map(c => ({ ...c, mistake: false, exact: false, pulse: 0, shake: 0, inC: 0, inL: 0, glow: 0 })),
    };
    // склады пополняются к каждому трактору
    w.comps.forEach((c, i) => Object.assign(this.stores[i], { crates: c.store.crates, loose: c.store.loose, inC: 0, inL: 0 }));
    this.setPhase('arrive');
    this.sound('tractorDrive', T.arrive);
  }

  get comps() { return this.rig ? this.rig.comps : []; }

  arrivalHint() {
    const dirs = new Set(this.comps.map(c => c.dir));
    let key;
    if (this.wave > 0) key = 'orch.hNextTractor';
    else if (this.kind === 'tens') key = dirs.has('+') ? 'orch.hStartTens' : 'orch.hStartMinus';
    else if (this.kind === 'cross') key = 'orch.hStartCross';
    else if (dirs.size > 1) key = 'orch.hStartMixed';
    else key = dirs.has('+') ? 'orch.hStartOnes' : 'orch.hStartOnesMinus';
    this.showHint(t(key), this.wave === 0 ? 5.5 : 3);
  }

  /* ===================== значения ===================== */
  value(c) { return c.crates * 10 + c.loose; }
  visCrates(c) { return Math.max(0, c.crates - c.inC); }
  visLoose(c) { return Math.max(0, c.loose - c.inL); }
  get readyCount() { return this.comps.filter(c => this.value(c) === c.target).length; }
  get allReady() { return !!this.rig && this.comps.every(c => this.value(c) === c.target); }
  canSend() { return this.phase === 'load' && this.allReady && !this.flyers.length; }
  canPack(i) { const c = this.comps[i]; return !!c && this.regroup && this.phase === 'load' && this.visLoose(c) >= 10 && c.crates < MAX_CRATES; }

  /* ===================== где стоит фермер ===================== */
  findTarget() {
    const p = this.player;
    for (let i = 0; i < 3; i++) {
      const x0 = trailerX(i);
      if (p.x < x0 - 6 || p.x > x0 + TRAILER.w + 6) continue;
      const part = p.x < x0 + SPLIT ? 'crates' : 'tray';
      if (p.y <= REACH.trailerMaxY && this.rig && this.phase === 'load') return { kind: 'trailer', i, part };
      if (p.y >= REACH.storeMinY) return { kind: 'store', i, part };
    }
    return null;
  }

  /** Прицеп или склад цели: { crates, loose, inC, inL }. */
  holder(tg) { return tg.kind === 'trailer' ? this.comps[tg.i] : this.stores[tg.i]; }

  /** Можно ли взять — без побочных эффектов. { ok, hint } */
  checkTake() {
    const tg = this.target, cr = this.carry;
    if (!tg) return { ok: false, hint: 'orch.hGoCloser' };
    const h = this.holder(tg), crop = this.crops[tg.i];
    if (tg.part === 'crates') {
      if (this.visCrates(h) <= 0) return { ok: false, hint: tg.kind === 'trailer' ? 'orch.hNoCrates' : 'orch.hStoreNoCrates' };
      if (cr && (cr.type !== 'crate' || cr.crop !== crop)) return { ok: false, hint: 'orch.hHandsBusy' };
      if (cr && cr.n >= CARRY_MAX.crate) return { ok: false, hint: 'orch.hHandsFull' };
      return { ok: true };
    }
    if (this.visLoose(h) <= 0) return { ok: false, hint: tg.kind === 'trailer' ? 'orch.hNoLoose' : (this.kind === 'tens' ? 'orch.hTensOnly' : 'orch.hStoreNoLoose') };
    if (cr && (cr.type !== 'fruit' || cr.crop !== crop)) return { ok: false, hint: 'orch.hHandsBusy' };
    return { ok: true };
  }

  /** Можно ли положить. { ok, hint, params, pour } — pour: ящик высыплется в лоток прицепа. */
  checkPut() {
    const tg = this.target, cr = this.carry;
    if (!cr) return { ok: false, hint: 'orch.hEmptyHands' };
    if (!tg) return { ok: false, hint: 'orch.hGoCloser' };
    if (cr.crop !== this.crops[tg.i]) return { ok: false, hint: 'orch.hWrongCrop', params: { crop: this.cropName(tg.i) } };
    if (tg.kind === 'store') return { ok: true };
    const h = this.holder(tg);
    if (cr.type === 'crate') {
      if (tg.part === 'tray' && this.regroup) {
        if (h.loose + 10 > MAX_LOOSE) return { ok: false, hint: 'orch.hTrayFull' };
        return { ok: true, pour: true };
      }
      if (h.crates >= MAX_CRATES) return { ok: false, hint: 'orch.hCratesFull' };
      return { ok: true };
    }
    if (h.loose >= MAX_LOOSE) return { ok: false, hint: 'orch.hTrayFull' };
    return { ok: true };
  }

  /* ===================== ВЗЯТЬ / ПОЛОЖИТЬ ===================== */
  take() {
    if (this.paused || this.phase === 'done') return;
    const chk = this.checkTake();
    if (!chk.ok) { this.showHint(t(chk.hint)); this.sound('nope'); return; }
    const tg = this.target, h = this.holder(tg), crop = this.crops[tg.i];
    const isTrailer = tg.kind === 'trailer';
    this.player.kick();
    if (tg.part === 'crates') {
      const from = this.spotCrate(tg, h.crates - 1);
      h.crates--;
      if (!this.carry) this.carry = { type: 'crate', crop, n: 0, inN: 0 };
      const cr = this.carry;
      cr.n++; cr.inN++;
      this.fly('crate', crop, from, this.handSpot('crate'), () => { cr.inN = Math.max(0, cr.inN - 1); });
      this.sound('boxPick');
    } else {
      const tray = isTrailer ? trailerTray(tg.i) : storeTray(tg.i);
      const from = { kind: 'fruit', ...trayFruitPos(tray, h.loose - 1, FRUIT_R.tray), r: FRUIT_R.tray };
      h.loose--;
      if (this.carry && this.carry.n >= CARRY_MAX.fruit) {
        // десятый плод: корзинка в руках становится ящиком — 10 единиц = 1 десяток
        this.carry = { type: 'crate', crop, n: 1, inN: 0 };
        this.fx.puff(this.player.x, this.player.y - 140, 5);
        this.sound('pack');
        this.showHint(t('orch.hPackedHands'), 3);
      } else {
        if (!this.carry) this.carry = { type: 'fruit', crop, n: 0, inN: 0 };
        const cr = this.carry;
        cr.n++; cr.inN++;
        this.fly('fruit', crop, from, this.handSpot('fruit'), () => { cr.inN = Math.max(0, cr.inN - 1); });
        this.sound('fruitPick');
      }
    }
    if (isTrailer) this.afterChange(tg.i);
  }

  put() {
    if (this.paused || this.phase === 'done') return;
    const chk = this.checkPut();
    if (!chk.ok) { this.showHint(t(chk.hint, chk.params)); this.sound('nope'); return; }
    const tg = this.target, h = this.holder(tg), cr = this.carry, crop = cr.crop;
    const isTrailer = tg.kind === 'trailer';
    const tray = isTrailer ? trailerTray(tg.i) : storeTray(tg.i);
    this.player.kick();
    const hand = this.handSpot(cr.type);
    cr.n--;
    if (cr.n <= 0) this.carry = null;
    if (cr.type === 'crate') {
      if (chk.pour) {
        // высыпать ящик в лоток: 1 десяток = 10 единиц
        const l0 = h.loose;
        h.loose += 10; h.inL += 10;
        this.fx.puff(hand.x + hand.w / 2, hand.y + 20, 5);
        for (let j = 0; j < 10; j++) {
          const p = trayFruitPos(tray, l0 + j, FRUIT_R.tray);
          this.fly('fruit', crop, { kind: 'fruit', x: hand.x + hand.w * (0.2 + (j % 5) * 0.15), y: hand.y + 6, r: FRUIT_R.tray },
            { kind: 'fruit', ...p, r: FRUIT_R.tray }, () => { h.inL = Math.max(0, h.inL - 1); }, { delay: j * 0.045, dur: 0.36, quiet: j % 3 !== 0 });
        }
        this.sound('unpack');
        this.showHint(t('orch.hUnpacked'), 2.6);
      } else {
        h.crates++; h.inC++;
        this.fly('crate', crop, hand, this.spotCrate(tg, h.crates - 1), () => { h.inC = Math.max(0, h.inC - 1); });
        this.sound('boxPick');
      }
    } else if (!isTrailer && h.loose >= BARN_LOOSE_MAX) {
      this.storeAutoPack(tg.i, hand);
    } else {
      h.loose++; h.inL++;
      const p = trayFruitPos(tray, h.loose - 1, FRUIT_R.tray);
      this.fly('fruit', crop, hand, { kind: 'fruit', ...p, r: FRUIT_R.tray }, () => { h.inL = Math.max(0, h.inL - 1); });
      this.sound('fruitPick');
    }
    if (isTrailer) this.afterChange(tg.i);
  }

  /** На складе 9 плодов в лотке и кладут десятый: все 10 прыгают в новый ящик на стопке. */
  storeAutoPack(i, hand) {
    const s = this.stores[i], crop = this.crops[i], tray = storeTray(i), r = FRUIT_R.tray;
    const n = s.loose;
    s.loose = 0; s.inL = 0;
    s.crates++; s.inC++;
    const slot = this.spotCrate({ kind: 'store', i }, s.crates - 1);
    const tx = j => slot.x + slot.w * (0.15 + (j % 5) * 0.17), ty = slot.y + slot.d * 0.5;
    this.fly('fruit', crop, hand, { kind: 'fruit', x: tx(9), y: ty, r: r * 0.7 }, null, { dur: 0.42, quiet: true });
    for (let j = 0; j < n; j++) {
      const p = trayFruitPos(tray, n - 1 - j, r);
      this.fly('fruit', crop, { kind: 'fruit', ...p, r }, { kind: 'fruit', x: tx(j), y: ty, r: r * 0.7 }, null, { delay: 0.1 + j * 0.035, dur: 0.32, quiet: true });
    }
    this.fly('crate', crop, slot, slot, () => { s.inC = Math.max(0, s.inC - 1); }, { delay: 0.5, dur: 0.28, pop: true });
    this.fx.puff(tray.x + tray.w / 2, tray.y + 20, 5);
    this.sound('pack');
    this.showHint(t('orch.hStorePacked'), 3);
  }

  /** Кнопка «плоды → ящик»: 10 плодов лотка прицепа i становятся ящиком в его стопках. */
  pack(i) {
    if (i == null || i < 0 || this.paused) return;
    const c = this.comps[i];
    if (!c || !this.regroup || this.phase !== 'load') return;
    if (this.visLoose(c) < 10) { this.showHint(t('orch.hNeed10')); this.sound('nope'); return; }
    if (c.crates >= MAX_CRATES) { this.showHint(t('orch.hCratesFull')); this.sound('nope'); return; }
    const tray = trailerTray(i), crop = this.crops[i], r = FRUIT_R.tray;
    const top = c.loose;
    c.loose -= 10; c.crates++; c.inC++;
    const slot = this.spotCrate({ kind: 'trailer', i }, c.crates - 1);
    for (let j = 0; j < 10; j++) {
      const p = trayFruitPos(tray, top - 1 - j, r);
      this.fly('fruit', crop, { kind: 'fruit', ...p, r }, { kind: 'fruit', x: slot.x + slot.w * (0.15 + (j % 5) * 0.17), y: slot.y + slot.d * 0.5, r: r * 0.7 },
        null, { delay: j * 0.04, dur: 0.3, quiet: true });
    }
    this.fly('crate', crop, slot, slot, () => { c.inC = Math.max(0, c.inC - 1); }, { delay: 0.42, dur: 0.25, pop: true });
    this.btnPress = { i, t: 0.18 };
    this.sound('pack');
    this.showHint(t('orch.hPacked'), 2.6);
    this.afterChange(i);
  }

  /* ===================== позиции для полёта ===================== */
  spotCrate(tg, k) {
    const kk = clamp(k, 0, MAX_CRATES - 1);
    return { kind: 'crate', ...(tg.kind === 'trailer' ? trailerCrate(tg.i, kk) : storeCrate(tg.i, kk)) };
  }
  handSpot(type) {
    const p = this.player;
    if (type === 'crate') return { kind: 'crate', x: p.x - 30, y: p.y - 172, w: 60, fh: 36, d: 18 };
    return { kind: 'fruit', x: p.x, y: p.y - 150, r: FRUIT_R.fly };
  }

  fly(type, crop, from, to, onLand, o = {}) {
    this.flyers.push({ type, crop, from, to, onLand, t: 0, delay: o.delay || 0, quiet: !!o.quiet, pop: !!o.pop,
      dur: o.dur || (type === 'crate' ? T.flyCrate : T.fly) });
  }

  /* ===================== касание / клик по сцене ===================== */
  onPointerDown(e) {
    if (this.paused || this.phase === 'done') return;
    const p = this.toWorld(e);
    e.preventDefault();
    if (this.regroup && this.phase === 'load') {
      for (let i = 0; i < 3; i++) if (inRect(p, packButton(i), 6)) { this.pack(i); return; }
    }
    // идти к месту: прицеп — на пандус, склад — к его верхнему краю
    const x = p.x;
    let y = p.y;
    if (y < BED.ramp) y = this.phase === 'load' ? YARD.rampTop + 14 : YARD.top + 20;
    else if (y > YARD.maxY) y = YARD.maxY;
    this.walkTo = { x: clamp(x, YARD.minX, YARD.maxX), y: clamp(y, YARD.rampTop, YARD.maxY) };
  }

  /* ===================== проверка прицепа ===================== */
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
        this.showHint(t(key, { crop: this.cropName(i, key === 'orch.hFar'), d: Math.abs(v - c.target) }), 3.4);
        this.mood('angry', 1.2);
      }
    }
    if (c.exact && !wasExact) {
      c.pulse = 1;
      this.fx.confetti(trailerX(i) + TRAILER.w / 2, BED.top + 40, 14);
      if (this.allReady) { this.sound('fanfare'); this.showHint(t('orch.hAllReady'), 4); this.mood('happy', 2.5); }
      else { this.sound('chime'); this.showHint(t('orch.hExact', { crop: this.cropName(i, true) }), 2.2); this.mood('happy', 1.4); }
    }
  }

  mood(m, dur) { this.heroMood = { m, t: dur }; }

  /* ===================== отправка ===================== */
  sendTractor() {
    if (this.paused || this.phase !== 'load') return;
    if (!this.canSend()) {
      if (!this.allReady) { this.showHint(t('orch.hNotYet', { n: this.readyCount })); this.sound('nope'); }
      return;
    }
    const reward = this.stage.reward || 5;
    let ok = 0;
    this.comps.forEach((c, i) => {
      const good = !c.mistake;
      this.reportAnswer(good);
      this.history.push(good);
      if (good) { ok++; this.addPoints(reward); }
      this.fx.floater(good ? '+' + reward : '✗', trailerX(i) + TRAILER.w / 2, BED.top + 60, good ? '#FFD740' : '#FF8A80', 48);
    });
    if (this.regroup && this.comps.every(c => c.loose <= 9)) { this.addPoints(3); this.showHint(t('orch.hTidy', { n: 3 }), 2.6); }
    else this.showHint(t('orch.sent'), 2);
    this.sound('tractorHorn');
    this.fx.confetti(1450, 260, ok * 8 + 6);
    this.walkTo = null;
    this.setPhase('close');                // пандусы поднимаются, фермер сходит с них
  }

  /* ===================== кадр ===================== */
  update(dt) {
    this.fx.update(dt);
    this.phaseT = (this.phaseT || 0) + dt;
    if (this.hint) { this.hint.t += dt; if (this.hint.t > this.hint.dur) this.hint = null; }
    this.hudPulse = Math.max(0, this.hudPulse - dt * 2);
    if (this.btnPress) { this.btnPress.t -= dt; if (this.btnPress.t <= 0) this.btnPress = null; }
    if (this.heroMood) { this.heroMood.t -= dt; if (this.heroMood.t <= 0) this.heroMood = null; }
    for (const c of this.comps) { c.pulse = Math.max(0, c.pulse - dt * 1.6); c.shake = Math.max(0, c.shake - dt); }

    this.updateRig(dt);
    this.updatePlayer(dt);
    this.target = this.findTarget();
    const tg = this.target;
    this.comps.forEach((c, i) => { c.glow = approach(c.glow, tg && tg.kind === 'trailer' && tg.i === i ? 1 : 0, dt * 6); });
    this.stores.forEach((s, i) => { s.glow = approach(s.glow, tg && tg.kind === 'store' && tg.i === i ? 1 : 0, dt * 6); });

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
    this.updateControls();
  }

  updateRig(dt) {
    const r = this.rig;
    if (this.phase === 'arrive' && r) {
      const k = Math.min(1, this.phaseT / T.arrive), prev = r.s;
      r.s = S_START + (S_PARK - S_START) * easeOutCubic(k);
      r.speed = (r.s - prev) / Math.max(dt, 1e-3);
      if (k >= 1) { r.s = S_PARK; r.speed = 0; this.setPhase('load'); this.sound('thump'); this.arrivalHint(); }
    }
    if (r) r.rampT = approach(r.rampT, this.phase === 'load' ? 1 : 0, dt / 0.35);
    if (this.phase === 'close' && r && r.rampT <= 0.01) {
      this.oldRig = r; r.leaveT = 0; r.s = S_PARK;
      this.rig = null;
      this.wave++;
      this.sound('tractorDrive', T.leave);
      this.setPhase('leave');
    }
    const o = this.oldRig;
    if (o) {
      o.leaveT += dt;
      const k = Math.min(1, o.leaveT / T.leave), prev = o.s;
      o.s = S_PARK + (S_GONE - S_PARK) * easeInCubic(k);
      o.speed = (o.s - prev) / Math.max(dt, 1e-3);
      if (k >= 1) this.oldRig = null;
    }
    if (this.phase === 'leave' && !this.oldRig) {
      if (this.wave < this.waves) { if (this.phaseT >= T.nextAfter) this.spawnRig(); }
      else { this.setPhase('done'); this.complete(); }
    }
    // дым из трубы
    this.puffT -= dt;
    if (this.puffT <= 0) {
      for (const q of [this.rig, this.oldRig]) {
        if (!q) continue;
        const px = TRACTOR_C.x + rigShift(q.s) + TRACTOR_PIPE.x * TRACTOR_SCALE, py = TRACTOR_C.y + TRACTOR_PIPE.y * TRACTOR_SCALE;
        if (px > -40 && px < 1640) this.fx.puff(px, py, Math.abs(q.speed || 0) > 30 ? 2 : 1, true);
      }
      this.puffT = (this.rig && Math.abs(this.rig.speed || 0) > 30) || this.oldRig ? 0.12 : 0.75;
    }
  }

  updatePlayer(dt) {
    const p = this.player;
    let v = readMoveVector(keyboard, this.controls.vector);
    if (v.x || v.y) this.walkTo = null;
    else if (this.walkTo) {
      const dx = this.walkTo.x - p.x, dy = this.walkTo.y - p.y, d = Math.hypot(dx, dy);
      if (d < 10) this.walkTo = null;
      else { const k = Math.min(1, d / 60); v = { x: dx / d * k, y: dy / d * k }; }
    }
    // пока пандусы подняты, на них не встать: граница двора плавно смещается, фермер мягко сходит вниз
    const rampT = this.rig ? this.rig.rampT : 0;
    const minY = YARD.top + (YARD.rampTop - YARD.top) * rampT;
    p.update(dt, v, {
      bounds: { minX: YARD.minX, maxX: YARD.maxX, minY: Math.min(minY, p.y), maxY: YARD.maxY },
    });
    if (p.y < minY) p.y = Math.min(minY, p.y + dt * 500);
    if (this.walkTo && !p.moving && p.vx === 0 && p.vy === 0) this.walkTo = null;
    const ph = Math.floor(p.walkT * 14 / Math.PI);
    if (p.moving && ph !== this.stepPhase) this.sound('step', ph & 1);
    this.stepPhase = ph;
  }

  updateControls() {
    if (!this.controls) return;
    const ready = this.canSend();
    const sub = ready || !this.rig || this.phase !== 'load' ? '' : t('orch.ready', { n: this.readyCount, m: 3 });
    this.controls.setButton('send', { label: t('orch.send'), sub, variant: ready ? 'green' : 'grey', enabled: ready, pulse: ready });
    const ct = this.checkTake(), cp = this.checkPut();
    this.controls.setButton('take', { label: t('orch.take'), enabled: ct.ok, pulse: false });
    this.controls.setButton('put', { label: t(cp.pour ? 'orch.pour' : 'orch.put'), enabled: cp.ok, pulse: cp.ok });
  }

  /* ===================== отрисовка ===================== */
  render() {
    this.beginFrame('#86BE4C');
    renderOrchard(this);
    this.endFrame();
  }
}
