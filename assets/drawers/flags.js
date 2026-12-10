/* Флаги для переключателя языка RU / DE / EN. */

import { ctx, useCtx, rr, line } from './draw_utils.js';

export function drawFlag(c, lang, x, y, w, h) {
  useCtx(c);
  ctx.save();
  rr(x, y, w, h, 3); ctx.clip();
  const stripes = cols => cols.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(x, y + i * h / 3, w, h / 3 + 0.5); });
  if (lang === 'ru') stripes(['#ffffff', '#1c57c4', '#d52b1e']);
  else if (lang === 'de') stripes(['#111111', '#dd0000', '#ffce00']);
  else {
    ctx.fillStyle = '#012169'; ctx.fillRect(x, y, w, h);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#fff'; ctx.lineWidth = h * 0.3; line(x, y, x + w, y + h); line(x + w, y, x, y + h);
    ctx.strokeStyle = '#c8102e'; ctx.lineWidth = h * 0.1; line(x, y, x + w, y + h); line(x + w, y, x, y + h);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + w / 2 - h * 0.2, y, h * 0.4, h); ctx.fillRect(x, y + h * 0.3, w, h * 0.4);
    ctx.fillStyle = '#c8102e'; ctx.fillRect(x + w / 2 - h * 0.12, y, h * 0.24, h); ctx.fillRect(x, y + h * 0.38, w, h * 0.24);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; rr(x, y, w, h, 3); ctx.stroke();
}
