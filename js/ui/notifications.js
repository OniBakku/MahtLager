/* Красивое уведомление о получении нашивки (поверх любого экрана).
   Слушает EVENTS.BADGE_UNLOCKED; несколько значков показываются по очереди. */

import { bus, EVENTS } from '../core/event_bus.js';
import { t, tr } from '../core/i18n.js';
import { audio } from '../core/audio.js';
import { platform } from '../core/platform_bridge.js';
import { drawBadge } from '../../assets/drawers/badges_art.js';
import { h, canvasView } from './ui_kit.js';

const queue = [];
let current = null;

const CONFETTI = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];

function onKey(e) {
  if (!current) return;
  if (['Enter', 'NumpadEnter', 'Space', 'Escape'].includes(e.code)) {
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat) close();
  } else if (!e.code.startsWith('Arrow')) {
    e.stopPropagation();
  }
}

function show(badge) {
  const born = performance.now();
  const cv = canvasView(220, 220, (c, time) => {
    const k = Math.min(1, time * 2.2);
    const s = 1 + Math.sin(Math.min(1, k) * Math.PI) * 0.15;
    c.save(); c.translate(110, 110); c.scale(k * s, k * s); c.rotate((1 - k) * -0.8); c.translate(-110, -110);
    drawBadge(c, badge, 110, 110, 190, { unlocked: true, time });
    c.restore();
  }, { animate: true, className: 'toast-badge-cv' });

  const confetti = h('div', { class: 'toast-confetti' }, Array.from({ length: 28 }, (_, i) => h('i', {
    style: {
      left: (Math.random() * 100) + '%',
      background: CONFETTI[i % CONFETTI.length],
      animationDelay: (Math.random() * 0.6) + 's',
      animationDuration: (1.6 + Math.random() * 1.2) + 's',
      transform: `rotate(${Math.random() * 360}deg)`,
    },
  })));

  const okBtn = h('button', { class: 'btn btn--play btn--lg', type: 'button', on: { click: () => close() } }, t('hooray'));
  const el = h('div', { class: 'badge-toast', role: 'dialog', 'aria-live': 'assertive' },
    confetti,
    h('div', { class: 'badge-toast-card' },
      h('div', { class: 'toast-rays' }),
      h('p', { class: 'toast-kicker' }, t('newBadge')),
      cv,
      h('h2', {}, tr(badge.title)),
      h('p', { class: 'toast-desc' }, tr(badge.description)),
      okBtn));
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-open'));
  window.addEventListener('keydown', onKey, true);
  current = { el, born };
  audio.play('badge');
  platform.vibrate(60);
  setTimeout(() => okBtn.focus({ preventScroll: true }), 300);
}

function close() {
  if (!current) return;
  if (performance.now() - current.born < 450) return;   // защита от случайного нажатия
  const { el } = current;
  current = null;
  window.removeEventListener('keydown', onKey, true);
  el.classList.remove('is-open');
  setTimeout(() => el.remove(), 250);
  if (queue.length) setTimeout(() => show(queue.shift()), 300);
}

export function initNotifications() {
  bus.on(EVENTS.BADGE_UNLOCKED, ({ badge }) => {
    if (!badge) return;
    if (current) queue.push(badge);
    else show(badge);
  });
}
