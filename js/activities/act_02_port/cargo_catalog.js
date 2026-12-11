/* Каталог грузов порта: тематические категории и предметы четырёх разрядов веса
   (1 кг, 10 кг, 100 кг, 1 000 кг). Только данные — рисунки в assets/drawers/port_cargo.js
   (по полю art), правила — в weight_task.js / port_activity.js.

   Объём и масса не связаны: лёгкий тюк утеплителя (1 кг) занимает 2×2 клетки, а компактный
   стальной рулон 2×1 весит 1 000 кг. Поэтому «заткнуть» тонну единицами нельзя: и места,
   и единичных грузов на площадке ровно столько, сколько нужно по разрядам.

   Предмет (kind): { id, cat, unit, w, h, name }
     w×h — размер в клетках в каноническом положении (w >= h); фигуру можно вращать клавишей R.
   Категория: { id, color, name } — цвет и значок (drawCategoryIcon) на табло контейнера. */

const L = (ru, de, en) => ({ ru, de, en });

/** Разряды веса и их цветовой код (поддон под грузом и гиря-метка с точками-разрядами). */
export const UNITS = [1, 10, 100, 1000];
export const UNIT_COLORS = { 1: '#4CAF50', 10: '#2F7DD1', 100: '#E0533F', 1000: '#8E4FC0' };

export const CATEGORIES = {
  build:   { id: 'build',   color: '#D9822B', name: L('Стройматериалы', 'Baustoffe', 'Building materials') },
  zoo:     { id: 'zoo',     color: '#3FA34D', name: L('Живой груз', 'Lebende Fracht', 'Live cargo') },
  tech:    { id: 'tech',    color: '#4A6FA5', name: L('Техника и транспорт', 'Technik und Fahrzeuge', 'Machines and vehicles') },
  food:    { id: 'food',    color: '#E0533F', name: L('Продукты', 'Lebensmittel', 'Food') },
  science: { id: 'science', color: '#7B5CC4', name: L('Наука и спецтехника', 'Wissenschaft', 'Science and special kit') },
  music:   { id: 'music',   color: '#C2477E', name: L('Музыка и сцена', 'Musik und Bühne', 'Music and stage') },
  garden:  { id: 'garden',  color: '#6E9B2F', name: L('Сад и цветы', 'Garten und Blumen', 'Garden and flowers') },
};

/** Сочетаемые пары категорий для контейнеров «на две категории» (этапы 11+). */
export const CAT_PAIRS = [
  ['food', 'zoo'], ['build', 'tech'], ['science', 'tech'], ['garden', 'food'],
  ['music', 'science'], ['garden', 'zoo'], ['build', 'garden'], ['music', 'tech'],
];

const K = (id, cat, unit, w, h, name) => ({ id, cat, unit, w, h, name });

export const KINDS = [
  /* ---------- стройматериалы ---------- */
  K('nails',     'build', 1,    1, 1, L('Коробка гвоздей', 'Nagelschachtel', 'Box of nails')),
  K('film',      'build', 1,    2, 1, L('Рулон плёнки', 'Folienrolle', 'Roll of film')),
  K('insul',     'build', 1,    2, 2, L('Тюк утеплителя', 'Dämmstoffballen', 'Insulation bale')),
  K('toolbox',   'build', 10,   1, 1, L('Ящик с инструментом', 'Werkzeugkiste', 'Toolbox')),
  K('paint',     'build', 10,   2, 1, L('Вёдра с краской', 'Farbeimer', 'Paint buckets')),
  K('planks',    'build', 10,   3, 1, L('Связка досок', 'Bretterbündel', 'Bundle of planks')),
  K('cement',    'build', 100,  1, 1, L('Поддон цемента', 'Zementpalette', 'Pallet of cement')),
  K('slab',      'build', 100,  2, 2, L('Бетонная плита', 'Betonplatte', 'Concrete slab')),
  K('pipes',     'build', 100,  3, 1, L('Бетонные трубы', 'Betonrohre', 'Concrete pipes')),
  K('coil',      'build', 1000, 2, 1, L('Стальной рулон', 'Stahlcoil', 'Steel coil')),
  K('beams',     'build', 1000, 3, 1, L('Связка балок', 'Trägerbündel', 'Bundle of beams')),

  /* ---------- живой груз (зоопарк) ---------- */
  K('kitten',    'zoo', 1,    1, 1, L('Переноска с котёнком', 'Box mit Kätzchen', 'Kitten carrier')),
  K('chicks',    'zoo', 1,    2, 2, L('Корзина с цыплятами', 'Korb mit Küken', 'Basket of chicks')),
  K('parrot',    'zoo', 10,   1, 1, L('Клетка с попугаем', 'Papageienkäfig', 'Parrot cage')),
  K('rabbits',   'zoo', 10,   3, 1, L('Клетка с кроликами', 'Hasenstall', 'Rabbit hutch')),
  K('penguins',  'zoo', 100,  2, 1, L('Ящик с пингвинами', 'Pinguinkiste', 'Penguin crate')),
  K('elephant',  'zoo', 100,  2, 2, L('Вольер со слонёнком', 'Elefantenbaby-Box', 'Baby elephant crate')),
  K('giraffe',   'zoo', 100,  3, 2, L('Вольер с жирафом', 'Giraffenbox', 'Giraffe crate')),
  K('walrus',    'zoo', 1000, 2, 1, L('Морж в ванне', 'Walross in der Wanne', 'Walrus in a tub')),
  K('aquarium',  'zoo', 1000, 3, 2, L('Аквариум с акулой', 'Aquarium mit Hai', 'Shark aquarium')),

  /* ---------- техника и транспорт ---------- */
  K('microwave', 'tech', 1,    1, 1, L('Коробка с микроволновкой', 'Mikrowellenkarton', 'Microwave box')),
  K('tvbox',     'tech', 1,    2, 1, L('Коробка с телевизором', 'Fernseherkarton', 'TV box')),
  K('foam',      'tech', 1,    2, 2, L('Упаковочный пенопласт', 'Verpackungsschaum', 'Packing foam')),
  K('pump',      'tech', 10,   1, 1, L('Водяной насос', 'Wasserpumpe', 'Water pump')),
  K('generator', 'tech', 10,   2, 1, L('Генератор', 'Generator', 'Generator')),
  K('tyres',     'tech', 10,   2, 2, L('Стопки шин', 'Reifenstapel', 'Stacks of tyres')),
  K('fridge',    'tech', 100,  1, 1, L('Большой холодильник', 'Großer Kühlschrank', 'Big fridge')),
  K('moto',      'tech', 100,  2, 1, L('Мотоцикл', 'Motorrad', 'Motorbike')),
  K('drill',     'tech', 100,  3, 1, L('Буровая установка', 'Bohranlage', 'Drilling rig')),
  K('tractor',   'tech', 1000, 2, 2, L('Мини-трактор', 'Minitraktor', 'Mini tractor')),
  K('car',       'tech', 1000, 3, 2, L('Легковой автомобиль', 'Auto', 'Car')),

  /* ---------- продукты ---------- */
  K('juice',     'food', 1,    1, 1, L('Упаковка сока', 'Saftpackung', 'Juice carton')),
  K('grain',     'food', 1,    2, 1, L('Пакеты с крупой', 'Getreidetüten', 'Bags of grain')),
  K('popcorn',   'food', 1,    2, 2, L('Коробка попкорна', 'Popcornkarton', 'Box of popcorn')),
  K('apples',    'food', 10,   1, 1, L('Ящик с яблоками', 'Apfelkiste', 'Crate of apples')),
  K('melons',    'food', 10,   2, 2, L('Ящик с арбузами', 'Melonenkiste', 'Crate of watermelons')),
  K('oil',       'food', 100,  1, 1, L('Бочка с маслом', 'Ölfass', 'Barrel of oil')),
  K('honey',     'food', 100,  2, 1, L('Бочки с мёдом', 'Honigfässer', 'Barrels of honey')),
  K('flour',     'food', 100,  3, 1, L('Мешки с мукой', 'Mehlsäcke', 'Sacks of flour')),
  K('cheese',    'food', 1000, 2, 1, L('Поддон сырных голов', 'Käselaib-Palette', 'Pallet of cheese wheels')),
  K('reefer',    'food', 1000, 3, 2, L('Рефрижератор с рыбой', 'Kühlbox mit Fisch', 'Reefer with fish')),

  /* ---------- наука и спецтехника ---------- */
  K('case',      'science', 1,    1, 1, L('Кейс с приборами', 'Gerätekoffer', 'Instrument case')),
  K('balloon',   'science', 1,    2, 2, L('Метеозонд', 'Wetterballon', 'Weather balloon')),
  K('microscope','science', 10,   1, 1, L('Микроскоп', 'Mikroskop', 'Microscope')),
  K('solar',     'science', 10,   3, 1, L('Солнечная панель', 'Solarpaneel', 'Solar panel')),
  K('server',    'science', 100,  1, 1, L('Серверная стойка', 'Serverschrank', 'Server rack')),
  K('robot',     'science', 100,  2, 2, L('Робот-манипулятор', 'Roboterarm', 'Robot arm')),
  K('bathy',     'science', 1000, 2, 1, L('Батискаф', 'Tauchboot', 'Bathyscaphe')),
  K('rocket',    'science', 1000, 3, 1, L('Модуль ракеты', 'Raketenmodul', 'Rocket module')),

  /* ---------- музыка и сцена (новая категория) ---------- */
  K('maracas',   'music', 1,    1, 1, L('Коробка маракасов', 'Maracas-Schachtel', 'Box of maracas')),
  K('violin',    'music', 1,    2, 1, L('Футляр со скрипкой', 'Geigenkoffer', 'Violin case')),
  K('guitar',    'music', 1,    3, 1, L('Чехол с гитарой', 'Gitarrentasche', 'Guitar bag')),
  K('drum',      'music', 10,   1, 1, L('Барабан', 'Trommel', 'Drum')),
  K('synth',     'music', 10,   3, 1, L('Синтезатор', 'Synthesizer', 'Synthesizer')),
  K('piano',     'music', 100,  2, 1, L('Пианино', 'Klavier', 'Upright piano')),
  K('drumkit',   'music', 100,  2, 2, L('Ударная установка', 'Schlagzeug', 'Drum kit')),
  K('bell',      'music', 1000, 1, 1, L('Колокол', 'Glocke', 'Bell')),
  K('organ',     'music', 1000, 3, 2, L('Концертный орган', 'Konzertorgel', 'Concert organ')),

  /* ---------- сад и цветы (новая категория) ---------- */
  K('seeds',     'garden', 1,    1, 1, L('Коробка семян', 'Samenschachtel', 'Box of seeds')),
  K('moss',      'garden', 1,    2, 2, L('Мешок сухого мха', 'Sack Trockenmoos', 'Sack of dry moss')),
  K('pumpkin',   'garden', 10,   1, 1, L('Тыква', 'Kürbis', 'Pumpkin')),
  K('seedlings', 'garden', 10,   3, 1, L('Ящик рассады', 'Setzlingskiste', 'Tray of seedlings')),
  K('mower',     'garden', 100,  2, 1, L('Газонокосилка', 'Rasenmäher', 'Lawn mower')),
  K('palm',      'garden', 100,  2, 2, L('Пальма в кадке', 'Palme im Kübel', 'Palm in a tub')),
  K('boulder',   'garden', 1000, 2, 1, L('Гранитный валун', 'Granitfindling', 'Granite boulder')),
  K('fountain',  'garden', 1000, 2, 2, L('Каменный фонтан', 'Steinbrunnen', 'Stone fountain')),
  K('greenhouse','garden', 1000, 3, 2, L('Теплица', 'Gewächshaus', 'Greenhouse')),
];

export const KIND_BY_ID = Object.fromEntries(KINDS.map(k => [k.id, k]));
export const CAT_IDS = Object.keys(CATEGORIES);

/** Предметы категории cat разряда unit, которые влезают в контейнер cols×rows (с поворотом). */
export function kindsFor(cat, unit, cols = 99, rows = 99) {
  return KINDS.filter(k => k.cat === cat && k.unit === unit &&
    ((k.w <= cols && k.h <= rows) || (k.h <= cols && k.w <= rows)));
}

/** Разложение числа по разрядам: 1543 → { 1000: 1, 100: 5, 10: 4, 1: 3 }. */
export function digitsOf(n) {
  return { 1000: Math.floor(n / 1000), 100: Math.floor(n / 100) % 10, 10: Math.floor(n / 10) % 10, 1: n % 10 };
}
