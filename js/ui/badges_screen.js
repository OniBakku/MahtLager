/* Страница скаутских достижений: витрина нашивок.
   Полученные — цветные, с датой; закрытые — серый силуэт и подсказка, как открыть. */

import { t, tr, formatDate } from '../core/i18n.js';
import { storage } from '../core/storage.js';
import { router } from '../core/router.js';
import { BADGES } from '../data/badges.js';
import { getActivity } from '../data/activities_registry.js';
import { drawBadge } from '../../assets/drawers/badges_art.js';
import { h, canvasView, pointsChip, topBar } from './ui_kit.js';

export const BadgesScreen = {
  mount(el) {
    const got = BADGES.filter(b => storage.hasBadge(b.id)).length;
    const grid = h('div', { class: 'badge-grid' }, BADGES.map(b => {
      const unlocked = storage.hasBadge(b.id);
      const act = b.unlock?.activityId ? getActivity(b.unlock.activityId) : null;
      return h('article', { class: 'badge-card' + (unlocked ? ' is-unlocked' : ' is-locked') },
        canvasView(132, 132, (c, time) => drawBadge(c, b, 66, 66, 118, { unlocked, time }), { animate: unlocked }),
        h('h3', {}, tr(b.title)),
        unlocked
          ? h('p', { class: 'badge-desc' }, tr(b.description))
          : h('p', { class: 'badge-desc' }, h('b', {}, t('badgeHowTo') + ' '), tr(b.description)),
        act ? h('span', { class: 'badge-act' }, tr(act.title) + (act.status !== 'ready' ? ' · ' + t('comingSoon') : '')) : null,
        unlocked ? h('span', { class: 'badge-date' }, t('badgeEarned', { date: formatDate(storage.getBadgeDate(b.id)) })) : null);
    }));

    el.append(
      topBar(t('badgesTitle'), { onBack: () => router.back(), right: pointsChip() }),
      h('main', { class: 'screen-body' },
        h('div', { class: 'badges-summary' },
          h('div', { class: 'bar' }, h('i', { style: { width: (got / BADGES.length * 100) + '%' } })),
          h('span', {}, t('badgesCollected', { n: got, m: BADGES.length }))),
        grid));
  },
};
