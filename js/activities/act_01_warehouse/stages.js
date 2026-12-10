/* Этапы локации «Склад» (счёт строго до 20).
   1–3: сложение до 10; 4–6: сложение до 20;
   7–10: смешанные цепочки сложения и вычитания в одном заказе.

   Поля этапа:
     label         — короткое описание для экрана этапов
     orders        — сколько грузовиков (заказов) за этап
     passRatio     — доля верных заказов для прохождения
     reward        — баллы за верный заказ
     typesInPlay   — сколько видов предметов темы стоит на паллетах (до 8)
     carryCapacity — (необязательно) сколько ящиков герой несёт в руках, 0…WAREHOUSE_CONFIG.carryMax
     zone          — (необязательно) своя сетка зоны погрузки { cols, rows, splitEvery }
     formula       — параметры js/shared_gameplay/formula_generator.js
     calcDigits    — сколько цифр можно ввести в калькулятор */

/** Настройки склада (действуют только в этой локации; другие задают свои лимиты сами). */
export const WAREHOUSE_CONFIG = Object.freeze({
  carryMax: 5,          // руки героя: от 0 до 5 ящиков одного вида, «Взять» — по одному
  /* Зона погрузки: 4 столбца по 10 ячеек (40 мест), заполняется ПО СТОЛБЦАМ:
     сначала ячейки 1–10 первого столбца, затем 11–20 второго и т.д.
     splitEvery — визуальный разделитель внутри столбца (5 + 5), чтобы видеть десяток. */
  zone: Object.freeze({ cols: 4, rows: 10, splitEvery: 5 }),
});

/** Вместимость рук для этапа: stage.carryCapacity, но строго в пределах 0…carryMax. */
export function carryCapacityFor(stage) {
  const max = WAREHOUSE_CONFIG.carryMax;
  const v = stage && Number.isFinite(stage.carryCapacity) ? stage.carryCapacity : max;
  return Math.max(0, Math.min(max, Math.floor(v)));
}

const base = { passRatio: 0.6, reward: 10, calcDigits: 2 };

export const WAREHOUSE_STAGES = [
  {
    ...base, orders: 5, typesInPlay: 4,
    label: { ru: 'Сложение до 6', de: 'Plus bis 6', en: 'Adding up to 6' },
    formula: { terms: 2, ops: ['+'], min: 1, max: 5, resultMin: 2, resultMax: 6 },
  },
  {
    ...base, orders: 5, typesInPlay: 6,
    label: { ru: 'Сложение до 8', de: 'Plus bis 8', en: 'Adding up to 8' },
    formula: { terms: 2, ops: ['+'], min: 1, max: 7, resultMin: 4, resultMax: 8 },
  },
  {
    ...base, orders: 6, typesInPlay: 8,
    label: { ru: 'Сложение до 10', de: 'Plus bis 10', en: 'Adding up to 10' },
    formula: { terms: 2, ops: ['+'], min: 1, max: 9, resultMin: 5, resultMax: 10 },
  },
  {
    ...base, orders: 6, typesInPlay: 8,
    label: { ru: 'Сложение до 14', de: 'Plus bis 14', en: 'Adding up to 14' },
    formula: { terms: 2, ops: ['+'], min: 2, max: 9, resultMin: 9, resultMax: 14 },
  },
  {
    ...base, orders: 6, typesInPlay: 8,
    label: { ru: 'Сложение до 20', de: 'Plus bis 20', en: 'Adding up to 20' },
    formula: { terms: 2, ops: ['+'], min: 3, max: 12, resultMin: 11, resultMax: 20 },
  },
  {
    ...base, orders: 6, typesInPlay: 8,
    label: { ru: 'Три слагаемых до 20', de: 'Drei Zahlen bis 20', en: 'Three addends up to 20' },
    formula: { terms: 3, ops: ['+', '+'], min: 2, max: 8, resultMin: 10, resultMax: 20 },
  },
  {
    ...base, orders: 6, typesInPlay: 8,
    label: { ru: 'A + B − C', de: 'A + B − C', en: 'A + B − C' },
    formula: { terms: 3, opsPatterns: [['+', '-']], min: 1, max: 9, resultMin: 3, resultMax: 15, maxIntermediate: 18 },
  },
  {
    ...base, orders: 6, typesInPlay: 8,
    label: { ru: 'A − B + C', de: 'A − B + C', en: 'A − B + C' },
    formula: { terms: 3, opsPatterns: [['-', '+']], min: 1, max: 12, resultMin: 4, resultMax: 18, maxIntermediate: 20 },
  },
  {
    ...base, orders: 7, typesInPlay: 8,
    label: { ru: 'Смешанные до 20', de: 'Gemischt bis 20', en: 'Mixed up to 20' },
    formula: { terms: 3, opsPatterns: [['+', '-'], ['-', '+']], min: 2, max: 14, resultMin: 8, resultMax: 20, maxIntermediate: 20 },
  },
  {
    ...base, orders: 7, typesInPlay: 8,
    label: { ru: 'Цепочки из 4 чисел', de: 'Ketten aus 4 Zahlen', en: 'Chains of 4 numbers' },
    formula: {
      terms: 4,
      opsPatterns: [['+', '-', '+'], ['+', '+', '-'], ['-', '+', '+'], ['+', '-', '-']],
      min: 1, max: 9, resultMin: 6, resultMax: 20, maxIntermediate: 20,
    },
  },
];
