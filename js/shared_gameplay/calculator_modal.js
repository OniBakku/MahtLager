/* Выезжающая накладная/табло с экранной цифровой клавиатурой.
   Ввод: тап по кнопкам, мышь, физическая клавиатура (цифры, Numpad, Backspace, Enter, Esc).
   Задание рисует сама локация в canvas через drawPrompt(ctx, w, h, valueText, time),
   поэтому модуль подходит для любых механик (иконки, разряды, цепочки).

   const calc = new CalculatorModal(hostEl, {
     maxDigits: 2,
     drawPrompt: (ctx, w, h, value, time) => {...},
     onSubmit: value => {...},   // число
     onCancel: () => {...},
   });
   calc.open(); calc.close(); calc.isOpen; calc.shake(); */

import { t } from '../core/i18n.js';
import { bus, EVENTS } from '../core/event_bus.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
const PROMPT_W = 620, PROMPT_H = 130;

export class CalculatorModal {
  constructor(host, opts = {}) {
    this.host = host;
    this.opts = Object.assign({ maxDigits: 3 }, opts);
    this.value = '';
    this.isOpen = false;
    this._raf = 0;
    this._t0 = 0;
    this._onKey = this._onKey.bind(this);
    this._build();
  }

  _build() {
    const ov = document.createElement('div');
    ov.className = 'calc-overlay';
    ov.innerHTML = `
      <div class="calc-panel" role="dialog" aria-modal="true">
        <div class="calc-head">
          <h2 class="calc-title"></h2>
          <button type="button" class="calc-close" aria-label="close">✕</button>
        </div>
        <div class="calc-prompt-wrap"><canvas class="calc-prompt"></canvas></div>
        <p class="calc-question"></p>
        <div class="calc-keys"></div>
      </div>`;
    const keys = ov.querySelector('.calc-keys');
    for (const k of KEYS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'calc-key' + (k === 'ok' ? ' calc-key--ok' : k === 'del' ? ' calc-key--del' : '');
      b.dataset.key = k;
      b.innerHTML = k === 'del'
        ? '<svg viewBox="0 0 64 44"><path d="M4 22L20 4h40v36H20z" fill="#fff"/><path d="M30 14l16 16M46 14L30 30" stroke="#fb8c00" stroke-width="5" stroke-linecap="round"/></svg>'
        : k === 'ok' ? '<span class="calc-ok-label"></span>' : k;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.input(k); });
      keys.appendChild(b);
    }
    ov.querySelector('.calc-close').addEventListener('click', () => this.cancel());
    ov.addEventListener('pointerdown', e => { if (e.target === ov) e.preventDefault(); });
    this.el = ov;
    this.canvas = ov.querySelector('.calc-prompt');
    this.ctx = this.canvas.getContext('2d');
    this.host.appendChild(ov);
  }

  _texts() {
    const val = v => (typeof v === 'function' ? v() : v);
    this.el.querySelector('.calc-title').textContent = val(this.opts.title) || t('calcTitle');
    this.el.querySelector('.calc-question').textContent = val(this.opts.question) || t('calcQuestion');
    this.el.querySelector('.calc-ok-label').textContent = t('ok');
    this.el.querySelector('.calc-key--del').setAttribute('aria-label', t('calcDelete'));
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.value = '';
    this._texts();
    this.el.classList.add('is-open');
    this.el.classList.remove('is-shaking');
    window.addEventListener('keydown', this._onKey, true);
    this._t0 = performance.now();
    const loop = () => { this._render(); this._raf = requestAnimationFrame(loop); };
    this._raf = requestAnimationFrame(loop);
    bus.emit(EVENTS.PLAY_SOUND, { name: 'paper' });
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.classList.remove('is-open');
    window.removeEventListener('keydown', this._onKey, true);
    cancelAnimationFrame(this._raf);
  }

  cancel() {
    if (!this.isOpen) return;
    this.close();
    bus.emit(EVENTS.PLAY_SOUND, { name: 'click' });
    this.opts.onCancel && this.opts.onCancel();
  }

  shake() {
    this.el.classList.remove('is-shaking');
    void this.el.offsetWidth;          // перезапуск CSS-анимации
    this.el.classList.add('is-shaking');
    bus.emit(EVENTS.PLAY_SOUND, { name: 'nope' });
  }

  input(k) {
    if (!this.isOpen) return;
    const btn = this.el.querySelector(`.calc-key[data-key="${k}"]`);
    if (btn) { btn.classList.add('is-pressed'); setTimeout(() => btn.classList.remove('is-pressed'), 120); }
    if (k === 'del') { this.value = this.value.slice(0, -1); bus.emit(EVENTS.PLAY_SOUND, { name: 'key' }); return; }
    if (k === 'ok') {
      if (!this.value) { this.shake(); return; }
      const v = parseInt(this.value, 10);
      this.close();
      this.opts.onSubmit && this.opts.onSubmit(v);
      return;
    }
    if (this.value.length >= this.opts.maxDigits) { this.shake(); return; }
    this.value = (this.value === '0' ? '' : this.value) + k;
    bus.emit(EVENTS.PLAY_SOUND, { name: 'key' });
  }

  _onKey(e) {
    if (!this.isOpen) return;
    const c = e.code;
    const m = /^(?:Digit|Numpad)([0-9])$/.exec(c);
    let handled = true;
    if (m) { if (!e.repeat) this.input(m[1]); }
    else if (c === 'Backspace' || c === 'Delete') this.input('del');
    else if (c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) this.input('ok'); }
    else if (c === 'Escape') { if (!e.repeat) this.cancel(); }
    else handled = c === 'Space' || c.startsWith('Arrow') || c === 'KeyP';
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }

  _render() {
    const cw = this.canvas.clientWidth;
    if (!cw) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ch = cw * PROMPT_H / PROMPT_W;
    if (this.canvas.width !== Math.round(cw * dpr)) {
      this.canvas.width = Math.round(cw * dpr);
      this.canvas.height = Math.round(ch * dpr);
    }
    const k = cw / PROMPT_W * dpr;
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(k, 0, 0, k, 0, 0);
    if (this.opts.drawPrompt) this.opts.drawPrompt(c, PROMPT_W, PROMPT_H, this.value, (performance.now() - this._t0) / 1000);
  }

  destroy() {
    this.close();
    this.el.remove();
  }
}
