/* Реестр профессий (активностей). Профессия может быть любой: прикладной (склад, кран,
   электрик), офисной/экранной (бухгалтер, программист), научной, творческой, чертёжной,
   в будущем — 3D. Ядро не знает о её механике: только загружает модуль по load().
   Категории — гибкие группы на экране выбора. Категория secret_lab —
   «Секретная лаборатория / Тайные заказы» для экспериментальных механик.

   Поля локации:
     id         — совпадает с папкой js/activities/<id>/
     category   — id категории
     title, description — переводы
     badgeId    — наградная нашивка за полное прохождение (js/data/badges.js)
     status     — 'ready' | 'soon'
     load       — () => import(...) модуля, чей default export наследует BaseActivity
     stages     — массив этапов (конфиг лежит в папке локации)
     extra      — необязательный бонусный раздел экстра-этапов: { unlockAfter, title, subtitle,
                  lockText, branches: [{ id, icon, color, color2, title, subtitle, stages }] }.
                  Открывается после прохождения первых unlockAfter основных этапов; на нашивку
                  профессии не влияет. Номера экстра-этапов идут сразу после основных
                  (stages.length + k) — см. getStage() / extraStageList().
     options    — доп. настройки перед стартом, например { themes: true } — выбор темы предметов
     icon       — эмблема карточки (рисуется assets/drawers/badges_art.js → drawEmblem)
     color      — цвет карточки
     outfit     — рабочая форма героя: id из assets/drawers/outfits.js ('warehouse', 'architect',
                  'scientist', …) или { helmet, suit, palette }; null — героя на экране нет
                  (компьютер, чертёжная доска, пульт). Этап может переопределить: stage.outfit */

import { WAREHOUSE_STAGES } from '../activities/act_01_warehouse/stages.js';
import { PORT_STAGES } from '../activities/act_02_port/stages.js';
import { PORT_EXTRA } from '../activities/act_02_port/extra_stages.js';
import { ORCHARD_STAGES } from '../activities/act_03_orchard/stages.js';

export const CATEGORIES = [
  {
    id: 'counting',
    title: { ru: 'Счёт до 20', de: 'Zählen bis 20', en: 'Counting to 20' },
    color: '#2e9d48',
  },
  {
    id: 'area_mass',
    title: { ru: 'Площадь и масса', de: 'Fläche und Masse', en: 'Area and mass' },
    color: '#0277bd',
  },
  {
    id: 'place_value',
    title: { ru: 'Разряды: десятки и сотни', de: 'Stellenwerte: Zehner und Hunderter', en: 'Place value: tens and hundreds' },
    color: '#1e88e5',
  },
  {
    id: 'secret_lab',
    title: { ru: 'Секретная лаборатория / Тайные заказы', de: 'Geheimlabor / Geheimaufträge', en: 'Secret lab / Secret orders' },
    color: '#6a1b9a',
    secret: true,
  },
];

/** Заготовка этапов для локаций «скоро» — чтобы экран мог показать их количество. */
const plannedStages = n => Array.from({ length: n }, () => ({ planned: true }));

export const ACTIVITIES = [
  {
    id: 'act_01_warehouse',
    category: 'counting',
    status: 'ready',
    title: { ru: 'Склад', de: 'Lager', en: 'Warehouse' },
    description: {
      ru: 'Собирай заказы для грузовиков: сложение и вычитание до 20',
      de: 'Stelle Bestellungen für Lastwagen zusammen: Plus und Minus bis 20',
      en: 'Pack orders for trucks: adding and subtracting up to 20',
    },
    badgeId: 'warehouse_master',
    icon: 'crate',
    color: '#fb8c00',
    outfit: { helmet: 'cap', suit: 'vest', palette: 'orange' },   // кладовщик: оранжевая кепка и сигнальный жилет
    options: { themes: true },
    stages: WAREHOUSE_STAGES,
    load: () => import('../activities/act_01_warehouse/warehouse_activity.js'),
  },
  {
    id: 'act_02_port',
    category: 'area_mass',
    status: 'ready',
    title: { ru: 'Портовый оператор', de: 'Hafenkranführer', en: 'Port crane operator' },
    description: {
      ru: 'Выведи вес каждого контейнера на зелёную отметку: догружай и снимай перегруз — 1, 10, 100 и 1 000 кг',
      de: 'Bring jeden Container genau auf die grüne Marke: beladen und Überladung abladen — 1, 10, 100 und 1.000 kg',
      en: 'Bring every container to the green mark: load up and unload the overload — 1, 10, 100 and 1,000 kg',
    },
    badgeId: 'port_captain',
    icon: 'crane',
    color: '#0277bd',
    outfit: null,          // игрок управляет краном напрямую — героя на экране нет
    stages: PORT_STAGES,
    extra: PORT_EXTRA,     // бонусный раздел «Спецрейсы» (15 экстра-этапов)
    load: () => import('../activities/act_02_port/port_activity.js'),
  },
  {
    id: 'act_03_orchard',
    category: 'place_value',
    status: 'ready',
    title: { ru: 'Фруктовый сад', de: 'Obstgarten', en: 'Fruit orchard' },
    description: {
      ru: 'Грузи трактор ящиками-десятками и плодами-единицами: сложение и вычитание до 100',
      de: 'Belade den Traktor mit Zehnerkisten und einzelnen Früchten: Plus und Minus bis 100',
      en: 'Load the tractor with crates of ten and single fruits: adding and subtracting up to 100',
    },
    badgeId: 'orchard_master',
    icon: 'tractor',     // анимированная эмблема: трактор с ящиками
    color: '#43a047',
    outfit: 'farmer',    // фермер в соломенной шляпе стоит у сада и радуется точным отделам
    stages: ORCHARD_STAGES,
    load: () => import('../activities/act_03_orchard/orchard_activity.js'),
  },
  {
    id: 'act_03_hundreds',
    category: 'place_value',
    status: 'soon',
    title: { ru: 'Сотни до 1000', de: 'Hunderter bis 1000', en: 'Hundreds up to 1000' },
    description: {
      ru: 'Большие заказы: сотни, десятки и единицы',
      de: 'Große Bestellungen: Hunderter, Zehner und Einer',
      en: 'Big orders: hundreds, tens and ones',
    },
    badgeId: 'hundreds_master',
    icon: 'hundreds',
    outfit: 'warehouse',
    color: '#5e35b1',
    stages: plannedStages(20),
  },
  {
    id: 'act_04_conveyor',
    category: 'secret_lab',
    status: 'soon',
    title: { ru: 'Конвейер', de: 'Fließband', en: 'Conveyor' },
    description: {
      ru: 'Тайный заказ: лови нужные детали на ленте',
      de: 'Geheimauftrag: fange die richtigen Teile vom Band',
      en: 'Secret order: catch the right parts on the belt',
    },
    badgeId: 'conveyor_master',
    icon: 'gear',
    outfit: 'machinist',
    color: '#00897b',
    stages: plannedStages(12),
  },
  {
    id: 'act_05_packer',
    category: 'secret_lab',
    status: 'soon',
    title: { ru: 'Упаковка в сетку', de: 'Packen im Raster', en: 'Grid packing' },
    description: {
      ru: 'Эксперимент: уложи блоки 1×1, 2×1 и 3×1 без пустот',
      de: 'Experiment: lege Blöcke 1×1, 2×1 und 3×1 lückenlos',
      en: 'Experiment: fit 1×1, 2×1 and 3×1 blocks with no gaps',
    },
    badgeId: 'packer_master',
    icon: 'grid',
    outfit: null,          // игрок работает прямо с сеткой — героя нет
    color: '#ec407a',
    stages: plannedStages(12),
  },
];

export const getActivity = id => ACTIVITIES.find(a => a.id === id) || null;
export const activitiesInCategory = catId => ACTIVITIES.filter(a => a.category === catId);

/* ---------------- экстра-этапы (бонусный раздел) ---------------- */
const extraCache = new WeakMap();

/** Плоский список экстра-этапов: [{ stage, index, branch, branchIndex, pos, num }],
    index — номер этапа в сохранении (stages.length + k), num — «Экстра N» (с 1). */
export function extraStageList(entry) {
  if (!entry?.extra) return [];
  if (extraCache.has(entry)) return extraCache.get(entry);
  const list = [];
  entry.extra.branches.forEach((branch, bi) => branch.stages.forEach((stage, pos) => {
    list.push({ stage, index: entry.stages.length + list.length, branch, branchIndex: bi, pos, num: list.length + 1 });
  }));
  extraCache.set(entry, list);
  return list;
}

/** Описание экстра-этапа по номеру в сохранении (или null, если это основной этап). */
export const getExtraInfo = (entry, idx) => (idx >= entry.stages.length ? extraStageList(entry)[idx - entry.stages.length] || null : null);

/** Конфиг этапа по номеру: основной или экстра. */
export const getStage = (entry, idx) => entry?.stages[idx] || getExtraInfo(entry, idx)?.stage || null;
