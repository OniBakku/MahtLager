/* Сохранения в localStorage: настройки + профили игроков.
   Схема (version 2):
   {
     version: 2,
     settings: { lang, muted, inputMode, devMode, themeByActivity: { [activityId]: themeKey } },
     activeProfileId: 'p_xxx',
     profiles: {
       [id]: {
         id, name, createdAt,
         points,                // баллы опыта
         totalEarned,           // всего заработано за всё время
         stages: { [activityId]: { [stageIndex]: { stars, bestCorrect, plays, bestTime? } } },
         completedActivities: { [activityId]: timestamp },
         badges: { [badgeId]: timestamp },
         stats: { answers, correct, streak, bestStreak, perfectStages },
       }
     }
   }
   Внешний вид героя в профиле не хранится: его задаёт профессия (поле outfit в реестре).
   Модуль не знает про правила игры: решения принимает progress.js. */

import { APP, DEFAULT_LANG, LANGS, DEFAULT_INPUT_MODE, START_POINTS } from '../data/config.js';

const VERSION = 2;
let data = null;
let memoryOnly = false;

function uid() { return 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

function defaultSettings() {
  const nav = (navigator.language || '').slice(0, 2).toLowerCase();
  return {
    lang: LANGS.includes(DEFAULT_LANG) ? DEFAULT_LANG : (LANGS.includes(nav) ? nav : 'ru'),
    muted: false,
    inputMode: DEFAULT_INPUT_MODE,
    devMode: false,
    themeByActivity: {},
  };
}

function makeProfile(name) {
  return {
    id: uid(),
    name: name || 'Игрок',
    createdAt: Date.now(),
    points: START_POINTS,
    totalEarned: 0,
    stages: {},
    completedActivities: {},
    badges: {},
    stats: { answers: 0, correct: 0, streak: 0, bestStreak: 0, perfectStages: 0 },
  };
}

/** Дополняет недостающие поля (миграция старых/повреждённых сохранений). */
function normalize(d) {
  const out = d && typeof d === 'object' ? d : {};
  out.version = VERSION;
  out.settings = Object.assign(defaultSettings(), out.settings || {});
  if (!LANGS.includes(out.settings.lang)) out.settings.lang = DEFAULT_LANG;
  out.profiles = out.profiles && typeof out.profiles === 'object' ? out.profiles : {};
  for (const id of Object.keys(out.profiles)) {
    const base = makeProfile();
    const p = Object.assign(base, out.profiles[id]);
    p.id = id;
    delete p.gear;   // гардероб удалён: старые покупки одежды больше не нужны
    p.stats = Object.assign(makeProfile().stats, p.stats);
    out.profiles[id] = p;
  }
  if (!Object.keys(out.profiles).length) {
    const p = makeProfile();
    out.profiles[p.id] = p;
  }
  if (!out.profiles[out.activeProfileId]) out.activeProfileId = Object.keys(out.profiles)[0];
  return out;
}

function read() {
  try {
    const raw = localStorage.getItem(APP.storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    memoryOnly = true;
    return null;
  }
}

function write() {
  if (memoryOnly) return;
  try { localStorage.setItem(APP.storageKey, JSON.stringify(data)); }
  catch (e) { console.warn('[storage] save failed', e); memoryOnly = true; }
}

export const storage = {
  load() { data = normalize(read()); write(); return data; },
  save() { write(); },
  get raw() { return data; },

  /* ---------- настройки ---------- */
  getSettings() { return data.settings; },
  getSetting(key) { return data.settings[key]; },
  setSetting(key, value) { data.settings[key] = value; write(); },

  getThemeFor(activityId, fallback) { return data.settings.themeByActivity[activityId] || fallback; },
  setThemeFor(activityId, theme) { data.settings.themeByActivity[activityId] = theme; write(); },

  /* ---------- профили ---------- */
  getProfile() { return data.profiles[data.activeProfileId]; },
  listProfiles() { return Object.values(data.profiles).sort((a, b) => a.createdAt - b.createdAt); },
  createProfile(name) {
    const p = makeProfile((name || '').trim().slice(0, 20) || undefined);
    data.profiles[p.id] = p;
    data.activeProfileId = p.id;
    write();
    return p;
  },
  switchProfile(id) {
    if (!data.profiles[id]) return false;
    data.activeProfileId = id; write(); return true;
  },
  renameProfile(id, name) {
    if (data.profiles[id] && name.trim()) { data.profiles[id].name = name.trim().slice(0, 20); write(); }
  },
  deleteProfile(id) {
    if (!data.profiles[id] || Object.keys(data.profiles).length <= 1) return false;
    delete data.profiles[id];
    if (data.activeProfileId === id) data.activeProfileId = Object.keys(data.profiles)[0];
    write(); return true;
  },

  /* ---------- баллы ---------- */
  getPoints() { return this.getProfile().points; },
  addPoints(n) {
    const p = this.getProfile();
    p.points += n; if (n > 0) p.totalEarned += n;
    write(); return p.points;
  },

  /* ---------- этапы ---------- */
  getStageRecord(activityId, idx) { return this.getProfile().stages[activityId]?.[idx] || null; },
  isStageCompleted(activityId, idx) { return !!this.getStageRecord(activityId, idx); },
  completedStageCount(activityId, total) {
    let n = 0;
    for (let i = 0; i < total; i++) if (this.isStageCompleted(activityId, i)) n++;
    return n;
  },
  /** Этап открыт, если это первый этап или пройден предыдущий. */
  isStageUnlocked(activityId, idx) { return idx === 0 || this.isStageCompleted(activityId, idx - 1); },
  /** time (сек, необязательно) — время прохождения; хранится лучшее (наименьшее) bestTime. */
  saveStageResult(activityId, idx, { stars, correct, time }) {
    const p = this.getProfile();
    const act = p.stages[activityId] || (p.stages[activityId] = {});
    const prev = act[idx];
    act[idx] = {
      stars: Math.max(prev?.stars || 0, stars),
      bestCorrect: Math.max(prev?.bestCorrect || 0, correct),
      plays: (prev?.plays || 0) + 1,
    };
    const best = [prev?.bestTime, time].filter(v => typeof v === 'number' && v > 0);
    if (best.length) act[idx].bestTime = Math.min(...best);
    write();
  },
  markActivityCompleted(activityId) {
    const p = this.getProfile();
    if (!p.completedActivities[activityId]) { p.completedActivities[activityId] = Date.now(); write(); }
  },
  isActivityCompleted(activityId) { return !!this.getProfile().completedActivities[activityId]; },

  /* ---------- статистика ответов ---------- */
  recordAnswer(correct) {
    const s = this.getProfile().stats;
    s.answers++;
    if (correct) { s.correct++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); }
    else s.streak = 0;
    write();
    return s;
  },
  recordPerfectStage() { this.getProfile().stats.perfectStages++; write(); },
  getStats() { return this.getProfile().stats; },

  /* ---------- значки ---------- */
  hasBadge(id) { return !!this.getProfile().badges[id]; },
  getBadgeDate(id) { return this.getProfile().badges[id] || null; },
  /** @returns {boolean} true, если значок получен впервые */
  unlockBadge(id) {
    const p = this.getProfile();
    if (p.badges[id]) return false;
    p.badges[id] = Date.now(); write(); return true;
  },
  badgeCount() { return Object.keys(this.getProfile().badges).length; },

  /** Полный сброс (для отладки). */
  resetAll() { data = normalize(null); write(); },
};
