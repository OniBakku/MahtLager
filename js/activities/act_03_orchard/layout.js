/* Геометрия «Фруктового сада» в логическом мире 1600×900 (вид сбоку-сверху, 2.5D).

   Верх — грунтовая дорога: красный трактор (капотом направо) тянет три прицепа, у каждого свой
   урожай. В прицепе слева — стопки высоких реечных ящиков «10» (3 стопки по 1–3 ящика),
   справа — приподнятый лоток для поштучных плодов с табличкой-числом. Над прицепом — табло
   «[плод] Сейчас X → Цель Y  ±N». Когда трактор встал, с каждого прицепа опускается широкий
   пандус во всю длину — фермер подходит к прицепу в любом месте.

   Середина — полоса двора, по которой ходит фермер. Низ — под каждым прицепом его склад той же
   формы (ящики слева, лоток справа): идти «прямо вниз / прямо вверх». Справа за изгородью — луг
   (корова, стог, бочки, тачка), туда фермер не заходит.
   Правый нижний угол занят кнопками, левый нижний — джойстиком.

   Координаты прицепов и трактора заданы для СТОЯНКИ; пока трактор едет, рендер сдвигает
   ту же картинку по горизонтали (rigShift). */

export const W = 1600, H = 900;
export const HUD_H = 56;
export const PARK_Y = 332;                         // осевая линия трактора на стоянке
export const TRACTOR_SCALE = 1.25;

/** Прицеп i: x-координата левого края. */
export const TRAILER = { x0: 18, w: 404, gap: 26 };
export const trailerX = i => TRAILER.x0 + i * (TRAILER.w + TRAILER.gap);

export const RIG = { front: 1588, tractorLen: 220 * TRACTOR_SCALE };
RIG.rear = TRAILER.x0;
RIG.length = RIG.front - RIG.rear;
RIG.hitchX = trailerX(2) + TRAILER.w;              // передний борт 3-го прицепа → фаркоп трактора

/** Прицеп по вертикали: задний борт, пол (основание стопок), передний борт, низ пандуса. */
export const BED = { top: 148, base: 318, front: 322, wall: 352, ramp: 440 };

/** Реечный ящик: ширина, высота передней стенки, глубина верхней грани; 3 стопки до 3 ящиков. */
export const CRATE = { w: 74, fh: 50, d: 22, pitch: 78, ox: 14, cols: 3, levels: 3 };
/** Ящик k в стопках на линии base (x0 — левый край прицепа или склада). */
export function crateAt(x0, base, k) {
  const col = k % CRATE.cols, lvl = Math.floor(k / CRATE.cols);
  const x = x0 + CRATE.ox + col * CRATE.pitch;
  const frontTop = base - (lvl + 1) * CRATE.fh;
  return { x, y: frontTop - CRATE.d, w: CRATE.w, fh: CRATE.fh, d: CRATE.d };
}
export const trailerCrate = (i, k) => crateAt(trailerX(i), BED.base, k);

/** Лоток для поштучных плодов (верхняя грань w×d, стенка fh, ножки legs). */
export const TRAY = { ox: 254, w: 138, d: 66, fh: 34, legs: 40 };
export function trayAt(x0, base) {
  return { x: x0 + TRAY.ox, y: base - TRAY.legs - TRAY.fh - TRAY.d, w: TRAY.w, d: TRAY.d, fh: TRAY.fh, legs: TRAY.legs };
}
export const trailerTray = i => trayAt(trailerX(i), BED.base);

/** Место k-го плода в лотке: 5 в ряд, 4 ряда от дальнего к ближнему (до 20 плодов). */
export function trayFruitPos(tray, k, r) {
  const col = k % 5, row = Math.floor(k / 5) % 4;
  return { x: tray.x + 19 + col * 25 + (row % 2 ? 6 : 0), y: tray.y + 14 + row * 13 - r * 0.2 };
}

/** Граница зон «ящики | лоток» внутри прицепа / склада (по x фермера от левого края). */
export const SPLIT = 248;

/** Табло-заказ над прицепом (едет вместе с ним). */
export const BOARD = { y: 58, h: 74, pad: 10 };
export function boardRect(i) {
  const x = trailerX(i);
  return { x: x + BOARD.pad, y: BOARD.y, w: TRAILER.w - BOARD.pad * 2, h: BOARD.h };
}

/** Кнопка «плоды → ящик» на пандусе перед лотком (этапы с переходом через десяток). */
export function packButton(i) {
  const t = trailerTray(i);
  return { x: t.x + 4, y: BED.wall + 12, w: t.w - 8, h: 60 };
}

/** Склад урожая i во дворе — прямо под прицепом i, той же формы. */
export const STORE = { base: 772 };
export const storeCrate = (i, k) => crateAt(trailerX(i), STORE.base, k);
export const storeTray = i => trayAt(trailerX(i), STORE.base);

/** Полоса двора, где ходит фермер (координаты ступней): от пандусов до верха складов —
    склады ниже, к ним подходят сверху, и стопки не заслоняют фермера. Луг справа огорожен. */
export const YARD = { minX: 36, maxX: 1280, top: 470, rampTop: 392, maxY: 580 };
export const MEADOW_X = 1300;

/** Где фермер «у прицепа» (верх полосы двора и пандус) и «у склада» (низ полосы): без пустой середины. */
export const REACH = { trailerMaxY: 500, storeMinY: 501 };

/** Подсказка — облачко-реплика фермера: наибольшая ширина. */
export const HINT = { maxW: 620 };

/** Радиусы плодов: в лотке и в полёте. */
export const FRUIT_R = { tray: 12, fly: 13 };

export const TIMINGS = { arrive: 2.8, leave: 2.4, nextAfter: 1.0, fly: 0.3, flyCrate: 0.34 };

/* ===================== путь трактора: прямая дорога ===================== */
/** s — координата x носа трактора. На стоянке s = RIG.front. */
export const S_PARK = RIG.front;
export const S_START = -60;                            // весь поезд за левым краем
export const S_GONE = W + RIG.length + 80;             // весь поезд за правым краем

/** Сдвиг картинки поезда, когда нос трактора в s. */
export const rigShift = s => s - S_PARK;
/** Центр трактора на стоянке. */
export const TRACTOR_C = { x: RIG.front - RIG.tractorLen / 2, y: PARK_Y };
