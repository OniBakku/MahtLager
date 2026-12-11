/* Генератор заказов «Фруктового сада» (только логика, без DOM и Canvas).

   buildWave(stage) → {
     comps: [{ dir: '+' | '−', start, target, crates, loose, cross }] ×3,
     barnCrates,   // ящиков в амбаре
     barnLoose,    // поштучных плодов в корзине амбара (0…9)
   }
   Гарантии:
     • все числа в пределах 0…99, ящиков в отделе ≤ MAX_CRATES, плодов в корзинке ≤ MAX_LOOSE;
     • kind 'tens'  — только круглые числа, корзина амбара пуста;
     • kind 'ones'  — без перехода через десяток, и плодов в амбаре хватает на все «+»
       (без распаковки), значит заказ решается монотонно, без «перебора»;
     • kind 'cross' — часть отделов (crossShare) требует перехода через десяток:
       '+' 38 → 45, '−' 53 → 38; решается ящиками + распаковкой/упаковкой.
   minMoves(c, l, target) — наименьшее число действий (ящик ±, плод ±, распаковать,
   упаковать), чтобы привести отдел к цели; служебная функция для проверок решаемости. */

import { randInt, shuffle } from '../../core/utils.js';

export const MAX_CRATES = 9;     // мест для ящиков в отделе (3×3)
export const MAX_LOOSE = 19;     // плодов в корзинке отдела
export const BARN_LOOSE_MAX = 9; // плодов в корзине амбара — не больше 9

const rnd = ([a, b] = [0, 0]) => randInt(a, b);

/** Один отдел '+'. */
function genPlus(st, cross) {
  for (let k = 0; k < 200; k++) {
    const a = rnd(st.tens);
    if (st.kind === 'tens') {
      const c = st.emptyStart ? 0 : a - rnd(st.add.tens);
      if (c < 0 || c >= a) continue;
      return { dir: '+', crates: c, loose: 0, target: a * 10, cross: false };
    }
    const b = rnd(st.ones || [1, 9]);
    if (cross) {
      // единиц в отделе больше, чем в цели, а десятков — меньше: 38 → 45
      if (b > 8 || a < 1) continue;
      const l = randInt(b + 1, 9);
      const c = a - rnd(st.add.tens);
      if (c < 0 || c >= a) continue;
      return { dir: '+', crates: c, loose: l, target: a * 10 + b, cross: true };
    }
    const dc = rnd(st.add.tens), dl = st.startLoose === false ? b : Math.min(b, rnd(st.add.ones));
    const c = a - dc, l = b - dl;
    if (c < 0 || l < 0 || dc + dl === 0) continue;
    if (dc * 10 + dl < 2) continue;
    return { dir: '+', crates: c, loose: l, target: a * 10 + b, cross: false };
  }
  return null;
}

/** Один отдел '−'. */
function genMinus(st, cross) {
  for (let k = 0; k < 200; k++) {
    const a = rnd(st.tens);
    if (st.kind === 'tens') {
      const c = a + rnd(st.over.tens);
      if (c > MAX_CRATES || c <= a) continue;
      return { dir: '−', crates: c, loose: 0, target: a * 10, cross: false };
    }
    const b = rnd(st.ones || [0, 9]);
    if (cross) {
      // единиц в отделе меньше, чем в цели, а десятков — больше: 53 → 38
      if (b < 1) continue;
      const l = randInt(0, b - 1);
      const c = a + rnd(st.over.tens);
      if (c > MAX_CRATES || c <= a) continue;
      return { dir: '−', crates: c, loose: l, target: a * 10 + b, cross: true };
    }
    const dc = rnd(st.over.tens), dl = rnd(st.over.ones);
    const c = a + dc, l = b + dl;
    if (c > MAX_CRATES || l > 9 || dc + dl === 0) continue;
    return { dir: '−', crates: c, loose: l, target: a * 10 + b, cross: false };
  }
  return null;
}

/** Знаки отделов трактора. */
function waveDirs(st) {
  if (st.pattern) return st.pattern.slice();
  if (st.dirs === 'plus') return ['+', '+', '+'];
  if (st.dirs === 'minus') return ['−', '−', '−'];
  // mixed: обязательно есть и '+', и '−'
  for (;;) {
    const d = [0, 1, 2].map(() => (Math.random() < 0.5 ? '+' : '−'));
    if (d.includes('+') && d.includes('−')) return d;
  }
}

export function buildWave(st) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const dirs = waveDirs(st);
    // какие отделы с переходом через десяток
    const crossN = st.kind === 'cross' ? Math.max(1, Math.round(3 * (st.crossShare ?? 1))) : 0;
    const crossSet = new Set(shuffle([0, 1, 2]).slice(0, crossN));
    const comps = dirs.map((d, i) => (d === '+' ? genPlus(st, crossSet.has(i)) : genMinus(st, crossSet.has(i))));
    if (comps.some(c => !c)) continue;
    // три одинаковых заказа подряд скучны
    if (new Set(comps.map(c => c.target)).size < 2) continue;
    for (const c of comps) c.start = c.crates * 10 + c.loose;

    // ящики амбара: на все '+' и ещё запас
    const needCrates = comps.reduce((s, c) => s + (c.dir === '+' ? Math.max(0, Math.floor(c.target / 10) - c.crates) + (c.cross ? 1 : 0) : 0), 0);
    const barnCrates = Math.min(18, Math.max(4, needCrates + randInt(2, 4)));

    // плоды амбара (не больше 9!)
    let barnLoose = 0;
    if (st.kind === 'ones') {
      const needOnes = comps.reduce((s, c) => s + (c.dir === '+' ? (c.target % 10) - c.loose : 0), 0);
      if (needOnes > BARN_LOOSE_MAX) continue;      // без распаковки не решить — другой заказ
      barnLoose = Math.min(BARN_LOOSE_MAX, Math.max(needOnes, 1) + randInt(0, 2));
    } else if (st.kind === 'cross') {
      barnLoose = randInt(3, BARN_LOOSE_MAX);
    }
    return { comps, barnCrates, barnLoose };
  }
  return null;
}

/* ---------- наименьшее число действий (поиск в ширину по состояниям отдела) ---------- */
const movesCache = new Map();

/** Сколько действий минимум нужно, чтобы из (ящиков c, плодов l) получить target.
    regroup — доступны «распаковать» / «упаковать». */
export function minMoves(c, l, target, regroup = true) {
  const key = c + ',' + l + ',' + target + ',' + regroup;
  if (movesCache.has(key)) return movesCache.get(key);
  const seen = new Set([c * 100 + l]);
  let front = [[c, l]], depth = 0, res = 99;
  while (front.length && depth < 40) {
    if (front.some(([x, y]) => x * 10 + y === target)) { res = depth; break; }
    const next = [];
    for (const [x, y] of front) {
      const opts = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
      if (regroup) opts.push([x - 1, y + 10], [x + 1, y - 10]);
      for (const [nx, ny] of opts) {
        if (nx < 0 || ny < 0 || nx > MAX_CRATES || ny > MAX_LOOSE) continue;
        const k = nx * 100 + ny;
        if (seen.has(k)) continue;
        seen.add(k); next.push([nx, ny]);
      }
    }
    front = next; depth++;
  }
  movesCache.set(key, res);
  return res;
}
