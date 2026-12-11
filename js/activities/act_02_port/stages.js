/* Этапы профессии «Портовый оператор» — механика «Разрядный вес».

   На пирс подаётся партия контейнеров (1, 2 или 4). Над каждым — табло с весом и шкала
   с зелёной отметкой цели. Контейнер бывает:
     '+' недогружен — доложи недостающие грузы с площадки сортировки до цели;
     '−' перегружен — сними лишние грузы на площадку (их можно сразу переставить в соседний
         недогруженный контейнер своей категории).
   Вес груза задаёт разряд: 1 / 10 / 100 / 1 000 кг (цвет поддона, гиря с 1–4 точками).
   Кнопка «НА СУДНО» загорается, когда ВСЕ контейнеры партии стоят ровно на отметке; за этап —
   несколько партий (waves).

   Поля этапа:
     label      — короткое описание для экрана этапов
     containers — контейнеров в партии (1 / 2 / 4); waves — партий за этап
     sizes      — варианты контейнера [cols, rows]
     units      — разряды, которые встречаются в этапе
     tgt        — цифры цели по разрядам: { 1: [min, max], 10: […], 100: […], 1000: […] }
     dif        — цифры изменения по разрядам: для '+' — сколько не хватает (не больше цели),
                  для '−' — размер перегруза
     dirs       — 'plus' | 'minus' | 'random' (1 контейнер — чередование) | 'mixed' (в партии есть и +, и −)
     preload    — false: контейнер '+' приходит пустым (по умолчанию часть груза уже внутри)
     pairs      — доля контейнеров на две сочетаемые категории (0..1)
     transfer   — часть недостающего груза лежит перегрузом в соседнем контейнере
     decoys     — лишние грузы на площадке (других разрядов или категорий)
     fillMax    — максимальная доля клеток контейнера, занятая грузом задачи
     rotateYard — грузы на площадке лежат в случайном повороте
     reward     — баллы за контейнер, отправленный без перебора; passRatio — как у других профессий */

const L = (ru, de, en) => ({ ru, de, en });

const ones = { units: [1, 10], containers: 1, sizes: [[5, 6], [6, 5], [6, 6]], passRatio: 0.6, reward: 8 };
const hund = { units: [1, 10, 100], containers: 2, sizes: [[4, 6], [4, 7], [4, 8]], passRatio: 0.6, reward: 10, rotateYard: true };
const thou = { units: [1, 10, 100, 1000], containers: 4, sizes: [[4, 4], [4, 5]], passRatio: 0.6, reward: 10, rotateYard: true, fillMax: 0.85 };

export const PORT_STAGES = [
  /* 1–10: единицы и десятки (1 кг и 10 кг), один просторный контейнер, цели до 100 кг */
  { ...ones, waves: 2, dirs: 'plus', preload: false, tgt: { 1: [1, 4], 10: [1, 2] }, decoys: 1,
    label: L('Догрузи до отметки', 'Bis zur Marke laden', 'Load up to the mark') },
  { ...ones, waves: 2, dirs: 'plus', tgt: { 1: [2, 6], 10: [1, 3] }, dif: { 1: [1, 4], 10: [1, 2] }, decoys: 2,
    label: L('Уже есть часть груза', 'Schon teilweise beladen', 'Already part-loaded') },
  { ...ones, waves: 2, dirs: 'plus', tgt: { 1: [0, 8], 10: [2, 4] }, dif: { 1: [1, 6], 10: [1, 3] }, decoys: 2, rotateYard: true,
    label: L('Поверни груз', 'Fracht drehen', 'Turn the cargo') },
  { ...ones, waves: 3, dirs: 'plus', tgt: { 1: [1, 9], 10: [3, 6] }, dif: { 1: [1, 7], 10: [1, 4] }, decoys: 3, rotateYard: true,
    label: L('Почти сотня', 'Fast hundert', 'Almost a hundred') },
  { ...ones, waves: 2, dirs: 'minus', tgt: { 1: [0, 4], 10: [1, 3] }, dif: { 1: [1, 3], 10: [1, 2] }, decoys: 1, rotateYard: true,
    label: L('Сними перегруз', 'Überladung abladen', 'Unload the overload') },
  { ...ones, waves: 2, dirs: 'minus', tgt: { 1: [1, 6], 10: [2, 4] }, dif: { 1: [1, 4], 10: [1, 3] }, decoys: 2, rotateYard: true,
    label: L('Лишние десятки', 'Zu viele Zehner', 'Extra tens') },
  { ...ones, waves: 3, dirs: 'random', tgt: { 1: [1, 7], 10: [2, 5] }, dif: { 1: [1, 5], 10: [1, 3] }, decoys: 2, rotateYard: true,
    label: L('Плюс или минус?', 'Plus oder minus?', 'Plus or minus?') },
  { ...ones, waves: 3, dirs: 'random', pairs: 0.6, tgt: { 1: [1, 8], 10: [2, 6] }, dif: { 1: [1, 5], 10: [1, 3] }, decoys: 3, rotateYard: true,
    label: L('Две категории', 'Zwei Kategorien', 'Two categories') },
  { ...ones, waves: 3, dirs: 'random', pairs: 0.5, tgt: { 1: [2, 9], 10: [3, 7] }, dif: { 1: [2, 6], 10: [1, 4] }, decoys: 4, rotateYard: true,
    label: L('Внимательно с весом', 'Genau aufs Gewicht', 'Mind the weight') },
  { ...ones, waves: 3, dirs: 'random', pairs: 0.5, tgt: { 1: [3, 9], 10: [4, 8] }, dif: { 1: [2, 7], 10: [2, 4] }, decoys: 4, rotateYard: true,
    label: L('Мастер десятков', 'Zehner-Meister', 'Tens master') },

  /* 11–20: сотни (1, 10, 100 кг), два вытянутых контейнера рядом, + и − в одной партии */
  { ...hund, waves: 2, dirs: 'plus', preload: false, tgt: { 1: [0, 3], 10: [0, 3], 100: [1, 2] }, decoys: 2,
    label: L('Первые сотни', 'Die ersten Hunderter', 'First hundreds') },
  { ...hund, waves: 2, dirs: 'plus', pairs: 0.5, tgt: { 1: [0, 5], 10: [1, 4], 100: [1, 3] }, dif: { 1: [0, 4], 10: [1, 3], 100: [1, 2] }, decoys: 2,
    label: L('Пары категорий', 'Kategorie-Paare', 'Category pairs') },
  { ...hund, waves: 2, dirs: 'mixed', tgt: { 1: [0, 4], 10: [1, 3], 100: [1, 3] }, dif: { 1: [0, 3], 10: [1, 2], 100: [1, 2] }, decoys: 2,
    label: L('Плюс и минус рядом', 'Plus und Minus nebeneinander', 'Plus and minus side by side') },
  { ...hund, waves: 2, dirs: 'mixed', pairs: 0.6, tgt: { 1: [1, 5], 10: [1, 4], 100: [1, 3] }, dif: { 1: [1, 3], 10: [1, 3], 100: [1, 2] }, decoys: 3,
    label: L('Сборные контейнеры', 'Gemischte Container', 'Mixed containers') },
  { ...hund, waves: 2, dirs: 'mixed', transfer: true, tgt: { 1: [1, 5], 10: [1, 4], 100: [1, 3] }, dif: { 1: [1, 3], 10: [1, 3], 100: [1, 2] }, decoys: 2,
    label: L('Переставь соседу', 'Zum Nachbarn umladen', 'Pass it to the neighbour') },
  { ...hund, waves: 2, dirs: 'mixed', transfer: true, pairs: 0.5, tgt: { 1: [1, 6], 10: [2, 5], 100: [2, 4] }, dif: { 1: [1, 4], 10: [1, 3], 100: [1, 2] }, decoys: 3,
    label: L('Сотни туда-сюда', 'Hunderter hin und her', 'Hundreds back and forth') },
  { ...hund, waves: 2, dirs: 'random', pairs: 0.5, tgt: { 1: [1, 6], 10: [1, 5], 100: [2, 5] }, dif: { 1: [1, 4], 10: [1, 3], 100: [1, 3] }, decoys: 3,
    label: L('Тяжёлый рейс', 'Schwere Fahrt', 'Heavy run') },
  { ...hund, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.5, tgt: { 1: [1, 6], 10: [1, 5], 100: [2, 5] }, dif: { 1: [1, 4], 10: [1, 3], 100: [1, 3] }, decoys: 3,
    label: L('Три партии', 'Drei Ladungen', 'Three batches') },
  { ...hund, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.6, tgt: { 1: [2, 7], 10: [2, 5], 100: [3, 6] }, dif: { 1: [1, 4], 10: [1, 4], 100: [1, 3] }, decoys: 4,
    label: L('Почти тысяча', 'Fast tausend', 'Almost a thousand') },
  { ...hund, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.6, tgt: { 1: [2, 8], 10: [2, 6], 100: [3, 7] }, dif: { 1: [2, 5], 10: [1, 4], 100: [1, 3] }, decoys: 4,
    label: L('Мастер сотен', 'Hunderter-Meister', 'Hundreds master') },

  /* 21–30: тысячи (1, 10, 100, 1 000 кг), 4 компактных контейнера сразу, 2–3 партии */
  { ...thou, waves: 2, dirs: 'plus', preload: false, tgt: { 1: [0, 2], 10: [0, 2], 100: [0, 2], 1000: [1, 1] }, decoys: 2,
    label: L('Первая тонна', 'Die erste Tonne', 'The first tonne') },
  { ...thou, waves: 2, dirs: 'plus', tgt: { 1: [0, 3], 10: [0, 3], 100: [1, 3], 1000: [1, 2] }, dif: { 1: [0, 3], 10: [0, 2], 100: [1, 2], 1000: [0, 1] }, decoys: 3,
    label: L('Четыре контейнера', 'Vier Container', 'Four containers') },
  { ...thou, waves: 2, dirs: 'mixed', tgt: { 1: [0, 3], 10: [0, 3], 100: [1, 3], 1000: [1, 2] }, dif: { 1: [0, 2], 10: [0, 2], 100: [0, 2], 1000: [1, 1] }, decoys: 3,
    label: L('Снимай тонны', 'Tonnen abladen', 'Unload the tonnes') },
  { ...thou, waves: 2, dirs: 'mixed', pairs: 0.5, tgt: { 1: [1, 4], 10: [1, 3], 100: [1, 3], 1000: [1, 2] }, dif: { 1: [1, 2], 10: [0, 2], 100: [0, 2], 1000: [0, 1] }, decoys: 3,
    label: L('Разрядные цели', 'Stellenwert-Ziele', 'Place-value targets') },
  { ...thou, waves: 2, dirs: 'mixed', transfer: true, pairs: 0.5, tgt: { 1: [1, 4], 10: [1, 4], 100: [1, 3], 1000: [1, 2] }, dif: { 1: [1, 2], 10: [1, 2], 100: [0, 2], 1000: [0, 1] }, decoys: 3,
    label: L('Обмен тоннами', 'Tonnen tauschen', 'Swapping tonnes') },
  { ...thou, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.5, tgt: { 1: [1, 4], 10: [1, 4], 100: [1, 4], 1000: [1, 2] }, dif: { 1: [1, 3], 10: [1, 2], 100: [0, 2], 1000: [0, 1] }, decoys: 3,
    label: L('Три партии по четыре', 'Dreimal vier', 'Three batches of four') },
  { ...thou, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.6, tgt: { 1: [1, 5], 10: [1, 4], 100: [1, 4], 1000: [1, 2] }, dif: { 1: [1, 3], 10: [1, 2], 100: [1, 2], 1000: [0, 1] }, decoys: 4,
    label: L('1 543 кг', '1.543 kg', '1,543 kg') },
  { ...thou, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.6, tgt: { 1: [1, 5], 10: [1, 5], 100: [1, 4], 1000: [1, 3] }, dif: { 1: [1, 3], 10: [1, 3], 100: [1, 2], 1000: [1, 2] }, decoys: 4,
    label: L('Тонны туда-сюда', 'Tonnen hin und her', 'Tonnes back and forth') },
  { ...thou, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.6, tgt: { 1: [2, 5], 10: [1, 5], 100: [2, 4], 1000: [1, 3] }, dif: { 1: [1, 4], 10: [1, 3], 100: [1, 2], 1000: [1, 2] }, decoys: 4,
    label: L('Большой перегруз', 'Große Überladung', 'Big overload') },
  { ...thou, waves: 3, dirs: 'mixed', transfer: true, pairs: 0.7, tgt: { 1: [2, 6], 10: [2, 4], 100: [2, 4], 1000: [1, 3] }, dif: { 1: [1, 3], 10: [1, 3], 100: [1, 2], 1000: [1, 2] }, decoys: 5,
    label: L('Капитанский рейс', 'Kapitänsfahrt', 'Captain’s voyage') },
];
