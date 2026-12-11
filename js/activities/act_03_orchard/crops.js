/* Урожаи «Фруктового сада»: меняются каждые 5 этапов. Только данные — рисует их
   assets/drawers/orchard_art.js (drawFruit / drawTenCrate / drawOrchardTree).
   garden — оформление сада (деревья, грядки, цвет травы); cropsByWave — у смешанного
   сада урожай чередуется от трактора к трактору. */

const L = (ru, de, en) => ({ ru, de, en });

export const CROPS = {
  apple:  { id: 'apple',  name: L('яблоки', 'Äpfel', 'apples'),        unit: L('яблоко', 'Apfel', 'apple') },
  orange: { id: 'orange', name: L('апельсины', 'Orangen', 'oranges'),  unit: L('апельсин', 'Orange', 'orange') },
  pear:   { id: 'pear',   name: L('груши', 'Birnen', 'pears'),         unit: L('груша', 'Birne', 'pear') },
  banana: { id: 'banana', name: L('бананы', 'Bananen', 'bananas'),     unit: L('банан', 'Banane', 'banana') },
  tomato: { id: 'tomato', name: L('томаты', 'Tomaten', 'tomatoes'),    unit: L('томат', 'Tomate', 'tomato') },
  grape:  { id: 'grape',  name: L('виноград', 'Trauben', 'grapes'),    unit: L('гроздь', 'Traube', 'bunch') },
  peach:  { id: 'peach',  name: L('персики', 'Pfirsiche', 'peaches'),  unit: L('персик', 'Pfirsich', 'peach') },
};

/** Оформление сада по этапам: название, деревья, цвета травы и неба. */
export const GARDENS = {
  apple:    { title: L('Яблоневый сад', 'Apfelgarten', 'Apple orchard'),          trees: ['apple'],           grass: ['#9CCB5A', '#7DB446'], crops: ['apple'] },
  orange:   { title: L('Апельсиновая роща', 'Orangenhain', 'Orange grove'),       trees: ['orange'],          grass: ['#A7C95A', '#86AE45'], crops: ['orange'] },
  pear:     { title: L('Грушевый сад', 'Birnengarten', 'Pear orchard'),           trees: ['pear'],            grass: ['#A4CF63', '#83B44C'], crops: ['pear'] },
  banana:   { title: L('Банановая плантация', 'Bananenplantage', 'Banana plantation'), trees: ['banana'],     grass: ['#8FCB5E', '#6DAF46'], crops: ['banana'] },
  tomato:   { title: L('Огород: томаты', 'Gemüsegarten: Tomaten', 'Vegetable garden: tomatoes'), trees: ['tomato'], grass: ['#A9CB62', '#8AB04A'], crops: ['tomato'] },
  vineyard: { title: L('Виноградник и персики', 'Weinberg und Pfirsiche', 'Vineyard and peaches'), trees: ['vine', 'peach'], grass: ['#B5C963', '#97AE4B'], crops: ['grape', 'peach'] },
};

export const gardenOf = stage => GARDENS[stage.crop] || GARDENS.apple;

/** Урожай трактора номер wave (0, 1, 2 …). */
export function cropForWave(stage, wave) {
  const g = gardenOf(stage);
  return g.crops[wave % g.crops.length];
}
