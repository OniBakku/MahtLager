/* Отрисовка порта (2.5D: вид сверху с наклоном камеры). Только рисование — правила в port_activity.js.
   Стиль: светлая солнечная дневная палитра, чистая 2D-векторная иллюстрация с чёткими тёмными контурами. */

import { ctx, useCtx, rr, circle, ellipse, line, font, fitFont, drawStar, shade } from '../../../assets/drawers/draw_utils.js';
import { drawCargoPiece, drawCargoShadow, drawCargoLabel } from '../../../assets/drawers/cargo_block.js';
import { t } from '../../core/i18n.js';
import { clamp, lerp, easeInOut } from '../../core/utils.js';
import { LAYOUT as L, TIMINGS as T, shipSlotRect } from './layout.js';

const W = 1600, H = 900;
const BLOCK_H = 0.3;              // высота блока в долях клетки
const OK_FILL = 'rgba(88,154,88,0.42)', OK_LINE = '#2F7A3A';
const BAD_FILL = 'rgba(201,74,56,0.42)', BAD_LINE = '#A8321F';

/* Палитра сцены */
const C = {
  outline: '#2B2623', ink: '#3A3532',
  water: '#4FA8C8', waterLight: '#7CC6DF', foam: '#FFFFFF',
  concrete: '#C8CDD0', concreteLight: '#D6DADE', concreteEdge: '#A9B1B6',
  safety: '#F2B705',
  hull: '#3B5875', waterline: '#D95338', deck: '#8FA3B5',
  containerRib: '#A84928', floor: '#B8C0C6', floorCell: '#C3CAD0', floorLine: '#8B959C',
  fitting: '#E4E7E9',
  crane: '#F4B41A', craneDark: '#C98E0B',
  steel: '#8A949B', steelDark: '#5E676E',
};

/* ===================== вода и пирс ===================== */
function drawWater(A) {
  const g = ctx.createLinearGradient(0, 0, L.quayX, 0);
  g.addColorStop(0, '#4AA2C3'); g.addColorStop(1, '#58B0CE');
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.quayX, H);
  // мягкие светлые волны
  ctx.strokeStyle = C.waterLight; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const y = ((i * 61 + A.time * 18) % (H + 40)) - 20, x = (i * 97) % 250 + 6;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 12, y - 6, x + 24, y); ctx.quadraticCurveTo(x + 36, y + 6, x + 48, y); ctx.stroke();
  }
  // солнечные блики
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 10; i++) {
    const y = ((i * 89 + A.time * 12) % (H + 20)) - 10, x = (i * 53) % 240 + 20;
    rr(x, y, 14 + (i % 3) * 6, 3, 1.5); ctx.fill();
  }
  // белая пена у причальной стенки
  ctx.fillStyle = C.foam;
  for (let y = -10; y < H + 20; y += 22) {
    const k = Math.sin(A.time * 2.2 + y * 0.09);
    ellipse(L.quayX - 10 - k * 2, y, 9 + k * 2.5, 11, 0); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let y = 0; y < H + 20; y += 31) {
    const k = Math.sin(A.time * 1.7 + y * 0.13);
    circle(L.quayX - 24 - k * 3, y + 6, 4 + k * 1.5); ctx.fill();
  }
}

function drawQuay() {
  ctx.fillStyle = C.concrete; ctx.fillRect(L.quayX, 0, W - L.quayX, H);
  // бетонные плиты в шахматном порядке, светлые чередуются с основным тоном
  let i = 0;
  for (let x = L.quayX + 24; x < W; x += 130) {
    let j = 0;
    for (let y = 70; y < H; y += 110) {
      if ((i + j) % 2 === 0) { ctx.fillStyle = C.concreteLight; ctx.fillRect(x, y, 130, 110); }
      j++;
    }
    i++;
  }
  ctx.strokeStyle = 'rgba(58,53,50,0.12)'; ctx.lineWidth = 2;
  for (let x = L.quayX + 24; x < W; x += 130) line(x, 70, x, H);
  for (let y = 70; y < H; y += 110) line(L.quayX + 24, y, W, y);

  // кромка причала: бетонный бортик, жёлтая и белая разметка безопасности
  ctx.fillStyle = C.concreteEdge; ctx.fillRect(L.quayX - 6, 0, 18, H);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; line(L.quayX - 6, 0, L.quayX - 6, H);
  ctx.fillStyle = C.safety; ctx.fillRect(L.quayX + 14, 0, 6, H);
  ctx.fillStyle = '#FFFFFF';
  for (let y = 80; y < H; y += 40) ctx.fillRect(L.quayX + 23, y, 3, 22);

  // резиновые отбойники
  for (let y = 130; y < H; y += 150) {
    ctx.fillStyle = '#3A3532'; rr(L.quayX - 14, y, 12, 46, 5); ctx.fill();
  }
  // швартовые тумбы
  for (let y = 200; y < H; y += 150) {
    const bx = L.quayX + 4, by = y;
    ctx.fillStyle = 'rgba(43,38,35,0.2)'; ellipse(bx + 4, by + 5, 11, 9); ctx.fill();
    ctx.fillStyle = '#4A535A'; circle(bx, by, 10); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#6B757C'; circle(bx - 1.5, by - 1.5, 5.5); ctx.fill();
  }

  // рельсы портального крана
  for (const x of [L.rails.left, L.rails.right]) {
    ctx.fillStyle = 'rgba(58,53,50,0.12)'; ctx.fillRect(x - 11, 70, 22, H);
    ctx.strokeStyle = C.steelDark; ctx.lineWidth = 4;
    line(x - 6, 70, x - 6, H); line(x + 6, 70, x + 6, H);
    ctx.strokeStyle = '#E3E6E8'; ctx.lineWidth = 1.5;
    line(x - 7, 70, x - 7, H); line(x + 5, 70, x + 5, H);
  }
}

/* ===================== корабль ===================== */
function drawClosedContainer(x, y, w, h, color, opts = {}) {
  const face = Math.max(5, Math.min(w, h) * 0.12);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(43,38,35,0.22)'; rr(x + 4, y + 6, w, h, 4); ctx.fill();
  ctx.fillStyle = shade(color, -0.3); rr(x, y + face, w, h, 4); ctx.fill();            // передняя грань
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = color; rr(x, y, w, h - face * 0.2, 4); ctx.fill();                    // крыша
  ctx.strokeStyle = shade(color, -0.24); ctx.lineWidth = Math.max(1.5, w * 0.02);
  const vertical = h > w;
  const n = Math.max(4, Math.round((vertical ? h : w) / 12));
  for (let i = 1; i < n; i++) {
    if (vertical) line(x + 4, y + h * i / n, x + w - 4, y + h * i / n);
    else line(x + w * i / n, y + 4, x + w * i / n, y + h - 4);
  }
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; rr(x, y, w, h - face * 0.2, 4); ctx.stroke();
  const k = Math.max(4, Math.min(w, h) * 0.09);
  for (const [cx, cy] of [[x, y], [x + w - k, y], [x, y + h - k - face * 0.2], [x + w - k, y + h - k - face * 0.2]]) {
    ctx.fillStyle = C.fitting; rr(cx, cy, k, k, 1.5); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 1; ctx.stroke();
  }
  if (opts.label) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(opts.label, w * 0.8, Math.min(34, h * 0.3));
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(43,38,35,0.6)'; ctx.strokeText(opts.label, x + w / 2, y + h / 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fillText(opts.label, x + w / 2, y + h / 2);
  }
  ctx.restore();
}

/** Контур корпуса с носом вверху; d — отступ внутрь (ватерлиния → борт → палуба). */
function hullPath(x, y, w, h, d = 0) {
  x += d; y += d; w -= d * 2; h -= d * 2;
  const r = Math.max(8, 24 - d);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.bezierCurveTo(x + w * 0.95, y + 40, x + w, y + 120, x + w, y + 190);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + 190);
  ctx.bezierCurveTo(x, y + 120, x + w * 0.05, y + 40, x + w / 2, y);
  ctx.closePath();
}

function drawShip(A) {
  const s = L.ship, x = s.x, y = s.y, w = s.w, h = s.h;
  ctx.save();
  ctx.lineJoin = 'round';
  // мягкая тень в воде
  ctx.fillStyle = 'rgba(30,80,110,0.28)'; hullPath(x + 8, y + 10, w, h); ctx.fill();
  // оранжево-красная ватерлиния → сине-серый корпус → светлая палуба
  ctx.fillStyle = C.waterline; hullPath(x, y, w, h); ctx.fill();
  ctx.fillStyle = C.hull; hullPath(x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; hullPath(x, y, w, h, 9); ctx.stroke();
  ctx.fillStyle = C.deck; hullPath(x, y, w, h, 16); ctx.fill();
  ctx.save(); hullPath(x, y, w, h, 16); ctx.clip();
  ctx.strokeStyle = 'rgba(43,38,35,0.12)'; ctx.lineWidth = 2;
  for (let yy = y + 40; yy < y + h; yy += 26) line(x, yy, x + w, yy);
  ctx.restore();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; hullPath(x, y, w, h, 16); ctx.stroke();
  ctx.lineWidth = 4; hullPath(x, y, w, h); ctx.stroke();
  // кнехты на палубе у носа
  for (const bx of [x + w / 2 - 34, x + w / 2 + 34]) {
    ctx.fillStyle = '#4A535A'; circle(bx, y + 62, 7); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();

  // табличка прогресса смены
  const n = A.shipped.length, m = A.stage.containers;
  const px = x + 34, py = y + 92, pw = w - 68, ph = 120;
  ctx.fillStyle = 'rgba(43,38,35,0.22)'; rr(px + 3, py + 4, pw, ph, 14); ctx.fill();
  ctx.fillStyle = '#FFFBEA'; rr(px, py, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = C.outline; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font(44); ctx.fillText(n + '/' + m, px + pw / 2, py + 34);
  const words = t('port.loaded', { n, m }).replace(/^\s*\S+\s*/, '');   // «контейнеров погружено»
  fitFont(words, pw - 16, 17); ctx.fillText(words, px + pw / 2, py + 72);
  // полоска прогресса
  ctx.fillStyle = '#DDE2E5'; rr(px + 12, py + ph - 26, pw - 24, 12, 6); ctx.fill();
  if (n > 0) { ctx.fillStyle = '#589A58'; rr(px + 12, py + ph - 26, (pw - 24) * n / m, 12, 6); ctx.fill(); }
  ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; rr(px + 12, py + ph - 26, pw - 24, 12, 6); ctx.stroke();

  // 8 слотов: 2 ряда по 4
  for (let i = 0; i < 8; i++) {
    const r = shipSlotRect(i);
    const sh = A.shipped[i];
    if (sh) {
      drawClosedContainer(r.x, r.y, r.w, r.h, sh.color);
      ctx.fillStyle = sh.ok ? '#3E8E4A' : '#C94A38'; circle(r.x + r.w - 12, r.y + 12, 13); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'round';
      if (sh.ok) { ctx.beginPath(); ctx.moveTo(r.x + r.w - 18, r.y + 12); ctx.lineTo(r.x + r.w - 13, r.y + 17); ctx.lineTo(r.x + r.w - 5, r.y + 7); ctx.stroke(); }
      else { line(r.x + r.w - 17, r.y + 7, r.x + r.w - 7, r.y + 17); line(r.x + r.w - 7, r.y + 7, r.x + r.w - 17, r.y + 17); }
    } else {
      const next = i === A.shipped.length && i < m;
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(r.x, r.y, r.w, r.h, 6); ctx.fill();
      ctx.strokeStyle = next ? 'rgba(242,183,5,' + (0.65 + 0.35 * Math.sin(A.time * 5)) + ')' : 'rgba(43,38,35,0.55)';
      ctx.lineWidth = next ? 4 : 2.5; ctx.setLineDash([9, 6]); rr(r.x, r.y, r.w, r.h, 6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(43,38,35,0.4)'; ctx.font = font(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), r.x + r.w / 2, r.y + r.h / 2);
    }
  }
  // белая капитанская рубка на корме
  const bx = x + 46, by = y + h - 104, bw = w - 92, bh = 70;
  ctx.fillStyle = 'rgba(43,38,35,0.22)'; rr(bx + 4, by + 6, bw, bh, 8); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; rr(bx, by, bw, bh, 8); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = C.waterLight; rr(bx + 12 + i * (bw - 24) / 5, by + 12, (bw - 24) / 5 - 6, 16, 3); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = C.outline; fitFont(t('port.ship'), bw - 16, 15); ctx.textAlign = 'center'; ctx.fillText(t('port.ship'), bx + bw / 2, by + 50);
}

/* ===================== контейнер ===================== */
/** Угловой фитинг контейнера: светлая литая коробка с овальным отверстием. */
function fitting(x, y, w, h) {
  ctx.fillStyle = C.fitting; rr(x, y, w, h, 3); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = C.ink; ellipse(x + w / 2, y + h / 2, w * 0.22, h * 0.16); ctx.fill();
}

function drawContainer(A) {
  const g = A.geo, off = A.slideOffset();
  const x = g.x, y = g.y + off, Wc = g.w, Hc = g.h, cell = g.cell, ch = g.cellH;
  const wall = Math.round(cell * 0.42), th = 16;
  const col = A.containerColor;
  const rib = col === '#D96B43' ? C.containerRib : shade(col, -0.24);
  ctx.save();
  ctx.lineJoin = 'round';

  // тень и пол (светло-серый)
  ctx.fillStyle = 'rgba(43,38,35,0.2)'; rr(x - th + 10, y - wall - th + 14, Wc + th * 2, Hc + wall + th + 38, 10); ctx.fill();
  ctx.fillStyle = C.floor; ctx.fillRect(x, y, Wc, Hc);

  // секции
  if (A.stage.sections) {
    const half = g.cols / 2;
    ctx.fillStyle = 'rgba(63,124,172,0.22)'; ctx.fillRect(x, y, half * cell, Hc);
    ctx.fillStyle = 'rgba(201,74,56,0.2)'; ctx.fillRect(x + half * cell, y, Wc - half * cell, Hc);
  }

  // чёткая сетка ячеек
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
    rr(x + c * cell + 4, y + r * ch + 4, cell - 8, ch - 8, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
    ctx.strokeStyle = C.floorLine; ctx.lineWidth = 2; ctx.stroke();
  }

  // задняя стенка (внутренняя гофрированная грань)
  ctx.fillStyle = shade(col, -0.08); ctx.fillRect(x, y - wall, Wc, wall);
  for (let xx = x + 12; xx < x + Wc - 4; xx += 18) {
    ctx.strokeStyle = rib; ctx.lineWidth = 4; line(xx, y - wall + 4, xx, y - 3);
    ctx.strokeStyle = shade(col, 0.18); ctx.lineWidth = 1.5; line(xx + 3.5, y - wall + 5, xx + 3.5, y - 4);
  }
  ctx.fillStyle = 'rgba(43,38,35,0.18)'; ctx.fillRect(x, y - 6, Wc, 6);            // тень у основания стенки
  // кромки: верх задней стенки и боковые борта
  ctx.fillStyle = shade(col, 0.12);
  ctx.fillRect(x - th, y - wall - th, Wc + th * 2, th);
  ctx.fillRect(x - th, y - wall - th, th, Hc + wall + th);
  ctx.fillRect(x + Wc, y - wall - th, th, Hc + wall + th);
  ctx.strokeStyle = rib; ctx.lineWidth = 2;
  for (let yy = y - wall + 10; yy < y + Hc - wall; yy += 18) { line(x - th + 3, yy, x - 3, yy); line(x + Wc + 3, yy, x + Wc + th - 3, yy); }
  ctx.fillStyle = rib;
  ctx.fillRect(x - th, y + Hc - wall, th, wall + 2);                       // торцы бортов спереди
  ctx.fillRect(x + Wc, y + Hc - wall, th, wall + 2);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5;
  ctx.strokeRect(x - th, y - wall - th, Wc + th * 2, Hc + wall + th + 2);  // внешний контур
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y - wall, Wc, Hc + wall);                              // внутренний контур
  line(x, y, x + Wc, y);

  // номера столбцов и строк — удобно считать стороны
  ctx.fillStyle = C.outline; ctx.font = font(Math.round(Math.min(26, cell * 0.24))); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let c = 0; c < g.cols; c++) ctx.fillText(String(c + 1), x + (c + 0.5) * cell, y - wall - th - 16);
  for (let r = 0; r < g.rows; r++) ctx.fillText(String(r + 1), x - th - 18, y + (r + 0.5) * ch);

  // перегородка между секциями
  if (A.stage.sections) {
    const dx = x + g.cols / 2 * cell;
    ctx.fillStyle = C.ink; ctx.fillRect(dx - 6, y - 12, 12, Hc + 12);
    ctx.save(); ctx.beginPath(); ctx.rect(dx - 5, y - 12, 10, Hc + 12); ctx.clip();
    ctx.fillStyle = C.safety;
    for (let yy = y - 20; yy < y + Hc; yy += 24) { ctx.beginPath(); ctx.moveTo(dx - 6, yy); ctx.lineTo(dx + 6, yy - 10); ctx.lineTo(dx + 6, yy + 2); ctx.lineTo(dx - 6, yy + 12); ctx.fill(); }
    ctx.restore();
    ctx.font = font(Math.round(Math.min(20, wall * 0.42)));
    for (const [txt, cx, colr] of [[t('port.left'), x + Wc / 4, '#3F7CAC'], [t('port.right'), x + Wc * 3 / 4, '#C94A38']]) {
      const tw = ctx.measureText(txt).width + 18;
      ctx.fillStyle = colr; rr(cx - tw / 2, y - wall / 2 - 13, tw, 26, 13); ctx.fill();
      ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillText(txt, cx, y - wall / 2 + 1);
    }
  }
  ctx.restore();

  // блоки в контейнере
  const hl = !A.held && A.aim && A.aim.where === 'cont' ? A.aim.piece : null;
  drawPieces(A.cont, { x, y, cell, cellH: ch, height: cell * BLOCK_H }, hl, A.time);

  // подсветка целевых клеток для груза на магните
  if (A.held && A.aim && A.aim.where === 'cont') drawAimCells(A.aim, { x, y, cell, cellH: ch });

  // низкий передний борт с фигурным вырезом: занижен по всей ширине пола и не перекрывает нижний ряд
  ctx.save();
  ctx.lineJoin = 'round';
  const fy = y + Hc + 2, bot = y + Hc + 24;
  const lip = () => {
    ctx.beginPath();
    ctx.moveTo(x - th, y + Hc - 10);
    ctx.quadraticCurveTo(x - th + 2, fy, x + 10, fy);
    ctx.lineTo(x + Wc - 10, fy);
    ctx.quadraticCurveTo(x + Wc + th - 2, fy, x + Wc + th, y + Hc - 10);
    ctx.lineTo(x + Wc + th, bot); ctx.lineTo(x - th, bot); ctx.closePath();
  };
  ctx.fillStyle = shade(col, 0.1); lip(); ctx.fill();
  ctx.fillStyle = rib; ctx.fillRect(x - th, fy + 10, Wc + th * 2, bot - fy - 10);   // гофрированная лицевая грань
  ctx.strokeStyle = shade(col, -0.42); ctx.lineWidth = 2;
  for (let xx = x + 8; xx < x + Wc; xx += 18) line(xx, fy + 12, xx, bot - 2);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; lip(); ctx.stroke();
  ctx.lineWidth = 2; line(x - th, fy + 10, x + Wc + th, fy + 10);
  // угловые стойки и объёмные фитинги
  for (const cx of [x - th, x + Wc]) {
    ctx.fillStyle = rib; ctx.fillRect(cx, y + Hc - wall + 2, th, wall + 22);
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.strokeRect(cx, y + Hc - wall + 2, th, wall + 22);
    fitting(cx - 1, bot - 16, th + 2, 17);
    fitting(cx - 1, y - wall - th - 1, th + 2, th + 2);
  }
  ctx.restore();
}

/** Блоки сетки: сначала все тени, затем ряды сверху вниз (общий порядок для всех фигур), затем числа. */
function drawPieces(grid, geo, highlightPiece, time) {
  const list = grid.list();
  const base = p => ({
    x: geo.x + p.pos.c * geo.cell, y: geo.y + p.pos.r * geo.cellH,
    cell: geo.cell, cellH: geo.cellH, height: geo.height,
    color: p.color, locked: p.locked, label: p.mass,
    highlight: p === highlightPiece ? 'rgba(255,235,59,' + (0.75 + 0.25 * Math.sin(time * 8)) + ')' : null,
  });
  for (const p of list) drawCargoShadow(ctx, p.cells, base(p));
  for (let r = 0; r < grid.rows; r++) {
    for (const p of list) {
      const rel = r - p.pos.r;
      if (p.cells.some(cc => cc[1] === rel)) drawCargoPiece(ctx, p.cells, { ...base(p), onlyRow: rel });
    }
  }
  for (const p of list) drawCargoLabel(ctx, p.cells, base(p));
  useCtx(ctx);
}

function drawAimCells(aim, geo) {
  ctx.save();
  ctx.lineWidth = 4;
  for (const [c, r] of aim.cells) {
    rr(geo.x + c * geo.cell + 3, geo.y + r * geo.cellH + 3, geo.cell - 6, geo.cellH - 6, 8);
    ctx.fillStyle = aim.ok ? OK_FILL : BAD_FILL; ctx.fill();
    ctx.strokeStyle = aim.ok ? OK_LINE : BAD_LINE; ctx.stroke();
  }
  ctx.restore();
}

/* ===================== площадка сортировки ===================== */
function drawYard(A) {
  const g = A.yardGeo;
  ctx.fillStyle = 'rgba(43,38,35,0.1)'; rr(g.x - 12, g.y - 8, g.w + 28, g.h + 26, 14); ctx.fill();
  ctx.fillStyle = C.concreteLight; rr(g.x - 10, g.y - 10, g.w + 20, g.h + 20, 12); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  // жёлтая разметка безопасности по периметру и белая внутренняя линия
  ctx.strokeStyle = C.safety; ctx.lineWidth = 6; ctx.setLineDash([22, 12]);
  rr(g.x - 5, g.y - 5, g.w + 10, g.h + 10, 9); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; rr(g.x - 0.5, g.y - 0.5, g.w + 1, g.h + 1, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(58,53,50,0.2)'; ctx.lineWidth = 1.5;
  for (let c = 1; c < g.cols; c++) line(g.x + c * g.cell, g.y, g.x + c * g.cell, g.y + g.h);
  for (let r = 1; r < g.rows; r++) line(g.x, g.y + r * g.cellH, g.x + g.w, g.y + r * g.cellH);
  ctx.fillStyle = C.outline; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  fitFont(t('port.yard'), g.w, 20); ctx.fillText(t('port.yard'), g.x + g.w / 2, g.y - 26);

  const hl = !A.held && A.aim && A.aim.where === 'yard' ? A.aim.piece : null;
  drawPieces(A.yard, { x: g.x, y: g.y, cell: g.cell, cellH: g.cellH, height: g.cell * BLOCK_H }, hl, A.time);
  if (A.held && A.aim && A.aim.where === 'yard') drawAimCells(A.aim, g);
}

/* ===================== кран и магнит ===================== */
function drawHeld(A) {
  const p = A.held;
  if (!p) return;
  const m = A.magnet;
  const cell = lerp(A.yardGeo.cell, A.geo.cell, clamp(A.heldScale, 0, 1));
  const cellH = cell * L.tilt;
  const o = {
    x: m.x - cell / 2, y: m.y - cellH / 2, cell, cellH, height: cell * BLOCK_H,
    lift: L.carryLift, color: p.color, label: p.mass, shadow: true, shadowAlpha: 0.22, alpha: 0.9,
    highlight: A.aim ? (A.aim.ok ? OK_LINE : BAD_LINE) : null,
  };
  drawCargoPiece(ctx, p.cells, o);
  useCtx(ctx);
}

/** Мягкая тень магнита на полу под точкой прицела (рисуется до груза и крана). */
function drawMagnetShadow(A) {
  const m = A.magnet;
  ctx.fillStyle = 'rgba(43,38,35,0.16)'; ellipse(m.x + 12, m.y + 6, 40, 17); ctx.fill();
  ctx.fillStyle = 'rgba(43,38,35,0.1)'; ellipse(m.x + 12, m.y + 6, 54, 23); ctx.fill();
}

function drawCrane(A) {
  const m = A.magnet, beamY = m.y - L.beamLift, magY = m.y - L.magnetLift;
  const yellow = C.crane, edge = C.ink;
  ctx.save();
  ctx.lineJoin = 'round';

  // прицел на земле (когда магнит пуст)
  if (!A.held) {
    ctx.strokeStyle = 'rgba(43,38,35,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.setLineDash([6, 5]);
    circle(m.x, m.y, 16); ctx.stroke(); ctx.setLineDash([]);
    line(m.x - 24, m.y, m.x - 10, m.y); line(m.x + 10, m.y, m.x + 24, m.y);
    line(m.x, m.y - 24 * L.tilt, m.x, m.y - 10); line(m.x, m.y + 10, m.x, m.y + 24 * L.tilt);
  }

  // опоры портала на рельсах
  for (const x of [L.rails.left, L.rails.right]) {
    ctx.fillStyle = '#4A535A'; rr(x - 22, m.y - 12, 44, 24, 6); ctx.fill();          // тележка-ходовая
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.ink; for (const dx of [-14, 14]) { circle(x + dx, m.y, 4); ctx.fill(); }
    ctx.fillStyle = yellow; ctx.strokeStyle = edge; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 14, m.y - 6); ctx.lineTo(x - 8, beamY); ctx.lineTo(x + 8, beamY); ctx.lineTo(x + 14, m.y - 6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.craneDark; ctx.lineWidth = 2;                                    // раскосы опоры
    for (let yy = beamY + 18, i = 0; yy < m.y - 20; yy += 22, i++) line(x - 7, yy, x + 7, yy + 11);
  }

  // тросы и круглый электромагнит
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  line(m.x - 8, beamY + 10, m.x - 10, magY - 10); line(m.x + 8, beamY + 10, m.x + 10, magY - 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
  line(m.x - 9, beamY + 12, m.x - 11, magY - 12); line(m.x + 7, beamY + 12, m.x + 9, magY - 12);
  const active = !!A.held;
  if (active || m.pulse > 0) {
    ctx.fillStyle = 'rgba(124,198,223,' + (0.35 + 0.15 * Math.sin(A.time * 12) + m.pulse * 0.3) + ')';
    ellipse(m.x, magY + 8, 48, 21); ctx.fill();
  }
  ctx.fillStyle = '#4A535A'; ellipse(m.x, magY + 6, 34, 14); ctx.fill();              // бок цилиндра
  ctx.fillRect(m.x - 34, magY - 6, 68, 12);
  ctx.fillStyle = C.waterline; ctx.fillRect(m.x - 34, magY - 2, 68, 5);
  ctx.strokeStyle = edge; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(m.x - 34, magY - 6); ctx.lineTo(m.x - 34, magY + 6);
  ctx.ellipse(m.x, magY + 6, 34, 14, 0, Math.PI, 0, true); ctx.lineTo(m.x + 34, magY - 6); ctx.stroke();
  ctx.fillStyle = '#B4BDC4'; ellipse(m.x, magY - 6, 34, 14); ctx.fill();               // верхняя крышка
  ctx.stroke();
  ctx.strokeStyle = '#8A949B'; ctx.lineWidth = 1.5; ellipse(m.x, magY - 6, 24, 9.5); ctx.stroke();
  ctx.fillStyle = yellow; ellipse(m.x, magY - 6, 11, 5); ctx.fill();                  // проушина
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();

  // балка портала — решётчатая ферма с тёмным контуром: сквозь неё видны клетки и блоки
  const bx0 = L.rails.left - 26, bx1 = L.rails.right + 26;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = 'rgba(43,38,35,0.18)'; ctx.lineWidth = 6;
  line(bx0, beamY + 20, bx1, beamY + 20);                                   // тень нижнего пояса
  const truss = (lw) => {
    ctx.lineWidth = lw + 3;
    for (let x = bx0, i = 0; x < bx1 - 24; x += 24, i++) line(x, i % 2 ? beamY - 9 : beamY + 9, x + 24, i % 2 ? beamY + 9 : beamY - 9);
  };
  ctx.strokeStyle = edge; truss(3);                                          // контур раскосов
  ctx.strokeStyle = yellow; truss(0);
  for (const yy of [beamY - 11, beamY + 11]) {                              // пояса фермы
    ctx.strokeStyle = edge; ctx.lineWidth = 9; line(bx0, yy, bx1, yy);
    ctx.strokeStyle = yellow; ctx.lineWidth = 5; line(bx0, yy, bx1, yy);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.2; line(bx0, yy - 1.5, bx1, yy - 1.5);
  }
  // тележка на балке: рама, лебёдка и четыре колеса по углам
  ctx.fillStyle = C.ink; rr(m.x - 36, beamY - 20, 72, 40, 7); ctx.fill();
  ctx.fillStyle = yellow; rr(m.x - 30, beamY - 15, 60, 30, 5); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8A949B'; rr(m.x - 18, beamY - 6, 36, 12, 6); ctx.fill();          // барабан лебёдки
  ctx.stroke();
  ctx.strokeStyle = '#5E676E'; ctx.lineWidth = 1.5;
  for (let i = -12; i <= 12; i += 6) line(m.x + i, beamY - 5, m.x + i, beamY + 5);
  ctx.fillStyle = '#5E676E';
  for (const [dx, dy] of [[-30, -20], [24, -20], [-30, 14], [24, 14]]) { rr(m.x + dx, beamY + dy, 6, 6, 1.5); ctx.fill(); }
  ctx.restore();
}

/* ===================== перенос на корабль ===================== */
function drawShipping(A) {
  if (A.phase !== 'ship') return;
  const g = A.geo, k = easeInOut(clamp(A.phaseT / T.ship, 0, 1));
  const from = { x: g.x - 16, y: g.y - 16, w: g.w + 32, h: g.h + 40 };
  const to = shipSlotRect(A.shipped.length);
  const r = { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k), w: lerp(from.w, to.w, k), h: lerp(from.h, to.h, k) };
  const lift = Math.sin(Math.PI * k) * 110;
  ctx.fillStyle = 'rgba(43,38,35,' + (0.22 * (1 - Math.sin(Math.PI * k) * 0.5)) + ')';
  rr(r.x + 10, r.y + 14, r.w, r.h, 8); ctx.fill();
  const cx = r.x + r.w / 2;
  ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
  line(cx - 10, 70, r.x + r.w * 0.2, r.y - lift); line(cx + 10, 70, r.x + r.w * 0.8, r.y - lift);
  drawClosedContainer(r.x, r.y - lift, r.w, r.h, A.containerColor,
    { label: t('port.tons', { n: g.cols * g.rows }) });
  ctx.fillStyle = C.crane; rr(cx - 40, 62, 80, 16, 5); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke();
}

/* ===================== подсказка и HUD ===================== */
function drawHint(A) {
  const h = A.hint;
  if (!h) return;
  const a = Math.min(1, h.t * 6, (h.dur - h.t) * 4);
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  fitFont(h.text, 760, 24);
  const tw = ctx.measureText(h.text).width + 40;
  const cx = L.containerArea.x + L.containerArea.w / 2 + 80, y = 84;
  ctx.fillStyle = 'rgba(43,38,35,0.22)'; rr(cx - tw / 2 + 3, y + 4, tw, 46, 23); ctx.fill();
  ctx.fillStyle = '#FFFBEA'; rr(cx - tw / 2, y, tw, 46, 23); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = C.outline; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(h.text, cx, y + 24);
  ctx.restore();
}

function drawHUD(A) {
  const h = L.hudHeight;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#4686B6'); g.addColorStop(1, '#3B729C');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  // жёлто-тёмная полоса безопасности по нижнему краю панели
  ctx.fillStyle = C.safety; ctx.fillRect(0, h - 2, W, 6);
  ctx.save(); ctx.beginPath(); ctx.rect(0, h - 2, W, 6); ctx.clip();
  ctx.fillStyle = C.ink;
  for (let x = -10; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, h + 4); ctx.lineTo(x + 8, h - 2); ctx.lineTo(x + 16, h - 2); ctx.lineTo(x + 8, h + 4); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = 'rgba(43,38,35,0.2)'; ctx.fillRect(0, h + 4, W, 3);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  const title = t('port.hudTitle', { n: A.stageIndex + 1 });
  fitFont(title, 440, 28); ctx.fillText(title, 24, h / 2 + 1);

  const sp = 1 + A.hudPulse * 0.25;
  ctx.save(); ctx.translate(510, h / 2); ctx.scale(sp, sp); drawStar(0, 0, 20, '#ffd740', '#c79100'); ctx.restore();
  ctx.fillStyle = A.hudPulse > 0.1 ? '#ffd740' : '#fff';
  const pts = t('points', { n: A.points });
  fitFont(pts, 220, 28); ctx.fillText(pts, 542, h / 2 + 1);

  const m = A.stage.containers;
  drawClosedContainer(790, h / 2 - 13, 40, 26, '#D96B43');
  ctx.fillStyle = '#fff';
  const tt = t('port.container', { n: Math.min(A.index + 1, m), m });
  fitFont(tt, 280, 28); ctx.fillText(tt, 844, h / 2 + 1);

  const x0 = 1150, x1 = 1500, segW = (x1 - x0) / m;
  for (let i = 0; i < m; i++) {
    let col = 'rgba(255,255,255,0.25)';
    if (i < A.history.length) col = A.history[i] ? '#6DBE5E' : '#E0604A';
    else if (i === A.index) col = 'rgba(242,183,5,' + (0.55 + 0.4 * Math.sin(A.time * 5)) + ')';
    ctx.fillStyle = col; rr(x0 + i * segW + 2, h / 2 - 10, segW - 4, 20, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(43,38,35,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

/* ===================== кадр ===================== */
export function renderPort(A) {
  useCtx(A.ctx);
  drawWater(A);
  drawQuay();
  drawShip(A);
  drawYard(A);
  if (A.phase !== 'ship' && A.phase !== 'done') drawContainer(A);
  drawMagnetShadow(A);
  drawHeld(A);
  drawCrane(A);
  drawShipping(A);
  A.fx.drawParticles(ctx);
  A.fx.drawFloaters(ctx);
  useCtx(A.ctx);
  drawHint(A);
  drawHUD(A);
}

/* ===================== накладная (в калькуляторе) ===================== */
/** Рисует задание: цветные блоки с массами, «4 × 5 = ?» или «20 − 7 = ?» и окошко ответа. */
export function drawQuestion(c, w, h, q, value, time) {
  useCtx(c);
  ctx.fillStyle = '#f3f6fb'; ctx.fillRect(0, 0, w, h);
  if (!q) return;
  const chips = grp => grp.flatMap((b, i) => (i ? [{ k: 'op', s: '+' }] : []).concat({ k: 'chip', n: b.mass, color: b.color }));
  const tail = [{ k: 'op', s: '=' }, { k: 'box' }];
  let variantsList;
  if (q.kind === 'area') variantsList = [[[{ k: 'num', n: q.a }, { k: 'op', s: '×' }, { k: 'num', n: q.b }, ...tail]]];
  else if (q.kind === 'remain') variantsList = [[[{ k: 'num', n: q.a }, { k: 'op', s: '−' }, { k: 'chip', n: q.b, color: '#9AA4AC' }, ...tail]]];
  else {
    const groups = q.groups.filter(g => g.length);
    if (groups.length > 1) {
      const wrap = g => [{ k: 'paren', s: '(' }, ...chips(g), { k: 'paren', s: ')' }];
      variantsList = [
        [[...wrap(groups[0]), { k: 'op', s: '+' }, ...wrap(groups[1]), ...tail]],               // одной строкой
        [[...wrap(groups[0]), { k: 'op', s: '+' }], [...wrap(groups[1]), ...tail]],             // секция на строку
      ];
    } else variantsList = [[[...chips(groups[0] || []), ...tail]]];
  }

  const widthOf = (tk, s) => tk.k === 'chip' ? s : tk.k === 'op' ? s * 0.62 : tk.k === 'paren' ? s * 0.3
    : tk.k === 'box' ? s * 1.7 : (ctx.font = font(Math.round(s * 1.05)), ctx.measureText(String(tk.n)).width + 6);
  const lineW = (tokens, s) => tokens.reduce((sum, tk) => sum + widthOf(tk, s), 0) + s * 0.1 * (tokens.length - 1);
  const fit = lines => {
    let s = Math.min(78, (h - 12) / lines.length / 1.12);
    while (s > 22 && lines.some(l => lineW(l, s) > w - 30)) s -= 2;
    return s;
  };
  // выбираем раскладку с самыми крупными блоками
  let lines = variantsList[0], s = fit(lines);
  for (const v of variantsList.slice(1)) { const sv = fit(v); if (sv > s + 4) { lines = v; s = sv; } }

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lineH = h / lines.length;
  lines.forEach((tokens, li) => {
    let x = (w - lineW(tokens, s)) / 2;
    if (lines.length > 1) x = li === 0 ? 16 : w - 16 - lineW(tokens, s);   // «лесенка»: вторая строка прижата вправо
    const cy = lineH * (li + 0.5);
    for (const tk of tokens) {
      const tw = widthOf(tk, s);
      drawToken(tk, x, cy, s, tw, h / lines.length, value, time);
      x += tw + s * 0.1;
    }
  });
}

function drawToken(tk, x, cy, s, tw, rowH, value, time) {
  if (tk.k === 'chip') {
    const bx = x, by = cy - s / 2;
    // маленький деревянный ящик: экструзия, рамка, табличка с числом
    const rd = s * 0.1;
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(43,38,35,0.2)'; rr(bx + 2, by + 4, s, s, rd); ctx.fill();
    ctx.fillStyle = shade(tk.color, -0.36); rr(bx, by + s * 0.1, s, s * 0.9, rd); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = shade(tk.color, -0.16); rr(bx, by, s, s * 0.86, rd); ctx.fill();
    const f = s * 0.13;
    ctx.fillStyle = tk.color; ctx.fillRect(bx + f, by + f, s - f * 2, s * 0.86 - f * 2);
    ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.strokeRect(bx + f, by + f, s - f * 2, s * 0.86 - f * 2);
    ctx.lineWidth = 2; rr(bx, by, s, s * 0.86, rd); ctx.stroke();
    const pw = s * 0.56, ph = s * 0.46, py = by + s * 0.43 - ph / 2;
    ctx.fillStyle = '#FFF6DC'; rr(bx + (s - pw) / 2, py, pw, ph, ph * 0.2); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = font(Math.round(ph * 0.78)); ctx.fillStyle = C.outline;
    ctx.fillText(String(tk.n), bx + s / 2, by + s * 0.43 + ph * 0.04);
  } else if (tk.k === 'op' || tk.k === 'paren') {
    ctx.fillStyle = '#2B2623'; ctx.font = font(Math.round(s * (tk.k === 'paren' ? 0.95 : 0.8)));
    ctx.fillText(tk.s, x + tw / 2, cy);
  } else if (tk.k === 'num') {
    ctx.fillStyle = '#2B2623'; ctx.font = font(Math.round(s * 1.05)); ctx.fillText(String(tk.n), x + tw / 2, cy + 2);
  } else if (tk.k === 'box') {
    const bh = Math.min(rowH - 10, s * 1.25);
    ctx.fillStyle = '#ffffff'; rr(x, cy - bh / 2, tw, bh, 14); ctx.fill();
    ctx.strokeStyle = '#3F7CAC'; ctx.lineWidth = 4; ctx.stroke();
    const txt = value || (Math.sin(time * 6) > 0 ? '?' : '');
    ctx.fillStyle = value ? '#2B2623' : '#90a4ae'; ctx.font = font(Math.round(bh * 0.62));
    ctx.fillText(txt, x + tw / 2, cy + 2);
  }
}
