/* Экранное управление для любой локации:
   - виртуальный «плавающий» джойстик (появляется там, где коснулись в левой части экрана);
   - крупные круглые кнопки действий справа;
   - на ПК вместо них — компактная полоса подсказок «WASD — ходить · Пробел — ВЗЯТЬ · Enter — …»
     (кнопки-подсказки тоже кликабельны мышью).
   Что видно, решает CSS по <body data-input="touch|desktop"> (см. js/core/device_input.js).

   Режим layout: 'panel' — блок крупных прямоугольных кнопок в правом нижнем углу, видимый
   и на ПК, и на планшете; в каждой кнопке — бейдж клавиши (size: 'wide' — бейдж внутри
   кнопки рядом с подписью). Слева внизу — компактная подсказка движения (WASD / джойстик).
   На планшете бейджи клавиш скрыты (CSS): ребёнку с пальцем они только мешают.

   const tc = new TouchControls(container, {
     joystick: true,
     layout: 'classic' | 'panel',
     moveLabel: 'keyMoveAction',   // ключ перевода подписи к WASD (например, 'keyMoveCrane')
     joyZone: { w: '30%', h: '40%' } — зона джойстика меньше стандартной (касания выше и правее
                         уходят в сцену: например, кнопки на объектах)
     moveHint: false     — без подсказки движения слева внизу (управление и так очевидно)
     moveHintTouch: false — подсказка движения только на ПК, на планшете её нет
     joyGhost: true      — джойстик без касания почти прозрачный и чуть меньше (не закрывает сцену)
     moveKey, touchKey, touchLabel — необязательно: свои ключи подсказки движения вместо
                         «WASD / стрелки» и «джойстик» (например, для перетаскивания пальцем)
     buttons: [{ id: 'action', keyLabel: 'keySpace', label: 'ВЗЯТЬ', variant: 'green', icon: 'up', size: 'big', onPress }],
   });
   tc.vector            → { x, y }
   tc.setButton('action', { label, sub, variant, icon, enabled, pulse })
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
  ship: '<svg viewBox="0 0 48 48"><rect x="13" y="12" width="12" height="10" rx="1.5" fill="#fff"/><rect x="26" y="15" width="10" height="7" rx="1.5" fill="#fff" opacity=".85"/><path d="M4 25h40l-6 12H10z" fill="#fff"/><path d="M5 42c4 0 4-2.5 8-2.5s4 2.5 8 2.5 4-2.5 8-2.5 4 2.5 8 2.5 4-2.5 6-2.5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  tractor: '<svg viewBox="0 0 48 48"><rect x="6" y="12" width="15" height="15" rx="2" fill="#fff" opacity=".85"/><path d="M18 20h18l4 6v6H14v-8z" fill="#fff"/><rect x="30" y="11" width="3" height="9" fill="#fff"/><circle cx="16" cy="34" r="8" fill="#222" stroke="#fff" stroke-width="2.5"/><circle cx="36" cy="36" r="5" fill="#222" stroke="#fff" stroke-width="2.5"/></svg>',
  unpack: '<svg viewBox="0 0 48 48"><path d="M8 24h32v16H8z" fill="#fff" opacity=".9"/><path d="M8 24l-4-7h16l4 7M40 24l4-7H28l-4 7" fill="#fff" opacity=".7"/><circle cx="14" cy="9" r="4" fill="#fff"/><circle cx="24" cy="6" r="4" fill="#fff"/><circle cx="34" cy="9" r="4" fill="#fff"/></svg>',
  pack: '<svg viewBox="0 0 48 48"><path d="M8 22h32v18H8z" fill="#fff" opacity=".9"/><path d="M6 22h36" stroke="#fff" stroke-width="4"/><path d="M24 4v12M18 10l6 6 6-6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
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

    this.panel = this.opts.layout === 'panel';
    this.root = el('div', 'tc-layer' + (this.panel ? ' tc-layer--panel' : ''));
    container.appendChild(this.root);

    if (this.opts.joystick) this._buildJoystick();
    if (this.panel) {
      this._buildPanel();
      if (this.opts.moveHint !== false) {
        this._buildMoveHint();
        this.root.classList.add('has-move-hint');
        if (this.opts.moveHintTouch === false) this.root.classList.add('no-touch-hint');
      }
      this.refreshTexts();
      for (const [id, entry] of this.buttons) this.setButton(id, entry.cfg);
    } else {
      this._buildButtons();
      this._buildHints();
    }
  }

  /* ---------------- режим 'panel' ---------------- */
  _buildPanel() {
    const wrap = el('div', 'tc-panel');
    this.root.appendChild(wrap);
    for (const b of this.opts.buttons) {
      const btn = el('button', 'tc-pbtn tc-pbtn--' + (b.size || 'normal'));
      btn.type = 'button';
      btn.tabIndex = -1;            // кнопка не забирает фокус: Enter / Пробел всегда уходят в игру
      btn.innerHTML = '<span class="tc-btn-icon"></span><span class="tc-pbtn-text"><span class="tc-btn-label"></span><span class="tc-pbtn-sub"></span></span><kbd class="tc-pbtn-key"></kbd>';
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        btn.classList.add('is-pressed');
        setTimeout(() => btn.classList.remove('is-pressed'), 140);
        b.onPress && b.onPress();
      });
      btn.addEventListener('contextmenu', e => e.preventDefault());
      wrap.appendChild(btn);
      this.buttons.set(b.id, { cfg: b, btn, key: btn.querySelector('kbd'), state: {} });
    }
  }

  _buildMoveHint() {
    const box = el('div', 'tc-move-hint');
    box.innerHTML = '<span class="tc-mh-desk"><kbd class="k-move"></kbd><span class="l-move"></span><kbd class="k-esc"></kbd><span class="l-esc"></span></span>'
      + '<span class="tc-mh-touch"><kbd class="k-joy"></kbd><span class="l-touch"></span></span>';
    this.root.appendChild(box);
    this.moveBox = box;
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
    // зона джойстика: по умолчанию 42% × 62% экрана слева внизу; joyZone: { w, h } — своя (CSS-размеры)
    if (this.opts.joyZone) { zone.style.width = this.opts.joyZone.w; zone.style.height = this.opts.joyZone.h; }
    if (this.opts.joyGhost) this.root.classList.add('joy-ghost');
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
    if (this.escHint) {
      this.escHint.querySelector('kbd').textContent = t('keyEsc');
      this.escHint.querySelector('span').textContent = t('keyPause');
    }
    if (this.moveBox) {
      const q = s => this.moveBox.querySelectorAll(s);
      q('.k-move').forEach(e => { e.textContent = t(this.opts.moveKey || 'keyMove'); });
      q('.k-joy').forEach(e => { e.textContent = t(this.opts.touchKey || 'keyJoystick'); });
      q('.l-move').forEach(e => { e.textContent = t(this.opts.moveLabel || 'keyMoveAction'); });
      q('.l-touch').forEach(e => { e.textContent = t(this.opts.touchLabel || this.opts.moveLabel || 'keyMoveAction'); });
      q('.k-esc').forEach(e => { e.textContent = t('keyEsc'); });
      q('.l-esc').forEach(e => { e.textContent = t('keyPause'); });
    }
    for (const [, entry] of this.buttons) {
      if (entry.hint) entry.hint.querySelector('kbd').textContent = t(entry.cfg.keyLabel || '');
      if (entry.key) entry.key.textContent = t(entry.cfg.keyLabel || '');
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
    if (props.sub !== undefined && (props.sub || '') !== (st.sub || '')) {
      st.sub = props.sub || '';
      const sub = btn.querySelector('.tc-pbtn-sub');
      if (sub) sub.textContent = st.sub;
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
