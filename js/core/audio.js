/* Процедурный звуковой движок на Web Audio API: 100% синтез кодом, без .mp3/.wav.

   Звуковые эффекты:
     bus.emit(EVENTS.PLAY_SOUND, { name: 'success' })   (в профессии — this.sound('success'))
     или напрямую audio.play('click').
   Фоновая музыка и эмбиент (темы — js/core/audio_music.js):
     bus.emit(EVENTS.MUSIC, { theme: 'seaside' })         (в профессии — this.music('seaside'))
     bus.emit(EVENTS.MUSIC_PARAM, { key, value })          (this.musicParam('urgency', 0.7))
     audio.stopMusic() — плавное затухание (экран игры вызывает его сам при выходе).

   Граф: [эффекты] → sfxBus ─┐
         [темы] → out → musicBus ─┼→ master → компрессор → выход
                     └→ реверберация ┘
   AudioContext создаётся/разблокируется при первом касании или нажатии клавиши.
   Состояние «звук вкл/выкл» хранится в настройках (localStorage, ключ settings.muted). */

import { bus, EVENTS } from './event_bus.js';
import { storage } from './storage.js';
import { I, osc, noise, makeNoiseBuffers, makeImpulse, makeRng } from './audio_instruments.js';
import { THEMES } from './audio_music.js';

const MUSIC_LEVEL = 0.55;      // общая громкость фона относительно эффектов
const DUCK_LEVEL = 0.2;        // громкость фона на паузе и в итогах этапа
const FADE_OUT = 1.4;          // сек — затухание темы при смене экрана

let ac = null;
let master = null, sfxBus = null, musicBus = null, revIn = null;
let bufs = null;
let muted = false;
let ducked = false;

const music = { live: [], wanted: null, params: {}, timer: 0 };

const now = () => ac.currentTime;

/** Простой тон (старые звуки интерфейса). */
function tone(freq, dur, type, vol, delay, slideTo) {
  osc(ac, sfxBus, now() + (delay || 0), { type: type || 'sine', f: freq, a: 0.015, peak: vol || 0.12, d: Math.max(0.02, dur - 0.015), slide: slideTo });
}

/** Библиотека звуков. Добавляйте новые сюда. */
const SOUNDS = {
  /* ---------- интерфейс и общие ---------- */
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

  /* ---------- шаги, ящики, грузы ---------- */
  /** Мягкий шаг; foot — 0/1, чередует высоту левой и правой ноги. */
  step(foot) {
    const t = now(), k = foot ? 1 : 0.86, r = 0.9 + Math.random() * 0.2;
    noise(ac, bufs.brown, sfxBus, t, { f: 420 * k * r, q: 1, a: 0.004, peak: 0.06, d: 0.07 });
    osc(ac, sfxBus, t, { f: 95 * k * r, slide: 60, a: 0.003, peak: 0.04, d: 0.06 });
  },
  /** Глухой деревянный стук — взял ящик (n — сколько уже в руках, чуть выше тон). */
  boxPick(n) {
    const t = now(), k = 1 + ((n || 1) - 1) * 0.07;
    osc(ac, sfxBus, t, { type: 'triangle', f: 300 * k, slide: 230 * k, a: 0.002, peak: 0.12, d: 0.07 });
    osc(ac, sfxBus, t, { f: 170 * k, a: 0.002, peak: 0.08, d: 0.09 });
    noise(ac, bufs.white, sfxBus, t, { type: 'bandpass', f: 1400 * k, q: 3, a: 0.001, peak: 0.07, d: 0.035 });
  },
  /** Ящик поставлен в сетку — ниже и массивнее. */
  boxDrop() {
    const t = now();
    osc(ac, sfxBus, t, { f: 150, slide: 70, a: 0.002, peak: 0.2, d: 0.16 });
    noise(ac, bufs.brown, sfxBus, t, { f: 800, a: 0.002, peak: 0.14, d: 0.09 });
    noise(ac, bufs.white, sfxBus, t, { type: 'bandpass', f: 650, q: 2, a: 0.001, peak: 0.05, d: 0.05 });
  },
  /** Верный заказ сдан — тёплый мажорный аккорд и искорки маримбы. */
  deliver() {
    const t = now();
    [60, 64, 67, 72].forEach((m, i) => I.epiano(ac, sfxBus, t + i * 0.035, m, 0.9, 0.07));
    [76, 79, 84].forEach((m, i) => I.marimba(ac, sfxBus, t + 0.2 + i * 0.1, m, 0.09));
  },

  /* ---------- портовый кран ---------- */
  /** Электромагнит схватил груз: лязг + гудение 100 Гц + нарастающий «вой». */
  magnet() {
    const t = now();
    noise(ac, bufs.white, sfxBus, t, { type: 'bandpass', f: 2600, q: 3, a: 0.001, peak: 0.06, d: 0.05 });
    osc(ac, sfxBus, t, { type: 'triangle', f: 1200, slide: 900, a: 0.002, peak: 0.025, d: 0.12 });
    osc(ac, sfxBus, t, { type: 'sawtooth', f: 98, a: 0.04, peak: 0.035, hold: 0.28, d: 0.25, lp: 900 });
    osc(ac, sfxBus, t, { type: 'sawtooth', f: 147, a: 0.04, peak: 0.018, hold: 0.28, d: 0.25, lp: 900 });
    osc(ac, sfxBus, t, { f: 330, slide: 620, a: 0.02, peak: 0.016, hold: 0.2, d: 0.25 });
  },
  /** Поворот груза — короткий механический щелчок трещотки. */
  ratchet() {
    const t = now();
    [0, 0.04, 0.08].forEach((dt, i) => {
      noise(ac, bufs.white, sfxBus, t + dt, { type: 'highpass', f: 3500, a: 0.001, peak: 0.08, d: 0.012 });
      osc(ac, sfxBus, t + dt, { type: 'square', f: 1800 - i * 150, a: 0.001, peak: 0.015, d: 0.015 });
    });
    osc(ac, sfxBus, t + 0.11, { f: 420, slide: 300, a: 0.002, peak: 0.05, d: 0.05 });
  },
  /** Груз сел в контейнер: массивный глухой удар с металлическим призвуком;
      wood = true — палуба старого пирса, добавляется деревянный скрип. */
  cargoLand(wood) {
    const t = now();
    osc(ac, sfxBus, t, { f: 95, slide: 42, a: 0.003, peak: 0.3, d: 0.28 });
    noise(ac, bufs.brown, sfxBus, t, { f: 380, a: 0.002, peak: 0.24, d: 0.22 });
    [410, 683, 1120].forEach(f => osc(ac, sfxBus, t, { type: 'triangle', f, a: 0.002, peak: 0.012, d: 0.3 }));
    if (wood) {
      noise(ac, bufs.white, sfxBus, t, { type: 'bandpass', f: 520, q: 2, a: 0.001, peak: 0.06, d: 0.08 });
      I.creak(ac, sfxBus, t + 0.06, { f: 120 + Math.random() * 50, dur: 0.45 + Math.random() * 0.25, vel: 0.06 });
    }
  },
  /** Контейнер встал на причал / на палубу — ещё ниже и тяжелее. */
  containerLand() {
    const t = now();
    osc(ac, sfxBus, t, { f: 72, slide: 34, a: 0.004, peak: 0.34, d: 0.45 });
    noise(ac, bufs.brown, sfxBus, t, { f: 260, a: 0.003, peak: 0.28, d: 0.35 });
    [180, 297, 523, 811].forEach(f => osc(ac, sfxBus, t, { type: 'triangle', f, a: 0.002, peak: 0.014, d: 0.7 }));
  },
  /** Гудок корабля: длинный + короткий, два «пильных» тона в квинту за фильтром. */
  shipHorn() {
    const t = now();
    for (const [dt, dur] of [[0, 1.1], [1.35, 0.5]]) {
      for (const f of [98, 147]) osc(ac, sfxBus, t + dt, { type: 'sawtooth', f, a: 0.12, peak: 0.05, hold: dur, d: 0.5, lp: 650 });
      osc(ac, sfxBus, t + dt, { f: 49, a: 0.15, peak: 0.06, hold: dur, d: 0.5 });
    }
  },

  /* ---------- фруктовый сад ---------- */
  /** Взял плод — короткий мягкий «чпок». */
  fruitPick() {
    const t = now(), r = 0.92 + Math.random() * 0.16;
    osc(ac, sfxBus, t, { f: 520 * r, slide: 880 * r, a: 0.002, peak: 0.07, d: 0.07 });
    noise(ac, bufs.white, sfxBus, t, { type: 'bandpass', f: 2400 * r, q: 2, a: 0.001, peak: 0.03, d: 0.03 });
  },
  /** Плод лёг в корзинку — глухой «плюх». */
  fruitDrop() {
    const t = now(), r = 0.9 + Math.random() * 0.2;
    osc(ac, sfxBus, t, { f: 330 * r, slide: 170 * r, a: 0.002, peak: 0.1, d: 0.09 });
    noise(ac, bufs.brown, sfxBus, t, { f: 900 * r, a: 0.002, peak: 0.06, d: 0.05 });
  },
  /** Отдел точно на цели — звонкий колокольчик (маримба вверх). */
  chime() {
    const t = now();
    [72, 76, 79].forEach((m, i) => I.marimba(ac, sfxBus, t + i * 0.07, m, 0.1));
    I.bell(ac, sfxBus, t + 0.21, 84, 0.04);
  },
  /** Ящик распакован: скрип крышки и каскад плодов. */
  unpack() {
    const t = now();
    I.creak(ac, sfxBus, t, { f: 180, dur: 0.3, vel: 0.05 });
    noise(ac, bufs.white, sfxBus, t + 0.05, { type: 'bandpass', f: 900, q: 1.5, a: 0.002, peak: 0.06, d: 0.1 });
    for (let i = 0; i < 6; i++) osc(ac, sfxBus, t + 0.12 + i * 0.055, { f: 420 - i * 22, slide: 220 - i * 10, a: 0.002, peak: 0.06, d: 0.07 });
  },
  /** 10 плодов упакованы в ящик: «плюх-плюх» и хлопок крышки. */
  pack() {
    const t = now();
    for (let i = 0; i < 5; i++) osc(ac, sfxBus, t + i * 0.07, { f: 300 + i * 30, slide: 180 + i * 20, a: 0.002, peak: 0.05, d: 0.06 });
    osc(ac, sfxBus, t + 0.42, { f: 160, slide: 80, a: 0.002, peak: 0.18, d: 0.14 });
    noise(ac, bufs.brown, sfxBus, t + 0.42, { f: 900, a: 0.002, peak: 0.12, d: 0.08 });
  },
  /** Трактор едет dur секунд: пыхтение одноцилиндрового мотора, разгон и затухание. */
  tractorDrive(dur) {
    const t = now(), D = Math.max(0.8, dur || 2.6);
    let k = 0;
    for (let x = 0; x < D; k++) {
      const p = x / D, env = Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.9 + 0.1;
      osc(ac, sfxBus, t + x, { type: 'sawtooth', f: 62 + p * 18, slide: 40, a: 0.004, peak: 0.07 * env, d: 0.07, lp: 420 });
      noise(ac, bufs.brown, sfxBus, t + x, { f: 300, a: 0.003, peak: 0.07 * env, d: 0.06 });
      x += 0.11 - Math.sin(Math.PI * p) * 0.035;
    }
  },
  /** Звонкий гудок трактора при отправке: «бип-биип». */
  tractorHorn() {
    const t = now();
    for (const [dt, dur] of [[0, 0.14], [0.2, 0.32]]) {
      for (const f of [523, 659]) osc(ac, sfxBus, t + dt, { type: 'square', f, a: 0.01, peak: 0.035, hold: dur, d: 0.08, lp: 2600 });
    }
  },
};

/* ===================== фоновая музыка ===================== */

function startTheme(id) {
  const def = THEMES[id];
  if (!def) { console.warn('[audio] unknown music theme', id); return; }
  const t = now();
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(1, t + (def.fadeIn || 2.5));
  out.connect(musicBus);
  const send = ac.createGain();
  send.gain.value = def.reverb ?? 0.3;
  out.connect(send); send.connect(revIn);
  let inst;
  try {
    inst = def.create({ ac, out, white: bufs.white, brown: bufs.brown, rng: makeRng((Math.random() * 1e9) | 0) });
  } catch (e) { console.error('[audio] theme', id, e); out.disconnect(); return; }
  for (const [k, v] of Object.entries(music.params)) inst.setParam?.(k, v);
  music.live.push({ id, out, send, inst, i: 0, next: t + 0.08, fading: false, timer: 0 });
}

function fadeOut(th, dur = FADE_OUT) {
  if (th.fading) return;
  th.fading = true;
  const g = th.out.gain, t = now();
  g.cancelScheduledValues(t);
  g.setValueAtTime(Math.max(g.value, 0.0001), t);
  g.linearRampToValueAtTime(0.0001, t + dur);
  th.timer = setTimeout(() => kill(th), dur * 1000 + 150);
}

function revive(th) {
  clearTimeout(th.timer);
  th.fading = false;
  const g = th.out.gain, t = now();
  g.cancelScheduledValues(t);
  g.setValueAtTime(Math.max(g.value, 0.0001), t);
  g.linearRampToValueAtTime(1, t + 0.8);
}

function kill(th) {
  clearTimeout(th.timer);
  try { th.inst.stop?.(); } catch (e) { /* ignore */ }
  th.out.disconnect(); th.send.disconnect();
  music.live = music.live.filter(x => x !== th);
}

/** Планировщик: заранее (на 0.3 с вперёд) раскладывает восьмые доли всех звучащих тем. */
function tick() {
  if (!ac || ac.state !== 'running' || !music.live.length) return;
  const t = now(), horizon = t + 0.3;
  for (const th of music.live) {
    if (th.next < t - 0.2) th.next = t + 0.02;        // вкладка «спала» — не догоняем пропущенное
    let guard = 0;
    while (th.next < horizon && guard++ < 16) {
      const sd = 30 / th.inst.bpm();
      try { th.inst.step(th.i, th.next, sd); } catch (e) { console.error('[audio] step', th.id, e); }
      th.i++;
      th.next += sd;
    }
  }
}

function applyMusic() {
  if (!ac) return;
  const id = music.wanted;
  const cur = id ? music.live.find(x => x.id === id) : null;
  for (const th of music.live) if (th !== cur) fadeOut(th);
  if (cur) { if (cur.fading) revive(cur); }
  else if (id) startTheme(id);
}

/* ===================== контекст ===================== */

function createContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  ac = new Ctx();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3;
  comp.attack.value = 0.005; comp.release.value = 0.2;
  comp.connect(ac.destination);
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(comp);
  sfxBus = ac.createGain(); sfxBus.connect(master);
  musicBus = ac.createGain(); musicBus.gain.value = ducked ? DUCK_LEVEL : MUSIC_LEVEL; musicBus.connect(master);
  const rev = ac.createConvolver();
  rev.buffer = makeImpulse(ac);
  const revOut = ac.createGain(); revOut.gain.value = 0.6;
  rev.connect(revOut); revOut.connect(master);
  revIn = rev;
  const sfxRev = ac.createGain(); sfxRev.gain.value = 0.12;
  sfxBus.connect(sfxRev); sfxRev.connect(revIn);
  bufs = makeNoiseBuffers(ac);
  music.timer = setInterval(tick, 50);
  applyMusic();
}

export const audio = {
  /** Создаёт/возобновляет AudioContext — вызывать по жесту пользователя. */
  init() {
    if (!ac) { try { createContext(); } catch (e) { console.error('[audio]', e); ac = null; } }
    if (ac && !muted && ac.state === 'suspended') ac.resume().catch(() => {});
    if (ac && muted && ac.state === 'running') ac.suspend().catch(() => {});
  },
  play(name, ...args) {
    if (!ac || muted || ac.state !== 'running') return;
    const fn = SOUNDS[name];
    if (fn) { try { fn(...args); } catch (e) { console.error('[audio] sound', name, e); } }
  },
  has(name) { return !!SOUNDS[name]; },
  isMuted() { return muted; },
  setMuted(v) {
    muted = !!v;
    storage.setSetting('muted', muted);
    if (ac) {
      const t = now();
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      if (muted) {
        master.gain.linearRampToValueAtTime(0, t + 0.12);
        setTimeout(() => { if (muted && ac.state === 'running') ac.suspend().catch(() => {}); }, 200);
      } else {
        ac.resume().catch(() => {});
        master.gain.linearRampToValueAtTime(0.9, t + 0.12);
      }
    }
    bus.emit(EVENTS.SETTINGS_CHANGED, { key: 'muted', value: muted });
  },
  toggleMute() {
    this.setMuted(!muted);
    if (!muted && ac) ac.resume().then(() => this.play('click')).catch(() => {});
    return muted;
  },

  /** Включить фоновую тему (null — тишина). Та же тема не перезапускается, а продолжает звучать. */
  playMusic(theme) { music.wanted = theme || null; if (!theme) music.params = {}; applyMusic(); },
  stopMusic() { this.playMusic(null); },
  /** Параметр текущей темы, например urgency (0…1) у темы 'rush'. */
  setMusicParam(key, value) {
    music.params[key] = value;
    for (const th of music.live) if (!th.fading) th.inst.setParam?.(key, value);
  },
  /** Приглушить фон (пауза, итоги этапа). */
  duckMusic(on) {
    ducked = !!on;
    if (ac) musicBus.gain.setTargetAtTime(ducked ? DUCK_LEVEL : MUSIC_LEVEL, now(), 0.25);
  },

  /** Приостановить звук (например, приложение свернуто). */
  suspend() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
  /** Вернуть звук после сворачивания (если он не выключен игроком). */
  wake() { if (ac && !muted && ac.state === 'suspended') ac.resume().catch(() => {}); },
};

export function initAudio() {
  muted = !!storage.getSetting('muted');
  bus.on(EVENTS.PLAY_SOUND, p => { if (p && p.name) audio.play(p.name, ...(p.args || [])); });
  bus.on(EVENTS.MUSIC, p => audio.playMusic(p && p.theme));
  bus.on(EVENTS.MUSIC_PARAM, p => { if (p && p.key) audio.setMusicParam(p.key, p.value); });
  const unlock = () => audio.init();
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  window.addEventListener('touchend', unlock, true);
}
