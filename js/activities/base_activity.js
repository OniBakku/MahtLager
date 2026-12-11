/* Базовый контракт любой мини-игры / локации.

   Жизненный цикл (вызывает экран игры js/ui/game_screen.js):
     const a = new MyActivity(opts);
     await a.init();   // создать canvas, объекты, подписки
     a.start();        // запустить игровой цикл
     a.pause();  a.resume();
     a.destroy();      // снять ВСЕ подписки и таймеры, очистить DOM

   opts:
     container  — DOM-слой, которым локация владеет полностью (canvas, свои кнопки…)
     host       — API экрана игры: { requestPause(), onComplete(result) }
     entry      — запись из js/data/activities_registry.js
     stage      — конфиг текущего этапа, stageIndex — его номер (с 0)
     params     — доп. параметры (например, { theme })

   Профессия полностью владеет своим container и сама решает, ЧТО в нём показывать:
     • 2D / 2.5D-сцену на Canvas          — createCanvas() + beginFrame()/endFrame()
     • DOM-интерфейс (компьютер, таблицы, классная доска) — строит элементы в container,
       update/render можно не переопределять
     • векторный чертёжный редактор (линии, симметрия) — Canvas или SVG в container
     • в будущем 3D-сцену (WebGL) — свой canvas в container, цикл start() подходит как есть
   Из ядра используются только шина событий (через помощники ниже), i18n (t/tr),
   чтение storage и, по желанию, модули js/shared_gameplay/.

   Внешний вид героя задаёт сама профессия: this.outfit
   (stage.outfit ?? entry.outfit ?? 'default'; null / 'hidden' — героя на экране нет,
   игрок работает напрямую с техникой, интерфейсом или холстом). Передавайте его в
   drawHero(ctx, { …, outfit: this.outfit }). */

import { bus, EVENTS } from '../core/event_bus.js';
import { t, tr } from '../core/i18n.js';
import { WORLD } from '../data/config.js';

/** Первое явно заданное значение (null тоже считается заданным — «героя нет»). */
const pickOutfit = (...vals) => {
  for (const v of vals) if (v !== undefined) return v;
  return 'default';
};

export class BaseActivity {
  constructor(opts) {
    this.container = opts.container;
    this.host = opts.host;
    this.entry = opts.entry;
    this.stage = opts.stage;
    this.stageIndex = opts.stageIndex;
    this.params = opts.params || {};
    this.outfit = pickOutfit(this.stage?.outfit, this.entry?.outfit);
    this.paused = false;
    this.running = false;
    this.finished = false;
    this.time = 0;
    this._raf = 0;
    this._last = 0;
    this._cleanup = [];
    this.stats = { correct: 0, total: 0, mistakes: 0, earned: 0 };
  }

  /* ===================== контракт ===================== */
  async init() {}

  start() {
    this.running = true;
    this._last = performance.now();
    const frame = now => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this._last) / 1000);
      this._last = now;
      if (!this.paused) { this.time += dt; this.update(dt); }
      this.render();
      this._raf = requestAnimationFrame(frame);
    };
    this._raf = requestAnimationFrame(frame);
  }

  pause() { this.paused = true; }

  resume() { this.paused = false; this._last = performance.now(); }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this._raf);
    for (const fn of this._cleanup.splice(0)) { try { fn(); } catch (e) { console.error(e); } }
    this.container.innerHTML = '';
  }

  /* ===================== переопределяемое ===================== */
  update(dt) {}            // eslint-disable-line no-unused-vars
  render() {}
  /** Клавиши приходят только когда игра не на паузе и нет оверлеев. */
  onKeyDown(e) {}          // eslint-disable-line no-unused-vars
  /** Смена языка во время игры. */
  onLangChange() {}

  /* ===================== помощники ===================== */

  /** false — профессия работает без видимого героя (outfit: null / 'hidden'). */
  get heroVisible() { return !(this.outfit === null || this.outfit === false || this.outfit === 'hidden'); }

  /** Зарегистрировать функцию очистки (вызовется в destroy). */
  addCleanup(fn) { this._cleanup.push(fn); }

  listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    this._cleanup.push(() => target.removeEventListener(type, fn, opts));
  }

  /** Canvas с логическим размером w×h, вписанный в контейнер с сохранением пропорций. */
  createCanvas(w = WORLD.width, h = WORLD.height) {
    const canvas = document.createElement('canvas');
    canvas.className = 'activity-canvas';
    canvas.tabIndex = 0;
    this.container.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = { width: w, height: h };
    this.view = { scale: 1, offX: 0, offY: 0, dpr: 1 };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = this.container.clientWidth || window.innerWidth;
      const ch = this.container.clientHeight || window.innerHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.width = cw + 'px';
      canvas.style.height = ch + 'px';
      const scale = Math.min(cw / w, ch / h);
      this.view = { scale, offX: (cw - w * scale) / 2, offY: (ch - h * scale) / 2, dpr };
    };
    resize();
    this.listen(window, 'resize', resize);
    this.listen(window, 'orientationchange', () => setTimeout(resize, 200));
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(resize);
      ro.observe(this.container);
      this.addCleanup(() => ro.disconnect());
    }
    return canvas;
  }

  /** Подготовить кадр: очистить фон и выставить трансформацию мира. */
  beginFrame(bg = '#1b2333') {
    const c = this.ctx, v = this.view;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = bg;
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const s = v.scale * v.dpr;
    c.setTransform(s, 0, 0, s, v.offX * v.dpr, v.offY * v.dpr);
    c.save();
    c.beginPath(); c.rect(0, 0, this.world.width, this.world.height); c.clip();
    return c;
  }
  endFrame() { this.ctx.restore(); }

  /** Экранные координаты события → координаты мира. */
  toWorld(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - this.view.offX) / this.view.scale, y: (e.clientY - r.top - this.view.offY) / this.view.scale };
  }

  t(key, params) { return t(key, params); }
  tr(obj) { return tr(obj); }

  sound(name, ...args) { bus.emit(EVENTS.PLAY_SOUND, { name, args }); }

  /** Фоновая тема профессии (js/core/audio_music.js): 'cozy', 'seaside', 'storm', 'oldpier', 'rush', 'meadow'.
      Экран игры сам плавно гасит музыку при выходе. */
  music(theme) { bus.emit(EVENTS.MUSIC, { theme }); }

  /** Параметр фоновой темы (например, urgency 0…1 у 'rush'). Повторы одного значения не рассылаются. */
  musicParam(key, value) {
    this._musicParams = this._musicParams || {};
    if (this._musicParams[key] === value) return;
    this._musicParams[key] = value;
    bus.emit(EVENTS.MUSIC_PARAM, { key, value });
  }

  addPoints(amount) {
    if (!amount) return;
    this.stats.earned += amount;
    bus.emit(EVENTS.POINTS_ADDED, { amount, activityId: this.entry.id, stageIndex: this.stageIndex });
  }

  /** Сообщить о проверке ответа (для серий без ошибок и статистики). */
  reportAnswer(correct) {
    this.stats.total++;
    if (correct) this.stats.correct++; else this.stats.mistakes++;
    bus.emit(EVENTS.ANSWER_RESULT, { correct, activityId: this.entry.id });
  }

  /** Попросить экран игры поставить паузу (например, по кнопке внутри canvas). */
  requestPause() { this.host?.requestPause?.(); }

  /**
   * Завершить этап. Звёзды и прохождение считаются по stage.passRatio.
   * Ядро (progress.js) сохранит результат и выдаст значки, экран игры покажет итоги.
   */
  complete(extra = {}) {
    if (this.finished) return;
    this.finished = true;
    const { correct, total, mistakes, earned } = this.stats;
    const ratio = total ? correct / total : 0;
    const passRatio = this.stage.passRatio ?? 0.6;
    const stars = ratio >= 0.9 ? 3 : ratio >= passRatio ? 2 : ratio >= 0.3 ? 1 : 0;
    const passed = ratio >= passRatio;
    const result = {
      activityId: this.entry.id, stageIndex: this.stageIndex,
      passed, stars: passed ? Math.max(1, stars) : stars, correct, total, mistakes, earned,
      perfect: passed && mistakes === 0 && total > 0,
      needed: Math.ceil(passRatio * total),
      ...extra,
    };
    bus.emit(EVENTS.STAGE_COMPLETED, result);
    this.host?.onComplete?.(result);
  }
}
