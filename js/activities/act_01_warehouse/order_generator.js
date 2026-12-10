/* Заказы склада поверх общего formula_generator.
   Числа примера превращаются в ящики:
     «+ N предметов» — привезти N ящиков нового вида;
     «− N предметов» — убрать N ящиков вида, который уже есть в заказе
                        (у вычитаемого та же иконка, что у одного из слагаемых).
   Пример: 6 🍎 + 4 🍐 − 2 🍎 = ?  → в зону: 4 🍎 и 4 🍐, ответ 8.

   Заказ: { terms: [{ count, item }], ops: ['+','-'], required: { itemId: count }, total } */

import { generateFormula } from '../../shared_gameplay/formula_generator.js';
import { shuffle, pick } from '../../core/utils.js';

function signature(o) { return o.terms.map(x => x.count + x.item.id).join('|') + o.ops.join(''); }

function assignItems(f, items) {
  const pool = shuffle(items.slice());
  const balance = new Map();      // itemId → { item, count }
  const terms = [];
  for (let i = 0; i < f.numbers.length; i++) {
    const n = f.numbers[i];
    const op = i === 0 ? '+' : f.ops[i - 1];
    if (op === '+') {
      const item = pool.length ? pool.shift() : pick(items);
      const b = balance.get(item.id) || { item, count: 0 };
      b.count += n; balance.set(item.id, b);
      terms.push({ count: n, item });
    } else {
      // вычитаем из вида, которого в заказе строго больше, чем n
      const cands = [...balance.values()].filter(b => b.count > n);
      if (!cands.length) return null;
      const b = pick(cands);
      b.count -= n;
      terms.push({ count: n, item: b.item });
    }
  }
  const required = {};
  for (const [id, b] of balance) if (b.count > 0) required[id] = b.count;
  return { terms, ops: f.ops.slice(), required, total: f.result };
}

export function makeOrder(stage, items, prev) {
  const prevSig = prev ? signature(prev) : null;
  let order = null;
  for (let tries = 0; tries < 300; tries++) {
    const f = generateFormula(stage.formula);
    const o = assignItems(f, items);
    if (!o) continue;
    order = o;
    if (signature(o) !== prevSig) break;
  }
  if (!order) {
    // запасной простой заказ
    const a = items[0], b = items[1 % items.length];
    order = { terms: [{ count: 2, item: a }, { count: 1, item: b }], ops: ['+'], required: { [a.id]: 2, [b.id]: (a.id === b.id ? 3 : 1) }, total: 3 };
    if (a.id === b.id) order.required = { [a.id]: 3 };
  }
  return order;
}

export const hasMinus = order => order.ops.includes('-');

/** Содержимое зоны совпадает с required? */
export function checkOrder(order, zoneItems) {
  const got = {};
  zoneItems.forEach(z => { got[z.item.id] = (got[z.item.id] || 0) + 1; });
  const keys = new Set([...Object.keys(got), ...Object.keys(order.required)]);
  for (const k of keys) if ((got[k] || 0) !== (order.required[k] || 0)) return false;
  return true;
}
