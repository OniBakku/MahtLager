/* Генератор партии (волны) контейнеров для механики «Разрядный вес». Чистая логика без отрисовки.

   Каждый контейнер партии получает:
     • категории (1 или 2 сочетаемые) — в него можно ставить только грузы этих категорий;
     • целевой вес T (зелёная отметка на шкале) — строится по разрядам: T = a·1000 + b·100 + c·10 + d;
     • направление работы:
         '+' недогруз — внутри уже лежит часть груза, недостающие предметы лежат на площадке;
         '−' перегруз — внутри лежит груз на T + D, лишние предметы на D нужно снять.
   Предметы задачи — ровно разложение по разрядам (1 543 = 1×1000 + 5×100 + 4×10 + 3×1),
   поэтому «затыкать» тысячу единицами нельзя: их нет ни на площадке, ни места в контейнере.

   Решение всегда существует: все предметы итогового состояния (и перегруз) заранее
   раскладываются в сетке контейнера (pack) — эта раскладка и есть гарантированный ответ.

   transfer: если в партии есть перегруженный контейнер A и недогруженный B с общей категорией,
   часть недостающих B предметов НЕ кладётся на площадку, а лежит в A как перегруз —
   снятое из A можно сразу переставить в B.

   Режимы спецрейсов:
     exactFill (шторм)  — контейнер нарезается на прямоугольные грузы целиком: нужно совпасть
                          и по весу, и по 100% заполнению клеток; приманки — той же формы, но
                          другого разряда;
     obstacles (старый пирс) — непроходимые клетки в контейнере;
     express            — подача грузовиками: крупные фигуры, мелкие 1×1 / 1×2 — с шансом ~3%. */

import { shuffle, randInt, pick } from '../../core/utils.js';
import { UNITS, CAT_IDS, CAT_PAIRS, KINDS, kindsFor } from './cargo_catalog.js';

/* ===================== раскладка прямоугольников в сетке ===================== */

/** Пустая карта занятости: blocked — Set('c,r'). */
function makeOcc(cols, rows, blocked) {
  const occ = new Uint8Array(cols * rows);
  for (const k of blocked || []) { const [c, r] = k.split(',').map(Number); occ[r * cols + c] = 2; }
  return occ;
}

const fits = (occ, cols, rows, c, r, w, h) => {
  if (c < 0 || r < 0 || c + w > cols || r + h > rows) return false;
  for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (occ[y * cols + x]) return false;
  return true;
};

/** Сколько клеток по периметру прямоугольника упирается в борт / груз / препятствие (компактность). */
function touchScore(occ, cols, rows, c, r, w, h) {
  let s = 0;
  const solid = (x, y) => x < 0 || y < 0 || x >= cols || y >= rows || occ[y * cols + x] !== 0;
  for (let x = c; x < c + w; x++) { if (solid(x, r - 1)) s++; if (solid(x, r + h)) s++; }
  for (let y = r; y < r + h; y++) { if (solid(c - 1, y)) s++; if (solid(c + w, y)) s++; }
  return s;
}

/**
 * Разложить прямоугольники items [{ w, h }] в сетке cols×rows без пересечений.
 * Жадно, от крупных к мелким, с предпочтением мест «впритык» к бортам и соседям; несколько попыток.
 * @returns массив [{ c, r, w, h }] в порядке items или null
 */
export function packRects(cols, rows, items, blocked) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const occ = makeOcc(cols, rows, blocked);
    const order = shuffle(items.map((it, i) => i)).sort((a, b) => items[b].w * items[b].h - items[a].w * items[a].h);
    const res = new Array(items.length);
    let ok = true;
    for (const i of order) {
      const it = items[i];
      const dims = it.w === it.h ? [[it.w, it.h]] : shuffle([[it.w, it.h], [it.h, it.w]]);
      let best = null, bestS = -1;
      for (const [w, h] of dims) {
        for (let r = 0; r <= rows - h; r++) for (let c = 0; c <= cols - w; c++) {
          if (!fits(occ, cols, rows, c, r, w, h)) continue;
          const s = touchScore(occ, cols, rows, c, r, w, h) + Math.random() * (attempt > 10 ? 3 : 1.2);
          if (s > bestS) { bestS = s; best = { c, r, w, h }; }
        }
      }
      if (!best) { ok = false; break; }
      for (let y = best.r; y < best.r + best.h; y++) for (let x = best.c; x < best.c + best.w; x++) occ[y * cols + x] = 1;
      res[i] = best;
    }
    if (ok) return res;
  }
  return null;
}

/* ===================== выбор предметов ===================== */

const area = k => k.w * k.h;

/**
 * Предмет разряда unit для контейнера с категориями cats.
 * pref: 'small' — самый компактный; 'big' — крупный (экспресс: мелкие 1×1 / 1×2 лишь с шансом ~3%).
 */
function chooseKind(unit, cats, cols, rows, pref) {
  const cand = [];
  for (const cat of shuffle(cats.slice())) cand.push(...kindsFor(cat, unit, cols, rows));
  if (!cand.length) return null;
  if (pref === 'small') {
    const m = Math.min(...cand.map(area));
    return pick(cand.filter(k => area(k) === m));
  }
  if (pref === 'big') {
    const big = cand.filter(k => area(k) >= 3);
    if (big.length && Math.random() > 0.03) return pick(big);
    return pick(cand);
  }
  return pick(cand);
}

/** Список предметов по разрядам: counts { 1000: a, 100: b, 10: c, 1: d }. */
function kindsByDigits(counts, cats, cols, rows, pref) {
  const out = [];
  for (const u of UNITS) {
    for (let i = 0; i < (counts[u] || 0); i++) {
      const k = chooseKind(u, cats, cols, rows, pref);
      if (!k) return null;
      out.push(k);
    }
  }
  return out;
}

const weightOf = list => list.reduce((s, k) => s + k.unit, 0);
const totalOf = counts => UNITS.reduce((s, u) => s + u * (counts[u] || 0), 0);

/** Случайные цифры по разрядам: ranges { 1: [min, max], 10: […], … } (нет разряда — 0). */
function randomDigits(ranges) {
  const d = {};
  for (const u of UNITS) { const r = ranges?.[u]; d[u] = r ? randInt(r[0], r[1]) : 0; }
  return d;
}

/* ===================== один контейнер ===================== */

/**
 * @param st   — этап (см. stages.js)
 * @param spec — { cols, rows, cats, dir, extraOver: [kinds] }
 * @returns { cols, rows, cats, dir, target, obstacles, exactFill, placed: [{ kind, c, r, w, h, over }], missing: [kinds] }
 */
function buildContainer(st, spec) {
  const { cols, rows, cats, dir } = spec;
  const pref = st.mode === 'express' ? 'big' : null;
  const fillMax = st.fillMax || 0.8;
  for (let attempt = 0; attempt < 120; attempt++) {
    const obstacles = st.mode === 'obstacles' ? pickObstacles(cols, rows, randInt(...(st.obstacles || [3, 4]))) : [];
    const blocked = obstacles.map(o => o.c + ',' + o.r);
    const free = cols * rows - obstacles.length;
    const p = attempt > 60 ? 'small' : pref;

    const tD = randomDigits(st.tgt);
    let target = totalOf(tD);
    if (target <= 0) continue;
    let finalKinds, preKinds, missing, over;
    if (dir === '+') {
      // недостающие: по разрядам не больше, чем в цели (без предзагрузки — вся цель)
      const mD = {};
      for (const u of UNITS) {
        const r = st.dif?.[u];
        mD[u] = st.preload === false ? tD[u] : Math.min(tD[u], r ? randInt(r[0], r[1]) : tD[u]);
      }
      if (totalOf(mD) <= 0) continue;
      const pre = {}; for (const u of UNITS) pre[u] = tD[u] - mD[u];
      preKinds = kindsByDigits(pre, cats, cols, rows, p);
      missing = kindsByDigits(mD, cats, cols, rows, p);
      if (!preKinds || !missing) continue;
      finalKinds = preKinds.concat(missing);
      over = [];
    } else {
      const oD = randomDigits(st.dif);
      if (totalOf(oD) <= 0 && !(spec.extraOver || []).length) continue;
      finalKinds = kindsByDigits(tD, cats, cols, rows, p);
      const own = kindsByDigits(oD, cats, cols, rows, p);
      if (!finalKinds || !own) continue;
      over = own.concat(spec.extraOver || []);
      preKinds = finalKinds;
      missing = [];
    }
    const all = finalKinds.concat(over);
    if (all.reduce((s, k) => s + area(k), 0) > free * fillMax) continue;
    const pos = packRects(cols, rows, all.map(k => ({ w: k.w, h: k.h })), blocked);
    if (!pos) continue;
    // в контейнере на старте: '+' — предзагрузка (часть итогового), '−' — итоговое + перегруз
    const placed = [];
    const preSet = new Set(dir === '+' ? preKinds.map((_, i) => i) : all.map((_, i) => i));
    all.forEach((k, i) => { if (preSet.has(i)) placed.push({ kind: k, ...pos[i], over: i >= finalKinds.length }); });
    target = weightOf(finalKinds);
    // место каждого недостающего груза в гарантированном решении (для проверок и отладки)
    const missingAt = dir === '+' ? pos.slice(preKinds.length, finalKinds.length) : [];
    return { cols, rows, cats, dir, target, obstacles, exactFill: false, placed, missing, missingAt };
  }
  return null;
}

/** Шторм: контейнер целиком нарезается на прямоугольные грузы (решение = 100% заполнение). */
function buildFillContainer(st, spec) {
  const { cols, rows, cats } = spec;
  const units = st.units || UNITS;
  // доступные формы (w×h в обоих положениях) с разрядами для категорий контейнера
  const shapeUnits = new Map();
  for (const k of KINDS) {
    if (!cats.includes(k.cat) || !units.includes(k.unit)) continue;
    for (const [w, h] of [[k.w, k.h], [k.h, k.w]]) {
      if (w > cols || h > rows) continue;
      const key = w + 'x' + h;
      if (!shapeUnits.has(key)) shapeUnits.set(key, { w, h, kinds: [] });
      if (!shapeUnits.get(key).kinds.includes(k)) shapeUnits.get(key).kinds.push(k);
    }
  }
  const shapes = [...shapeUnits.values()];
  if (!shapes.some(s => s.w === 1 && s.h === 1)) return null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const occ = new Uint8Array(cols * rows);
    const tiles = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (occ[r * cols + c]) continue;
      // крупные формы вероятнее; 1×1 — запасной вариант
      const opts = shuffle(shapes.slice()).sort((a, b) => b.w * b.h * (0.6 + Math.random()) - a.w * a.h * (0.6 + Math.random()));
      const s = opts.find(o => fits(occ, cols, rows, c, r, o.w, o.h)) || shapes.find(o => o.w === 1 && o.h === 1);
      for (let y = r; y < r + s.h; y++) for (let x = c; x < c + s.w; x++) occ[y * cols + x] = 1;
      tiles.push({ c, r, w: s.w, h: s.h, kind: pick(s.kinds) });
    }
    const target = tiles.reduce((s, tl) => s + tl.kind.unit, 0);
    if (st.maxTarget && target > st.maxTarget) continue;
    // часть груза уже стоит, остальное — на площадке
    const keep = Math.round(tiles.length * (st.keepRatio ?? 0.3));
    const order = shuffle(tiles.map((_, i) => i));
    const pre = new Set(order.slice(0, keep));
    const placed = tiles.filter((_, i) => pre.has(i)).map(tl => ({ kind: tl.kind, c: tl.c, r: tl.r, w: tl.w, h: tl.h, over: false }));
    const missing = tiles.filter((_, i) => !pre.has(i)).map(tl => tl.kind);
    const missingAt = tiles.filter((_, i) => !pre.has(i)).map(({ c, r, w, h }) => ({ c, r, w, h }));
    // приманки: та же форма, другой разряд — совпасть нужно и по клеткам, и по весу
    const decoys = [];
    for (const k of shuffle(missing.slice()).slice(0, st.twinDecoys ?? 2)) {
      const twin = KINDS.filter(o => cats.includes(o.cat) && units.includes(o.unit) && o.unit !== k.unit &&
        ((o.w === k.w && o.h === k.h) || (o.w === k.h && o.h === k.w)));
      if (twin.length) decoys.push(pick(twin));
    }
    return { cols, rows, cats, dir: '+', target, obstacles: [], exactFill: true, placed, missing, missingAt, decoys };
  }
  return null;
}

/** Препятствия старого пирса: вразброс (соседние по стороне не допускаются). */
function pickObstacles(cols, rows, n) {
  const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => [i % cols, Math.floor(i / cols)]));
  const res = [], taken = new Set();
  const kinds = ['hole', 'barrel', 'tarp'];
  for (const [c, r] of cells) {
    if (res.length >= n) break;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => taken.has((c + dx) + ',' + (r + dy)))) continue;
    taken.add(c + ',' + r);
    res.push({ c, r, kind: kinds[res.length % kinds.length] });
  }
  return res;
}

/* ===================== партия ===================== */

/** Направления контейнеров партии: 'plus' | 'minus' | 'mixed' (в партии из 2+ есть и +, и −) | 'random'. */
function waveDirs(st, n, waveIndex) {
  const mode = st.dirs || 'plus';
  if (mode === 'plus') return Array(n).fill('+');
  if (mode === 'minus') return Array(n).fill('−');
  if (mode === 'random' || n === 1) {
    if (n === 1) return [(waveIndex + randInt(0, 1)) % 2 ? '−' : '+'];
    return Array.from({ length: n }, () => (Math.random() < 0.5 ? '+' : '−'));
  }
  const dirs = Array.from({ length: n }, () => (Math.random() < 0.5 ? '+' : '−'));
  if (!dirs.includes('+')) dirs[randInt(0, n - 1)] = '+';
  if (!dirs.includes('−')) dirs[dirs.indexOf('+') === 0 ? n - 1 : 0] = '−';
  return dirs;
}

/** Категории контейнеров партии: разные по возможности; pairs — доля контейнеров на 2 категории. */
function waveCats(st, n) {
  const pool = shuffle((st.cats || CAT_IDS).slice());
  const pairs = shuffle(CAT_PAIRS.filter(p => !st.cats || p.every(c => st.cats.includes(c))));
  const out = [];
  for (let i = 0; i < n; i++) {
    if (pairs.length && Math.random() < (st.pairs || 0)) out.push(pairs[i % pairs.length].slice());
    else out.push([pool[i % pool.length]]);
  }
  return out;
}

/**
 * Построить партию.
 * @param st        — этап
 * @param waveIndex — номер партии (с 0)
 * @returns { containers: [...], yard: [{ kind, need }] } или null
 */
export function buildWave(st, waveIndex = 0) {
  const n = st.containers || 1;
  for (let attempt = 0; attempt < 30; attempt++) {
    const sizes = Array.from({ length: n }, () => pick(st.sizes));
    const dirs = waveDirs(st, n, waveIndex);
    const cats = waveCats(st, n);
    const yard = [];
    const conts = new Array(n);

    if (st.mode === 'fill') {
      let ok = true;
      for (let i = 0; i < n; i++) {
        const c = buildFillContainer(st, { cols: sizes[i][0], rows: sizes[i][1], cats: cats[i] });
        if (!c) { ok = false; break; }
        conts[i] = c;
        c.missing.forEach((k, j) => yard.push({ kind: k, need: true, home: { box: i, ...c.missingAt[j] } }));
        c.decoys.forEach(k => yard.push({ kind: k, need: false }));
      }
      if (!ok) continue;
      return { containers: conts, yard: shuffle(yard) };
    }

    // перенос между контейнерами: у перегруженного A появляется общая категория с недогруженным B
    const plusIdx = dirs.map((d, i) => (d === '+' ? i : -1)).filter(i => i >= 0);
    const minusIdx = dirs.map((d, i) => (d === '−' ? i : -1)).filter(i => i >= 0);
    let link = null;
    if (st.transfer && plusIdx.length && minusIdx.length) {
      link = { from: pick(minusIdx), to: pick(plusIdx) };
      const shared = cats[link.to][0];
      if (!cats[link.from].includes(shared)) cats[link.from][0] = shared;
      if (cats[link.from][0] === cats[link.from][1]) cats[link.from].pop();
    }

    let ok = true;
    for (const i of plusIdx) {
      const c = buildContainer(st, { cols: sizes[i][0], rows: sizes[i][1], cats: cats[i], dir: '+' });
      if (!c) { ok = false; break; }
      conts[i] = c;
    }
    if (!ok) continue;
    let carried = [], carriedAt = [];
    if (link) {
      // 1–2 недостающих предмета B (общей категории) едут в A как перегруз
      const to = conts[link.to], fromCats = cats[link.from];
      const fromGeo = sizes[link.from];
      const cand = shuffle(to.missing.map((k, i) => i)
        .filter(i => fromCats.includes(to.missing[i].cat) && kindsFor(to.missing[i].cat, to.missing[i].unit, fromGeo[0], fromGeo[1]).includes(to.missing[i])));
      const take = new Set(cand.slice(0, randInt(1, 2)));
      carried = to.missing.filter((_, i) => take.has(i));
      carriedAt = to.missingAt.filter((_, i) => take.has(i)).map(p => ({ box: link.to, ...p }));
      to.missing = to.missing.filter((_, i) => !take.has(i));
      to.missingAt = to.missingAt.filter((_, i) => !take.has(i));
      to.transferFrom = carried.length ? link.from : null;
    }
    for (const i of minusIdx) {
      const extra = link && i === link.from ? carried : [];
      let c = buildContainer(st, { cols: sizes[i][0], rows: sizes[i][1], cats: cats[i], dir: '−', extraOver: extra });
      if (!c && extra.length) {
        // не влезло с переносом — переносимое возвращается на площадку
        c = buildContainer(st, { cols: sizes[i][0], rows: sizes[i][1], cats: cats[i], dir: '−' });
        if (c) {
          conts[link.to].missing.push(...extra);
          conts[link.to].missingAt.push(...carriedAt.map(({ box, ...p }) => p));
          conts[link.to].transferFrom = null;
        }
      } else if (c && extra.length) {
        // перенесённые грузы — последние в перегрузе; помечаем их место в соседнем контейнере
        const over = c.placed.filter(p => p.over);
        extra.forEach((k, j) => { over[over.length - extra.length + j].home = carriedAt[j]; });
      }
      if (!c) { ok = false; break; }
      conts[i] = c;
    }
    if (!ok) continue;

    conts.forEach((c, i) => c.missing.forEach((k, j) => yard.push({ kind: k, need: true, home: { box: i, ...c.missingAt[j] } })));
    // приманки: в экспрессе — только чужих категорий (их нельзя поставить ни в один контейнер)
    const waveCatsSet = new Set(cats.flat());
    const units = st.units || UNITS;
    for (let i = 0; i < (st.decoys || 0); i++) {
      const own = st.mode !== 'express' && Math.random() < 0.6;
      const catPool = own ? [...waveCatsSet] : CAT_IDS.filter(c => !waveCatsSet.has(c));
      const list = KINDS.filter(k => catPool.includes(k.cat) && units.includes(k.unit) && (st.mode !== 'express' || area(k) >= 2));
      if (list.length) yard.push({ kind: pick(list), need: false });
    }
    return { containers: conts, yard: shuffle(yard) };
  }
  console.warn('[port] wave generation failed', st);
  return null;
}

