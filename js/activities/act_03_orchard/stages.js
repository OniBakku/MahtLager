/* Этапы профессии «Фруктовый сад» — десятки и единицы до 100.

   К погрузочной площадке подъезжает трактор с прицепом из 3 отделов. Над каждым отделом —
   табличка-заказ «Сейчас: X | Цель: Y» (десятки синие, единицы оранжевые). Ящик = 10 плодов
   (уложены 2×5), корзинка отдела = поштучные плоды с меловой цифрой. В корзине амбара —
   не больше 9 поштучных плодов, поэтому десятки собираются только ящиками.

   Методика: сначала десятки как целые неделимые объекты, затем единицы, вычитание,
   двусторонние заказы и, наконец, переход через десяток с распаковкой/упаковкой ящика.

   Поля этапа:
     crop      — урожай ('apple' | 'orange' | 'pear' | 'banana' | 'tomato' | 'vineyard');
                 у 'vineyard' урожай чередуется по тракторам: виноград / персики
     kind      — 'tens'  только целые ящики (корзина единиц пуста)
                 'ones'  десятки и единицы без перехода через десяток
                 'cross' переход через десяток (есть «РАСПАКОВАТЬ» и «УПАКОВАТЬ»)
     dirs      — 'plus' | 'minus' | 'mixed' (в одном тракторе и догрузка, и разгрузка);
                 pattern — фиксированный порядок знаков по отделам, например ['+', '−', '+']
     tens      — диапазон цифры десятков цели [min, max]
     ones      — диапазон цифры единиц цели [min, max] (для 'tens' не используется)
     add       — '+': сколько десятков (и единиц) не хватает: { tens: [a, b], ones: [a, b] }
     over      — '−': размер перегруза: { tens: [a, b], ones: [a, b] }
     startLoose— false: на '+' в корзинке отдела сначала пусто (только ящики)
     crossShare— доля отделов с переходом через десяток (kind 'cross')
     waves     — сколько тракторов за этап (минимум 2)
     reward    — баллы за отдел, собранный без ошибки; passRatio — как у других профессий
     label     — короткое описание для экрана этапов */

const L = (ru, de, en) => ({ ru, de, en });

const base = { passRatio: 0.6, waves: 2 };
const tensB = { ...base, kind: 'tens', reward: 5 };
const onesB = { ...base, kind: 'ones', reward: 6 };
const crossB = { ...base, kind: 'cross', reward: 8 };

export const ORCHARD_STAGES = [
  /* ---------- 1–5: яблоневый сад — СТРОГО чистые десятки ---------- */
  { ...tensB, crop: 'apple', dirs: 'plus', tens: [3, 5], add: { tens: [3, 5] }, emptyStart: true,
    label: L('Целые ящики', 'Ganze Kisten', 'Whole crates') },
  { ...tensB, crop: 'apple', dirs: 'plus', tens: [2, 6], add: { tens: [1, 4] },
    label: L('Догрузи десятками', 'Mit Zehnern auffüllen', 'Top up with tens') },
  { ...tensB, crop: 'apple', dirs: 'minus', tens: [2, 4], over: { tens: [1, 2] },
    label: L('Лишние ящики', 'Kisten zu viel', 'Too many crates') },
  { ...tensB, crop: 'apple', dirs: 'minus', tens: [2, 6], over: { tens: [1, 3] },
    label: L('Убери десятки', 'Zehner abladen', 'Take tens away') },
  { ...tensB, crop: 'apple', dirs: 'minus', tens: [2, 6], over: { tens: [2, 4] }, waves: 3,
    label: L('Большая разгрузка', 'Große Entladung', 'Big unload') },

  /* ---------- 6–10: апельсиновая роща — единицы, сложение ---------- */
  { ...onesB, crop: 'orange', dirs: 'plus', tens: [1, 4], ones: [1, 9], add: { tens: [1, 3], ones: [1, 9] }, startLoose: false,
    label: L('Ящики и штучки', 'Kisten und Einzelne', 'Crates and singles') },
  { ...onesB, crop: 'orange', dirs: 'plus', tens: [1, 5], ones: [2, 9], add: { tens: [0, 2], ones: [1, 6] },
    label: L('Доложи единицы', 'Einer dazulegen', 'Add the ones') },
  { ...onesB, crop: 'orange', dirs: 'plus', tens: [2, 7], ones: [1, 9], add: { tens: [1, 3], ones: [1, 7] },
    label: L('Десятки и единицы', 'Zehner und Einer', 'Tens and ones') },
  { ...onesB, crop: 'orange', dirs: 'plus', tens: [3, 8], ones: [1, 9], add: { tens: [1, 4], ones: [1, 8] },
    label: L('Большие заказы', 'Große Bestellungen', 'Big orders') },
  { ...onesB, crop: 'orange', dirs: 'plus', tens: [2, 9], ones: [1, 9], add: { tens: [1, 5], ones: [1, 9] }, waves: 3,
    label: L('Апельсиновый рекорд', 'Orangen-Rekord', 'Orange record') },

  /* ---------- 11–15: грушевый сад — вычитание с единицами ---------- */
  { ...onesB, crop: 'pear', dirs: 'minus', tens: [1, 5], ones: [1, 8], over: { tens: [0, 1], ones: [1, 4] },
    label: L('Сними лишнее', 'Überzähliges abladen', 'Remove the extra') },
  { ...onesB, crop: 'pear', dirs: 'minus', tens: [2, 6], ones: [0, 7], over: { tens: [1, 2], ones: [1, 5] },
    label: L('Перегруз', 'Überladung', 'Overload') },
  { ...onesB, crop: 'pear', dirs: 'minus', tens: [2, 7], ones: [1, 6], over: { tens: [1, 3], ones: [1, 6] },
    label: L('Ящики и груши', 'Kisten und Birnen', 'Crates and pears') },
  { ...onesB, crop: 'pear', dirs: 'minus', tens: [1, 6], ones: [0, 5], over: { tens: [1, 3], ones: [2, 8] },
    label: L('Точная разгрузка', 'Genau abladen', 'Exact unloading') },
  { ...onesB, crop: 'pear', dirs: 'minus', tens: [1, 7], ones: [0, 6], over: { tens: [1, 4], ones: [1, 8] }, waves: 3,
    label: L('Грушевый склад', 'Birnenlager', 'Pear store') },

  /* ---------- 16–20: банановая плантация — «+» и «−» в одном тракторе ---------- */
  { ...onesB, crop: 'banana', dirs: 'mixed', pattern: ['+', '−', '+'], tens: [2, 6], ones: [1, 7], add: { tens: [0, 2], ones: [1, 4] }, over: { tens: [0, 2], ones: [1, 4] }, reward: 7,
    label: L('Плюс и минус', 'Plus und Minus', 'Plus and minus') },
  { ...onesB, crop: 'banana', dirs: 'mixed', pattern: ['+', '−', '+'], tens: [2, 7], ones: [1, 8], add: { tens: [1, 2], ones: [1, 4] }, over: { tens: [1, 2], ones: [1, 5] }, reward: 7,
    label: L('Переложи соседу', 'Zum Nachbarn legen', 'Pass it next door') },
  { ...onesB, crop: 'banana', dirs: 'mixed', tens: [1, 7], ones: [1, 8], add: { tens: [0, 3], ones: [1, 5] }, over: { tens: [0, 3], ones: [1, 5] }, reward: 7,
    label: L('Банановая связка', 'Bananenstaude', 'Banana bunch') },
  { ...onesB, crop: 'banana', dirs: 'mixed', tens: [2, 8], ones: [0, 8], add: { tens: [1, 3], ones: [1, 6] }, over: { tens: [1, 3], ones: [1, 6] }, reward: 7,
    label: L('Туда и обратно', 'Hin und zurück', 'Back and forth') },
  { ...onesB, crop: 'banana', dirs: 'mixed', tens: [1, 8], ones: [0, 9], add: { tens: [1, 4], ones: [1, 6] }, over: { tens: [1, 4], ones: [1, 7] }, reward: 7, waves: 3,
    label: L('Мастер плантации', 'Plantagen-Profi', 'Plantation pro') },

  /* ---------- 21–25: огород — переход через десяток ---------- */
  { ...crossB, crop: 'tomato', dirs: 'minus', tens: [2, 5], ones: [3, 8], over: { tens: [1, 2] }, crossShare: 1,
    label: L('Распакуй ящик', 'Kiste auspacken', 'Unpack a crate') },
  { ...crossB, crop: 'tomato', dirs: 'plus', tens: [2, 6], ones: [1, 5], add: { tens: [1, 2] }, crossShare: 1,
    label: L('Через десяток', 'Über den Zehner', 'Across the ten') },
  { ...crossB, crop: 'tomato', dirs: 'mixed', tens: [2, 7], ones: [1, 8], add: { tens: [1, 2], ones: [1, 5] }, over: { tens: [1, 2], ones: [1, 5] }, crossShare: 0.5,
    label: L('Томатный микс', 'Tomaten-Mix', 'Tomato mix') },
  { ...crossB, crop: 'tomato', dirs: 'mixed', tens: [2, 8], ones: [1, 8], add: { tens: [1, 3], ones: [1, 6] }, over: { tens: [1, 3], ones: [1, 6] }, crossShare: 0.7,
    label: L('Упакуй десяток', 'Zehner einpacken', 'Pack a ten') },
  { ...crossB, crop: 'tomato', dirs: 'mixed', tens: [1, 8], ones: [1, 8], add: { tens: [1, 3], ones: [1, 7] }, over: { tens: [1, 3], ones: [1, 7] }, crossShare: 0.8, waves: 3,
    label: L('Урожай огорода', 'Gemüseernte', 'Vegetable harvest') },

  /* ---------- 26–30: виноградник и персиковый сад — всё вместе ---------- */
  { ...crossB, crop: 'vineyard', dirs: 'mixed', tens: [2, 8], ones: [1, 8], add: { tens: [1, 3], ones: [1, 6] }, over: { tens: [1, 3], ones: [1, 6] }, crossShare: 0.7, reward: 9,
    label: L('Виноград и персики', 'Trauben und Pfirsiche', 'Grapes and peaches') },
  { ...crossB, crop: 'vineyard', dirs: 'mixed', tens: [2, 8], ones: [1, 8], add: { tens: [1, 4], ones: [1, 7] }, over: { tens: [1, 4], ones: [1, 7] }, crossShare: 0.8, reward: 9,
    label: L('Сбор винограда', 'Weinlese', 'Grape harvest') },
  { ...crossB, crop: 'vineyard', dirs: 'mixed', tens: [1, 9], ones: [1, 8], add: { tens: [1, 4], ones: [1, 7] }, over: { tens: [1, 4], ones: [1, 7] }, crossShare: 0.85, reward: 9, waves: 3,
    label: L('Три трактора', 'Drei Traktoren', 'Three tractors') },
  { ...crossB, crop: 'vineyard', dirs: 'mixed', tens: [1, 9], ones: [1, 8], add: { tens: [1, 5], ones: [1, 8] }, over: { tens: [1, 5], ones: [1, 8] }, crossShare: 0.9, reward: 10, waves: 3,
    label: L('Персиковый сезон', 'Pfirsichsaison', 'Peach season') },
  { ...crossB, crop: 'vineyard', dirs: 'mixed', tens: [1, 9], ones: [1, 8], add: { tens: [1, 5], ones: [1, 8] }, over: { tens: [1, 5], ones: [1, 8] }, crossShare: 1, reward: 10, waves: 3,
    label: L('Главный садовод', 'Obermeister des Gartens', 'Head gardener') },
];
