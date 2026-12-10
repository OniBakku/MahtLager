/* Грузовые блоки (полимино) в 2.5D-виде сверху с наклоном камеры.
   Каждая клетка — стилизованный цветной деревянный ящик в стиле чистой векторной
   иллюстрации: тёмная обводка 2px, рамка по периметру, диагональная планка,
   лёгкая текстура досок, гвоздики и объёмная передняя грань (экструзия).
   Только отрисовка — без игровых правил.

   drawCargoPiece(ctx, cells, {
     x, y,            // экранная точка левого верхнего угла клетки [0, 0] (на уровне пола)
     cell, cellH,     // размер клетки по x и по y (cellH < cell — наклон камеры)
     height,          // высота блока в пикселях (видимая передняя грань)
     color, alpha, highlight, locked, label, lift, shadow,
     onlyRow,         // нарисовать только клетки этого ряда (для общего порядка «сверху вниз»
                      // между разными фигурами); подпись тогда рисуйте отдельно drawCargoLabel
   }) */

import { ctx, useCtx, rr, circle, line, font, shade } from './draw_utils.js';

const OUTLINE = '#2B2623';
const LOCKED = '#9AA4AC';

/** Тень фигуры на полу (рисовать до самих блоков, чтобы тени не ложились поверх соседей). */
export function drawCargoShadow(c, cells, o) {
  useCtx(c);
  const off = (o.lift || 0) * 0.5 + o.height * 0.35;
  ctx.save();
  ctx.fillStyle = 'rgba(43,38,35,' + (o.shadowAlpha ?? 0.22) * (o.alpha ?? 1) + ')';
  for (const [x, y] of cells) {
    rr(o.x + x * o.cell + 3 + off * 0.6, o.y + y * o.cellH + 4 + off * 0.3, o.cell - 2, o.cellH - 2, 5);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCargoPiece(c, cells, o) {
  useCtx(c);
  const set = new Set(cells.map(([x, y]) => x + ',' + y));
  const has = (x, y) => set.has(x + ',' + y);
  const cw = o.cell, ch = o.cellH, hgt = o.height, lift = o.lift || 0;
  const base = o.locked ? LOCKED : o.color;
  const frame = shade(base, -0.16), board = shade(base, -0.24), face = shade(base, -0.34), faceDark = shade(base, -0.46);
  const light = shade(base, 0.3);
  const pad = Math.max(1.5, cw * 0.03);
  const lw = Math.max(1.5, Math.min(2, cw * 0.035));          // контур 2px (тоньше на мелких блоках)

  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (o.shadow) drawCargoShadow(c, cells, o);

  // по строкам сверху вниз: нижние ряды перекрывают верхние (передние грани)
  const sorted = cells.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [gx, gy] of sorted) {
    if (o.onlyRow != null && gy !== o.onlyRow) continue;
    const joinL = has(gx - 1, gy), joinR = has(gx + 1, gy), joinU = has(gx, gy - 1), joinD = has(gx, gy + 1);
    // соседние ящики одной фигуры стоят вплотную; зазор — только по внешнему краю фигуры
    const x = o.x + gx * cw + (joinL ? 0 : pad);
    const w = cw - (joinL ? 0 : pad) - (joinR ? 0 : pad);
    const yTop = o.y + gy * ch - hgt - lift + (joinU ? 0 : pad);
    const hTop = ch - (joinU ? 0 : pad) - (joinD ? 0 : pad);
    const rad = Math.max(2, cw * 0.05);

    // передняя грань — доски вертикально (видна, если ниже нет клетки этой же фигуры)
    if (!joinD) {
      const fy = yTop + hTop - rad, fh = hgt + rad;
      const g = ctx.createLinearGradient(0, fy, 0, fy + fh);
      g.addColorStop(0, face); g.addColorStop(1, faceDark);
      ctx.fillStyle = g; rr(x, fy, w, fh, [0, 0, rad, rad]); ctx.fill();
      ctx.strokeStyle = 'rgba(43,38,35,0.45)'; ctx.lineWidth = Math.max(1, lw * 0.6);
      for (let i = 1; i < 3; i++) line(x + w * i / 3, fy + rad + 2, x + w * i / 3, fy + fh - 2);
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw; rr(x, fy, w, fh, [0, 0, rad, rad]); ctx.stroke();
    }

    // верхняя грань: внешняя деревянная рамка
    ctx.fillStyle = frame; rr(x, yTop, w, hTop, rad); ctx.fill();

    // внутренняя панель с досками
    const f = Math.max(4, cw * 0.14);
    const ix = x + f, iy = yTop + f * 0.94, iw = w - f * 2, ih = hTop - f * 1.88;
    if (iw > 4 && ih > 4) {
      ctx.fillStyle = base; ctx.fillRect(ix, iy, iw, ih);
      // стыки досок и лёгкие волокна
      ctx.strokeStyle = board; ctx.lineWidth = Math.max(1, cw * 0.018);
      for (let i = 1; i < 3; i++) line(ix, iy + ih * i / 3, ix + iw, iy + ih * i / 3);
      ctx.strokeStyle = 'rgba(43,38,35,0.12)'; ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const yy = iy + ih * (i + 0.5) / 3, s = ((gx * 7 + gy * 3 + i * 5) % 5) / 5;
        line(ix + iw * (0.08 + s * 0.3), yy, ix + iw * (0.38 + s * 0.3), yy);
      }
      // диагональная усиливающая планка (с обводкой)
      ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
      const diag = (gx + gy) % 2 === 0;
      const ax = diag ? ix : ix + iw, bx = diag ? ix + iw : ix;
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = f * 0.85 + lw * 2; line(ax, iy, bx, iy + ih);
      ctx.strokeStyle = frame; ctx.lineWidth = f * 0.85; line(ax, iy, bx, iy + ih);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(1, f * 0.18);
      line(ax + (diag ? 0 : -1) * f * 0.2, iy - f * 0.2, bx + (diag ? 0 : -1) * f * 0.2, iy + ih - f * 0.2);
      ctx.restore();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = Math.max(1, lw * 0.75); ctx.strokeRect(ix, iy, iw, ih);
    }

    // светлый блик на верхнем и левом крае рамки
    ctx.strokeStyle = light; ctx.lineWidth = Math.max(1, cw * 0.022);
    line(x + rad, yTop + lw * 1.2, x + w - rad, yTop + lw * 1.2);
    line(x + lw * 1.2, yTop + rad, x + lw * 1.2, yTop + hTop - rad);

    // гвоздики по углам рамки
    ctx.fillStyle = OUTLINE;
    const nr = Math.max(1, cw * 0.018), nk = f * 0.5;
    for (const [nx, ny] of [[x + nk, yTop + nk], [x + w - nk, yTop + nk], [x + nk, yTop + hTop - nk], [x + w - nk, yTop + hTop - nk]]) {
      circle(nx, ny, nr); ctx.fill();
    }

    // контур ящика
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw; rr(x, yTop, w, hTop, rad); ctx.stroke();

    // чужой (закреплённый) груз — ремни крест-накрест
    if (o.locked) {
      ctx.strokeStyle = '#3A3532'; ctx.lineWidth = Math.max(3, cw * 0.06);
      line(x + 3, yTop + 3, x + w - 3, yTop + hTop - 3); line(x + w - 3, yTop + 3, x + 3, yTop + hTop - 3);
    }

    if (o.highlight) {
      ctx.strokeStyle = o.highlight; ctx.lineWidth = Math.max(3, cw * 0.06);
      rr(x + 1, yTop + 1, w - 2, hTop - 2, rad); ctx.stroke();
    }
  }

  if (o.label != null && o.onlyRow == null) labelInner(cells, o);
  ctx.restore();
}

/** Число тонн на блоке — табличка-штамп в клетке, ближайшей к центру фигуры. */
export function drawCargoLabel(c, cells, o) {
  useCtx(c);
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1;
  labelInner(cells, o);
  ctx.restore();
}

function labelInner(cells, o) {
  const n = cells.length;
  const mx = cells.reduce((s, c) => s + c[0], 0) / n, my = cells.reduce((s, c) => s + c[1], 0) / n;
  let best = cells[0], bd = Infinity;
  for (const c of cells) { const d = (c[0] - mx) ** 2 + (c[1] - my) ** 2; if (d < bd) { bd = d; best = c; } }
  const cx = o.x + (best[0] + 0.5) * o.cell, cy = o.y + (best[1] + 0.5) * o.cellH - o.height - (o.lift || 0);
  const pw = Math.max(20, o.cell * 0.46), ph = Math.max(18, o.cell * 0.4), r = ph * 0.22;
  const lw = Math.max(1.5, Math.min(2.5, o.cell * 0.035));
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(43,38,35,0.3)'; rr(cx - pw / 2 + 1.5, cy - ph / 2 + 2.5, pw, ph, r); ctx.fill();
  ctx.fillStyle = '#FFF6DC'; rr(cx - pw / 2, cy - ph / 2, pw, ph, r); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw; ctx.stroke();
  // штамповая рамка внутри таблички
  ctx.strokeStyle = 'rgba(43,38,35,0.35)'; ctx.lineWidth = 1;
  const k = Math.max(2.5, ph * 0.12);
  rr(cx - pw / 2 + k, cy - ph / 2 + k, pw - k * 2, ph - k * 2, r * 0.6); ctx.stroke();
  ctx.fillStyle = OUTLINE; ctx.font = font(Math.round(ph * 0.72));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(o.label), cx, cy + ph * 0.04);
}
