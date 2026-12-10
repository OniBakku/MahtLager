/* Настройки: управление (Авто / Планшет / ПК), звук, язык, профили игроков. */

import { t } from '../core/i18n.js';
import { storage } from '../core/storage.js';
import { router } from '../core/router.js';
import { bus, EVENTS } from '../core/event_bus.js';
import { getInputSetting, setInputSetting, getInputMode } from '../core/device_input.js';
import { h, click, pointsChip, topBar, langSwitch, soundToggle, starIcon } from './ui_kit.js';

const MODES = [
  { id: 'auto', label: 'modeAuto', hint: 'modeAutoHint' },
  { id: 'touch', label: 'modeTouch', hint: 'modeTouchHint' },
  { id: 'desktop', label: 'modeDesktop', hint: 'modeDesktopHint' },
];

let S = null;

export const SettingsScreen = {
  mount(el) {
    S = { el, confirmDelete: null };
    S.offMode = bus.on(EVENTS.INPUT_MODE_CHANGED, () => S && this.render());
    this.render();
  },
  unmount() { S?.offMode?.(); S = null; },

  render() {
    const { el } = S;
    el.innerHTML = '';
    const setting = getInputSetting();
    const cur = MODES.find(m => m.id === setting);
    const now = getInputMode() === 'touch' ? t('modeTouch') : t('modeDesktop');

    const controls = h('section', { class: 'settings-block' },
      h('h2', { class: 'section-title' }, t('controlMode')),
      h('div', { class: 'segmented', role: 'radiogroup' }, MODES.map(m =>
        h('button', { class: 'seg' + (m.id === setting ? ' is-active' : ''), type: 'button', role: 'radio',
          'aria-checked': m.id === setting ? 'true' : 'false',
          on: { click: () => { click(); setInputSetting(m.id); this.render(); } } }, t(m.label)))),
      h('p', { class: 'settings-hint' }, t(cur.hint)),
      h('p', { class: 'settings-now' }, t('modeNow', { mode: now })));

    const general = h('section', { class: 'settings-block' },
      h('h2', { class: 'section-title' }, t('language')),
      langSwitch({ big: true }),
      h('h2', { class: 'section-title' }, t('sound')),
      soundToggle());

    const active = storage.getProfile();
    const nameInput = h('input', { type: 'text', class: 'text-input', maxlength: '20', placeholder: t('profileNamePh') });
    const create = () => {
      click();
      storage.createProfile(nameInput.value.trim() || t('defaultPlayerName') + ' ' + (storage.listProfiles().length + 1));
      bus.emit(EVENTS.PROFILE_CHANGED, { profileId: storage.getProfile().id });
    };
    nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') create(); });

    const profiles = h('section', { class: 'settings-block' },
      h('h2', { class: 'section-title' }, t('profiles')),
      h('ul', { class: 'profile-list' }, storage.listProfiles().map(p => {
        const isActive = p.id === active.id;
        const canDelete = storage.listProfiles().length > 1;
        const confirming = S.confirmDelete === p.id;
        return h('li', { class: 'profile-row' + (isActive ? ' is-active' : '') },
          h('span', { class: 'profile-name' }, p.name),
          h('span', { class: 'profile-points' }, starIcon(), String(p.points)),
          isActive
            ? h('span', { class: 'tag' }, t('active'))
            : h('button', { class: 'btn btn--small btn--blue', type: 'button',
              on: { click: () => { click(); storage.switchProfile(p.id); bus.emit(EVENTS.PROFILE_CHANGED, { profileId: p.id }); } } }, t('play')),
          canDelete
            ? h('button', { class: 'btn btn--small ' + (confirming ? 'btn--danger' : 'btn--ghost'), type: 'button',
              on: { click: () => {
                click();
                if (!confirming) { S.confirmDelete = p.id; this.render(); return; }
                storage.deleteProfile(p.id);
                bus.emit(EVENTS.PROFILE_CHANGED, { profileId: storage.getProfile().id });
              } } }, confirming ? t('confirmDelete') : t('deleteProfile'))
            : null);
      })),
      h('div', { class: 'profile-new' }, nameInput,
        h('button', { class: 'btn btn--play btn--small', type: 'button', on: { click: create } }, t('create'))));

    el.append(
      topBar(t('settingsTitle'), { onBack: () => router.back(), right: pointsChip() }),
      h('main', { class: 'screen-body settings-body' }, controls, general, profiles));
  },
};
