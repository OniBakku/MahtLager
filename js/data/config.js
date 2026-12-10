/* Глобальная конфигурация приложения. */

/** Язык по умолчанию при первом запуске: 'ru' | 'de' | 'en' */
export const DEFAULT_LANG = 'ru';
export const LANGS = ['ru', 'de', 'en'];

export const APP = Object.freeze({
  id: 'mathlager',
  version: '2.0.0',
  storageKey: 'mathlager.save.v2',
});

/** Логический размер игрового мира для Canvas-локаций (масштабируется под экран). */
export const WORLD = Object.freeze({ width: 1600, height: 900 });

/** Режимы управления: auto — определяется устройством и первым касанием. */
export const INPUT_MODES = ['auto', 'touch', 'desktop'];
export const DEFAULT_INPUT_MODE = 'auto';

/** Разрешить переключатель «Режим разработчика» на экране этапов. */
export const DEV_TOOLS_ENABLED = true;

/** Начальное количество баллов у нового профиля. */
export const START_POINTS = 0;
