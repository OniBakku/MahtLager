/* Навигация между экранами:
   Главное меню → Выбор профессии → Этапы 1..N → Игра; Значки скаута; Настройки.
   Роутер не знает о содержимом профессий: экран игры отдаёт контейнер активности целиком.

   Экран — объект { mount(el, params), unmount?(), onKey?(e) → true если обработал,
                    onLangChange?() }.
   Если у экрана нет onLangChange, при смене языка он перерисовывается целиком. */

import { bus, EVENTS } from './event_bus.js';
import { onKeyDown } from './device_input.js';
import { platform } from './platform_bridge.js';

const screens = new Map();
const stack = [];
let root = null;
let current = null;    // { name, params, screen, el }

function mountScreen(name, params) {
  const screen = screens.get(name);
  if (!screen) throw new Error('Unknown screen: ' + name);
  if (current) {
    try { current.screen.unmount?.(); } catch (e) { console.error(e); }
  }
  root.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'screen screen--' + name;
  root.appendChild(el);
  current = { name, params, screen, el };
  screen.mount(el, params || {});
  bus.emit(EVENTS.SCREEN_CHANGED, { name, params });
}

export const router = {
  init(rootEl) {
    root = rootEl;
    bus.on(EVENTS.LANG_CHANGED, () => this.refresh(true));
    bus.on(EVENTS.PROFILE_CHANGED, () => this.refresh());
    onKeyDown(e => {
      if (!current) return;
      if (current.screen.onKey && current.screen.onKey(e)) return;
      if (e.code === 'Escape' && !e.repeat) this.back();
    });
    platform.onBackButton(() => {
      if (current?.screen.onBack && current.screen.onBack()) return;
      if (!this.back()) platform.exitApp();
    });
  },

  register(name, screen) { screens.set(name, screen); },

  /** Перейти на экран. replace — не запоминать текущий в истории. */
  go(name, params = {}, { replace = false } = {}) {
    if (current && !replace) stack.push({ name: current.name, params: current.params });
    mountScreen(name, params);
  },

  /** Вернуться назад. @returns {boolean} false, если возвращаться некуда. */
  back() {
    const prev = stack.pop();
    if (!prev) {
      if (current && current.name !== 'menu') { mountScreen('menu', {}); return true; }
      return false;
    }
    mountScreen(prev.name, prev.params);
    return true;
  },

  /** Вернуться к ближайшему экрану name в истории (или открыть его). */
  backTo(name, params) {
    while (stack.length && stack[stack.length - 1].name !== name) stack.pop();
    const prev = stack.pop();
    mountScreen(name, prev ? prev.params : (params || {}));
  },

  /** Перерисовать текущий экран (после смены языка/профиля). */
  refresh(langChange) {
    if (!current) return;
    if (langChange && current.screen.onLangChange) { current.screen.onLangChange(); return; }
    mountScreen(current.name, current.params);
  },

  get currentName() { return current?.name || null; },
};
