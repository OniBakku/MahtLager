/* Цветной деревянный ящик склада в 2.5D (верхняя грань + более тёмная передняя грань).
   Чёткая обводка, деревянная рамка по краям, доски и крупная контрастная иконка категории
   на светлой табличке в центре. Сигнатура совместима с drawCrate из assets/drawers/crate.js,
   поэтому функцию можно передать герою как crateDrawer. Только отрисовка. */

import { ctx, useCtx, rr, circle, line, shade } from '../../../assets/drawers/draw_utils.js';
import { drawIcon } from '../../../assets/drawers/icons.js';

const OUTLINE = '#2B2623';

export function drawWoodCrate(c, x, y, size, item, opts) {
  useCtx(c);
  opts = opts || {};
  const s = size, d = opts.depth != null ? opts.depth : s * 0.26;
  const x0 = x - s / 2, y0 = y - s / 2, rad = Math.max(2, s * 0.08);
  const base = shade(item.color, 0.1), frame = shade(item.color, -0.14);
  const side = shade(item.color, -0.34), sideDark = shade(item.color, -0.46);
  const lw = Math.max(1.5, Math.min(2, s * 0.045));
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (!opts.noShadow) {
    ctx.fillStyle = 'rgba(43,38,35,0.2)';
    rr(x0 + 4, y0 + 7, s + 1, s + d, rad); ctx.fill();
  }

  // передняя грань — вертикальные доски
  const g = ctx.createLinearGradient(0, y0 + s, 0, y0 + s + d);
  g.addColorStop(0, side); g.addColorStop(1, sideDark);
  ctx.fillStyle = g; rr(x0, y0 + s - rad, s, d + rad, [0, 0, rad, rad]); ctx.fill();
  ctx.strokeStyle = 'rgba(43,38,35,0.45)'; ctx.lineWidth = Math.max(1, lw * 0.6);
  for (let i = 1; i < 4; i++) line(x0 + s * i / 4, y0 + s + 1, x0 + s * i / 4, y0 + s + d - 2);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw; rr(x0, y0 + s - rad, s, d + rad, [0, 0, rad, rad]); ctx.stroke();

  // верхняя грань: деревянная рамка
  ctx.fillStyle = frame; rr(x0, y0, s, s, rad); ctx.fill();
  const f = Math.max(3, s * 0.12);
  const ix = x0 + f, iy = y0 + f, iw = s - f * 2;
  ctx.fillStyle = base; ctx.fillRect(ix, iy, iw, iw);
  // стыки досок
  ctx.strokeStyle = shade(item.color, -0.22); ctx.lineWidth = Math.max(1, s * 0.02);
  for (let i = 1; i < 3; i++) line(ix, iy + iw * i / 3, ix + iw, iy + iw * i / 3);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = Math.max(1, lw * 0.7); ctx.strokeRect(ix, iy, iw, iw);
  // блик по верхнему краю рамки
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, s * 0.025);
  line(x0 + rad, y0 + lw * 1.3, x0 + s - rad, y0 + lw * 1.3);
  // гвоздики
  ctx.fillStyle = OUTLINE;
  const nk = f * 0.5, nr = Math.max(0.9, s * 0.02);
  for (const [nx, ny] of [[x0 + nk, y0 + nk], [x0 + s - nk, y0 + nk], [x0 + nk, y0 + s - nk], [x0 + s - nk, y0 + s - nk]]) { circle(nx, ny, nr); ctx.fill(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw; rr(x0, y0, s, s, rad); ctx.stroke();

  if (item.icon !== 'none') {
    // крупная иконка категории на светлой табличке
    const ls = s * 0.66;
    ctx.fillStyle = '#FFF8E6'; rr(x - ls / 2, y - ls / 2, ls, ls, s * 0.1); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = Math.max(1, lw * 0.75); ctx.stroke();
    drawIcon(c, item, x, y, s * 0.58);
    useCtx(c);
  } else {
    // без иконки — диагональная усиливающая планка
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, iw); ctx.clip();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = f * 0.9 + lw * 2; line(ix, iy, ix + iw, iy + iw);
    ctx.strokeStyle = frame; ctx.lineWidth = f * 0.9; line(ix, iy, ix + iw, iy + iw);
    ctx.restore();
  }
  ctx.restore();
}
