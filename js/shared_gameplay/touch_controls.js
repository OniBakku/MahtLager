/* Экранное управление для любой локации:
   - виртуальный «плавающий» джойстик (появляется там, где коснулись в левой части экрана);
   - крупные круглые кнопки действий справа;
   - на ПК вместо них — компактная полоса подсказок «WASD — ходить · Пробел — ВЗЯТЬ · Enter — …»
     (кнопки-подсказки тоже кликабельны мышью).
   Что видно, решает CSS по <body data-input="touch|desktop"> (см. js/core/device_input.js).

   const tc = new TouchControls(container, {
     joystick: true,
     moveLabel: 'keyMoveAction',   // ключ перевода подписи к WASD (например, 'keyMoveCrane')
     buttons: [{ id: 'action', keyLabel: 'keySpace', label: 'ВЗЯТЬ', variant: 'green', icon: 'up', size: 'big', onPress }],
   });
   tc.vector            → { x, y }
   tc.setButton('action', { label, variant, icon, enabled, pulse })
   tc.destroy() */

import { t } from '../core/i18n.js';

const ICONS = {
  up: '<svg viewBox="0 0 48 48"><rect x="11" y="27" width="26" height="15" rx="3" fill="#fff" opacity=".9"/><path d="M24 24V6M15 14l9-9 9 9" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 48 48"><rect x="11" y="27" width="26" height="15" rx="3" fill="#fff" opacity=".9"/><path d="M24 4v18M15 14l9 9 9-9" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 48 48"><path d="M18 10L8 20l10 10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 20h19a11 11 0 010 22h-8" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>',
  truck: '<svg viewBox="0 0 48 48"><rect x="4" y="14" width="26" height="18" rx="3" fill="#fff"/><path d="M30 19h8l6 7v6H30z" fill="#dfe7f1"/><rect x="34" y="21" width="5" height="5" fill="#9fd3ff"/><circle cx="13" cy="34" r="5" fill="#222"/><circle cx="36" cy="34" r="5" fill="#222"/></svg>',
  magnet: '<svg viewBox="0 0 48 48"><path d="M10 8h9v16a5 5 0 0010 0V8h9v16a14 14 0 01-28 0z" fill="#fff"/><rect x="10" y="8" width="9" height="7" fill="#ff8a80"/><rect x="29" y="8" width="9" height="7" fill="#ff8a80"/></svg>',
  rotate: '<svg viewBox="0 0 48 48"><path d="M36 24a12 12 0 11-4-9" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M34 5v12H22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  doc: '<svg viewBox="0 0 48 48"><rect x="10" y="5" width="28" height="38" rx="4" fill="#fff"/><path d="M16 16h16M16 24h16M16 32h9" stroke="#1e88e5" stroke-width="4" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 48 48"><path d="M10 25l9 9 19-20" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export class TouchControls {
  constructor(container, opts = {}) {
    this.opts = Object.assign({ joystick: true, buttons: [] }, opts);
    this.vec = { x: 0, y: 0 };
    this.joyId = null;
    this.buttons = new Map();
    this.cleanup = [];

    this.root = el('div', 'tc-layer');
    container.appendChild(this.root);

    if (this.opts.joystick) this._buildJoystick();
    this._buildButtons();
    this._buildHints();
  }

  get vector() { return this.vec; }

  /* ---------------- джойстик ---------------- */
  _buildJoystick() {
    const zone = el('div', 'tc-joy-zone');
    const base = el('div', 'tc-joy-base');
    const knob = el('div', 'tc-joy-knob');
    base.innerHTML = '<span class="tc-joy-arrow a-up"></span><span class="tc-joy-arrow a-right"></span><span class="tc-joy-arrow a-down"></span><span class="tc-joy-arrow a-left"></span>';
    base.appendChild(knob);
    zone.appendChild(base);
    this.root.appendChild(zone);
    this.zone = zone; this.base = base; this.knob = knob;

    const radius = () => base.offsetWidth / 2 || 90;

    const place = (cx, cy) => {
      const zr = zone.getBoundingClientRect(), R = radius();
      const x = Math.min(Math.max(cx - zr.left, R + 8), zr.width - R - 8);
      const y = Math.min(Math.max(cy - zr.top, R + 8), zr.height - R - 8);
      base.style.left = x + 'px'; base.style.top = y + 'px';
      base.classList.add('is-floating');
    };
    const move = (cx, cy) => {
      const br = base.getBoundingClientRect(), R = radius();
      let dx = cx - (br.left + br.width / 2), dy = cy - (br.top + br.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      const m = Math.hypot(dx, dy) / R;
      this.vec = m < 0.15 ? { x: 0, y: 0 } : { x: dx / R, y: dy / R };
    };

    const onDown = e => {
      if (this.joyId !== null) return;
      e.preventDefault();
      this.joyId = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      base.classList.add('is-active');
      place(e.clientX, e.clientY);
      move(e.clientX, e.clientY);
    };
    const onMove = e => { if (e.pointerId === this.joyId) { e.preventDefault(); move(e.clientX, e.clientY); } };
    const onUp = e => { if (e.pointerId === this.joyId) this.resetJoystick(); };

    zone.addEventListener('pointerdown', onDown);
    zone.addEventListener('pointermove', onMove);
    zone.addEventListener('pointerup', onUp);
    zone.addEventListener('pointercancel', onUp);
    zone.addEventListener('lostpointercapture', onUp);
  }

  resetJoystick() {
    this.joyId = null;
    this.vec = { x: 0, y: 0 };
    if (!this.base) return;
    this.base.classList.remove('is-active', 'is-floating');
    this.base.style.left = ''; this.base.style.top = '';
    this.knob.style.transform = '';
  }

  /* ---------------- кнопки ---------------- */
  _buildButtons() {
    const wrap = el('div', 'tc-buttons');
    this.root.appendChild(wrap);
    for (const b of this.opts.buttons) {
      const btn = el('button', 'tc-btn tc-btn--' + (b.size || 'normal'));
      btn.type = 'button';
      btn.innerHTML = '<span class="tc-btn-icon"></span><span class="tc-btn-label"></span>';
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        btn.classList.add('is-pressed');
        setTimeout(() => btn.classList.remove('is-pressed'), 140);
        b.onPress && b.onPress();
      });
      btn.addEventListener('contextmenu', e => e.preventDefault());
      wrap.appendChild(btn);
      this.buttons.set(b.id, { cfg: b, btn, state: {} });
    }
  }

  _buildHints() {
    const bar = el('div', 'tc-hints');
    this.hints = bar;
    if (this.opts.joystick) {
      const mv = el('div', 'tc-hint tc-hint--static');
      mv.innerHTML = '<kbd></kbd><span></span>';
      bar.appendChild(mv);
      this.moveHint = mv;
    }
    for (const [, entry] of this.buttons) {
      const h = el('button', 'tc-hint');
      h.type = 'button';
      h.innerHTML = '<kbd></kbd><span></span>';
      h.addEventListener('click', () => entry.cfg.onPress && entry.cfg.onPress());
      bar.appendChild(h);
      entry.hint = h;
    }
    const esc = el('div', 'tc-hint tc-hint--static');
    esc.innerHTML = '<kbd></kbd><span></span>';
    bar.appendChild(esc);
    this.escHint = esc;
    this.root.appendChild(bar);
    this.refreshTexts();
    for (const [id, entry] of this.buttons) this.setButton(id, entry.cfg);
  }

  /** Перечитать переводы клавиш (после смены языка). */
  refreshTexts() {
    if (this.moveHint) {
      this.moveHint.querySelector('kbd').textContent = t('keyMove');
      this.moveHint.querySelector('span').textContent = t(this.opts.moveLabel || 'keyMoveAction');
    }
    this.escHint.querySelector('kbd').textContent = t('keyEsc');
    this.escHint.querySelector('span').textContent = t('keyPause');
    for (const [, entry] of this.buttons) {
      if (entry.hint) entry.hint.querySelector('kbd').textContent = t(entry.cfg.keyLabel || '');
    }
  }

  /** Обновляет только изменившиеся свойства — можно вызывать каждый кадр. */
  setButton(id, props) {
    const entry = this.buttons.get(id);
    if (!entry) return;
    const st = entry.state, btn = entry.btn;
    if (props.label != null && props.label !== st.label) {
      st.label = props.label;
      btn.querySelector('.tc-btn-label').textContent = props.label;
      if (entry.hint) entry.hint.querySelector('span').textContent = props.label;
    }
    if (props.icon != null && props.icon !== st.icon) {
      st.icon = props.icon;
      btn.querySelector('.tc-btn-icon').innerHTML = ICONS[props.icon] || '';
    }
    if (props.variant != null && props.variant !== st.variant) {
      if (st.variant) btn.classList.remove('tc-btn--' + st.variant);
      st.variant = props.variant;
      btn.classList.add('tc-btn--' + props.variant);
    }
    if (props.enabled != null && props.enabled !== st.enabled) {
      st.enabled = props.enabled;
      btn.classList.toggle('is-disabled', !props.enabled);
      if (entry.hint) entry.hint.classList.toggle('is-disabled', !props.enabled);
    }
    if (props.pulse != null && props.pulse !== st.pulse) {
      st.pulse = props.pulse;
      btn.classList.toggle('is-pulsing', !!props.pulse);
      if (entry.hint) entry.hint.classList.toggle('is-pulsing', !!props.pulse);
    }
  }

  setVisible(v) { this.root.classList.toggle('is-hidden', !v); if (!v) this.resetJoystick(); }

  destroy() {
    this.cleanup.forEach(fn => fn());
    this.root.remove();
  }
}
