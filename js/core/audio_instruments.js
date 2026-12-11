/* Процедурные инструменты и шумы для Web Audio API — 100% синтез, без аудиофайлов.
   Каждая функция планирует звук на момент t (секунды AudioContext) в узел dest.
   Используются движком js/core/audio.js: и звуковыми эффектами, и фоновыми темами. */

export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

/** Детерминированный ГСЧ (mulberry32): мотивы темы повторяются одинаково внутри раздела. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Огибающая: атака → удержание → экспоненциальное затухание. */
export function env(p, t, a, peak, hold, d) {
  const pk = Math.max(peak, 0.0002);
  p.setValueAtTime(0.0001, t);
  p.exponentialRampToValueAtTime(pk, t + a);
  if (hold > 0) p.setValueAtTime(pk, t + a + hold);
  p.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
}

/** Осциллятор с огибающей, необязательным глиссандо и фильтром нижних частот. */
export function osc(ac, dest, t, o) {
  const { type = 'sine', f, a = 0.005, peak = 0.2, hold = 0, d = 0.4, slide, detune = 0, lp, lpTo, lpQ = 0.7 } = o;
  const end = t + a + hold + d;
  const n = ac.createOscillator();
  n.type = type;
  n.frequency.setValueAtTime(f, t);
  if (detune) n.detune.setValueAtTime(detune, t);
  if (slide) n.frequency.exponentialRampToValueAtTime(slide, end);
  const g = ac.createGain();
  env(g.gain, t, a, peak, hold, d);
  let head = n;
  if (lp) {
    const fl = ac.createBiquadFilter();
    fl.type = 'lowpass'; fl.Q.value = lpQ;
    fl.frequency.setValueAtTime(lp, t);
    if (lpTo) fl.frequency.exponentialRampToValueAtTime(lpTo, end);
    n.connect(fl); head = fl;
  }
  head.connect(g); g.connect(dest);
  n.start(t); n.stop(end + 0.05);
  return n;
}

/** Отфильтрованный шум с огибающей (шаги, стуки, капли, шипение). */
export function noise(ac, buf, dest, t, o) {
  const { a = 0.003, peak = 0.1, hold = 0, d = 0.1, type = 'lowpass', f = 1000, q = 0.7, fTo } = o;
  const end = t + a + hold + d;
  const s = ac.createBufferSource();
  s.buffer = buf; s.loop = true;
  const fl = ac.createBiquadFilter();
  fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (fTo) fl.frequency.exponentialRampToValueAtTime(fTo, end);
  const g = ac.createGain();
  env(g.gain, t, a, peak, hold, d);
  s.connect(fl); fl.connect(g); g.connect(dest);
  s.start(t, Math.random() * (buf.duration - 0.5));
  s.stop(end + 0.05);
  return s;
}

/** Бесконечный шумовой слой для эмбиента (прибой, дождь, ветер). */
export function loopNoise(ac, buf, dest, { type = 'lowpass', f = 800, q = 0.7, gain = 0.05 } = {}) {
  const src = ac.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = type; filter.frequency.value = f; filter.Q.value = q;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(dest);
  src.start(ac.currentTime, Math.random() * (buf.duration - 0.5));
  return { src, filter, gain: g };
}

/** Медленный модулятор параметра (волны прибоя, колыхание ветра). */
export function lfo(ac, param, { rate, depth, type = 'sine' }) {
  const o = ac.createOscillator();
  o.type = type; o.frequency.value = rate;
  const g = ac.createGain();
  g.gain.value = depth;
  o.connect(g); g.connect(param);
  o.start();
  return o;
}

/** Буферы шума: белый и «коричневый» (мягкий, низкочастотный). */
export function makeNoiseBuffers(ac) {
  const len = Math.floor(ac.sampleRate * 4);
  const white = ac.createBuffer(1, len, ac.sampleRate);
  const brown = ac.createBuffer(1, len, ac.sampleRate);
  const w = white.getChannelData(0), b = brown.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const r = Math.random() * 2 - 1;
    w[i] = r;
    last = (last + 0.02 * r) / 1.02;
    b[i] = last * 3.5;
  }
  // сгладить шов петли, чтобы не было щелчка
  const fade = 2000;
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    w[len - 1 - i] *= k; b[len - 1 - i] *= k;
    w[i] *= k; b[i] *= k;
  }
  return { white, brown };
}

/** Импульсный отклик для мягкой реверберации (затухающий стереошум). */
export function makeImpulse(ac, seconds = 2.4, decay = 2.6) {
  const len = Math.floor(ac.sampleRate * seconds);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

/* ===================== инструменты ===================== */
export const I = {
  /** Мягкая маримба: основной тон + обертон ×4 + щелчок колотушки. */
  marimba(ac, dest, t, m, vel = 0.12) {
    const f = mtof(m);
    osc(ac, dest, t, { f, a: 0.004, peak: vel, d: 0.9 });
    osc(ac, dest, t, { f: f * 3.99, a: 0.002, peak: vel * 0.2, d: 0.12 });
    osc(ac, dest, t, { f: f * 9.2, a: 0.001, peak: vel * 0.04, d: 0.03 });
  },

  /** Электропиано (родес-подобный тон). */
  epiano(ac, dest, t, m, dur, vel = 0.06) {
    const f = mtof(m);
    osc(ac, dest, t, { f, a: 0.008, peak: vel, hold: dur * 0.2, d: dur * 0.8 + 0.6 });
    osc(ac, dest, t, { type: 'triangle', f, detune: 5, a: 0.01, peak: vel * 0.35, d: dur * 0.6 + 0.4, lp: 1800 });
    osc(ac, dest, t, { f: f * 2, a: 0.005, peak: vel * 0.2, d: 0.35 });
    osc(ac, dest, t, { f: f * 7.1, a: 0.002, peak: vel * 0.04, d: 0.05 });
  },

  /** Щипковый звук (гитара / укулеле): фильтр закрывается вслед за затуханием. */
  pluck(ac, dest, t, m, { vel = 0.06, bright = 2400, decay = 0.4 } = {}) {
    const f = mtof(m);
    osc(ac, dest, t, { type: 'sawtooth', f, a: 0.003, peak: vel * 0.6, d: decay, lp: bright, lpTo: Math.max(f * 1.2, 200) });
    osc(ac, dest, t, { type: 'triangle', f, a: 0.003, peak: vel * 0.8, d: decay * 1.2 });
  },

  /** Стальной барабан — солнечная «карибская» мелодия порта. */
  steel(ac, dest, t, m, vel = 0.1) {
    const f = mtof(m);
    osc(ac, dest, t, { f: f * 1.01, slide: f, a: 0.003, peak: vel, d: 0.7 });
    osc(ac, dest, t, { f: f * 2, a: 0.003, peak: vel * 0.4, d: 0.45 });
    osc(ac, dest, t, { f: f * 3.01, a: 0.002, peak: vel * 0.16, d: 0.25 });
    osc(ac, dest, t, { f: f * 4.95, a: 0.001, peak: vel * 0.05, d: 0.1 });
  },

  /** Колокольчик с негармоническими обертонами и долгим хвостом. */
  bell(ac, dest, t, m, vel = 0.06) {
    const f = mtof(m);
    osc(ac, dest, t, { f, a: 0.004, peak: vel, d: 2.6 });
    osc(ac, dest, t, { f: f * 0.5, a: 0.01, peak: vel * 0.25, d: 2.2 });
    osc(ac, dest, t, { f: f * 2.76, a: 0.002, peak: vel * 0.28, d: 1.2 });
    osc(ac, dest, t, { f: f * 5.4, a: 0.001, peak: vel * 0.1, d: 0.45 });
  },

  /** Пэд: две расстроенные «пилы» за фильтром + синус, медленная атака. */
  pad(ac, dest, t, m, dur, { vel = 0.03, cutoff = 900 } = {}) {
    const f = mtof(m);
    const a = Math.min(1.4, dur * 0.35), hold = Math.max(0, dur - a);
    for (const dt of [-8, 7]) osc(ac, dest, t, { type: 'sawtooth', f, detune: dt, a, peak: vel, hold, d: 1.4, lp: cutoff });
    osc(ac, dest, t, { f, a, peak: vel * 0.8, hold, d: 1.4 });
  },

  /** Бас (a — атака: короткая для щипка, длинная для гула-дрона). */
  bass(ac, dest, t, m, dur, vel = 0.14, a = 0.01) {
    const f = mtof(m);
    osc(ac, dest, t, { f, a, peak: vel, hold: dur * 0.3, d: dur * 0.7 + 0.12 });
    osc(ac, dest, t, { type: 'triangle', f, a: a * 0.8, peak: vel * 0.35, hold: dur * 0.2, d: dur * 0.6 + 0.08, lp: 600 });
  },

  /** Тихая «флейта»/свист: синус с плавной атакой. */
  flute(ac, dest, t, m, dur, vel = 0.04) {
    const f = mtof(m);
    osc(ac, dest, t, { f, a: 0.08, peak: vel, hold: dur * 0.6, d: dur * 0.4 + 0.25 });
    osc(ac, dest, t, { f: f * 2, a: 0.1, peak: vel * 0.1, hold: dur * 0.5, d: dur * 0.3 + 0.2 });
  },

  kick(ac, dest, t, vel = 0.2) { osc(ac, dest, t, { f: 120, slide: 45, a: 0.002, peak: vel, d: 0.22 }); },

  /** Глухой удар литавры (далёкий, мягкий). */
  boom(ac, dest, t, vel = 0.1) { osc(ac, dest, t, { f: 72, slide: 48, a: 0.03, peak: vel, d: 1.4 }); },

  hat(ac, buf, dest, t, vel = 0.02) { noise(ac, buf, dest, t, { type: 'highpass', f: 7000, a: 0.001, peak: vel, d: 0.04 }); },

  shaker(ac, buf, dest, t, vel = 0.02) { noise(ac, buf, dest, t, { type: 'bandpass', f: 5500, q: 1.2, a: 0.012, peak: vel, d: 0.06 }); },

  /** Тик метронома / таймера (деревянная коробочка). */
  tick(ac, dest, t, f = 1400, vel = 0.04) {
    osc(ac, dest, t, { f, a: 0.001, peak: vel, d: 0.035 });
    osc(ac, dest, t, { type: 'triangle', f: f * 1.51, a: 0.001, peak: vel * 0.3, d: 0.02 });
  },

  /** Скрип старой доски: «пила» за узким фильтром с прерывистой (stick-slip) амплитудой. */
  creak(ac, dest, t, { f = 140, dur = 0.8, vel = 0.05 } = {}) {
    const end = t + dur;
    const n = ac.createOscillator();
    n.type = 'sawtooth';
    n.frequency.setValueAtTime(f, t);
    n.frequency.linearRampToValueAtTime(f * (1.15 + Math.random() * 0.3), t + dur * 0.6);
    n.frequency.linearRampToValueAtTime(f * (0.95 + Math.random() * 0.1), end);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 700 + Math.random() * 700; bp.Q.value = 4;
    const am = ac.createGain();
    am.gain.value = 0.5;
    const l = ac.createOscillator();
    l.type = 'square';
    l.frequency.setValueAtTime(14 + Math.random() * 14, t);
    l.frequency.linearRampToValueAtTime(22 + Math.random() * 18, end);
    const lg = ac.createGain();
    lg.gain.value = 0.5;
    l.connect(lg); lg.connect(am.gain);
    const g = ac.createGain();
    env(g.gain, t, dur * 0.25, vel, dur * 0.4, dur * 0.35);
    n.connect(bp); bp.connect(am); am.connect(g); g.connect(dest);
    n.start(t); l.start(t);
    n.stop(end + 0.1); l.stop(end + 0.1);
  },

  /** Стон ржавого металла: негармонические тона, медленно сползающие вниз. */
  metalGroan(ac, dest, t, { f = 260, dur = 2, vel = 0.025 } = {}) {
    const g = ac.createGain();
    env(g.gain, t, dur * 0.4, vel, dur * 0.2, dur * 0.4);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
    for (const k of [1, 1.47, 2.09]) {
      const o = ac.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f * k, t);
      o.frequency.exponentialRampToValueAtTime(f * k * 0.86, t + dur);
      o.connect(bp);
      o.start(t); o.stop(t + dur + 0.1);
    }
    bp.connect(g); g.connect(dest);
  },

  /** Птичка в саду: 2–4 быстрых посвиста вверх-вниз. */
  bird(ac, dest, t, vel = 0.012, rnd = Math.random) {
    const n = 2 + Math.floor(rnd() * 3), base = 2600 + rnd() * 1400;
    for (let i = 0; i < n; i++) {
      const s = t + i * (0.09 + rnd() * 0.05);
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(base * (0.9 + rnd() * 0.2), s);
      o.frequency.exponentialRampToValueAtTime(base * (1.25 + rnd() * 0.3), s + 0.035);
      o.frequency.exponentialRampToValueAtTime(base * 0.85, s + 0.075);
      const g = ac.createGain();
      env(g.gain, s, 0.006, vel, 0.02, 0.05);
      o.connect(g); g.connect(dest);
      o.start(s); o.stop(s + 0.1);
    }
  },

  /** Далёкая чайка: два коротких «кьяу». */
  gull(ac, dest, t, vel = 0.015) {
    for (const [dt, k] of [[0, 1], [0.32, 0.93]]) {
      const s = t + dt;
      const o = ac.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1250 * k, s);
      o.frequency.linearRampToValueAtTime(2100 * k, s + 0.07);
      o.frequency.linearRampToValueAtTime(1450 * k, s + 0.24);
      const g = ac.createGain();
      env(g.gain, s, 0.03, vel, 0.08, 0.14);
      o.connect(g); g.connect(dest);
      o.start(s); o.stop(s + 0.3);
    }
  },
};
