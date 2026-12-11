/* Выбор локации (по категориям) и этапов сложности внутри неё.
   Под сеткой основных этапов — бонусный раздел экстра-этапов (entry.extra), если он есть:
   карточки-ветки по 5 этапов; раздел открывается после первых extra.unlockAfter этапов.
   На экране этапов есть аккуратный переключатель «Режим разработчика» —
   открывает все этапы для быстрого теста. */

import { t, tr } from '../core/i18n.js';
import { storage } from '../core/storage.js';
import { router } from '../core/router.js';
import { CATEGORIES, activitiesInCategory, getActivity, extraStageList, getExtraInfo } from '../data/activities_registry.js';
import { getBadge } from '../data/badges.js';
import { THEMES, DEFAULT_THEME, themeKeys } from '../data/items.js';
import { DEV_TOOLS_ENABLED } from '../data/config.js';
import { drawBadge, drawEmblem, isAnimatedEmblem } from '../../assets/drawers/badges_art.js';
import { drawCrate } from '../../assets/drawers/crate.js';
import { drawExtraIcon } from '../../assets/drawers/extra_icons.js';
import { h, canvasView, click, pointsChip, topBar, starsRow, formatTime } from './ui_kit.js';

const LOCK_SVG = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';

/** Раздел экстра-этапов открыт: пройдены первые extra.unlockAfter основных этапов. */
export function isExtraSectionOpen(entry) {
  const need = entry.extra?.unlockAfter ?? 0;
  for (let i = 0; i < need; i++) if (!storage.isStageCompleted(entry.id, i)) return false;
  return true;
}

/** Экстра-этап открыт: раздел открыт и это первый этап ветки или пройден предыдущий в ветке. */
export function isExtraStageUnlocked(entry, idx) {
  const info = getExtraInfo(entry, idx);
  if (!info || !isExtraSectionOpen(entry)) return false;
  return info.pos === 0 || storage.isStageCompleted(entry.id, idx - 1);
}

function emblemCanvas(entry, size = 92) {
  return canvasView(size, size, (c, time) => {
    c.fillStyle = entry.color;
    c.beginPath(); c.roundRect ? c.roundRect(4, 4, size - 8, size - 8, 22) : c.rect(4, 4, size - 8, size - 8); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(4, 4, size - 8, (size - 8) * 0.4);
    drawEmblem(c, entry.icon, size / 2, size / 2, size * 0.78, null, time);
  }, { className: 'act-emblem', animate: entry.status === 'ready' && isAnimatedEmblem(entry.icon) });
}

function miniBadge(badgeId, size = 40) {
  const b = getBadge(badgeId);
  if (!b) return null;
  const unlocked = storage.hasBadge(badgeId);
  return canvasView(size, size, (c, time) => drawBadge(c, b, size / 2, size / 2, size - 4, { unlocked, time }), { animate: unlocked, className: 'mini-badge' });
}

/* ============================ ЛОКАЦИИ ============================ */
export const ActivitiesScreen = {
  mount(el) {
    const main = h('main', { class: 'screen-body' });
    for (const cat of CATEGORIES) {
      const acts = activitiesInCategory(cat.id);
      if (!acts.length) continue;
      main.append(h('section', { class: 'cat' + (cat.secret ? ' cat--secret' : ''), style: { '--cat-color': cat.color } },
        h('h2', { class: 'cat-title' }, cat.secret ? h('span', { class: 'secret-stamp' }, t('secretTag')) : null, tr(cat.title)),
        h('div', { class: 'act-grid' }, acts.map(a => activityCard(a)))));
    }
    el.append(topBar(t('chooseActivity'), { onBack: () => router.back(), right: pointsChip() }), main);
  },
};

function activityCard(a) {
  const ready = a.status === 'ready';
  const total = a.stages.length;
  const done = ready ? storage.completedStageCount(a.id, total) : 0;
  const badge = getBadge(a.badgeId);
  const card = h('button', {
    class: 'act-card' + (ready ? '' : ' is-soon') + (storage.isActivityCompleted(a.id) ? ' is-done' : ''),
    type: 'button', disabled: !ready,
    style: { '--act-color': a.color },
    on: { click: () => { click(); router.go('stages', { activityId: a.id }); } },
  },
  emblemCanvas(a),
  h('div', { class: 'act-info' },
    h('h3', {}, tr(a.title)),
    h('p', {}, tr(a.description)),
    ready
      ? h('div', { class: 'act-progress' },
        h('div', { class: 'bar' }, h('i', { style: { width: (total ? done / total * 100 : 0) + '%' } })),
        h('span', {}, t('stagesProgress', { n: done, m: total })))
      : h('span', { class: 'soon-tag' }, t('comingSoon'))),
  h('div', { class: 'act-badge', title: badge ? tr(badge.title) : '' }, miniBadge(a.badgeId, 52)));
  return card;
}

/* ============================ ЭТАПЫ ============================ */
let stagesState = null;

export const StagesScreen = {
  mount(el, params) {
    const entry = getActivity(params.activityId);
    if (!entry) { router.backTo('activities'); return; }
    stagesState = { entry, el };
    this.render();
  },

  render() {
    const { entry, el } = stagesState;
    el.innerHTML = '';
    const dev = DEV_TOOLS_ENABLED && !!storage.getSetting('devMode');
    const main = h('main', { class: 'screen-body stages-body' });

    // выбор темы предметов (если локация поддерживает)
    if (entry.options?.themes) {
      const cur = storage.getThemeFor(entry.id, DEFAULT_THEME);
      main.append(h('section', { class: 'theme-pick' },
        h('h2', { class: 'section-title' }, t('chooseTheme')),
        h('div', { class: 'theme-grid' }, themeKeys().map(key => {
          const th = THEMES[key];
          return h('button', {
            class: 'theme-card' + (key === cur ? ' is-selected' : ''), type: 'button',
            on: { click: () => { click(); storage.setThemeFor(entry.id, key); this.render(); } },
          },
          canvasView(120, 104, (c, time) => {
            th.items.slice(0, 4).forEach((it, j) => {
              const bob = key === cur ? Math.sin(time * 4 + j) * 2 : 0;
              drawCrate(c, 60 + (j % 2 ? 27 : -27), 30 + Math.floor(j / 2) * 44 + bob, 44, it, { depth: 9 });
            });
          }, { animate: key === cur }),
          h('span', {}, tr(th.title)));
        }))));
    }

    // этапы
    const nextIdx = entry.stages.findIndex((_, i) => !storage.isStageCompleted(entry.id, i));
    main.append(h('section', {},
      h('h2', { class: 'section-title' }, t('chooseStage')),
      h('div', { class: 'stage-grid' }, entry.stages.map((st, i) => {
        const rec = storage.getStageRecord(entry.id, i);
        const unlocked = dev || storage.isStageUnlocked(entry.id, i);
        return h('button', {
          class: 'stage-tile' + (rec ? ' is-done' : '') + (!unlocked ? ' is-locked' : '') + (i === nextIdx && unlocked ? ' is-next' : ''),
          type: 'button', disabled: !unlocked,
          on: { click: () => this.play(i) },
        },
        h('span', { class: 'stage-num' }, String(i + 1)),
        h('span', { class: 'stage-label' }, tr(st.label) || t('stage', { n: i + 1 })),
        unlocked ? starsRow(rec ? rec.stars : 0) : h('span', { class: 'lock-ico', html: LOCK_SVG }));
      }))));

    if (entry.extra) main.append(this.extraSection(entry, dev));

    // награда и режим разработчика
    const badge = getBadge(entry.badgeId);
    const footer = h('footer', { class: 'stages-footer' },
      badge ? h('div', { class: 'reward' }, miniBadge(entry.badgeId, 56),
        h('span', {}, t('badgeForActivity', { name: tr(badge.title) }))) : h('span'));
    if (DEV_TOOLS_ENABLED) {
      const input = h('input', { type: 'checkbox', class: 'switch-input' });
      input.checked = dev;
      input.addEventListener('change', () => { click(); storage.setSetting('devMode', input.checked); this.render(); });
      footer.append(h('label', { class: 'dev-toggle' + (dev ? ' is-on' : '') }, input,
        h('span', { class: 'switch' }),
        h('span', { class: 'dev-text' }, h('b', {}, t('devMode')), h('small', {}, t('devModeHint')))));
    }
    main.append(footer);

    el.append(topBar(tr(entry.title), { onBack: () => router.back(), right: pointsChip() }), main);
  },

  /** Бонусный раздел: заголовок и карточки-ветки с плитками экстра-этапов. */
  extraSection(entry, dev) {
    const ex = entry.extra;
    const open = dev || isExtraSectionOpen(entry);
    const list = extraStageList(entry);
    return h('section', { class: 'extra-section' + (open ? '' : ' is-locked') },
      h('h2', { class: 'extra-title' }, tr(ex.title)),
      h('p', { class: 'extra-sub' }, tr(ex.subtitle)),
      h('div', { class: 'extra-branches' }, ex.branches.map((br, bi) => {
        const items = list.filter(x => x.branchIndex === bi);
        const done = items.filter(x => storage.isStageCompleted(entry.id, x.index)).length;
        const nextItem = items.find(x => !storage.isStageCompleted(entry.id, x.index));
        return h('div', { class: 'extra-card', style: { '--br-c1': br.color, '--br-c2': br.color2 } },
          h('div', { class: 'extra-card-head' },
            canvasView(64, 64, c => drawExtraIcon(c, br.icon, 32, 32, 54), { className: 'extra-ico' }),
            h('div', { class: 'extra-card-text' },
              h('h3', {}, tr(br.title)),
              h('p', {}, tr(br.subtitle)),
              h('span', { class: 'extra-count' }, done + ' / ' + items.length))),
          h('div', { class: 'extra-stages' }, items.map(x => {
            const rec = storage.getStageRecord(entry.id, x.index);
            const unlocked = dev || isExtraStageUnlocked(entry, x.index);
            const isNext = unlocked && x === nextItem;
            return h('button', {
              class: 'extra-tile' + (rec ? ' is-done' : '') + (!unlocked ? ' is-locked' : '') + (isNext ? ' is-next' : ''),
              type: 'button', disabled: !unlocked, title: tr(x.stage.label),
              on: { click: () => this.play(x.index) },
            },
            h('span', { class: 'extra-num' }, t('extraStage', { n: x.num })),
            h('span', { class: 'extra-label' }, tr(x.stage.label)),
            !unlocked ? h('span', { class: 'lock-ico', html: LOCK_SVG })
              : rec?.bestTime && x.stage.timeLimit ? h('span', { class: 'extra-time' }, '⏱ ' + formatTime(rec.bestTime))
                : starsRow(rec ? rec.stars : 0));
          })),
          !open ? h('div', { class: 'extra-lock' }, h('span', { class: 'lock-ico', html: LOCK_SVG }), h('span', {}, tr(ex.lockText))) : null);
      })));
  },

  play(i) {
    const { entry } = stagesState;
    click();
    router.go('game', { activityId: entry.id, stageIndex: i });
  },

  onKey(e) {
    if (e.repeat || !stagesState) return false;
    const { entry } = stagesState;
    const dev = DEV_TOOLS_ENABLED && !!storage.getSetting('devMode');
    const can = i => i >= 0 && i < entry.stages.length && (dev || storage.isStageUnlocked(entry.id, i));
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      let i = entry.stages.findIndex((_, k) => !storage.isStageCompleted(entry.id, k));
      if (i < 0) i = entry.stages.length - 1;
      if (can(i)) this.play(i);
      return true;
    }
    const m = /^Digit([0-9])$/.exec(e.code);
    if (m) { const i = m[1] === '0' ? 9 : +m[1] - 1; if (can(i)) this.play(i); return true; }
    if (entry.options?.themes && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      const keys = themeKeys(), cur = keys.indexOf(storage.getThemeFor(entry.id, DEFAULT_THEME));
      const nx = (cur + (e.code === 'ArrowRight' ? 1 : keys.length - 1)) % keys.length;
      click(); storage.setThemeFor(entry.id, keys[nx]); this.render();
      return true;
    }
    return false;
  },

  unmount() { stagesState = null; },
};
