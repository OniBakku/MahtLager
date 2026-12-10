/* Справочник предметов.
   Каждый предмет:
     id, icon (ключ отрисовщика в assets/drawers/*), color,
     names — название во мн. числе (ru — в винительном падеже: «Отнеси {item}»),
     size  — { w, h } в клетках (для упаковки в сетку: 1x1, 2x1, 3x1 …),
     place — разряд: 'ones' | 'tens' | 'hundreds', value — сколько единиц он «стоит».
   Цвета ящика (crate / crateDark) вычисляются автоматически. */

import { shade } from '../core/utils.js';

export const PLACE = Object.freeze({ ONES: 'ones', TENS: 'tens', HUNDREDS: 'hundreds' });
export const PLACE_VALUE = Object.freeze({ ones: 1, tens: 10, hundreds: 100 });

function item(id, color, names, extra) {
  const it = Object.assign({ id, icon: id, color, names, size: { w: 1, h: 1 }, place: PLACE.ONES, value: 1 }, extra || {});
  it.crate = it.crate || shade(it.color, 0.42);
  it.crateDark = it.crateDark || shade(it.color, -0.28);
  return it;
}

export const THEMES = {
  shapes: {
    title: { ru: 'Геометрические фигуры', de: 'Geometrische Formen', en: 'Geometric shapes' },
    items: [
      item('circle', '#1e88e5', { ru: 'круги', de: 'Kreise', en: 'circles' }),
      item('square', '#e53935', { ru: 'квадраты', de: 'Quadrate', en: 'squares' }),
      item('rectangle', '#fb8c00', { ru: 'прямоугольники', de: 'Rechtecke', en: 'rectangles' }),
      item('triangle', '#43a047', { ru: 'треугольники', de: 'Dreiecke', en: 'triangles' }),
      item('rhombus', '#8e24aa', { ru: 'ромбы', de: 'Rauten', en: 'rhombuses' }),
      item('oval', '#00acc1', { ru: 'овалы', de: 'Ovale', en: 'ovals' }),
      item('pentagon', '#fdd835', { ru: 'пятиугольники', de: 'Fünfecke', en: 'pentagons' }),
      item('hexagon', '#ec407a', { ru: 'шестиугольники', de: 'Sechsecke', en: 'hexagons' }),
    ],
  },
  fruits: {
    title: { ru: 'Фрукты', de: 'Obst', en: 'Fruit' },
    items: [
      item('apple', '#e53935', { ru: 'яблоки', de: 'Äpfel', en: 'apples' }),
      item('banana', '#fdd835', { ru: 'бананы', de: 'Bananen', en: 'bananas' }),
      item('pear', '#9ccc65', { ru: 'груши', de: 'Birnen', en: 'pears' }),
      item('orange', '#fb8c00', { ru: 'апельсины', de: 'Orangen', en: 'oranges' }),
      item('strawberry', '#f06292', { ru: 'клубнику', de: 'Erdbeeren', en: 'strawberries' }),
      item('cherry', '#ad1457', { ru: 'вишню', de: 'Kirschen', en: 'cherries' }),
      item('watermelon', '#43a047', { ru: 'арбузы', de: 'Wassermelonen', en: 'watermelons' }),
      item('grapes', '#8e24aa', { ru: 'виноград', de: 'Trauben', en: 'grapes' }),
    ],
  },
  animals: {
    title: { ru: 'Животные', de: 'Tiere', en: 'Animals' },
    items: [
      item('cat', '#ffb300', { ru: 'котов', de: 'Katzen', en: 'cats' }),
      item('dog', '#a1887f', { ru: 'собак', de: 'Hunde', en: 'dogs' }),
      item('rabbit', '#f48fb1', { ru: 'зайцев', de: 'Hasen', en: 'rabbits' }),
      item('bear', '#795548', { ru: 'медведей', de: 'Bären', en: 'bears' }),
      item('fox', '#ff7043', { ru: 'лис', de: 'Füchse', en: 'foxes' }),
      item('owl', '#7e57c2', { ru: 'сов', de: 'Eulen', en: 'owls' }),
      item('frog', '#66bb6a', { ru: 'лягушек', de: 'Frösche', en: 'frogs' }),
      item('fish', '#29b6f6', { ru: 'рыбок', de: 'Fische', en: 'fish' }),
    ],
  },
  transport: {
    title: { ru: 'Транспорт', de: 'Fahrzeuge', en: 'Transport' },
    items: [
      item('car', '#e53935', { ru: 'машинки', de: 'Autos', en: 'cars' }),
      item('bus', '#fdd835', { ru: 'автобусы', de: 'Busse', en: 'buses' }),
      item('plane', '#42a5f5', { ru: 'самолёты', de: 'Flugzeuge', en: 'planes' }),
      item('ship', '#26c6da', { ru: 'кораблики', de: 'Schiffe', en: 'boats' }),
      item('train', '#43a047', { ru: 'поезда', de: 'Züge', en: 'trains' }),
      item('bicycle', '#ff7043', { ru: 'велосипеды', de: 'Fahrräder', en: 'bicycles' }),
      item('rocket', '#9575cd', { ru: 'ракеты', de: 'Raketen', en: 'rockets' }),
      item('helicopter', '#ec407a', { ru: 'вертолёты', de: 'Hubschrauber', en: 'helicopters' }),
    ],
  },
  nature: {
    title: { ru: 'Природа и космос', de: 'Natur und Weltall', en: 'Nature and space' },
    items: [
      item('star', '#fdd835', { ru: 'звёзды', de: 'Sterne', en: 'stars' }),
      item('sun', '#ffa000', { ru: 'солнышки', de: 'Sonnen', en: 'suns' }),
      item('moon', '#5c6bc0', { ru: 'луны', de: 'Monde', en: 'moons' }),
      item('cloud', '#64b5f6', { ru: 'облака', de: 'Wolken', en: 'clouds' }),
      item('flower', '#f06292', { ru: 'цветы', de: 'Blumen', en: 'flowers' }),
      item('tree', '#43a047', { ru: 'деревья', de: 'Bäume', en: 'trees' }),
      item('mushroom', '#e53935', { ru: 'грибы', de: 'Pilze', en: 'mushrooms' }),
      item('crystal', '#26c6da', { ru: 'кристаллы', de: 'Kristalle', en: 'crystals' }),
    ],
  },
  lab: {
    title: { ru: 'Лаборатория', de: 'Labor', en: 'Laboratory' },
    items: [
      item('flask', '#7e57c2', { ru: 'колбы', de: 'Kolben', en: 'flasks' }),
      item('test_tube', '#26a69a', { ru: 'пробирки', de: 'Reagenzgläser', en: 'test tubes' }),
      item('beaker', '#29b6f6', { ru: 'мензурки', de: 'Bechergläser', en: 'beakers' }),
      item('magnet', '#e53935', { ru: 'магниты', de: 'Magnete', en: 'magnets' }),
      item('gear', '#78909c', { ru: 'шестерёнки', de: 'Zahnräder', en: 'gears' }),
      item('battery', '#66bb6a', { ru: 'батарейки', de: 'Batterien', en: 'batteries' }),
      item('bulb', '#fdd835', { ru: 'лампочки', de: 'Glühbirnen', en: 'light bulbs' }),
      item('atom', '#ec407a', { ru: 'атомы', de: 'Atome', en: 'atoms' }),
    ],
  },
};

export const DEFAULT_THEME = 'fruits';
export const themeKeys = () => Object.keys(THEMES);
export const getTheme = key => THEMES[key] || THEMES[DEFAULT_THEME];

/* Разрядные блоки для будущих локаций «десятки до 100» и «сотни до 1000».
   Размеры совпадают с фигурами упаковщика: 1x1, 2x1, 3x1. */
export const PLACE_VALUE_ITEMS = [
  item('unit_cube', '#43a047', { ru: 'единицы', de: 'Einer', en: 'ones' }, { place: PLACE.ONES, value: 1, size: { w: 1, h: 1 } }),
  item('ten_rod', '#1e88e5', { ru: 'десятки', de: 'Zehner', en: 'tens' }, { place: PLACE.TENS, value: 10, size: { w: 2, h: 1 } }),
  item('hundred_plate', '#e53935', { ru: 'сотни', de: 'Hunderter', en: 'hundreds' }, { place: PLACE.HUNDREDS, value: 100, size: { w: 3, h: 1 } }),
];

export function findItem(id) {
  for (const th of Object.values(THEMES)) {
    const it = th.items.find(i => i.id === id);
    if (it) return it;
  }
  return PLACE_VALUE_ITEMS.find(i => i.id === id) || null;
}

/** Нейтральный «предмет» для декоративных ящиков (меню, значки). */
export const PLAIN_CRATE = item('plain', '#c8a165', { ru: 'ящики', de: 'Kisten', en: 'crates' }, { icon: 'none' });
