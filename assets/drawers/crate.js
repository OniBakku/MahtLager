/* Ящик с этикеткой-иконкой в лёгкой изометрии (верхняя грань + передняя грань). */

import { ctx, useCtx, rr } from './draw_utils.js';
import { drawIcon } from './icons.js';

export function drawCrate(c, x, y, size, item, opts) {
  useCtx(c);
  opts = opts || {};
  const s = size, d = opts.depth != null ? opts.depth : s * 0.26;
  const x0 = x - s / 2, y0 = y - s / 2, rad = s * 0.12;
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  if (!opts.noShadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    rr(x0 + 3, y0 + 6, s + 2, s + d, rad); ctx.fill();
  }
  ctx.fillStyle = item.crateDark;
  rr(x0, y0 + s * 0.5, s, s * 0.5 + d, rad); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = Math.max(1, s * 0.025);
  for (let i = 1; i < 4; i++) {
    const lx = x0 + (s / 4) * i;
    ctx.beginPath(); ctx.moveTo(lx, y0 + s + 2); ctx.lineTo(lx, y0 + s + d - 2); ctx.stroke();
  }
  ctx.fillStyle = item.crate;
  rr(x0, y0, s, s, rad); ctx.fill();
  ctx.strokeStyle = item.crateDark; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = Math.max(1, s * 0.025);
  ctx.beginPath(); ctx.moveTo(x0 + s * 0.08, y0 + s * 0.08); ctx.lineTo(x0 + s * 0.92, y0 + s * 0.08); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + s * 0.08, y0 + s * 0.92); ctx.lineTo(x0 + s * 0.92, y0 + s * 0.92); ctx.stroke();
  if (item.icon !== 'none') {
    const ls = s * 0.76;
    ctx.fillStyle = '#fffdf6';
    rr(x - ls / 2, y - ls / 2, ls, ls, s * 0.12); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    drawIcon(c, item, x, y, s * 0.66);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y0 + s * 0.12); ctx.lineTo(x, y0 + s * 0.88); ctx.stroke();
  }
  ctx.restore();
}
