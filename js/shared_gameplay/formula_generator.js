/* Гибкий генератор примеров.
   Поддерживает сложение, вычитание и цепочки вида A + B − C (+ D …),
   диапазоны 0–20, 0–100, 0–1000 и шаг (например, только десятки).

   generateFormula({
     terms: 3,                       // сколько чисел
     ops: ['+', '-'],                // фиксированные операции между числами, или
     opsPatterns: [['+','-'], ...],  // случайный шаблон из списка, или
     opsPool: ['+', '-'],            // каждая операция случайно из набора
     range: 'r20' | 'r100' | 'r1000',// пресет (задаёт max/resultMax/maxIntermediate)
     min: 1, max: 9,                 // диапазон каждого числа
     step: 1,                        // кратность чисел (10 — десятки, 100 — сотни)
     resultMin: 0, resultMax: 20,    // диапазон ответа
     minIntermediate: 0,             // промежуточные значения цепочки не уходят ниже…
     maxIntermediate: 20,            // …и не превышают
     requireBothOps: false,          // в цепочке обязательно и '+' и '-'
     accept: f => true,              // доп. проверка
   }) → { numbers, ops, result, text }

   Операции хранятся как '+' и '-'; для показа используйте OP_SYMBOL (−). */

import { randInt, pick } from '../core/utils.js';

export const OP_SYMBOL = Object.freeze({ '+': '+', '-': '−' });

export const RANGES = Object.freeze({
  r10:   { min: 0, max: 10, resultMax: 10, maxIntermediate: 10 },
  r20:   { min: 0, max: 20, resultMax: 20, maxIntermediate: 20 },
  r100:  { min: 0, max: 100, resultMax: 100, maxIntermediate: 100 },
  r1000: { min: 0, max: 1000, resultMax: 1000, maxIntermediate: 1000 },
});

/** Вычисляет цепочку слева направо; возвращает { result, intermediates }. */
export function evaluate(numbers, ops) {
  let acc = numbers[0];
  const inter = [acc];
  for (let i = 1; i < numbers.length; i++) {
    acc = ops[i - 1] === '-' ? acc - numbers[i] : acc + numbers[i];
    inter.push(acc);
  }
  return { result: acc, intermediates: inter };
}

export function formulaToString(f, answer = '?') {
  let s = String(f.numbers[0]);
  for (let i = 1; i < f.numbers.length; i++) s += ' ' + OP_SYMBOL[f.ops[i - 1]] + ' ' + f.numbers[i];
  return s + ' = ' + answer;
}

function randStep(min, max, step) {
  const lo = Math.ceil(min / step), hi = Math.floor(max / step);
  return randInt(lo, Math.max(lo, hi)) * step;
}

function chooseOps(spec, n) {
  if (spec.ops) return spec.ops.slice(0, n - 1);
  if (spec.opsPatterns) return pick(spec.opsPatterns).slice(0, n - 1);
  const pool = spec.opsPool || ['+'];
  return Array.from({ length: n - 1 }, () => pick(pool));
}

export function generateFormula(spec = {}) {
  const preset = spec.range ? RANGES[spec.range] || {} : {};
  const s = Object.assign({ terms: 2, min: 1, max: 9, step: 1, resultMin: 0, minIntermediate: 0 }, preset, spec);
  if (s.resultMax == null) s.resultMax = s.max * s.terms;
  if (s.maxIntermediate == null) s.maxIntermediate = Math.max(s.resultMax, s.max);
  const n = Math.max(2, s.terms);

  for (let attempt = 0; attempt < 5000; attempt++) {
    const ops = chooseOps(s, n);
    if (s.requireBothOps && !(ops.includes('+') && ops.includes('-'))) continue;
    const numbers = Array.from({ length: n }, () => randStep(s.min, s.max, s.step));
    const { result, intermediates } = evaluate(numbers, ops);
    if (result < s.resultMin || result > s.resultMax) continue;
    if (intermediates.some(v => v < s.minIntermediate || v > s.maxIntermediate)) continue;
    // вычитаемое не равно уменьшаемому и не даёт пустой промежуточный результат
    if (ops.includes('-') && intermediates.slice(1).some(v => v === 0) && s.resultMin > 0) continue;
    const f = { numbers, ops, result };
    if (s.accept && !s.accept(f)) continue;
    f.text = formulaToString(f);
    return f;
  }
  // запасной вариант: простое сложение в допустимых пределах
  const a = Math.max(s.min, Math.min(s.max, Math.floor(s.resultMax / 2)));
  const b = Math.max(0, Math.min(s.resultMax - a, s.max));
  const f = { numbers: [a, b], ops: ['+'], result: a + b };
  f.text = formulaToString(f);
  return f;
}
