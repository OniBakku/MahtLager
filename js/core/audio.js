/* Синтезированные звуки через Web Audio API (без файлов) + MUTE.
   Любой модуль может проиграть звук через шину:
     bus.emit(EVENTS.PLAY_SOUND, { name: 'success' })
   или напрямую audio.play('click'). */

import { bus, EVENTS } from './event_bus.js';
import { storage } from './storage.js';

let ac = null;
let master = null;
let muted = false;

function tone(freq, dur, type, vol, delay, slideTo) {
  if (!ac || muted) return;
  try {
    const t0 = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  } catch (e) { /* ignore */ }
}

/** Библиотека звуков. Добавляйте новые сюда. */
const SOUNDS = {
  pick(n)   { const k = 1 + ((n || 1) - 1) * 0.12; tone(520 * k, 0.09, 'triangle', 0.14); tone(780 * k, 0.1, 'triangle', 0.12, 0.06); },
  drop()    { tone(440, 0.1, 'triangle', 0.14); tone(300, 0.12, 'triangle', 0.12, 0.05); },
  nope()    { tone(200, 0.15, 'square', 0.05); },
  horn()    { tone(330, 0.22, 'sawtooth', 0.05); tone(392, 0.28, 'sawtooth', 0.05, 0.26); },
  paper()   { tone(900, 0.06, 'sine', 0.08); tone(1200, 0.08, 'sine', 0.08, 0.05); },
  thump()   { tone(160, 0.08, 'sine', 0.12, 0, 90); },
  success() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.13, i * 0.1)); },
  fail()    { tone(300, 0.25, 'sawtooth', 0.07, 0, 150); tone(220, 0.35, 'sawtooth', 0.07, 0.22, 110); },
  engine()  { tone(90, 0.6, 'sawtooth', 0.04, 0, 140); },
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.13)); },
  click()   { tone(660, 0.06, 'sine', 0.1); },
  key()     { tone(880, 0.05, 'sine', 0.09); },
  coin()    { tone(988, 0.08, 'square', 0.05); tone(1319, 0.16, 'square', 0.05, 0.07); },
  badge()   { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, i * 0.11)); tone(1568, 0.5, 'sine', 0.08, 0.7); },
};

export const audio = {
  /** Создаёт/возобновляет AudioContext — вызывать по жесту пользователя. */
  init() {
    if (!ac) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) { ac = new Ctx(); master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination); }
      } catch (e) { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume();
  },
  play(name, ...args) { const fn = SOUNDS[name]; if (fn) fn(...args); },
  has(name) { return !!SOUNDS[name]; },
  isMuted() { return muted; },
  setMuted(v) {
    muted = !!v;
    storage.setSetting('muted', muted);
    bus.emit(EVENTS.SETTINGS_CHANGED, { key: 'muted', value: muted });
  },
  toggleMute() { this.setMuted(!muted); if (!muted) this.play('click'); return muted; },
  /** Приостановить звук (например, приложение свернуто). */
  suspend() { if (ac && ac.state === 'running') ac.suspend(); },
};

export function initAudio() {
  muted = !!storage.getSetting('muted');
  bus.on(EVENTS.PLAY_SOUND, p => { if (p && p.name) audio.play(p.name, ...(p.args || [])); });
  const unlock = () => audio.init();
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}
