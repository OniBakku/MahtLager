/* Главное меню: Играть, Мои значки, Настройки управления,
   крупный переключатель языка RU/DE/EN и звук. */

import { t } from '../core/i18n.js';
import { storage } from '../core/storage.js';
import { router } from '../core/router.js';
import { platform } from '../core/platform_bridge.js';
import { isTouchMode } from '../core/device_input.js';
import { BADGES } from '../data/badges.js';
import { drawHero } from '../../assets/drawers/hero.js';
import { drawBadge } from '../../assets/drawers/badges_art.js';
import { h, canvasView, click, pointsChip, langSwitch, soundToggle } from './ui_kit.js';

function heroCanvas() {
  return canvasView(260, 330, (c, time, w, hgt) => {
    const cyc = time % 6;
    const mood = cyc > 4.2 ? 'wave' : 'neutral';
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.beginPath(); c.ellipse(w / 2, hgt - 22, 90, 18, 0, 0, Math.PI * 2); c.fill();
    drawHero(c, { x: w / 2, y: hgt - 24, scale: 2.4, time, mood, outfit: 'default' });   // выпускник до выбора профессии
  }, { animate: true, className: 'menu-hero-cv' });
}

function badgesPreview() {
  const got = BADGES.filter(b => storage.hasBadge(b.id)).slice(0, 3);
  if (!got.length) return null;
  return h('div', { class: 'menu-badges-preview' }, got.map(b =>
    canvasView(44, 44, (c, time) => drawBadge(c, b, 22, 22, 40, { unlocked: true, time }), { animate: false })));
}

export const MenuScreen = {
  mount(el) {
    const profile = storage.getProfile();
    const play = () => { click(); if (isTouchMode()) platform.requestFullscreen(); router.go('activities'); };

    el.append(
      h('div', { class: 'menu' },
        h('section', { class: 'menu-hero' },
          heroCanvas(),
          h('button', { class: 'profile-chip', type: 'button', on: { click: () => { click(); router.go('settings'); } } },
            t('profile', { name: profile.name }))),
        h('section', { class: 'menu-main' },
          h('div', { class: 'menu-head' },
            h('div', {},
              h('h1', { class: 'app-title' }, t('appTitle')),
              h('p', { class: 'app-tagline' }, t('appTagline'))),
            pointsChip()),
          h('button', { class: 'btn btn--play btn--xl', type: 'button', on: { click: play } },
            h('span', { class: 'play-ico' }, '▶'), t('play')),
          h('div', { class: 'menu-grid' },
            h('button', { class: 'btn btn--tile btn--badges', type: 'button', on: { click: () => { click(); router.go('badges'); } } },
              h('span', { class: 'tile-title' }, t('myBadges')),
              h('span', { class: 'tile-sub' }, t('badgesCount', { n: storage.badgeCount(), m: BADGES.length })),
              badgesPreview()),
            h('button', { class: 'btn btn--tile btn--controls', type: 'button', on: { click: () => { click(); router.go('settings'); } } },
              h('span', { class: 'tile-title' }, t('controlSettings')))),
          h('div', { class: 'menu-row' }, langSwitch({ big: true }), soundToggle()))),
    );
  },

  onKey(e) {
    if (e.repeat) return false;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { click(); router.go('activities'); return true; }
    if (e.code === 'Escape') return true;   // из меню назад некуда
    return false;
  },
};
