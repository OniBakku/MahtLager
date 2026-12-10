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
     options    — доп. настройки перед стартом, например { themes: true } — выбор темы предметов
     icon       — эмблема карточки (рисуется assets/drawers/badges_art.js → drawEmblem)
     color      — цвет карточки
     outfit     — рабочая форма героя: id из assets/drawers/outfits.js ('warehouse', 'architect',
                  'scientist', …) или { helmet, suit, palette }; null — героя на экране нет
                  (компьютер, чертёжная доска, пульт). Этап может переопределить: stage.outfit */

import { WAREHOUSE_STAGES } from '../activities/act_01_warehouse/stages.js';
import { PORT_STAGES } from '../activities/act_02_port/stages.js';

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
      ru: 'Укладывай блоки краном-магнитом в контейнеры: 1 клетка = 1 тонна',
      de: 'Belade Container mit dem Magnetkran: 1 Feld = 1 Tonne',
      en: 'Pack containers with a magnet crane: 1 cell = 1 tonne',
    },
    badgeId: 'port_captain',
    icon: 'crane',
    color: '#0277bd',
    outfit: null,          // игрок управляет краном напрямую — героя на экране нет
    stages: PORT_STAGES,
    load: () => import('../activities/act_02_port/port_activity.js'),
  },
  {
    id: 'act_02_tens',
    category: 'place_value',
    status: 'soon',
    title: { ru: 'Десятки до 100', de: 'Zehner bis 100', en: 'Tens up to 100' },
    description: {
      ru: 'Грузи палочки-десятки и кубики-единицы',
      de: 'Lade Zehnerstangen und Einerwürfel',
      en: 'Load ten-rods and unit cubes',
    },
    badgeId: 'tens_master',
    icon: 'tens',
    outfit: 'warehouse',
    color: '#1e88e5',
    stages: plannedStages(15),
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
