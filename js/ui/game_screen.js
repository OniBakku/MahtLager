/* Экран «Игра»: загружает модуль локации из реестра, управляет её жизненным
   циклом (init → start → pause/resume → destroy), показывает паузу и итоги этапа.
   Общий для всех локаций — сами механики живут в js/activities/<id>/. */

import { t, tr } from '../core/i18n.js';
import { storage } from '../core/storage.js';
import { router } from '../core/router.js';
import { audio } from '../core/audio.js';
import { getActivity, getStage, getExtraInfo } from '../data/activities_registry.js';
import { DEFAULT_THEME } from '../data/items.js';
import { h, click, langSwitch, soundToggle, starsRow, formatTime } from './ui_kit.js';

const PAUSE_SVG = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';

let S = null;   // состояние текущего экрана

/** Есть ли следующий этап: у основных — следующий по номеру, у экстра — следующий в той же ветке. */
function hasNextStage(entry, idx) {
  const ex = getExtraInfo(entry, idx);
  if (ex) return ex.pos < ex.branch.stages.length - 1;
  return idx + 1 < entry.stages.length;
}

/** Подпись этапа: «Этап 7» или «Экстра 3». */
function stageTitle(entry, idx) {
  const ex = getExtraInfo(entry, idx);
  return ex ? t('extraStage', { n: ex.num }) : t('stage', { n: idx + 1 });
}

function onVisibility() {
  if (document.hidden && S && !S.paused && !S.result && S.activity) GameScreen.setPaused(true);
}

export const GameScreen = {
  async mount(el, params) {
    const entry = getActivity(params.activityId);
    const stageIndex = params.stageIndex | 0;
    const stage = getStage(entry, stageIndex);          // основной или экстра-этап
    if (!entry || !stage || entry.status !== 'ready') { router.backTo('activities'); return; }

    S = { el, entry, stage, stageIndex, activity: null, paused: false, result: null, overlay: null, token: {} };
    const token = S.token;

    const layer = h('div', { class: 'activity-layer' });
    const pauseBtn = h('button', { class: 'game-pause-btn', type: 'button', 'aria-label': t('pause'), html: PAUSE_SVG,
      on: { click: () => { click(); pauseBtn.blur(); this.setPaused(!S.paused); } } });
    const soundBtn = soundToggle('game-sound-btn', { compact: true });
    soundBtn.addEventListener('click', () => soundBtn.blur());
    const loading = h('div', { class: 'game-loading' }, t('loading'));
    el.append(layer, soundBtn, pauseBtn, loading);
    audio.duckMusic(false);
    S.layer = layer; S.pauseBtn = pauseBtn;
    document.addEventListener('visibilitychange', onVisibility);

    try {
      const mod = await entry.load();
      if (S?.token !== token) return;               // экран уже закрыт
      const Activity = mod.default;
      const activity = new Activity({
        container: layer,
        entry, stage, stageIndex,
        params: { theme: storage.getThemeFor(entry.id, DEFAULT_THEME) },
        host: {
          requestPause: () => this.setPaused(true),
          onComplete: result => this.showResults(result),
        },
      });
      S.activity = activity;
      if (window.__app) window.__app.activity = activity;   // отладка из консоли
      await activity.init();
      if (S?.token !== token) { activity.destroy(); return; }
      loading.remove();
      activity.start();
      S.ready = true;
    } catch (err) {
      console.error(err);
      loading.textContent = t('loadError');
      loading.classList.add('is-error');
    }
  },

  unmount() {
    document.removeEventListener('visibilitychange', onVisibility);
    if (S?.activity) { try { S.activity.destroy(); } catch (e) { console.error(e); } }
    S = null;
    audio.stopMusic();          // плавное затухание; «Ещё раз» с той же темой подхватит её без паузы
  },

  onLangChange() {
    if (!S) return;
    S.activity?.onLangChange();
    if (S.overlay) {
      if (S.result) this.showResults(S.result, true);
      else if (S.paused) this.renderPause();
    }
  },

  /* ---------------- пауза ---------------- */
  setPaused(p) {
    if (!S || !S.ready || S.result) return;
    S.paused = p;
    audio.duckMusic(p);
    if (p) { S.activity.pause(); this.renderPause(); }
    else { S.activity.resume(); this.closeOverlay(); }
  },

  renderPause() {
    this.closeOverlay();
    const ov = h('div', { class: 'overlay' },
      h('div', { class: 'overlay-card pause-card' },
        h('h2', {}, t('pause')),
        langSwitch({ big: true }),
        soundToggle(),
        h('button', { class: 'btn btn--play btn--lg', type: 'button', on: { click: () => { click(); this.setPaused(false); } } }, t('resume')),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn btn--grey', type: 'button', on: { click: () => { click(); router.backTo('stages'); } } }, t('toStages')),
          h('button', { class: 'btn btn--grey', type: 'button', on: { click: () => { click(); router.backTo('menu'); } } }, t('menu')))));
    S.el.append(ov);
    S.overlay = ov;
  },

  closeOverlay() { if (S?.overlay) { S.overlay.remove(); S.overlay = null; } },

  /* ---------------- итоги этапа ---------------- */
  showResults(result, rerender) {
    if (!S) return;
    S.result = result;
    S.activity?.pause();
    audio.duckMusic(true);
    this.closeOverlay();
    const { entry, stageIndex } = S;
    const hasNext = hasNextStage(entry, stageIndex);
    const last = stageIndex === entry.stages.length - 1;
    const timed = typeof result.time === 'number';
    const record = timed && result.passed && !(result.prevBest > 0 && result.prevBest <= result.time);
    const card = h('div', { class: 'overlay-card result-card ' + (result.passed ? 'is-passed' : 'is-failed') },
      h('p', { class: 'result-kicker' }, tr(entry.title) + ' · ' + stageTitle(entry, stageIndex)),
      h('h2', {}, result.passed ? t('stagePassed') : t('stageFailed')),
      starsRow(result.stars),
      timed
        ? h('p', { class: 'result-line' }, t('resultTime', { t: formatTime(result.time) }) + (result.passed
          ? ' · ' + (record ? t('newRecord') : t('bestTime', { t: formatTime(result.prevBest) })) : ''))
        : h('p', { class: 'result-line' }, t('resultCorrect', { c: result.correct, t: result.total })),
      result.earned ? h('p', { class: 'result-earned' }, t('resultEarned', { n: result.earned })) : null,
      !result.passed ? h('p', { class: 'result-hint' }, result.failKey ? t(result.failKey) : t('stageFailedHint', { n: result.needed, m: result.total })) : null,
      result.passed && last ? h('p', { class: 'result-done' }, t('activityDone')) : null,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn btn--grey', type: 'button', on: { click: () => { click(); router.backTo('stages'); } } }, t('toStages')),
        h('button', { class: 'btn ' + (result.passed && hasNext ? 'btn--blue' : 'btn--play'), type: 'button', on: { click: () => this.retry() } }, t('retry')),
        result.passed && hasNext
          ? h('button', { class: 'btn btn--play', type: 'button', on: { click: () => this.next() } }, t('nextStage') + ' ▶')
          : null));
    const ov = h('div', { class: 'overlay overlay--result' }, card);
    if (!rerender && result.passed) audio.play('fanfare');
    S.el.append(ov);
    S.overlay = ov;
  },

  retry() {
    click();
    router.go('game', { activityId: S.entry.id, stageIndex: S.stageIndex }, { replace: true });
  },

  next() {
    click();
    router.go('game', { activityId: S.entry.id, stageIndex: S.stageIndex + 1 }, { replace: true });
  },

  /* ---------------- клавиатура ---------------- */
  onKey(e) {
    if (!S) return true;
    const c = e.code;
    if (c === 'KeyM') { if (!e.repeat) audio.toggleMute(); return true; }
    if (S.result) {
      if (e.repeat) return true;
      const passedNext = S.result.passed && hasNextStage(S.entry, S.stageIndex);
      if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { passedNext ? this.next() : this.retry(); }
      else if (c === 'Escape') { click(); router.backTo('stages'); }
      return true;
    }
    if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) this.setPaused(!S.paused); return true; }
    if (S.paused) {
      if (!e.repeat && (c === 'Enter' || c === 'NumpadEnter' || c === 'Space')) this.setPaused(false);
      return true;
    }
    if (S.ready) S.activity.onKeyDown(e);
    return true;
  },

  onBack() {
    if (!S) return false;
    if (S.result) { router.backTo('stages'); return true; }
    this.setPaused(!S.paused);
    return true;
  },
};
