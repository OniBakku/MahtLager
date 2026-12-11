/* Рабочая форма героя для разных профессий.
   Только данные для отрисовки (assets/drawers/hero.js) — без игровых правил.

   Профессия (запись в js/data/activities_registry.js) задаёт поле `outfit`:
     outfit: 'warehouse'                        — готовый комплект отсюда
     outfit: { helmet, suit, palette }          — свой комплект (недостающее берётся из 'default')
     outfit: null / 'hidden'                    — героя нет на экране (работа за компьютером,
                                                  чертёжной доской, пультом и т.п.)

   Чтобы добавить профессию: допишите комплект в OUTFITS; новый головной убор / костюм —
   вариант в drawHelmet / drawSuit в hero.js; новую расцветку — в PALETTES. */

/* main — основной цвет одежды, dark — тени/детали, accent — отделка, pants — брюки */
export const PALETTES = {
  orange: { main: '#ff7a00', dark: '#c25e00', accent: '#ffd740', pants: '#37474f' },
  blue:   { main: '#42a5f5', dark: '#1565c0', accent: '#ffffff', pants: '#1e3a5f' },
  green:  { main: '#43a047', dark: '#1b5e20', accent: '#ffeb3b', pants: '#3e4a2f' },
  red:    { main: '#e53935', dark: '#a31f1c', accent: '#ffffff', pants: '#263238' },
  purple: { main: '#8e24aa', dark: '#4a148c', accent: '#f8bbd0', pants: '#311b3f' },
  teal:   { main: '#00acc1', dark: '#006064', accent: '#ffcc80', pants: '#263238' },
  navy:   { main: '#3f51b5', dark: '#1a237e', accent: '#ffca28', pants: '#263238' },
  khaki:  { main: '#8d9a5b', dark: '#556b2f', accent: '#fdd835', pants: '#4e4a3a' },
  gray:   { main: '#78909c', dark: '#455a64', accent: '#ffffff', pants: '#37474f' },
  farm:   { main: '#ffc93c', dark: '#c99400', accent: '#ffffff', pants: '#2e8b3e' },   // жёлтая рубашка + зелёный комбинезон
};

/* helmet: 'none' | 'hard_hat' | 'hard_hat_white' | 'cap' | 'beanie' | 'scout_hat' | 'space_helmet'
   suit:   'shirt' | 'vest' | 'overalls' | 'scout' | 'lab_coat' | 'space_suit' | 'office' */
export const OUTFITS = {
  default:     { helmet: 'none',           suit: 'shirt',      palette: 'blue' },     // выпускник
  warehouse:   { helmet: 'hard_hat',       suit: 'vest',       palette: 'orange' },   // кладовщик
  driver:      { helmet: 'cap',            suit: 'overalls',   palette: 'blue' },     // водитель грузовика
  crane:       { helmet: 'hard_hat',       suit: 'overalls',   palette: 'navy' },     // крановщик в порту
  electrician: { helmet: 'hard_hat_white', suit: 'overalls',   palette: 'red' },      // электрик
  machinist:   { helmet: 'cap',            suit: 'overalls',   palette: 'gray' },     // наладчик станков
  rescuer:     { helmet: 'scout_hat',      suit: 'scout',      palette: 'khaki' },    // спасатель животных
  scientist:   { helmet: 'none',           suit: 'lab_coat',   palette: 'teal' },     // учёный / биолог
  architect:   { helmet: 'hard_hat_white', suit: 'office',     palette: 'navy' },     // архитектор на объекте
  office:      { helmet: 'none',           suit: 'office',     palette: 'gray' },     // бухгалтер / программист / учитель
  astronaut:   { helmet: 'space_helmet',   suit: 'space_suit', palette: 'navy' },     // запуск ракет
  farmer:      { helmet: 'straw_hat',      suit: 'overalls',   palette: 'farm' },    // фермер во фруктовом саду
};

export const DEFAULT_OUTFIT = 'default';

/** true — героя на экране профессии нет. */
export const isHiddenOutfit = o => o === null || o === false || o === 'hidden';

/** Комплект → { helmet, suit, palette } c заполненными пропусками (или null, если герой скрыт). */
export function resolveOutfit(o) {
  if (isHiddenOutfit(o)) return null;
  const base = OUTFITS[DEFAULT_OUTFIT];
  if (typeof o === 'string') return { ...base, ...(OUTFITS[o] || {}) };
  if (o && typeof o === 'object') return { ...base, ...o };
  return { ...base };
}

export function getPalette(id) {
  return PALETTES[id] || PALETTES.blue;
}
