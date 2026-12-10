/* Тема «Геометрические фигуры» + разрядные блоки (единица, десяток, сотня).
   Каждая функция рисует иконку в квадрате размера s с центром (x, y). */

import { ctx, rr, circle, ellipse, poly, tri, fs, gloss } from './draw_utils.js';

/** Кубики-блоки для разрядов: рисуются как ряд клеток. */
function blockRow(x, y, s, cells, color, dark) {
  const cw = s * 0.9 / Math.max(cells, 1), h = Math.min(s * 0.46, cw * 1.6);
  const x0 = x - cw * cells / 2, y0 = y - h / 2;
  for (let i = 0; i < cells; i++) {
    rr(x0 + i * cw, y0, cw, h, Math.max(1, s * 0.03));
    fs(color, dark, s);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x0 + i * cw + cw * 0.15, y0 + h * 0.12, cw * 0.7, h * 0.14);
  }
}

export const SHAPE_ICONS = {
  circle(x, y, s) { circle(x, y, s * 0.4); fs('#1e88e5', '#0d47a1', s); gloss(x - s * 0.15, y - s * 0.16, s * 0.1, s * 0.06); },
  square(x, y, s) { const a = s * 0.72; rr(x - a / 2, y - a / 2, a, a, s * 0.05); fs('#e53935', '#a31f1c', s); },
  rectangle(x, y, s) { const w = s * 0.9, h = s * 0.5; rr(x - w / 2, y - h / 2, w, h, s * 0.05); fs('#fb8c00', '#b35900', s); },
  triangle(x, y, s) { tri(x, y - s * 0.42, x + s * 0.46, y + s * 0.36, x - s * 0.46, y + s * 0.36); fs('#43a047', '#1b5e20', s); },
  rhombus(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.46); ctx.lineTo(x + s * 0.32, y); ctx.lineTo(x, y + s * 0.46); ctx.lineTo(x - s * 0.32, y); ctx.closePath();
    fs('#8e24aa', '#4a148c', s);
  },
  oval(x, y, s) { ellipse(x, y, s * 0.46, s * 0.28); fs('#00acc1', '#006064', s); gloss(x - s * 0.2, y - s * 0.1, s * 0.1, s * 0.05, -0.3); },
  pentagon(x, y, s) { poly(x, y + s * 0.04, s * 0.45, 5, -Math.PI / 2); fs('#fdd835', '#c49000', s); },
  hexagon(x, y, s) { poly(x, y, s * 0.45, 6, 0); fs('#ec407a', '#ad1457', s); },

  /* ---------- разрядные блоки ---------- */
  unit_cube(x, y, s) {
    const a = s * 0.56;
    rr(x - a / 2, y - a / 2, a, a, s * 0.06); fs('#43a047', '#1b5e20', s);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - a * 0.35, y - a * 0.38, a * 0.7, a * 0.16);
  },
  ten_rod(x, y, s) { blockRow(x, y, s, 10, '#1e88e5', '#0d47a1'); },
  hundred_plate(x, y, s) {
    const a = s * 0.8, c = a / 10;
    rr(x - a / 2, y - a / 2, a, a, s * 0.04); fs('#e53935', '#7f0000', s);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(0.6, s * 0.01);
    for (let i = 1; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(x - a / 2 + i * c, y - a / 2); ctx.lineTo(x - a / 2 + i * c, y + a / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - a / 2, y - a / 2 + i * c); ctx.lineTo(x + a / 2, y - a / 2 + i * c); ctx.stroke();
    }
  },
};
