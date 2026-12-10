/* Умное управление.
   Настройка: 'auto' | 'touch' (Планшет) | 'desktop' (ПК).
   В режиме auto:
     - устройство с основным «грубым» указателем (планшет/телефон) сразу получает тач-интерфейс;
     - на ПК тач-интерфейс скрыт, показываются компактные подсказки WASD / Пробел / Enter;
     - первое касание сенсорного экрана включает тач-интерфейс (джойстик + крупные кнопки);
     - нажатие игровых клавиш или заметное движение мыши возвращает режим ПК.
   Активный режим пишется в <body data-input="touch|desktop"> — CSS показывает/прячет элементы. */

import { bus, EVENTS } from './event_bus.js';
import { storage } from './storage.js';
import { INPUT_MODES } from '../data/config.js';

const keys = new Set();
const keyHandlers = new Set();
let setting = 'auto';
let detected = 'desktop';
let mouseTravel = 0;

const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter']);
const PREVENT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'NumpadEnter', 'Backspace']);

export const isTypingTarget = el =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

function guessDevice() {
  const mm = q => window.matchMedia && window.matchMedia(q).matches;
  const coarsePrimary = mm('(pointer: coarse)');
  const anyFine = mm('(any-pointer: fine)');
  return coarsePrimary && !anyFine ? 'touch' : 'desktop';
}

function apply() {
  const mode = getInputMode();
  document.body.dataset.input = mode;
  bus.emit(EVENTS.INPUT_MODE_CHANGED, { mode, setting });
}

function detect(mode) {
  if (setting !== 'auto' || detected === mode) return;
  detected = mode;
  apply();
}

export function initDeviceInput() {
  const saved = storage.getSetting('inputMode');
  setting = INPUT_MODES.includes(saved) ? saved : 'auto';
  detected = guessDevice();

  window.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') { mouseTravel = 0; detect('touch'); }
  }, true);

  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || detected !== 'touch') return;
    mouseTravel += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
    if (mouseTravel > 60) detect('desktop');
  }, true);

  window.addEventListener('keydown', e => {
    if (isTypingTarget(e.target)) return;
    if (PREVENT.has(e.code)) e.preventDefault();
    keys.add(e.code);
    if (GAME_KEYS.has(e.code)) detect('desktop');
    for (const fn of [...keyHandlers]) {
      try { fn(e); } catch (err) { console.error('[input] key handler error', err); }
    }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  apply();
}

/** Фактический режим интерфейса: 'touch' | 'desktop'. */
export function getInputMode() {
  if (setting === 'touch') return 'touch';
  if (setting === 'desktop') return 'desktop';
  return detected;
}
export const isTouchMode = () => getInputMode() === 'touch';
export const getInputSetting = () => setting;

export function setInputSetting(v) {
  if (!INPUT_MODES.includes(v)) return;
  setting = v;
  if (v === 'auto') detected = guessDevice();
  storage.setSetting('inputMode', v);
  apply();
}

/** Подписка на нажатия клавиш (повторы автоповтора приходят с e.repeat). */
export function onKeyDown(fn) { keyHandlers.add(fn); return () => keyHandlers.delete(fn); }

export const keyboard = {
  isDown: code => keys.has(code),
  anyDown: codes => codes.some(c => keys.has(c)),
  clear: () => keys.clear(),
  /** Вектор движения по WASD / стрелкам: { x, y } в диапазоне -1..1. */
  moveVector() {
    let x = 0, y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    return { x, y };
  },
};
