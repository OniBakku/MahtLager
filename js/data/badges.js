/* Реестр скаутских нашивок (значков).
   unlock — правило, по которому ядро (js/core/progress.js) выдаёт значок:
     { type: 'activityComplete', activityId }  — пройдены все этапы локации
     { type: 'stagesCompleted', count }        — пройдено этапов всего
     { type: 'perfectStage' }                  — этап без единой ошибки
     { type: 'correctStreak', count }          — серия верных ответов подряд
     { type: 'totalEarned', count }            — всего заработано баллов
   art — описание вида нашивки для assets/drawers/badges_art.js:
     shape: 'circle' | 'shield' | 'hexagon' | 'star' | 'rounded',
     bg, border, accent — цвета; emblem — рисунок в центре. */

export const BADGES = [
  {
    id: 'warehouse_master',
    title: { ru: 'Мастер склада', de: 'Lagermeister', en: 'Warehouse master' },
    description: {
      ru: 'Пройди все 10 этапов на Складе',
      de: 'Schaffe alle 10 Stufen im Lager',
      en: 'Complete all 10 stages in the Warehouse',
    },
    art: { shape: 'shield', bg: '#ff9800', border: '#8d4b00', accent: '#ffe082', emblem: 'crate' },
    unlock: { type: 'activityComplete', activityId: 'act_01_warehouse' },
  },
  {
    id: 'port_captain',
    title: { ru: 'Капитан порта', de: 'Hafenkapitän', en: 'Port captain' },
    description: {
      ru: 'Пройди все 30 этапов профессии «Портовый оператор»',
      de: 'Schaffe alle 30 Stufen als Hafenkranführer',
      en: 'Complete all 30 stages as a port crane operator',
    },
    art: { shape: 'shield', bg: '#0277bd', border: '#01395e', accent: '#b3e5fc', emblem: 'crane' },
    unlock: { type: 'activityComplete', activityId: 'act_02_port' },
  },
  {
    id: 'first_steps',
    title: { ru: 'Первый рейс', de: 'Erste Fahrt', en: 'First run' },
    description: { ru: 'Пройди свой первый этап', de: 'Schaffe deine erste Stufe', en: 'Complete your first stage' },
    art: { shape: 'circle', bg: '#43a047', border: '#1b5e20', accent: '#c8e6c9', emblem: 'truck' },
    unlock: { type: 'stagesCompleted', count: 1 },
  },
  {
    id: 'flawless',
    title: { ru: 'Без единой ошибки', de: 'Fehlerfrei', en: 'Flawless' },
    description: {
      ru: 'Пройди этап, не ошибившись ни разу',
      de: 'Schaffe eine Stufe ohne einen einzigen Fehler',
      en: 'Complete a stage without a single mistake',
    },
    art: { shape: 'star', bg: '#fdd835', border: '#a17c00', accent: '#fff8e1', emblem: 'check' },
    unlock: { type: 'perfectStage' },
  },
  {
    id: 'streak_15',
    title: { ru: 'Серия из 15', de: '15er-Serie', en: 'Streak of 15' },
    description: {
      ru: 'Дай 15 верных ответов подряд без ошибок',
      de: 'Gib 15 richtige Antworten hintereinander',
      en: 'Give 15 correct answers in a row',
    },
    art: { shape: 'hexagon', bg: '#e53935', border: '#7f0000', accent: '#ffcdd2', emblem: 'lightning' },
    unlock: { type: 'correctStreak', count: 15 },
  },
  {
    id: 'saver_500',
    title: { ru: 'Копилка', de: 'Sparschwein', en: 'Piggy bank' },
    description: { ru: 'Заработай всего 500 баллов', de: 'Verdiene insgesamt 500 Punkte', en: 'Earn 500 points in total' },
    art: { shape: 'circle', bg: '#ffc107', border: '#8d6e00', accent: '#fff3c4', emblem: 'coin' },
    unlock: { type: 'totalEarned', count: 500 },
  },
  {
    id: 'orchard_master',
    title: { ru: 'Главный садовод', de: 'Obergärtner', en: 'Head gardener' },
    description: {
      ru: 'Пройди все 30 этапов во «Фруктовом саду»',
      de: 'Schaffe alle 30 Stufen im „Obstgarten“',
      en: 'Complete all 30 stages in the “Fruit orchard”',
    },
    art: { shape: 'rounded', bg: '#43a047', border: '#1b5e20', accent: '#c8e6c9', emblem: 'tractor' },
    unlock: { type: 'activityComplete', activityId: 'act_03_orchard' },
  },
  {
    id: 'hundreds_master',
    title: { ru: 'Мастер сотен', de: 'Hunderter-Meister', en: 'Hundreds master' },
    description: { ru: 'Пройди локацию «Сотни до 1000»', de: 'Schaffe den Ort „Hunderter bis 1000“', en: 'Complete “Hundreds up to 1000”' },
    art: { shape: 'shield', bg: '#5e35b1', border: '#2a1567', accent: '#d1c4e9', emblem: 'hundreds' },
    unlock: { type: 'activityComplete', activityId: 'act_03_hundreds' },
  },
  {
    id: 'conveyor_master',
    title: { ru: 'Инженер конвейера', de: 'Fließband-Ingenieur', en: 'Conveyor engineer' },
    description: { ru: 'Выполни все тайные заказы на конвейере', de: 'Erfülle alle Geheimaufträge am Fließband', en: 'Finish all secret conveyor orders' },
    art: { shape: 'hexagon', bg: '#00897b', border: '#004d40', accent: '#b2dfdb', emblem: 'gear' },
    unlock: { type: 'activityComplete', activityId: 'act_04_conveyor' },
  },
  {
    id: 'packer_master',
    title: { ru: 'Король упаковки', de: 'Pack-König', en: 'Packing king' },
    description: { ru: 'Пройди экспериментальную упаковку в сетку', de: 'Schaffe das Experiment „Packen im Raster“', en: 'Complete the grid packing experiment' },
    art: { shape: 'rounded', bg: '#ec407a', border: '#880e4f', accent: '#f8bbd0', emblem: 'grid' },
    unlock: { type: 'activityComplete', activityId: 'act_05_packer' },
  },
];

export const getBadge = id => BADGES.find(b => b.id === id) || null;
