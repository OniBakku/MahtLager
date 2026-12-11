/* Оформление сцены порта по этапам (stage.theme). Только данные: палитры сцены.
   default  — основной порт (ориентир design/act_02_port.*)
   storm    — «Штормовой рейс»: свинцово-синее небо и вода, белые гребни, дождь,
              тёмно-синие усиленные суперконтейнеры со светоотражающими уголками
   oldpier  — «Старый пирс»: потёртый бетон с трещинами, ржаво-зелёный сухогруз,
              потрёпанные контейнеры с заплатками
   express  — «Экспресс-погрузка»: закатный терминал, сигнальные огни, полосатая экспресс-линия

   palette    — переопределения цветов отрисовщика (port_render.js → C)
   containers — цвета бортов контейнеров партии (null — CONTAINER_COLORS из layout.js) */

export const PORT_THEMES = {
  default: {
    bg: '#4FA8C8',
    palette: {},
    hud: ['#4686B6', '#3B729C'],
    containers: null,
  },
  storm: {
    bg: '#2E3F52',
    palette: {
      water: '#34495E', waterLight: '#DCE6EE',
      concrete: '#8E949A', concreteDark: '#7D838A', concreteEdge: '#5F666D',
      hull: '#26384D', hullDark: '#1B2838', waterline: '#C2402C', deck: '#8FA0B2', deckLine: '#7A8B9D',
      floor: '#A9B4BF', floorLine: '#6E7B88',
    },
    hud: ['#2B3E55', '#1E2C3E'],
    containers: ['#1F3F66', '#2C5A7A'],
    rain: true, crests: true,
  },
  oldpier: {
    bg: '#4F6B66',
    palette: {
      water: '#4E6E68', waterLight: '#8AA59C',
      concrete: '#B5ADA0', concreteDark: '#A39A8C', concreteEdge: '#867D70',
      hull: '#4E6B4A', hullDark: '#3B5238', waterline: '#8E4A2B', deck: '#A8A58F', deckLine: '#918E78',
      rail: '#C9C3B0', bridge: '#E4DDCB',
      floor: '#B9B2A2', floorLine: '#8E8676',
    },
    hud: ['#6E5A43', '#584632'],
    containers: ['#8C5638', '#6E7A48'],
    cracks: true, rust: true,
  },
  express: {
    bg: '#3C3A6B',
    palette: {
      water: '#4B4D8A', waterLight: '#F6A96B',
      concrete: '#9A93A4', concreteDark: '#8A8396', concreteEdge: '#6C6578',
      floor: '#C9CED6', floorLine: '#8C95A3',
    },
    hud: ['#5B3E8C', '#3E2A66'],
    containers: ['#139C9A', '#D9643A'],
    sunset: true, lane: true,
  },
};

export const getTheme = id => PORT_THEMES[id] || PORT_THEMES.default;
