/* Единый реестр иконок предметов всех тем.
   Новая тема: создайте assets/drawers/<theme>.js с объектом иконок и добавьте его сюда. */

import { ctx, useCtx } from './draw_utils.js';
import { SHAPE_ICONS } from './shapes.js';
import { FRUIT_ICONS } from './fruits.js';
import { ANIMAL_ICONS } from './animals.js';
import { TRANSPORT_ICONS } from './transport.js';
import { NATURE_ICONS } from './nature.js';
import { LAB_ICONS } from './lab_parts.js';

export const ICONS = Object.assign({}, SHAPE_ICONS, FRUIT_ICONS, ANIMAL_ICONS, TRANSPORT_ICONS, NATURE_ICONS, LAB_ICONS);

export const hasIcon = name => !!ICONS[name];

/** Нарисовать иконку предмета item ({ icon }) в квадрате s с центром (x, y). */
export function drawIcon(c, item, x, y, s) {
  useCtx(c);
  if (!item || item.icon === 'none') return;
  ctx.save();
  (ICONS[item.icon] || ICONS.square)(x, y, s);
  ctx.restore();
}
