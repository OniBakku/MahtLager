/* Мелкие DOM-компоненты, общие для всех экранов. */

import { t, getLang, getLangs, setLang } from '../core/i18n.js';
import { audio } from '../core/audio.js';
import { storage } from '../core/storage.js';
import { bus, EVENTS } from '../core/event_bus.js';
import { drawFlag } from '../../assets/drawers/flags.js';

/** h('div', { class: 'x', on: { click } }, child1, 'text', [more]) */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'style') {
      // CSS-переменные ('--x') через Object.assign не ставятся — только через setProperty
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) el.style.setProperty(sk, sv);
        else el.style[sk] = sv;
      }
    }
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'disabled') el.disabled = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = c => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  children.forEach(add);
  return el;
}

/**
 * Canvas с HiDPI. draw(ctx, time, w, h) вызывается один раз или каждый кадр (animate).
 * Анимация сама останавливается, когда canvas убран со страницы.
 */
export function canvasView(w, hgt, draw, { animate = false, className = '' } = {}) {
  const cv = document.createElement('canvas');
  cv.className = 'cv ' + className;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(hgt * dpr);
  cv.style.aspectRatio = w + ' / ' + hgt;
  const c = cv.getContext('2d');
  const t0 = performance.now();
  const paint = () => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(c, (performance.now() - t0) / 1000, w, hgt);
  };
  paint();
  if (animate) {
    let seen = false;
    const loop = () => {
      if (cv.isConnected) seen = true;
      else if (seen) return;
      if (!document.hidden) paint();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  cv.repaint = paint;
  return cv;
}

export function click() { audio.play('click'); }

export function button(label, onClick, cls = '') {
  return h('button', { class: 'btn ' + cls, type: 'button', on: { click: e => { click(); onClick && onClick(e); } } }, label);
}

const STAR_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
export const starIcon = (cls = '') => h('span', { class: 'star-ico ' + cls, html: STAR_SVG });

export function pointsChip() {
  const num = h('b', {}, String(storage.getPoints()));
  const chip = h('div', { class: 'points-chip', title: t('points', { n: storage.getPoints() }) }, starIcon(), num);
  const off = bus.on(EVENTS.POINTS_CHANGED, ({ points }) => {
    if (!chip.isConnected) { off(); return; }
    num.textContent = String(points);
    chip.classList.remove('is-bump'); void chip.offsetWidth; chip.classList.add('is-bump');
  });
  return chip;
}

/** Ряд звёзд (0..3). */
export function starsRow(n, total = 3) {
  return h('div', { class: 'stars-row' }, Array.from({ length: total }, (_, i) => starIcon(i < n ? 'is-on' : 'is-off')));
}

/** Переключатель языка RU / DE / EN с флагами. */
export function langSwitch({ big = false } = {}) {
  const cur = getLang();
  return h('div', { class: 'lang-switch' + (big ? ' lang-switch--big' : '') },
    getLangs().map(l => h('button', {
      class: 'lang-btn' + (l === cur ? ' is-active' : ''), type: 'button', 'aria-pressed': l === cur ? 'true' : 'false',
      on: { click: () => { if (l !== getLang()) { click(); setLang(l); } } },
    },
    canvasView(big ? 46 : 34, big ? 30 : 22, c => drawFlag(c, l, 1, 1, (big ? 46 : 34) - 2, (big ? 30 : 22) - 2), { className: 'flag' }),
    h('span', {}, l.toUpperCase()))));
}

const SPEAKER_ON = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SPEAKER_OFF = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

/** Переключатель звука 🔊 / 🔇. compact — только значок (верхняя панель, экран игры).
    Все копии на экране синхронизируются через SETTINGS_CHANGED. */
export function soundToggle(cls = '', { compact = false } = {}) {
  const b = h('button', { class: (compact ? 'sound-toggle sound-toggle--icon ' : 'btn btn--ghost sound-toggle ') + cls, type: 'button' });
  const paint = () => {
    const m = audio.isMuted();
    const label = m ? t('soundOff') : t('soundOn');
    b.innerHTML = '';
    b.append(h('span', { class: 'ico', html: m ? SPEAKER_OFF : SPEAKER_ON }));
    if (!compact) b.append(h('span', {}, label));
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-pressed', m ? 'false' : 'true');
    b.title = label;
    b.classList.toggle('is-muted', m);
  };
  b.addEventListener('click', () => audio.toggleMute());
  const off = bus.on(EVENTS.SETTINGS_CHANGED, p => {
    if (!b.isConnected) { off(); return; }
    if (p && p.key === 'muted') paint();
  });
  paint();
  return b;
}

const BACK_SVG = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** Верхняя панель экрана: «Назад», заголовок, правая часть. */
export function topBar(title, { onBack, right } = {}) {
  return h('header', { class: 'topbar' },
    onBack ? h('button', { class: 'btn btn--back', type: 'button', 'aria-label': t('back'), on: { click: () => { click(); onBack(); } } },
      h('span', { class: 'ico', html: BACK_SVG }), h('span', { class: 'lbl' }, t('back'))) : h('span'),
    h('h1', { class: 'topbar-title' }, title),
    h('div', { class: 'topbar-right' }, right || null, soundToggle('', { compact: true })));
}

/** Модальный оверлей поверх экрана. */
export function overlay(...content) {
  return h('div', { class: 'overlay' }, h('div', { class: 'overlay-card' }, content));
}

/** Секунды → «м:сс» (для таймеров и рекордов). */
export function formatTime(sec) {
  const s = Math.max(0, Math.round(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
