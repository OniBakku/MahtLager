/* Правила прогресса: слушает события локаций и обновляет сохранения.
   Локации только сообщают о фактах (pointsAdded, answerResult, stageCompleted),
   а здесь решается, что сохранить и какие нашивки выдать. */

import { bus, EVENTS } from './event_bus.js';
import { storage } from './storage.js';
import { BADGES, getBadge } from '../data/badges.js';
import { ACTIVITIES, getActivity } from '../data/activities_registry.js';

function unlock(badgeId) {
  if (!getBadge(badgeId)) return;
  if (storage.unlockBadge(badgeId)) bus.emit(EVENTS.BADGE_UNLOCKED, { badgeId, badge: getBadge(badgeId) });
}

function totalCompletedStages() {
  return ACTIVITIES.reduce((n, a) => n + storage.completedStageCount(a.id, a.stages.length), 0);
}

/** Проверить все правила значков, относящиеся к типу события. */
function checkBadges(types, ctx = {}) {
  const stats = storage.getStats();
  const profile = storage.getProfile();
  for (const b of BADGES) {
    const u = b.unlock;
    if (!u || !types.includes(u.type) || storage.hasBadge(b.id)) continue;
    let ok = false;
    switch (u.type) {
      case 'activityComplete': ok = storage.isActivityCompleted(u.activityId); break;
      case 'stagesCompleted': ok = totalCompletedStages() >= u.count; break;
      case 'perfectStage': ok = !!ctx.perfect; break;
      case 'correctStreak': ok = stats.bestStreak >= u.count; break;
      case 'totalEarned': ok = profile.totalEarned >= u.count; break;
    }
    if (ok) unlock(b.id);
  }
}

export function initProgress() {
  bus.on(EVENTS.POINTS_ADDED, ({ amount }) => {
    if (!amount) return;
    const points = storage.addPoints(amount);
    bus.emit(EVENTS.POINTS_CHANGED, { points });
    checkBadges(['totalEarned']);
  });

  bus.on(EVENTS.ANSWER_RESULT, ({ correct }) => {
    storage.recordAnswer(!!correct);
    checkBadges(['correctStreak']);
  });

  bus.on(EVENTS.STAGE_COMPLETED, r => {
    if (!r.passed) return;
    storage.saveStageResult(r.activityId, r.stageIndex, { stars: r.stars, correct: r.correct, time: r.time });
    if (r.perfect) storage.recordPerfectStage();
    checkBadges(['stagesCompleted', 'perfectStage'], { perfect: r.perfect });

    // Прохождение последнего этапа закрывает локацию и выдаёт её нашивку.
    const act = getActivity(r.activityId);
    if (act && r.stageIndex === act.stages.length - 1) {
      bus.emit(EVENTS.ACTIVITY_COMPLETED, { activityId: r.activityId });
    }
  });

  bus.on(EVENTS.ACTIVITY_COMPLETED, ({ activityId }) => {
    storage.markActivityCompleted(activityId);
    const act = getActivity(activityId);
    if (act?.badgeId) unlock(act.badgeId);
    checkBadges(['activityComplete']);
  });
}
