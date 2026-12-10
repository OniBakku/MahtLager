/* Переводы RU / DE / EN.
   t('key', { n: 5 }) — строка интерфейса с подстановками;
   tr({ ru, de, en }) — перевод объекта из справочников (названия, описания);
   registerLocales({ ru: {...}, de: {...}, en: {...} }) — локация добавляет свои строки. */

import { LOCALES } from '../data/locales.js';
import { DEFAULT_LANG, LANGS } from '../data/config.js';
import { bus, EVENTS } from './event_bus.js';
import { storage } from './storage.js';
import { format } from './utils.js';

const dict = { ru: {}, de: {}, en: {} };
let lang = DEFAULT_LANG;

export function registerLocales(extra) {
  for (const l of Object.keys(extra)) {
    dict[l] = dict[l] || {};
    Object.assign(dict[l], extra[l]);
  }
}
registerLocales(LOCALES);

export function initI18n() {
  const saved = storage.getSetting('lang');
  applyLang(LANGS.includes(saved) ? saved : DEFAULT_LANG);
}

function applyLang(l) {
  lang = l;
  document.documentElement.lang = l;
  document.title = t('appTitle');
}

export function getLang() { return lang; }
export function getLangs() { return LANGS.slice(); }

export function setLang(l) {
  if (!LANGS.includes(l) || l === lang) return;
  applyLang(l);
  storage.setSetting('lang', l);
  bus.emit(EVENTS.LANG_CHANGED, { lang: l });
}

export function t(key, params) {
  let s = dict[lang]?.[key];
  if (s == null) s = dict[DEFAULT_LANG]?.[key];
  if (s == null) s = dict.ru?.[key];
  if (s == null) return key;
  return format(s, params);
}

export function tr(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] ?? obj[DEFAULT_LANG] ?? obj.ru ?? obj.en ?? '';
}

/** Локализованная дата для витрины значков. */
export function formatDate(ts) {
  const loc = { ru: 'ru-RU', de: 'de-DE', en: 'en-GB' }[lang] || 'ru-RU';
  try { return new Date(ts).toLocaleDateString(loc); } catch (e) { return new Date(ts).toDateString(); }
}
