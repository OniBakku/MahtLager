/* Геометрия «Фруктового сада» в логическом мире 1600×900.

   Крупная, спокойная композиция для детского пальца:
     • верхняя половина — прямая грунтовая дорога; трактор (капотом направо) въезжает слева,
       останавливается у правого края и уезжает вправо. Прицеп из 3 отделов занимает почти всю
       ширину; над каждым отделом на стойках — табличка-заказ (приезжает вместе с прицепом);
     • нижняя половина — амбар слева (стопки ящиков «10» и корзина ≤ 9) и фермер справа,
       который «говорит» подсказки. Правый нижний угол занят DOM-кнопкой «Отправить трактор».

   Все координаты прицепа и трактора заданы для СТОЯНКИ; пока трактор едет, рендер просто
   сдвигает ту же картинку по горизонтали (rigPose). */

export const W = 1600, H = 900;
export const HUD_H = 56;
export const PARK_Y = 342;                         // осевая линия трактора на стоянке
export const TRACTOR_SCALE = 1.25;                 // трактор крупнее базового рисунка (220 px)

export const RIG = {
  front: 1588,                                     // нос трактора на стоянке
  tractorLen: 220 * TRACTOR_SCALE,
  gap: 18,                                         // сцепка
  comp: 407, part: 14, end: 12,                    // ширина отдела, перегородки, торцевые борта
};
RIG.trailerLen = RIG.comp * 3 + RIG.part * 2 + RIG.end * 2;
RIG.trailerFront = RIG.front - RIG.tractorLen - RIG.gap;
RIG.trailerRear = RIG.trailerFront - RIG.trailerLen;
RIG.length = RIG.tractorLen + RIG.gap + RIG.trailerLen;

/** Пол прицепа (верхняя грань) и передний борт (на нём кнопки «распаковать / упаковать»). */
export const BED = { top: 158, bottom: 354, front: 420 };

/** Отдел i (0…2) — прямоугольник пола. */
export function compRect(i) {
  const x = RIG.trailerRear + RIG.end + i * (RIG.comp + RIG.part);
  return { x, y: BED.top, w: RIG.comp, h: BED.bottom - BED.top, cx: x + RIG.comp / 2 };
}

/** Ящик-десяток в отделе: верхняя грань w×d + передняя стенка fh. Сетка 3×3, ряды от дальнего. */
export const CRATE = { w: 82, d: 34, fh: 26, pitchX: 84, pitchY: 62, ox: 8, oy: 6 };
export function crateSlot(i, k) {
  const r = compRect(i);
  const col = k % 3, row = Math.floor(k / 3);
  return { x: r.x + CRATE.ox + col * CRATE.pitchX, y: r.y + CRATE.oy + row * CRATE.pitchY, w: CRATE.w, d: CRATE.d, fh: CRATE.fh };
}
/** Область ящиков отдела (для попадания пальцем). */
export function crateArea(i) {
  const r = compRect(i);
  return { x: r.x, y: r.y, w: CRATE.ox + CRATE.pitchX * 3, h: r.h };
}

/** Корзинка отдела: проём (эллипс) сверху + передняя стенка с табличкой-числом. */
export const BASKET = { ox: 266, oy: 46, w: 136, open: 62, wall: 58 };
export function basketRect(i) {
  const r = compRect(i);
  return { x: r.x + BASKET.ox, y: r.y + BASKET.oy, w: BASKET.w, open: BASKET.open, wall: BASKET.wall, h: BASKET.open + BASKET.wall };
}
/** Зона попадания корзинки (с запасом по краям отдела). */
export function basketArea(i) {
  const r = compRect(i);
  return { x: r.x + BASKET.ox - 8, y: r.y, w: r.w - BASKET.ox + 8, h: r.h };
}
/** Место k-го плода в корзинке: ряды по 5, каждый следующий ряд — выше по горке. */
export function basketFruitPos(rect, k, r = 9) {
  const row = Math.floor(k / 5), col = k % 5;
  const x = rect.x + rect.w / 2 + (col - 2) * r * 1.75 + (row % 2 ? r * 0.45 : -r * 0.2);
  const y = rect.y + rect.open * 0.54 - row * r * 0.8;
  return { x, y };
}

/** Кнопки на переднем борту отдела: «распаковать» под ящиками, «упаковать» под корзинкой. */
export function compButtons(i) {
  const r = compRect(i), y = BED.bottom + 4, h = BED.front - BED.bottom - 8;
  return {
    unpack: { x: r.x + 40, y, w: 190, h },
    pack: { x: r.x + BASKET.ox - 6, y, w: r.w - BASKET.ox + 2, h },
  };
}

/** Табличка-заказ на стойках над отделом (едет вместе с прицепом). */
export const BOARD = { y: 64, h: 80, pad: 14 };
export function boardRect(i) {
  const r = compRect(i);
  return { x: r.x + BOARD.pad, y: BOARD.y, w: r.w - BOARD.pad * 2, h: BOARD.h, cx: r.cx };
}

/** Амбар-навес слева внизу: стопки ящиков по 5 (4 стопки) и большая корзина (≤ 9 плодов). */
export const BARN = { x: 16, y: 474, w: 800, h: 418 };
export const BCRATE = { w: 108, d: 34, fh: 44, cols: 4, levels: 5, x0: 44, pitchX: 120, base: 872 };
export function barnCrateSlot(k) {
  const col = Math.floor(k / BCRATE.levels), lvl = k % BCRATE.levels;
  const x = BCRATE.x0 + col * BCRATE.pitchX;
  const frontTop = BCRATE.base - (lvl + 1) * BCRATE.fh;
  return { x, y: frontTop - BCRATE.d, w: BCRATE.w, d: BCRATE.d, fh: BCRATE.fh };
}
export const BARN_CRATES_AREA = { x: 30, y: 580, w: 520, h: 300 };
export const BARN_BASKET = { x: 586, y: 708, w: 206, open: 86, wall: 72, h: 158 };

/** Фермер и его пузырь-подсказка. */
export const FARMER = { x: 950, y: 872, scale: 1.45 };
export const HINT = { x: 1240, y: 560, maxW: 640 };

/** Радиусы плодов: в корзинке отдела, в корзине амбара, в руке. */
export const FRUIT_R = { comp: 13, barn: 17, drag: 21 };

export const TIMINGS = { arrive: 2.8, leave: 2.4, nextAfter: 1.2, fly: 0.32, flyCrate: 0.36 };

/* ===================== путь трактора: прямая дорога ===================== */
/** s — координата x носа трактора. На стоянке s = RIG.front. */
export const S_PARK = RIG.front;
/** Откуда заезжает трактор (весь прицеп за левым краем) и куда уезжает (за правый). */
export const S_START = -60;
export const S_GONE = W + RIG.length + 80;

/** Центры тел на стоянке — от них считается сдвиг картинки. */
export const PARKED = {
  tractor: { x: RIG.front - RIG.tractorLen / 2, y: PARK_Y },
  trailer: { x: RIG.trailerFront - RIG.trailerLen / 2, y: PARK_Y },
};

/** Позы трактора и прицепа при носе трактора в sFront (дорога прямая — только сдвиг). */
export function rigPose(sFront) {
  const dx = sFront - S_PARK;
  return {
    tractor: { x: PARKED.tractor.x + dx, y: PARK_Y, a: 0 },
    trailer: { x: PARKED.trailer.x + dx, y: PARK_Y, a: 0 },
  };
}
