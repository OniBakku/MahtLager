/* Урожаи «Фруктового сада»: меняются каждые 5 этапов. Только данные — рисует их
   assets/drawers/orchard_art.js (drawFruit / drawSlatCrate / drawTray / drawOrchardTree).
   garden — оформление сада (деревья, цвет травы) и trio — по урожаю на каждый из трёх
   прицепов (слева направо). Под каждым прицепом во дворе — склад того же урожая. */

const L = (ru, de, en) => ({ ru, de, en });

export const CROPS = {
  apple:      { id: 'apple',      name: L('яблоки', 'Äpfel', 'apples') },
  orange:     { id: 'orange',     name: L('апельсины', 'Orangen', 'oranges') },
  pear:       { id: 'pear',       name: L('груши', 'Birnen', 'pears') },
  banana:     { id: 'banana',     name: L('бананы', 'Bananen', 'bananas') },
  tomato:     { id: 'tomato',     name: L('томаты', 'Tomaten', 'tomatoes') },
  grape:      { id: 'grape',      name: L('виноград', 'Trauben', 'grapes') },
  peach:      { id: 'peach',      name: L('персики', 'Pfirsiche', 'peaches') },
  strawberry: { id: 'strawberry', name: L('клубника', 'Erdbeeren', 'strawberries') },
};

/** Оформление сада по этапам: название, деревья, цвет травы и урожаи трёх прицепов. */
export const GARDENS = {
  apple:    { title: L('Яблоневый сад', 'Apfelgarten', 'Apple orchard'),          trees: ['apple'],           grass: ['#A3D263', '#86BE4C'], icon: 'apple',  trio: ['strawberry', 'orange', 'apple'] },
  orange:   { title: L('Апельсиновая роща', 'Orangenhain', 'Orange grove'),       trees: ['orange'],          grass: ['#A9CE5E', '#8AB548'], icon: 'orange', trio: ['apple', 'pear', 'orange'] },
  pear:     { title: L('Грушевый сад', 'Birnengarten', 'Pear orchard'),           trees: ['pear'],            grass: ['#A4D266', '#84B84E'], icon: 'pear',   trio: ['strawberry', 'apple', 'pear'] },
  banana:   { title: L('Банановая плантация', 'Bananenplantage', 'Banana plantation'), trees: ['banana'],     grass: ['#94CE60', '#74B44A'], icon: 'banana', trio: ['orange', 'strawberry', 'banana'] },
  tomato:   { title: L('Огород: томаты', 'Gemüsegarten: Tomaten', 'Vegetable garden: tomatoes'), trees: ['tomato'], grass: ['#ABCE64', '#8CB44D'], icon: 'tomato', trio: ['strawberry', 'apple', 'tomato'] },
  vineyard: { title: L('Виноградник и персики', 'Weinberg und Pfirsiche', 'Vineyard and peaches'), trees: ['vine', 'peach'], grass: ['#B4CC66', '#97B24E'], icon: 'grape', trio: ['grape', 'strawberry', 'peach'] },
};

export const gardenOf = stage => GARDENS[stage.crop] || GARDENS.apple;
