/* Бонусный раздел «СПЕЦРЕЙСЫ» профессии «Портовый оператор»: 15 экстра-этапов в 3 ветках
   (этапы 31–45). Медаль «Капитан порта» от них НЕ зависит.

   Раздел открывается после прохождения первых unlockAfter основных этапов; внутри ветки этапы
   открываются по порядку. Номера этапов в сохранении — сразу после основных (30, 31, … 44).

   Поля этапа (в дополнение к stages.js):
     mode       — 'fill'      : «Штормовой рейс» — совпасть и по весу, и по 100% заполнению клеток;
                                 контейнер нарезается на грузы целиком, на площадке — грузы-двойники
                                 той же формы, но другого разряда (twinDecoys); keepRatio — доля
                                 груза, уже стоящего в контейнере
                  'obstacles' : «Старый пирс» — непроходимые клетки (дыры, бочки, брезент)
                  'express'   : «Экспресс-погрузка» — два грузовика в противофазе подвозят грузы
                                 (каждый ждёт slotLife секунд), общий таймер timeLimit
     theme      — оформление сцены: 'storm' | 'oldpier' | 'express' (port_themes.js)
     obstacles  — [min, max] клеток-препятствий */

const L = (ru, de, en) => ({ ru, de, en });

const storm = { mode: 'fill', theme: 'storm', waves: 2, passRatio: 0.6, reward: 15, rotateYard: true, twinDecoys: 2, keepRatio: 0.35 };
const pier = { mode: 'obstacles', theme: 'oldpier', waves: 2, passRatio: 0.6, reward: 15, rotateYard: true, fillMax: 0.75 };
const express = { mode: 'express', theme: 'express', waves: 2, passRatio: 0.6, reward: 20, dirs: 'plus', preload: false, slotLife: 6 };

export const PORT_EXTRA = {
  unlockAfter: 5,
  title: L('СПЕЦРЕЙСЫ • ЭКСТРА-УРОВНИ', 'SONDERFAHRTEN • EXTRA-STUFEN', 'SPECIAL RUNS • EXTRA LEVELS'),
  subtitle: L('Бонусные задания — на медаль не влияют', 'Bonusaufgaben — zählen nicht für die Medaille', 'Bonus challenges — they do not affect the medal'),
  lockText: L('Пройди 5 этапов порта', 'Schaffe 5 Hafen-Stufen', 'Complete 5 port stages'),
  branches: [
    {
      id: 'storm', icon: 'storm', color: '#1F3A5F', color2: '#0F2440',
      title: L('Штормовой рейс', 'Sturmfahrt', 'Storm run'),
      subtitle: L('Точный вес и 100% клеток без пустот', 'Genaues Gewicht und 100 % ohne Lücken', 'Exact weight and 100% with no gaps'),
      stages: [
        { ...storm, containers: 1, sizes: [[5, 5]], units: [1, 10], label: L('Шторм 5×5', 'Sturm 5×5', 'Storm 5×5') },
        { ...storm, containers: 1, sizes: [[5, 6], [6, 5]], units: [1, 10, 100], label: L('Шторм 5×6', 'Sturm 5×6', 'Storm 5×6') },
        { ...storm, containers: 1, sizes: [[6, 6]], units: [1, 10, 100], twinDecoys: 3, label: L('Шторм 6×6', 'Sturm 6×6', 'Storm 6×6') },
        { ...storm, containers: 2, sizes: [[4, 5], [4, 6]], units: [1, 10, 100, 1000], label: L('Два в шторм', 'Zwei im Sturm', 'Two in the storm') },
        { ...storm, containers: 2, sizes: [[4, 6], [4, 7]], units: [1, 10, 100, 1000], twinDecoys: 3, keepRatio: 0.25, label: L('Ураган', 'Orkan', 'Hurricane') },
      ],
    },
    {
      id: 'oldpier', icon: 'anchor', color: '#9A5B2E', color2: '#6B3B1C',
      title: L('Старый пирс', 'Alter Pier', 'Old pier'),
      subtitle: L('Обходи дыры, бочки и брезент', 'Umgehe Löcher, Fässer und Planen', 'Work around holes, barrels and tarps'),
      stages: [
        { ...pier, containers: 1, sizes: [[6, 6]], obstacles: [3, 3], units: [1, 10], dirs: 'plus', tgt: { 1: [1, 6], 10: [2, 5] }, dif: { 1: [1, 5], 10: [1, 3] }, decoys: 2,
          label: L('Дыры в настиле', 'Löcher im Boden', 'Holes in the floor') },
        { ...pier, containers: 1, sizes: [[6, 6]], obstacles: [4, 5], units: [1, 10, 100], dirs: 'random', tgt: { 1: [1, 5], 10: [1, 4], 100: [1, 2] }, dif: { 1: [1, 3], 10: [1, 2], 100: [0, 1] }, decoys: 2,
          label: L('Старые бочки', 'Alte Fässer', 'Old barrels') },
        { ...pier, containers: 2, sizes: [[4, 6], [4, 7]], obstacles: [3, 4], units: [1, 10, 100], dirs: 'mixed', tgt: { 1: [1, 4], 10: [1, 3], 100: [1, 2] }, dif: { 1: [1, 3], 10: [1, 2], 100: [0, 1] }, decoys: 3,
          label: L('Брезент и ржавчина', 'Plane und Rost', 'Tarp and rust') },
        { ...pier, containers: 2, sizes: [[4, 7], [4, 8]], obstacles: [4, 5], units: [1, 10, 100, 1000], dirs: 'mixed', transfer: true, tgt: { 1: [1, 4], 10: [1, 3], 100: [0, 2], 1000: [1, 1] }, dif: { 1: [1, 2], 10: [0, 2], 100: [0, 2], 1000: [0, 1] }, decoys: 3,
          label: L('Ремонтный док', 'Reparaturdock', 'Repair dock') },
        { ...pier, containers: 2, sizes: [[4, 8]], obstacles: [5, 6], units: [1, 10, 100, 1000], dirs: 'mixed', transfer: true, pairs: 0.5, tgt: { 1: [1, 5], 10: [1, 4], 100: [1, 3], 1000: [1, 2] }, dif: { 1: [1, 3], 10: [1, 2], 100: [0, 2], 1000: [0, 1] }, decoys: 3,
          label: L('Последний рейс сухогруза', 'Letzte Fahrt des Frachters', 'The freighter’s last run') },
      ],
    },
    {
      id: 'express', icon: 'stopwatch', color: '#F57C00', color2: '#C24E00',
      title: L('Экспресс-погрузка', 'Express-Verladung', 'Express loading'),
      subtitle: L('Лови грузы, пока их не увезли!', 'Schnapp die Fracht, bevor sie wegfährt!', 'Grab the cargo before it drives away!'),
      stages: [
        { ...express, containers: 1, sizes: [[5, 5]], units: [1, 10], tgt: { 1: [1, 3], 10: [1, 3] }, decoys: 2, timeLimit: 120,
          label: L('Экспресс 5×5', 'Express 5×5', 'Express 5×5') },
        { ...express, containers: 1, sizes: [[5, 6], [6, 5]], units: [1, 10, 100], tgt: { 1: [1, 3], 10: [1, 2], 100: [1, 2] }, decoys: 2, timeLimit: 130,
          label: L('Экспресс с сотнями', 'Express mit Hundertern', 'Express with hundreds') },
        { ...express, containers: 2, sizes: [[4, 6]], units: [1, 10, 100], tgt: { 1: [0, 2], 10: [1, 2], 100: [1, 2] }, decoys: 3, timeLimit: 200, rotateYard: true,
          label: L('Два контейнера', 'Zwei Container', 'Two containers') },
        { ...express, containers: 2, sizes: [[4, 6], [5, 5]], units: [1, 10, 100, 1000], tgt: { 1: [0, 2], 10: [0, 2], 100: [1, 2], 1000: [1, 1] }, decoys: 3, timeLimit: 210, rotateYard: true,
          label: L('Тонны на бегу', 'Tonnen im Laufschritt', 'Tonnes on the run') },
        { ...express, containers: 2, sizes: [[5, 6], [6, 5]], units: [1, 10, 100, 1000], tgt: { 1: [1, 2], 10: [1, 2], 100: [1, 2], 1000: [1, 1] }, decoys: 4, timeLimit: 240, rotateYard: true,
          label: L('Ночной экспресс', 'Nachtexpress', 'Night express') },
      ],
    },
  ],
};
