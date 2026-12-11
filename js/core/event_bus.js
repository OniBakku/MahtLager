/* Шина событий: слабая связь между ядром, экранами и локациями.
   Локации НЕ меняют сохранения напрямую — они сообщают о событиях,
   а ядро (progress.js) начисляет баллы, этапы и значки. */

export const EVENTS = Object.freeze({
  POINTS_ADDED: 'pointsAdded',             // { amount, activityId, stageIndex }
  STAGE_COMPLETED: 'stageCompleted',       // { activityId, stageIndex, passed, stars, correct, total, mistakes, perfect, earned }
  ACTIVITY_COMPLETED: 'activityCompleted', // { activityId }
  BADGE_UNLOCKED: 'badgeUnlocked',         // { badgeId, badge }
  PLAY_SOUND: 'playSound',                 // { name, args }
  MUSIC: 'music',                          // { theme } — фоновая тема (null — тишина)
  MUSIC_PARAM: 'musicParam',               // { key, value } — параметр темы (urgency…)
  ANSWER_RESULT: 'answerResult',           // { correct, activityId }
  LANG_CHANGED: 'langChanged',             // { lang }
  INPUT_MODE_CHANGED: 'inputModeChanged',  // { mode, setting }
  PROFILE_CHANGED: 'profileChanged',       // { profileId }
  POINTS_CHANGED: 'pointsChanged',         // { points }
  SETTINGS_CHANGED: 'settingsChanged',     // { key, value }
  SCREEN_CHANGED: 'screenChanged',         // { name, params }
});

class EventBus {
  constructor() { this.map = new Map(); }

  on(type, fn) {
    if (!this.map.has(type)) this.map.set(type, new Set());
    this.map.get(type).add(fn);
    return () => this.off(type, fn);
  }

  once(type, fn) {
    const off = this.on(type, payload => { off(); fn(payload); });
    return off;
  }

  off(type, fn) { this.map.get(type)?.delete(fn); }

  emit(type, payload) {
    const set = this.map.get(type);
    if (!set) return;
    for (const fn of [...set]) {
      try { fn(payload); } catch (err) { console.error('[bus] handler error for', type, err); }
    }
  }
}

export const bus = new EventBus();
