/* Фоновые темы: процедурная музыка + эмбиент. Ядро не знает о профессиях — темы названы
   по настроению, а профессия сама выбирает тему: this.music('seaside').

   Тема = { bpm, reverb, create(k) }. create получает набор k:
     { ac, out (выход темы), white, brown (буферы шума), rng }
   и возвращает объект { bpm(), step(i, t, sd), setParam(key, value), stop() }.
   step вызывается планировщиком audio.js на каждую восьмую долю: i — номер доли с начала темы,
   t — точное время доли в AudioContext, sd — длительность доли в секундах.
   Мелодии генерируются из пентатоники мотивами (A A' B A), раз в 16 тактов — новый раздел,
   поэтому музыка не надоедает, но и не скачет хаотично. */

import { I, noise, loopNoise, lfo } from './audio_instruments.js';

const PENTA_MAJ = [0, 2, 4, 7, 9];
const PENTA_MIN = [0, 3, 5, 7, 10];

function scaleNote(base, scale, deg) {
  const n = scale.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n;
  return base + o * 12 + scale[i];
}

/** Ближайшая к m нота аккорда (сильные доли мелодии ложатся на аккорд). */
function snap(m, tones) {
  let best = m, bd = 99;
  for (const tn of tones) {
    for (let o = -2; o <= 2; o++) {
      const c = (tn % 12) + 12 * (Math.floor(m / 12) + o);
      const d = Math.abs(c - m);
      if (d < bd) { bd = d; best = c; }
    }
  }
  return best;
}

/** Генератор мелодии: мотивы по 2 такта (16 восьмых), форма A A' B A, раздел — 16 тактов. */
class Melody {
  constructor(rng, { density = 0.4, range = 9, rest = 0.5 } = {}) {
    this.rng = rng; this.density = density; this.range = range; this.rest = rest;
    this.section = -1;
  }

  gen() {
    const r = this.rng, m = [];
    let deg = Math.floor(this.range / 2 + (r() - 0.5) * 3);
    for (let s = 0; s < 16; s++) {
      const strong = s % 4 === 0;
      const p = strong ? this.density + 0.25 : this.density * 0.7;
      if (s < 15 && r() < p) {
        deg += [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)];
        deg = Math.max(0, Math.min(this.range, deg));
        m.push({ deg, len: r() < 0.3 ? 2 : 1 });
      } else m.push(null);
    }
    // вторая половина фразы чаще отдыхает — оставляем воздух
    for (let s = 12; s < 16; s++) if (m[s] && r() < this.rest) m[s] = null;
    return m;
  }

  vary(src) {
    const m = src.map(x => (x ? { ...x } : null));
    for (let s = 8; s < 16; s++) if (m[s] && this.rng() < 0.4) m[s].deg = Math.max(0, Math.min(this.range, m[s].deg + (this.rng() < 0.5 ? -1 : 1)));
    return m;
  }

  at(i) {
    const section = Math.floor(i / 128);
    if (section !== this.section) {
      this.section = section;
      this.A = this.gen(); this.B = this.gen(); this.A2 = this.vary(this.A);
    }
    return [this.A, this.A2, this.B, this.A][Math.floor(i / 16) % 4][i % 16];
  }
}

/** Общий помощник для тем: список узлов, которые надо остановить при уходе темы. */
function holder() {
  const nodes = [];
  return {
    keep(...n) { nodes.push(...n); return n[0]; },
    stop() { for (const n of nodes) { try { n.stop(); } catch (e) { /* уже остановлен */ } } },
  };
}

/** Шум прибоя: коричневый шум, громкость и фильтр «дышат» волнами. */
function surf(k, level = 1) {
  const h = holder();
  const body = loopNoise(k.ac, k.brown, k.out, { f: 520, gain: 0.05 * level });
  h.keep(body.src, lfo(k.ac, body.gain.gain, { rate: 0.075, depth: 0.035 * level }), lfo(k.ac, body.filter.frequency, { rate: 0.075, depth: 260 }));
  const foam = loopNoise(k.ac, k.white, k.out, { type: 'bandpass', f: 2600, q: 0.6, gain: 0.006 * level });
  h.keep(foam.src, lfo(k.ac, foam.gain.gain, { rate: 0.075, depth: 0.005 * level }));
  return h;
}

/* ============================================================ */
export const THEMES = {
  /** Склад: тёплая и уютная — электропиано + маримба, спокойный темп, без ударных. */
  cozy: {
    bpm: 80, reverb: 0.35,
    create(k) {
      const { ac, out, rng } = k;
      const CH = [
        { b: 41, n: [53, 57, 60, 64] },   // Fmaj7
        { b: 45, n: [55, 57, 60, 64] },   // Am7
        { b: 46, n: [53, 57, 58, 62] },   // Bbmaj7
        { b: 48, n: [53, 55, 58, 60] },   // C7sus4
      ];
      const mel = new Melody(rng, { density: 0.36, range: 8 });
      return {
        bpm: () => 80,
        step(i, t, sd) {
          const s = i % 8, c = CH[Math.floor(i / 8) % CH.length];
          if (s === 0) {
            c.n.forEach((m, j) => I.epiano(ac, out, t + j * 0.012, m, sd * 7, 0.04));
            I.bass(ac, out, t, c.b, sd * 3, 0.15);
          }
          if (s === 4 && rng() < 0.7) I.bass(ac, out, t, c.b + 7, sd * 2, 0.09);
          if (s === 5 && rng() < 0.4) c.n.slice(2).forEach(m => I.epiano(ac, out, t, m + 12, sd * 2, 0.018));
          const n = mel.at(i);
          if (n) {
            let m = scaleNote(65, PENTA_MAJ, n.deg);
            if (s % 4 === 0) m = snap(m, c.n);
            I.marimba(ac, out, t, m, 0.1 + rng() * 0.03);
          }
        },
        setParam() {},
        stop() {},
      };
    },
  },

  /** Сад: солнечная деревенская — гитарные переборы, флейта, лёгкий шейкер,
      тихий ветер в листве и щебет птиц. */
  meadow: {
    bpm: 96, reverb: 0.3,
    create(k) {
      const { ac, out, rng, white } = k;
      const CH = [
        { b: 43, n: [55, 59, 62, 67] },   // G
        { b: 40, n: [55, 59, 64, 67] },   // Em
        { b: 36, n: [55, 60, 64, 67] },   // C
        { b: 38, n: [54, 57, 62, 66] },   // D
      ];
      const mel = new Melody(rng, { density: 0.34, range: 8, rest: 0.6 });
      const h = holder();
      const wind = loopNoise(ac, k.brown, out, { f: 700, gain: 0.012 });
      h.keep(wind.src, lfo(ac, wind.gain.gain, { rate: 0.06, depth: 0.008 }), lfo(ac, wind.filter.frequency, { rate: 0.05, depth: 300 }));
      let nextBird = ac.currentTime + 3 + rng() * 5;
      return {
        bpm: () => 96,
        step(i, t, sd) {
          const s = i % 8, c = CH[Math.floor(i / 16) % CH.length];
          // перебор: бас на сильных долях, верхние ноты по восьмым
          if (s === 0) I.bass(ac, out, t, c.b, sd * 3, 0.12);
          if (s === 4) I.bass(ac, out, t, c.b + 7, sd * 2, 0.08);
          const arp = [0, 1, 2, 3, 2, 1, 2, 3][s];
          I.pluck(ac, out, t, c.n[arp], { vel: s % 2 ? 0.022 : 0.03, bright: 2000, decay: 0.35 });
          if (s % 2 === 1) I.shaker(ac, white, out, t, 0.007);
          const n = mel.at(i);
          if (n && Math.floor(i / 64) % 2 === 1) {
            let m = scaleNote(74, PENTA_MAJ, n.deg);
            if (s % 4 === 0) m = snap(m, c.n);
            I.flute(ac, out, t, m, sd * (n.len + 0.6), 0.03);
          } else if (n && rng() < 0.5) {
            let m = scaleNote(79, PENTA_MAJ, n.deg);
            if (s % 4 === 0) m = snap(m, c.n);
            I.marimba(ac, out, t, m, 0.06);
          }
          if (t >= nextBird) { I.bird(ac, out, t + rng() * 0.2, 0.01 + rng() * 0.006, rng); nextBird = t + 4 + rng() * 9; }
        },
        setParam() {},
        stop() { h.stop(); },
      };
    },
  },

  /** Порт: солнечная морская — калипсо-бас, «укулеле» на слабых долях, стальной барабан,
      тихий прибой и редкие далёкие чайки. */
  seaside: {
    bpm: 108, reverb: 0.25,
    create(k) {
      const { ac, out, rng, white } = k;
      const CH = [
        { b: 36, n: [60, 64, 67] }, { b: 45, n: [60, 64, 69] }, { b: 41, n: [60, 65, 69] }, { b: 43, n: [59, 62, 67] },
        { b: 36, n: [60, 64, 67] }, { b: 40, n: [59, 64, 67] }, { b: 41, n: [60, 65, 69] }, { b: 43, n: [59, 62, 67] },
      ];
      const mel = new Melody(rng, { density: 0.45, range: 8 });
      const amb = surf(k, 0.8);
      let nextGull = ac.currentTime + 12 + rng() * 15;
      return {
        bpm: () => 108,
        step(i, t, sd) {
          const s = i % 8, c = CH[Math.floor(i / 8) % CH.length];
          if (s % 2 === 1) c.n.forEach((m, j) => I.pluck(ac, out, t + j * 0.012, m, { vel: s === 3 || s === 7 ? 0.035 : 0.026, bright: 2200, decay: 0.22 }));
          if (s === 0 || s === 3) I.bass(ac, out, t, c.b, sd * 1.4, 0.14);
          if (s === 4) I.bass(ac, out, t, c.b + 7, sd * 1.4, 0.11);
          I.shaker(ac, white, out, t, s % 2 ? 0.016 : 0.009);
          const n = mel.at(i);
          if (n) {
            let m = scaleNote(72, PENTA_MAJ, n.deg);
            if (s % 4 === 0) m = snap(m, c.n);
            I.steel(ac, out, t, m, 0.075 + rng() * 0.02);
          }
          if (t >= nextGull) { I.gull(ac, out, t + rng() * 0.3); nextGull = t + 25 + rng() * 30; }
        },
        setParam() {},
        stop() { amb.stop(); },
      };
    },
  },

  /** Штормовой рейс: глубокий пэд в ре-миноре, колокол, дождь и далёкий гром. */
  storm: {
    bpm: 64, reverb: 0.5,
    create(k) {
      const { ac, out, rng, white, brown } = k;
      const CH = [
        { b: 38, n: [50, 53, 57, 62] },   // Dm
        { b: 34, n: [50, 53, 57, 58] },   // Bbmaj7
        { b: 43, n: [50, 55, 58, 62] },   // Gm
        { b: 45, n: [49, 52, 57, 61] },   // A
      ];
      const mel = new Melody(rng, { density: 0.22, range: 8, rest: 0.7 });
      const h = holder();
      const rain = loopNoise(ac, white, out, { type: 'bandpass', f: 3200, q: 0.4, gain: 0.03 });
      const body = loopNoise(ac, brown, out, { f: 900, gain: 0.045 });
      h.keep(rain.src, body.src, lfo(ac, rain.gain.gain, { rate: 0.05, depth: 0.01 }), lfo(ac, body.gain.gain, { rate: 0.031, depth: 0.015 }));
      let nextThunder = ac.currentTime + 6 + rng() * 8;

      const thunder = t => {
        const dur = 3 + rng() * 2.5;
        const s = ac.createBufferSource();
        s.buffer = brown; s.loop = true;
        const f = ac.createBiquadFilter();
        f.type = 'lowpass'; f.Q.value = 0.8;
        f.frequency.setValueAtTime(170, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
        const g = ac.createGain(), p = g.gain;
        p.setValueAtTime(0.0001, t);
        p.exponentialRampToValueAtTime(0.16 + rng() * 0.08, t + 0.35 + rng() * 0.4);
        for (let j = 1; j <= 3; j++) p.linearRampToValueAtTime(0.06 + rng() * 0.14, t + 0.7 + j * (0.35 + rng() * 0.3));
        p.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f); f.connect(g); g.connect(out);
        s.start(t, rng() * 3); s.stop(t + dur + 0.1);
      };

      return {
        bpm: () => 64,
        step(i, t, sd) {
          const s = i % 8, bar = Math.floor(i / 8), c = CH[Math.floor(bar / 2) % CH.length];
          if (s === 0 && bar % 2 === 0) {
            c.n.forEach(m => I.pad(ac, out, t, m, sd * 15, { vel: 0.028, cutoff: 700 }));
            I.bass(ac, out, t, c.b, sd * 14, 0.1, 0.8);
            I.boom(ac, out, t, 0.08);
          }
          const n = mel.at(i);
          if (n) {
            let m = scaleNote(62, PENTA_MIN, n.deg);
            if (s % 4 === 0) m = snap(m, c.n);
            I.bell(ac, out, t, m, 0.045 + rng() * 0.015);
          }
          // отдельные капли по навесу
          if (rng() < 0.5) noise(ac, white, out, t + rng() * sd, { type: 'bandpass', f: 2500 + rng() * 2500, q: 8, a: 0.001, peak: 0.012, d: 0.025 });
          if (t >= nextThunder) { thunder(t); nextThunder = t + 14 + rng() * 18; }
        },
        setParam() {},
        stop() { h.stop(); },
      };
    },
  },

  /** Старый пирс: неспешная тема ля-дорийского лада, перебор «гитары», свист,
      ветер с порывами, плеск воды, скрип досок и стон ржавого металла. */
  oldpier: {
    bpm: 60, reverb: 0.45,
    create(k) {
      const { ac, out, rng, white, brown } = k;
      const CH = [
        { b: 45, n: [55, 57, 60, 64] },   // Am7
        { b: 38, n: [54, 57, 60, 64] },   // D9
        { b: 41, n: [53, 57, 60, 64] },   // Fmaj7
        { b: 40, n: [55, 59, 62, 64] },   // Em7
      ];
      const ARP = { 0: 0, 2: 1, 3: 2, 5: 3, 6: 2 };
      const mel = new Melody(rng, { density: 0.18, range: 7, rest: 0.6 });
      const h = holder();
      const wind = loopNoise(ac, white, out, { type: 'bandpass', f: 600, q: 0.9, gain: 0.014 });
      const water = loopNoise(ac, brown, out, { f: 320, gain: 0.03 });
      h.keep(wind.src, water.src,
        lfo(ac, wind.filter.frequency, { rate: 0.06, depth: 220 }),
        lfo(ac, water.gain.gain, { rate: 0.16, depth: 0.02 }));
      let nextCreak = ac.currentTime + 3 + rng() * 5;
      let nextMetal = ac.currentTime + 10 + rng() * 10;
      let nextGust = ac.currentTime + 6 + rng() * 6;

      const gust = t => {
        const up = 1.2 + rng() * 1, down = 2 + rng() * 1.5;
        noise(ac, white, out, t, { type: 'bandpass', f: 450, fTo: 1100 + rng() * 500, q: 1.2, a: up, peak: 0.035, d: down });
      };

      return {
        bpm: () => 60,
        step(i, t, sd) {
          const s = i % 8, bar = Math.floor(i / 8), c = CH[Math.floor(bar / 2) % CH.length];
          if (s === 0 && bar % 2 === 0) {
            I.bass(ac, out, t, c.b, sd * 12, 0.1);
            c.n.forEach(m => I.pad(ac, out, t, m, sd * 15, { vel: 0.014, cutoff: 500 }));
          }
          if (s in ARP && rng() < 0.85) {
            const m = s === 0 ? c.b + 12 : c.n[ARP[s]];
            I.pluck(ac, out, t, m, { vel: 0.05, bright: 1300, decay: 0.9 });
          }
          const n = mel.at(i);
          if (n && bar % 8 >= 4) {
            let m = scaleNote(69, PENTA_MIN, n.deg);
            if (s % 4 === 0) m = snap(m, c.n);
            I.flute(ac, out, t, m, sd * n.len * 1.6, 0.03);
          }
          if (t >= nextCreak) {
            I.creak(ac, out, t, { f: 110 + rng() * 80, dur: 0.6 + rng() * 0.7, vel: 0.035 + rng() * 0.02 });
            if (rng() < 0.4) I.creak(ac, out, t + 0.9 + rng() * 0.4, { f: 130 + rng() * 60, dur: 0.4 + rng() * 0.4, vel: 0.025 });
            nextCreak = t + 6 + rng() * 8;
          }
          if (t >= nextMetal) { I.metalGroan(ac, out, t, { f: 220 + rng() * 120, dur: 1.6 + rng() * 1.2, vel: 0.022 }); nextMetal = t + 15 + rng() * 15; }
          if (t >= nextGust) { gust(t); nextGust = t + 7 + rng() * 9; }
        },
        setParam() {},
        stop() { h.stop(); },
      };
    },
  },

  /** Экспресс-погрузка: энергичная ми-минорная тема с пульсом таймера.
      Параметр urgency (0…1) ускоряет темп и делает тиканье громче и чаще. */
  rush: {
    bpm: 124, reverb: 0.18,
    create(k) {
      const { ac, out, rng, white } = k;
      const CH = [
        { b: 40, n: [59, 64, 67] },   // Em
        { b: 36, n: [60, 64, 67] },   // C
        { b: 43, n: [59, 62, 67] },   // G
        { b: 38, n: [57, 62, 66] },   // D
      ];
      const mel = new Melody(rng, { density: 0.32, range: 7, rest: 0.4 });
      let urgency = 0;
      return {
        bpm: () => 124 * (1 + 0.2 * urgency),
        step(i, t, sd) {
          const s = i % 8, c = CH[Math.floor(i / 8) % CH.length];
          I.bass(ac, out, t, s === 3 || s === 7 ? c.b + 12 : c.b, sd * 0.5, 0.11);
          I.pluck(ac, out, t, c.n[[0, 1, 2, 1][s % 4]] + (s >= 4 ? 12 : 0), { vel: 0.032, bright: 3000, decay: 0.16 });
          if (s === 0 || s === 4) I.kick(ac, out, t, 0.2);
          if (s % 2 === 1) I.hat(ac, white, out, t, 0.018);
          // пульс таймера: четверти, в последние секунды — громче, выше и на каждую восьмую
          if (s % 2 === 0) I.tick(ac, out, t, s === 0 ? 1760 : 1320, 0.03 + 0.05 * urgency);
          else if (urgency > 0.4) I.tick(ac, out, t, 1180, 0.02 + 0.03 * urgency);
          const n = mel.at(i);
          if (n) {
            let m = scaleNote(76, PENTA_MIN, n.deg);
            if (s % 4 === 0) m = snap(m, c.n);
            I.pluck(ac, out, t, m, { vel: 0.04, bright: 3800, decay: 0.22 });
          }
        },
        setParam(key, v) { if (key === 'urgency') urgency = Math.max(0, Math.min(1, +v || 0)); },
        stop() {},
      };
    },
  },
};
