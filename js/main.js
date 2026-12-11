/* Точка входа: инициализация ядра, регистрация экранов, запуск. */

import { storage } from './core/storage.js';
import { initI18n } from './core/i18n.js';
import { initAudio, audio } from './core/audio.js';
import { initDeviceInput } from './core/device_input.js';
import { initProgress } from './core/progress.js';
import { router } from './core/router.js';
import { MenuScreen } from './ui/menu_screen.js';
import { ActivitiesScreen, StagesScreen } from './ui/activities_screen.js';
import { GameScreen } from './ui/game_screen.js';
import { BadgesScreen } from './ui/badges_screen.js';
import { SettingsScreen } from './ui/settings_screen.js';
import { initNotifications } from './ui/notifications.js';

function boot() {
  storage.load();
  initI18n();
  initAudio();
  initDeviceInput();
  initProgress();
  initNotifications();

  router.init(document.getElementById('app'));
  router.register('menu', MenuScreen);
  router.register('activities', ActivitiesScreen);
  router.register('stages', StagesScreen);
  router.register('game', GameScreen);
  router.register('badges', BadgesScreen);
  router.register('settings', SettingsScreen);
  router.go('menu');

  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else audio.wake(); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('canvas, .tc-layer')) e.preventDefault(); });
  document.body.classList.add('is-ready');

  // для отладки из консоли браузера
  window.__app = { storage, router };
}

boot();
