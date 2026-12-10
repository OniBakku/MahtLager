/* Этапы профессии «Портовый оператор». 1 клетка = 1 тонна.

   Поля этапа:
     label      — короткое описание для экрана этапов
     containers — сколько контейнеров погрузить на корабль (слотов на борту — 8)
     sizes      — варианты контейнера [cols, rows]; берётся случайный для каждого контейнера
     shapes     — набор фигур (ключи SHAPE_SETS из polyomino.js)
     extras     — сколько лишних деталей лежит на площадке сверх нужного
     rotateYard — фигуры на площадке лежат в случайном повороте (нужно крутить клавишей R)
     question   — когда и что спрашивает накладная:
                    'sum'      — после заполнения: сложить массы блоков (3 + 3 + 2 + 1 = ?)
                    'area'     — до погрузки: вместимость через умножение сторон (4 × 5 = ?)
                    'sections' — после заполнения: суммы левой и правой секций ((…) + (…) = ?)
                    'remain'   — до погрузки: остаток V_общ − V_занято (20 − 7 = ?)
     sections   — контейнер разделён перегородкой пополам; каждая секция — свой цвет груза
     preload    — [min, max] клеток, уже занятых чужим грузом (для 'remain')
     passRatio, reward, calcDigits — как у других профессий */

const base = { containers: 8, passRatio: 0.6, reward: 10, calcDigits: 2 };

export const PORT_STAGES = [
  // 1–4: маленькие контейнеры, простые фигуры, сложение масс
  { ...base, sizes: [[3, 3]], shapes: 'line', extras: 0, rotateYard: false, question: 'sum',
    label: { ru: 'Контейнер 3×3', de: 'Container 3×3', en: 'Container 3×3' } },
  { ...base, sizes: [[3, 3], [3, 4]], shapes: 'line', extras: 0, rotateYard: false, question: 'sum',
    label: { ru: 'Контейнеры 3×3 и 3×4', de: 'Container 3×3 und 3×4', en: 'Containers 3×3 and 3×4' } },
  { ...base, sizes: [[3, 4]], shapes: 'simple', extras: 0, rotateYard: false, question: 'sum',
    label: { ru: 'Квадратные блоки', de: 'Quadratische Blöcke', en: 'Square blocks' } },
  { ...base, sizes: [[3, 3], [3, 4]], shapes: 'simple', extras: 1, rotateYard: true, question: 'sum',
    label: { ru: 'Поверни блок', de: 'Block drehen', en: 'Turn the block' } },

  // 5–8: 4×4, L- и T-фигуры, лишние детали
  { ...base, sizes: [[4, 4]], shapes: 'corner', extras: 2, rotateYard: true, question: 'sum',
    label: { ru: 'Уголки в 4×4', de: 'Winkel im 4×4', en: 'Corners in 4×4' } },
  { ...base, sizes: [[4, 4]], shapes: 'lt', extras: 2, rotateYard: true, question: 'sum',
    label: { ru: 'L и T фигуры', de: 'L- und T-Formen', en: 'L and T shapes' } },
  { ...base, sizes: [[4, 4]], shapes: 'lt', extras: 3, rotateYard: true, question: 'sum',
    label: { ru: 'Лишние детали', de: 'Überzählige Teile', en: 'Spare parts' } },
  { ...base, sizes: [[4, 4]], shapes: 'tetra', extras: 3, rotateYard: true, question: 'sum',
    label: { ru: 'Все четвёрки', de: 'Alle Vierer', en: 'All fours' } },

  // 9–12: вместимость через умножение
  { ...base, sizes: [[4, 5]], shapes: 'lt', extras: 2, rotateYard: true, question: 'area',
    label: { ru: 'Вместимость 4 × 5', de: 'Fassungsvermögen 4 × 5', en: 'Capacity 4 × 5' } },
  { ...base, sizes: [[4, 5], [5, 4]], shapes: 'penta', extras: 2, rotateYard: true, question: 'area',
    label: { ru: 'Пятёрки и умножение', de: 'Fünfer und Malnehmen', en: 'Fives and times' } },
  { ...base, sizes: [[5, 6]], shapes: 'penta', extras: 2, rotateYard: true, question: 'area',
    label: { ru: 'Большой 5 × 6', de: 'Großer 5 × 6', en: 'Big 5 × 6' } },
  { ...base, sizes: [[4, 5], [5, 6], [6, 5]], shapes: 'all', extras: 3, rotateYard: true, question: 'area',
    label: { ru: 'Умножение сторон', de: 'Seiten malnehmen', en: 'Multiply the sides' } },

  // 13–16: 4×6, две секции
  { ...base, sizes: [[4, 6]], shapes: 'lt', extras: 2, rotateYard: true, question: 'sections', sections: true,
    label: { ru: 'Две секции', de: 'Zwei Abteile', en: 'Two sections' } },
  { ...base, sizes: [[4, 6]], shapes: 'tetra', extras: 2, rotateYard: true, question: 'sections', sections: true,
    label: { ru: 'Секции по цветам', de: 'Abteile nach Farben', en: 'Sections by colour' } },
  { ...base, sizes: [[4, 6]], shapes: 'penta', extras: 3, rotateYard: true, question: 'sections', sections: true,
    label: { ru: 'Секции и пятёрки', de: 'Abteile und Fünfer', en: 'Sections and fives' } },
  { ...base, sizes: [[4, 6]], shapes: 'all', extras: 3, rotateYard: true, question: 'sections', sections: true,
    label: { ru: 'Мастер секций', de: 'Abteil-Meister', en: 'Section master' } },

  // 17–20: частично загруженные контейнеры, остаток
  { ...base, sizes: [[4, 5]], shapes: 'lt', extras: 2, rotateYard: true, question: 'remain', preload: [5, 8],
    label: { ru: 'Догрузи остаток', de: 'Rest aufladen', en: 'Load the rest' } },
  { ...base, sizes: [[4, 5], [4, 6]], shapes: 'tetra', extras: 2, rotateYard: true, question: 'remain', preload: [6, 10],
    label: { ru: 'Сколько ещё?', de: 'Wie viel noch?', en: 'How much more?' } },
  { ...base, sizes: [[5, 6]], shapes: 'penta', extras: 3, rotateYard: true, question: 'remain', preload: [8, 14],
    label: { ru: 'Большой остаток', de: 'Großer Rest', en: 'Big remainder' } },
  { ...base, sizes: [[4, 6], [5, 6], [6, 5]], shapes: 'all', extras: 3, rotateYard: true, question: 'remain', preload: [8, 16],
    label: { ru: 'Капитанский рейс', de: 'Kapitänsfahrt', en: 'Captain’s voyage' } },
];
