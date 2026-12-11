/* Отрисовка порта (2.5D: вид сверху с наклоном камеры). Только рисование — правила в port_activity.js.
   Стиль — по ориентиру design/act_02_port.*: тёплый портовый бетон, бирюзовая вода, сине-голубое
   судно с красной ватерлинией, гофрированные контейнеры со светлым металлическим настилом,
   жёлтый портальный кран; чёткие тёмные контуры и падающие тени rgba(35,30,25,0.22).

   Партия из 1–4 контейнеров (масштаб клетки — layout.waveLayout). Над каждым контейнером —
   табло: значки категорий, текущий вес, подсказка ±N кг и шкала с зелёной целевой отметкой
   (недогруз — жёлто-оранжевая полоса, перегруз — уходит за отметку в красную зону, точно —
   ярко-зелёная с галочкой). Грузы — предметы на поддонах цвета разряда (assets/drawers/port_cargo.js).

   Спецрейсы перекрашивают сцену темой (port_themes.js → A.theme): шторм, старый пирс, экспресс. */

import { ctx, useCtx, rr, circle, ellipse, line, font, fitFont, drawStar, shade } from '../../../assets/drawers/draw_utils.js';
import { drawCargoItem, drawCargoItemShadow, drawCategoryIcon, drawWeightTag } from '../../../assets/drawers/port_cargo.js';
import { t } from '../../core/i18n.js';
import { clamp, lerp, easeInOut } from '../../core/utils.js';
import { LAYOUT as L, TIMINGS as T, EXPRESS, WALL, shipSlotRect, wallHeight } from './layout.js';
import { bounds } from './polyomino.js';

const W = 1600, H = 900;
const OK_FILL = 'rgba(108,214,96,0.38)', OK_LINE = '#3FBF4A';
const BAD_FILL = 'rgba(201,74,56,0.40)', BAD_LINE = '#C0392B';
const SH = 'rgba(35,30,25,0.22)';  // падающая тень

/* Палитра сцены */
const C = {
  outline: '#2B2623', ink: '#3A3532',
  water: '#4FA8C8', waterLight: '#7CC6DF',
  concrete: '#C5BFB5', concreteDark: '#B3ACA1', concreteEdge: '#9E978C',
  safety: '#F2B705', paint: '#F4F1EA',
  hull: '#3A6082', hullDark: '#2C4A66', waterline: '#D95338', deck: '#B8C7D6', deckLine: '#A3B4C6',
  rail: '#EEF2F5', bridge: '#FFFFFF', window: '#2F4D6B',
  floor: '#D4D9DF', floorLine: '#9AA3AD',
  crane: '#F4B41A', craneDark: '#C98E0B',
  wood: '#B98552', woodDark: '#8E5F35',
  scaleUnder: '#F2A92C', scaleOver: '#E8443A', scaleOk: '#3FD04F', mark: '#2EE05A',
};
const BASE_C = { ...C };     // палитра основного порта; темы спецрейсов переопределяют её поля

/** Псевдослучайное 0..1 по числам (стабильно между кадрами). */
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pipsOf = unit => Math.round(Math.log10(unit)) + 1;

/* ===================== вода и пирс ===================== */
function drawWater(A) {
  const g = ctx.createLinearGradient(0, 0, L.quayX, 0);
  g.addColorStop(0, '#4AA2C3'); g.addColorStop(1, '#56ADCB');
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.quayX, H);
  ctx.strokeStyle = C.waterLight; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const y = ((i * 57 + A.time * 16) % (H + 40)) - 20, x = (i * 97) % 250 + 4;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 10, y - 5, x + 20, y); ctx.quadraticCurveTo(x + 30, y + 5, x + 40, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  for (let i = 0; i < 10; i++) {
    const y = ((i * 89 + A.time * 12) % (H + 20)) - 10, x = (i * 53) % 240 + 20;
    rr(x, y, 14 + (i % 3) * 6, 3, 1.5); ctx.fill();
  }
  if (A.theme.crests) {
    // штормовые белые гребни: короткие «барашки» с пеной
    for (let i = 0; i < 14; i++) {
      const y = ((i * 71 + A.time * 40) % (H + 60)) - 30, x = (i * 113) % 230 + 10;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 18, y - 12, x + 38, y - 2);
      ctx.quadraticCurveTo(x + 22, y - 4, x + 10, y + 4); ctx.closePath(); ctx.fill();
    }
  }
  if (A.theme.sunset) {
    // отражение заката: тёплые горизонтальные блики
    for (let i = 0; i < 12; i++) {
      const y = 120 + i * 62 + Math.sin(A.time * 1.5 + i) * 4;
      ctx.fillStyle = 'rgba(255,176,102,' + (0.25 + 0.15 * Math.sin(A.time * 2 + i * 1.7)) + ')';
      rr(40 + (i * 37) % 120, y, 60 + (i % 3) * 30, 4, 2); ctx.fill();
    }
  }
  // пена у причальной стенки
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let y = -10; y < H + 20; y += 24) {
    const k = Math.sin(A.time * 2.2 + y * 0.09);
    ellipse(L.quayX - 10 - k * 2, y, 7 + k * 2, 10, 0); ctx.fill();
  }
}

function drawQuay(A) {
  const x0 = L.quayX;
  ctx.fillStyle = C.concrete; ctx.fillRect(x0, 0, W - x0, H);
  // бетонные плиты: мягкие швы и чуть разный тон
  let i = 0;
  for (let x = x0 + 30; x < W; x += 140, i++) {
    let j = 0;
    for (let y = 60; y < H; y += 120, j++) {
      if ((i * 3 + j * 5) % 4 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, 140, 120); }
      if ((i * 7 + j * 3) % 5 === 0) { ctx.fillStyle = 'rgba(35,30,25,0.04)'; ctx.fillRect(x, y, 140, 120); }
    }
  }
  ctx.strokeStyle = 'rgba(35,30,25,0.1)'; ctx.lineWidth = 2;
  for (let x = x0 + 30; x < W; x += 140) line(x, 60, x, H);
  for (let y = 60; y < H; y += 120) line(x0 + 30, y, W, y);
  // мелкие трещинки
  ctx.strokeStyle = 'rgba(35,30,25,0.12)'; ctx.lineWidth = 1.5;
  for (const [cx, cy] of [[1130, 870], [640, 880], [1500, 110], [380, 420]]) {
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 14, cy - 6); ctx.lineTo(cx + 22, cy + 3); ctx.lineTo(cx + 36, cy - 2); ctx.stroke();
  }

  if (A.theme.cracks) drawOldConcrete();
  if (A.theme.rain) {
    // лужи с кругами от капель
    for (const [px, py, pw] of [[420, 860, 120], [1060, 110, 90], [1480, 830, 80], [700, 96, 70]]) {
      ctx.fillStyle = 'rgba(70,90,110,0.35)'; ellipse(px, py, pw / 2, 12); ctx.fill();
      const k = (A.time * 0.8 + px * 0.01) % 1;
      ctx.strokeStyle = 'rgba(220,230,240,' + (0.5 * (1 - k)) + ')'; ctx.lineWidth = 1.5;
      ellipse(px + 10, py, 6 + k * 22, 2 + k * 6); ctx.stroke();
    }
  }
  // кромка причала: бортик, жёлтая линия, отбойники и тумбы
  ctx.fillStyle = C.concreteEdge; ctx.fillRect(x0 - 6, 0, 20, H);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; line(x0 - 6, 0, x0 - 6, H);
  ctx.fillStyle = C.safety; ctx.fillRect(x0 + 16, 0, 5, H);
  for (let y = 130; y < H; y += 150) { ctx.fillStyle = '#2E2A27'; rr(x0 - 14, y, 12, 46, 5); ctx.fill(); }
  for (let y = 200; y < H; y += 150) {
    ctx.fillStyle = SH; ellipse(x0 + 9, y + 6, 12, 9); ctx.fill();
    ctx.fillStyle = '#3A3F45'; circle(x0 + 4, y, 10); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#5A6169'; circle(x0 + 2.5, y - 1.5, 5); ctx.fill();
  }
  // рельсы портального крана
  for (const x of [L.rails.left, L.rails.right]) {
    ctx.fillStyle = 'rgba(35,30,25,0.1)'; ctx.fillRect(x - 12, 70, 24, H);
    ctx.strokeStyle = '#4E545A'; ctx.lineWidth = 4;
    line(x - 6, 70, x - 6, H); line(x + 6, 70, x + 6, H);
    ctx.strokeStyle = '#D8DCDF'; ctx.lineWidth = 1.5;
    line(x - 7, 70, x - 7, H); line(x + 5, 70, x + 5, H);
  }
}

/** Старый бетон: сеть трещин, масляные и ржавые пятна. */
function drawOldConcrete() {
  ctx.save();
  ctx.fillStyle = 'rgba(60,45,30,0.12)';
  for (const [x, y, w, h] of [[460, 150, 90, 40], [1230, 800, 120, 46], [1530, 300, 60, 90], [380, 700, 70, 50], [960, 860, 110, 30]]) { ellipse(x, y, w / 2, h / 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(150,80,40,0.16)';
  for (const [x, y] of [[330, 300], [1590, 600], [1100, 90]]) { ellipse(x, y, 26, 14); ctx.fill(); }
  ctx.strokeStyle = 'rgba(45,35,28,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    let x = 340 + hash(i) * 1240, y = 90 + hash(i, 2) * 790;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += 14 + hash(i, k) * 22; y += (hash(k, i) - 0.5) * 30; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
}

/* ===================== корабль ===================== */
function drawClosedContainer(x, y, w, h, color, opts = {}) {
  const face = Math.max(5, Math.min(w, h) * 0.14);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = SH; rr(x + 5, y + 7, w, h, 4); ctx.fill();
  ctx.fillStyle = shade(color, -0.3); rr(x, y + face, w, h, 4); ctx.fill();            // передняя грань
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = color; rr(x, y, w, h - face * 0.2, 4); ctx.fill();                    // крыша
  const vertical = h > w;
  const n = Math.max(4, Math.round((vertical ? h : w) / 10));
  for (let i = 1; i < n; i++) {
    ctx.strokeStyle = shade(color, -0.24); ctx.lineWidth = Math.max(1.5, w * 0.022);
    if (vertical) line(x + 4, y + h * i / n, x + w - 4, y + h * i / n);
    else line(x + w * i / n, y + 4, x + w * i / n, y + h - 4);
  }
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; rr(x, y, w, h - face * 0.2, 4); ctx.stroke();
  const k = Math.max(4, Math.min(w, h) * 0.09);
  for (const [cx, cy] of [[x, y], [x + w - k, y], [x, y + h - k - face * 0.2], [x + w - k, y + h - k - face * 0.2]]) {
    ctx.fillStyle = shade(color, -0.4); rr(cx, cy, k, k, 1.5); ctx.fill();
  }
  if (opts.label) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(opts.label, w * 0.8, Math.min(34, h * 0.3));
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(43,38,35,0.6)'; ctx.strokeText(opts.label, x + w / 2, y + h / 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fillText(opts.label, x + w / 2, y + h / 2);
  }
  ctx.restore();
}

/** Контур корпуса с носом вверху; d — отступ внутрь (борт → палуба). */
function hullPath(x, y, w, h, d = 0) {
  x += d; y += d; w -= d * 2; h -= d * 2;
  const r = Math.max(8, 30 - d);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.bezierCurveTo(x + w * 0.95, y + 40, x + w, y + 120, x + w, y + 190);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + 190);
  ctx.bezierCurveTo(x, y + 120, x + w * 0.05, y + 40, x + w / 2, y);
  ctx.closePath();
}

/** Деревянная табличка (как в ориентире): доски, тёмная обводка. */
function woodPlate(x, y, w, h) {
  ctx.fillStyle = SH; rr(x + 4, y + 5, w, h, 12); ctx.fill();
  ctx.fillStyle = C.wood; rr(x, y, w, h, 12); ctx.fill();
  ctx.save(); rr(x, y, w, h, 12); ctx.clip();
  ctx.strokeStyle = C.woodDark; ctx.lineWidth = 2;
  for (let yy = y + h / 3; yy < y + h - 2; yy += h / 3) line(x, yy, x + w, yy);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
  for (let yy = y + 3; yy < y + h; yy += h / 3) line(x + 6, yy, x + w - 6, yy);
  ctx.restore();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; rr(x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = '#6E4626';
  for (const [nx, ny] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) { circle(nx, ny, 2.5); ctx.fill(); }
}

/** Спасательный круг: белое кольцо с красными сегментами. */
function lifeRing(cx, cy, r) {
  ctx.fillStyle = SH; circle(cx + 2, cy + 3, r + 2); ctx.fill();
  ctx.lineWidth = r * 0.55;
  ctx.strokeStyle = '#FFFFFF'; circle(cx, cy, r * 0.72); ctx.stroke();
  ctx.strokeStyle = C.waterline;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, i * Math.PI / 2 + 0.2, i * Math.PI / 2 + 0.2 + Math.PI / 4); ctx.stroke();
  }
  ctx.strokeStyle = C.outline; ctx.lineWidth = 1.8;
  circle(cx, cy, r); ctx.stroke(); circle(cx, cy, r * 0.44); ctx.stroke();
}

function drawShip(A) {
  const s = L.ship, x = s.x, y = s.y, w = s.w, h = s.h;
  ctx.save();
  ctx.lineJoin = 'round';
  // мягкая тень в воде
  ctx.fillStyle = 'rgba(20,60,85,0.3)'; hullPath(x + 10, y + 12, w, h); ctx.fill();
  // красная ватерлиния по кромке → яркий сине-голубой борт → белый планширь → светлая палуба
  ctx.fillStyle = C.waterline; hullPath(x, y, w, h); ctx.fill();
  ctx.fillStyle = C.hull; hullPath(x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; hullPath(x, y, w, h, 8); ctx.stroke();
  ctx.fillStyle = C.rail; hullPath(x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = C.deck; hullPath(x, y, w, h, 16); ctx.fill();
  ctx.save(); hullPath(x, y, w, h, 16); ctx.clip();
  ctx.strokeStyle = C.deckLine; ctx.lineWidth = 2;
  for (let yy = y + 40; yy < y + h; yy += 28) line(x, yy, x + w, yy);
  // светлая носовая палуба
  ctx.fillStyle = '#CFDAE5'; ctx.fillRect(x, y, w, 76);
  ctx.restore();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; hullPath(x, y, w, h, 16); ctx.stroke();
  hullPath(x, y, w, h, 5); ctx.stroke();
  ctx.lineWidth = 3.5; hullPath(x, y, w, h); ctx.stroke();
  if (A.theme.rust) {
    // ржавые потёки по борту старого сухогруза
    ctx.save(); hullPath(x, y, w, h); ctx.clip();
    for (let i = 0; i < 16; i++) {
      const sx = i % 2 ? x + 4 + hash(i) * 8 : x + w - 12 + hash(i) * 8, sy = y + 140 + i * 40;
      const gr = ctx.createLinearGradient(0, sy, 0, sy + 40);
      gr.addColorStop(0, 'rgba(150,72,30,0.75)'); gr.addColorStop(1, 'rgba(150,72,30,0)');
      ctx.fillStyle = gr; ctx.fillRect(sx, sy, 5, 40);
    }
    ctx.restore();
  }
  ctx.lineWidth = 2; line(x + 24, y + 76, x + w - 24, y + 76);
  for (const bx of [x + w / 2 - 36, x + w / 2 + 36]) {
    ctx.fillStyle = '#4A535A'; circle(bx, y + 56, 8); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#B88A55'; circle(bx, y + 56, 4); ctx.fill();
  }
  ctx.fillStyle = '#F4F1EA'; circle(x + w / 2, y + 40, 6); ctx.fill(); ctx.stroke();
  ctx.restore();

  // деревянная табличка прогресса смены
  const n = A.shipped.length, m = A.totalContainers;
  const px = x + 30, py = y + 92, pw = w - 60, ph = 118;
  woodPlate(px, py, pw, ph);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font(44); ctx.lineWidth = 6; ctx.strokeStyle = C.outline; ctx.lineJoin = 'round';
  ctx.strokeText(n + '/' + m, px + pw / 2, py + 34); ctx.fillStyle = '#FFFFFF'; ctx.fillText(n + '/' + m, px + pw / 2, py + 34);
  const words = t('port.loaded', { n, m }).replace(/^\s*\S+\s*/, '');   // «контейнеров погружено»
  fitFont(words, pw - 20, 17); ctx.lineWidth = 4; ctx.strokeText(words, px + pw / 2, py + 70); ctx.fillText(words, px + pw / 2, py + 70);
  ctx.fillStyle = '#6E4626'; rr(px + 14, py + ph - 26, pw - 28, 12, 6); ctx.fill();
  if (n > 0) { ctx.fillStyle = '#6DBE5E'; rr(px + 14, py + ph - 26, (pw - 28) * n / m, 12, 6); ctx.fill(); }
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; rr(px + 14, py + ph - 26, pw - 28, 12, 6); ctx.stroke();

  // слоты погрузки (2 колонки): утопленные площадки с белой пунктирной рамкой и фитингами
  const slots = Math.max(8, m + (m % 2));
  for (let i = 0; i < slots; i++) {
    const r = shipSlotRect(i, slots);
    const sh = A.shipped[i];
    const inPlan = i < m;
    ctx.save();
    if (!inPlan) ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#9DAFC2'; rr(r.x, r.y, r.w, r.h, 5); ctx.fill();
    ctx.strokeStyle = '#7D90A5'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.outline;
    for (const [cx, cy] of [[r.x + 6, r.y + 6], [r.x + r.w - 6, r.y + 6], [r.x + 6, r.y + r.h - 6], [r.x + r.w - 6, r.y + r.h - 6]]) { rr(cx - 3, cy - 3, 6, 6, 1.5); ctx.fill(); }
    ctx.restore();
    if (sh) {
      drawClosedContainer(r.x, r.y, r.w, r.h, sh.color);
      ctx.fillStyle = sh.ok ? '#3E8E4A' : '#E08A2C'; circle(r.x + r.w - 12, r.y + 12, Math.min(13, r.h * 0.22)); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'round';
      if (sh.ok) { ctx.beginPath(); ctx.moveTo(r.x + r.w - 18, r.y + 12); ctx.lineTo(r.x + r.w - 13, r.y + 17); ctx.lineTo(r.x + r.w - 5, r.y + 7); ctx.stroke(); }
      else { line(r.x + r.w - 12, r.y + 6, r.x + r.w - 12, r.y + 13); circle(r.x + r.w - 12, r.y + 18, 1.2); ctx.stroke(); }
    } else if (inPlan) {
      const next = i >= A.shipped.length && i < A.shipped.length + A.perWave;
      ctx.strokeStyle = next ? 'rgba(242,183,5,' + (0.7 + 0.3 * Math.sin(A.time * 5)) + ')' : '#FFFFFF';
      ctx.lineWidth = next ? 4 : 3; ctx.setLineDash([10, 7]); rr(r.x + 5, r.y + 5, r.w - 10, r.h - 10, 4); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = font(Math.round(Math.min(26, r.h * 0.4))); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), r.x + r.w / 2, r.y + r.h / 2);
    }
  }

  // белая капитанская рубка на корме: два яруса, ряд окон, спасательные круги, труба
  const bx = x + 34, by = y + h - 116, bw = w - 68, bh = 84;
  ctx.fillStyle = SH; rr(bx + 6, by + 8, bw, bh, 8); ctx.fill();
  ctx.fillStyle = C.bridge; rr(bx, by, bw, bh, 8); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#E3E8EE'; rr(bx + 8, by + 6, bw - 16, 12, 4); ctx.fill();          // крыша верхнего яруса
  ctx.fillStyle = '#D5DCE4'; ctx.fillRect(bx + 2, by + bh - 14, bw - 4, 10);          // нижний ярус в тени
  const nw = 6, ww = (bw - 52) / nw;
  for (let i = 0; i < nw; i++) {
    const wx = bx + 26 + i * ww;
    ctx.fillStyle = C.window; rr(wx, by + 24, ww - 5, 18, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(wx + 2, by + 26, 4, 14);
  }
  ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; rr(bx + 24, by + 22, bw - 48, 22, 4); ctx.stroke();
  lifeRing(bx + 12, by + 34, 9);
  lifeRing(bx + bw - 12, by + 34, 9);
  ctx.fillStyle = C.waterline; rr(bx + bw / 2 - 13, by - 16, 26, 22, 3); ctx.fill();   // труба
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = C.hull; ctx.fillRect(bx + bw / 2 - 13, by - 6, 26, 6);
  ctx.fillStyle = C.outline; ctx.fillRect(bx + bw / 2 - 13, by - 16, 26, 4);
  ctx.fillStyle = C.ink; fitFont(t('port.ship'), bw - 20, 15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(t('port.ship'), bx + bw / 2, by + 60);
}

/* ===================== контейнер ===================== */
/** Угловой фитинг контейнера: литая коробка с овальным отверстием. */
function fitting(cx, cy, s, col) {
  ctx.fillStyle = shade(col, -0.18); rr(cx - s / 2, cy - s / 2, s, s * 0.85, 3); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = C.outline; ellipse(cx, cy - s * 0.08, s * 0.2, s * 0.14); ctx.fill();
}

/** Гофрированная грань-четырёхугольник: заливка + рёбра по параметру вдоль грани. */
function corrugated(p, col, rib, n, ribColor, light) {
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.clip();
  // p[0]→p[1] — нижняя (у пола) кромка, p[3]→p[2] — верхняя кромка; рёбра соединяют их
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const ax = lerp(p[0][0], p[1][0], k), ay = lerp(p[0][1], p[1][1], k);
    const bx = lerp(p[3][0], p[2][0], k), by = lerp(p[3][1], p[2][1], k);
    ctx.strokeStyle = ribColor; ctx.lineWidth = rib; line(ax, ay, bx, by);
    ctx.strokeStyle = light; ctx.lineWidth = Math.max(1, rib * 0.35); line(ax + rib * 0.7, ay, bx + rib * 0.7, by);
  }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
}

/** Геометрия контейнера на экране: стенки «расходятся» наружу-вверх, размеры — в долях клетки. */
function containerFrame(A, box) {
  const g = box.geo, off = A.slideOffset();
  const cell = g.cell;
  return {
    x: g.x, y: g.y + off, Wc: g.w, Hc: g.h, cell, ch: g.cellH,
    wh: wallHeight(cell), sw: Math.round(cell * WALL.side), fh: Math.round(cell * 0.36),
    k: cell / 61, col: box.color,
  };
}

function drawContainer(A, box) {
  const g = box.geo;
  const { x, y, Wc, Hc, cell, ch, wh, sw, fh, k, col } = containerFrame(A, box);
  const rib = shade(col, -0.24);
  ctx.save();
  ctx.lineJoin = 'round';

  // падающая тень контейнера на причал
  ctx.fillStyle = SH;
  ctx.beginPath();
  ctx.moveTo(x - sw + 12 * k, y - wh + 14 * k); ctx.lineTo(x + Wc + sw + 18 * k, y - wh + 14 * k);
  ctx.lineTo(x + Wc + sw + 18 * k, y + Hc + fh + 14 * k); ctx.lineTo(x - sw + 12 * k, y + Hc + fh + 14 * k); ctx.closePath(); ctx.fill();

  // светлый металлический настил с мягкой сеткой ячеек
  ctx.fillStyle = C.floor; ctx.fillRect(x, y, Wc, Hc);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) ctx.fillRect(x + c * cell + 4, y + r * ch + 3, cell - 8, 3);
  ctx.strokeStyle = C.floorLine; ctx.lineWidth = 1.5;
  for (let c = 1; c < g.cols; c++) line(x + c * cell, y, x + c * cell, y + Hc);
  for (let r = 1; r < g.rows; r++) line(x, y + r * ch, x + Wc, y + r * ch);
  // зелёная подсветка пола, когда контейнер стоит ровно на отметке
  if (box.exact) { ctx.fillStyle = 'rgba(80,220,100,' + (0.14 + box.pulse * 0.2) + ')'; ctx.fillRect(x, y, Wc, Hc); }
  // мягкая тень от задней и левой стенок
  let gr = ctx.createLinearGradient(0, y, 0, y + 20 * k);
  gr.addColorStop(0, 'rgba(35,30,25,0.22)'); gr.addColorStop(1, 'rgba(35,30,25,0)');
  ctx.fillStyle = gr; ctx.fillRect(x, y, Wc, 20 * k);
  gr = ctx.createLinearGradient(x, 0, x + 16 * k, 0);
  gr.addColorStop(0, 'rgba(35,30,25,0.16)'); gr.addColorStop(1, 'rgba(35,30,25,0)');
  ctx.fillStyle = gr; ctx.fillRect(x, y, 16 * k, Hc);

  // внутренние гофрированные стенки: задняя, левая (в тени), правая (на свету)
  const nBack = Math.max(6, Math.round(Wc / 20)), nSide = Math.max(6, Math.round(Hc / 20)), rw = Math.max(2.5, 5 * k);
  corrugated([[x, y], [x + Wc, y], [x + Wc + sw, y - wh], [x - sw, y - wh]], shade(col, -0.06), rw, nBack, rib, shade(col, 0.16));
  corrugated([[x, y], [x, y + Hc], [x - sw, y + Hc - wh], [x - sw, y - wh]], shade(col, -0.2), rw, nSide, shade(rib, -0.1), shade(col, 0.05));
  corrugated([[x + Wc, y], [x + Wc, y + Hc], [x + Wc + sw, y + Hc - wh], [x + Wc + sw, y - wh]], shade(col, 0.04), rw, nSide, rib, shade(col, 0.2));

  // верхние кромки стенок
  ctx.lineCap = 'round';
  const rim = (ax, ay, bx, by) => {
    ctx.strokeStyle = C.outline; ctx.lineWidth = Math.max(7, 13 * k); line(ax, ay, bx, by);
    ctx.strokeStyle = shade(col, 0.12); ctx.lineWidth = Math.max(4.5, 9 * k); line(ax, ay, bx, by);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; line(ax, ay - 2, bx, by - 2);
  };
  rim(x - sw, y - wh, x + Wc + sw, y - wh);
  rim(x - sw, y - wh, x - sw, y + Hc - wh);
  rim(x + Wc + sw, y - wh, x + Wc + sw, y + Hc - wh);
  const fs = Math.max(12, 22 * k);
  fitting(x - sw, y - wh, fs, col); fitting(x + Wc + sw, y - wh, fs, col);
  if (A.theme.rain) {
    reflectCorner(x - sw, y - wh, 1, 1, k); reflectCorner(x + Wc + sw, y - wh, -1, 1, k);
    reflectCorner(x - sw, y + Hc - wh, 1, -1, k); reflectCorner(x + Wc + sw, y + Hc - wh, -1, -1, k);
  }
  if (A.theme.rust) drawPatches(x, y, Wc, Hc, wh, sw, col, k);
  ctx.restore();

  // препятствия старого пирса: дыры в настиле, бочки, брезент
  for (const o of box.obstacles || []) drawObstacle(o, x + o.c * cell, y + o.r * ch, cell, ch);

  // грузы в контейнере
  const hl = !A.held && A.aim && A.aim.where === 'cont' && A.aim.box === box ? A.aim.piece : null;
  drawPieces(A, box.grid, { x, y, cell, cellH: ch }, hl);

  // подсветка целевых клеток для груза на магните
  if (A.held && A.aim && A.aim.where === 'cont' && A.aim.box === box) drawAimCells(A.aim, { x, y, cell, cellH: ch });

  // передний борт с фигурным вырезом: углы высокие, середина занижена — нижний ряд виден полностью
  ctx.save();
  ctx.lineJoin = 'round';
  const top = y + Hc + 3, bot = y + Hc + fh + 6;
  const front = () => {
    ctx.beginPath();
    ctx.moveTo(x - sw, y + Hc - wh);
    ctx.lineTo(x - sw + 8 * k, y + Hc - wh + 3);
    ctx.quadraticCurveTo(x - 4, top - 5, x + 6, top);
    ctx.lineTo(x + Wc - 6, top);
    ctx.quadraticCurveTo(x + Wc + 4, top - 5, x + Wc + sw - 8 * k, y + Hc - wh + 3);
    ctx.lineTo(x + Wc + sw, y + Hc - wh);
    ctx.lineTo(x + Wc + sw, bot); ctx.lineTo(x - sw, bot); ctx.closePath();
  };
  ctx.fillStyle = col; front(); ctx.fill();
  ctx.save(); front(); ctx.clip();
  const step = Math.max(9, 16 * k);
  for (let xx = x - sw + step / 2; xx < x + Wc + sw; xx += step) {
    ctx.strokeStyle = rib; ctx.lineWidth = Math.max(2, 4 * k); line(xx, y + Hc - wh, xx, bot);
    ctx.strokeStyle = shade(col, 0.16); ctx.lineWidth = 1.5; line(xx + 3 * k, y + Hc - wh, xx + 3 * k, bot);
  }
  ctx.fillStyle = shade(col, -0.25); ctx.fillRect(x - sw, bot - 7 * k, Wc + sw * 2, 7 * k);
  ctx.restore();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; front(); ctx.stroke();
  ctx.strokeStyle = shade(col, 0.22); ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 6, top + 2); ctx.lineTo(x + Wc - 6, top + 2); ctx.stroke();
  for (const cx of [x - sw, x + Wc + sw]) {
    ctx.fillStyle = shade(col, -0.3); rr(cx - 7 * k, y + Hc - wh, 14 * k, bot - (y + Hc - wh), 3); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    fitting(cx, y + Hc - wh, fs, col); fitting(cx, bot - 5 * k, fs * 0.9, col);
  }
  ctx.restore();
}
/** Жёлто-чёрный светоотражающий уголок (dx, dy — куда смотрят его стороны). */
function reflectCorner(cx, cy, dx, dy, k = 1) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(dx * k, dy * k);
  ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(40, -6); ctx.lineTo(40, 6); ctx.lineTo(6, 6); ctx.lineTo(6, 34); ctx.lineTo(-6, 34); ctx.closePath();
  ctx.fillStyle = '#FFD21F'; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = '#1E1B19'; ctx.lineWidth = 4;
  for (let k = -40; k < 60; k += 12) line(k, -10, k - 20, 40);
  ctx.restore();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

/** Заплатки и царапины на бортах потрёпанного контейнера. */
function drawPatches(x, y, Wc, Hc, wh, sw, col, k = 1) {
  ctx.save();
  const patch = (px, py, pw, ph) => {
    ctx.fillStyle = shade(col, -0.12); rr(px, py, pw, ph, 3); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#5A4A3C';
    for (const [bx, by] of [[px + 4, py + 4], [px + pw - 4, py + 4], [px + 4, py + ph - 4], [px + pw - 4, py + ph - 4]]) { circle(bx, by, 1.8); ctx.fill(); }
  };
  patch(x + Wc * 0.18, y - wh + 6 * k, 46 * k, 20 * k);
  patch(x + Wc * 0.66, y - wh + 9 * k, 34 * k, 16 * k);
  patch(x - sw + 10 * k, y + Hc * 0.45, 22 * k, 34 * k);
  ctx.strokeStyle = 'rgba(240,225,205,0.55)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const sx = x + Wc * (0.08 + i * 0.15), sy = y - wh + 8 + (i % 3) * 6;
    line(sx, sy, sx + 18, sy + 6);
  }
  ctx.fillStyle = 'rgba(130,62,28,0.45)';
  for (let i = 0; i < 5; i++) { ellipse(x + Wc * (0.1 + i * 0.2), y - wh * 0.4, 9, 5); ctx.fill(); }
  ctx.restore();
}

/** Клетка-препятствие в контейнере. */
function drawObstacle(o, x, y, cw, ch) {
  ctx.save();
  ctx.lineJoin = 'round';
  const cx = x + cw / 2, cy = y + ch / 2;
  if (o.kind === 'hole') {
    // проржавевшая дыра в настиле: ржавое пятно, рваные края, тёмный провал
    ctx.fillStyle = '#9C5A32'; rr(x + 3, y + 3, cw - 6, ch - 6, 6); ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, r = 0.3 + hash(o.c * 13 + o.r, i) * 0.1;
      ctx.lineTo(cx + Math.cos(a) * cw * r, cy + Math.sin(a) * ch * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#1C1713'; ctx.fill();
    ctx.strokeStyle = '#C47A45'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(80,120,140,0.35)'; ellipse(cx + 3, cy + 5, cw * 0.14, ch * 0.08); ctx.fill();   // вода внизу
  } else if (o.kind === 'barrel') {
    // старая бочка: тень, цилиндр с обручами, ржавая крышка
    const r = cw * 0.32, hgt = cw * 0.45, by = cy + ch * 0.18;
    ctx.fillStyle = SH; ellipse(cx + 8, by + 4, r + 4, r * 0.45); ctx.fill();
    ctx.fillStyle = '#4F6A5A'; ctx.fillRect(cx - r, by - hgt, r * 2, hgt);
    ctx.fillStyle = '#3E5547'; ctx.fillRect(cx + r * 0.3, by - hgt, r * 0.7, hgt);
    ellipse(cx, by, r, r * 0.42); ctx.fillStyle = '#3E5547'; ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - r, by - hgt); ctx.lineTo(cx - r, by); ctx.ellipse(cx, by, r, r * 0.42, 0, Math.PI, 0, true); ctx.lineTo(cx + r, by - hgt); ctx.stroke();
    ctx.strokeStyle = '#2B3A31'; ctx.lineWidth = 3;
    for (const k of [0.3, 0.7]) { ctx.beginPath(); ctx.ellipse(cx, by - hgt * k, r, r * 0.42, 0, 0, Math.PI); ctx.stroke(); }
    ctx.fillStyle = '#6E8A78'; ellipse(cx, by - hgt, r, r * 0.42); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(150,75,35,0.7)'; ellipse(cx - r * 0.3, by - hgt, r * 0.35, r * 0.15); ctx.fill();
    ctx.fillStyle = C.outline; circle(cx + r * 0.4, by - hgt, 2.5); ctx.fill();
  } else {
    // скомканный брезент: неровный ком с складками
    ctx.fillStyle = SH; ellipse(cx + 6, cy + 8, cw * 0.4, ch * 0.3); ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, r = 0.36 + hash(o.c + 7, o.r * 3 + i) * 0.1;
      ctx.lineTo(cx + Math.cos(a) * cw * r, cy - 6 + Math.sin(a) * ch * r * 0.8);
    }
    ctx.closePath();
    ctx.fillStyle = '#6F7A4A'; ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#4C5532'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx - cw * 0.25, cy - 12 + i * 8);
      ctx.quadraticCurveTo(cx, cy - 18 + i * 9, cx + cw * 0.22, cy - 8 + i * 7); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - cw * 0.2, cy - ch * 0.28); ctx.lineTo(cx + cw * 0.05, cy - ch * 0.33); ctx.stroke();
  }
  ctx.restore();
}

/* ===================== грузы ===================== */
/** Нарисовать груз p, если его клетка [0,0] лежит в (x0, y0). */
function drawItem(A, p, x0, y0, cell, cellH, o = {}) {
  const b = bounds(p.cells);
  drawCargoItem(ctx, p.kindId, {
    x: x0 + b.minX * cell, y: y0 + b.minY * cellH, w: b.w * cell, h: b.h * cellH, cell,
    vertical: A.isVertical(p), unitColor: A.unitColors[p.unit], pips: pipsOf(p.unit),
    time: A.time, ...o,
  });
  useCtx(A.ctx);
}

/** Грузы сетки: сначала тени, потом сами грузы — от дальних (верхних) рядов к ближним. */
function drawPieces(A, grid, geo, highlightPiece) {
  const list = grid.list().map(p => ({ p, b: bounds(p.cells) }))
    .sort((u, v) => (u.p.pos.r + u.b.h) - (v.p.pos.r + v.b.h) || u.p.pos.c - v.p.pos.c);
  for (const { p, b } of list) {
    drawCargoItemShadow(ctx, { x: geo.x + p.pos.c * geo.cell, y: geo.y + p.pos.r * geo.cellH, w: b.w * geo.cell, h: b.h * geo.cellH, cell: geo.cell });
  }
  useCtx(A.ctx);
  for (const { p } of list) {
    const hl = p === highlightPiece ? 'rgba(255,235,59,' + (0.75 + 0.25 * Math.sin(A.time * 8)) + ')' : null;
    drawItem(A, p, geo.x + p.pos.c * geo.cell, geo.y + p.pos.r * geo.cellH, geo.cell, geo.cellH, { highlight: hl });
  }
}

function drawAimCells(aim, geo) {
  ctx.save();
  ctx.lineJoin = 'round';
  const col = aim.ok ? OK_LINE : BAD_LINE;
  for (const [c, r] of aim.cells) {
    rr(geo.x + c * geo.cell + 3, geo.y + r * geo.cellH + 3, geo.cell - 6, geo.cellH - 6, 6);
    ctx.fillStyle = aim.ok ? OK_FILL : BAD_FILL; ctx.fill();
    ctx.shadowColor = col; ctx.shadowBlur = 12;
    ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
/* ===================== экспресс: грузовики подачи ===================== */
const DRIVE_X = 560;     // на сколько пикселей грузовик уезжает за край

/** Экспресс-линия: полосатая разметка и сигнальные огни вокруг зоны подачи. */
function drawExpressLane(A) {
  const x0 = EXPRESS.x - 40, x1 = W - 6, y0 = 196, y1 = 772;
  ctx.save();
  ctx.fillStyle = 'rgba(30,25,45,0.18)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // жёлто-чёрные полосы по краям линии
  for (const yy of [y0, y1 - 14]) {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, yy, x1 - x0, 14); ctx.clip();
    ctx.fillStyle = '#F2B705'; ctx.fillRect(x0, yy, x1 - x0, 14);
    ctx.fillStyle = '#2B2623';
    for (let x = x0 - 20; x < x1; x += 28) { ctx.beginPath(); ctx.moveTo(x, yy + 14); ctx.lineTo(x + 12, yy); ctx.lineTo(x + 22, yy); ctx.lineTo(x + 10, yy + 14); ctx.fill(); }
    ctx.restore();
  }
  // стрелки направления движения грузовиков
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const yy of [EXPRESS.ys[0] - 30, EXPRESS.ys[1] - 30, 740]) {
    for (let x = x0 + 30; x < x1 - 40; x += 90) { ctx.beginPath(); ctx.moveTo(x, yy - 7); ctx.lineTo(x + 26, yy); ctx.lineTo(x, yy + 7); ctx.closePath(); ctx.fill(); }
  }
  // сигнальные огни (бегущая волна)
  for (let i = 0; i < 9; i++) {
    const lx = x0 + 22 + i * ((x1 - x0 - 44) / 8);
    for (const ly of [y1 + 12]) {
      const on = (Math.floor(A.time * 6) - i) % 9 === 0 || (Math.floor(A.time * 6) - i) % 9 === 1;
      ctx.fillStyle = '#2B2623'; circle(lx, ly, 7); ctx.fill();
      ctx.fillStyle = on ? '#FF5A3C' : '#7A2E22';
      if (on) { ctx.shadowColor = '#FF5A3C'; ctx.shadowBlur = 14; }
      circle(lx, ly, 5); ctx.fill(); ctx.shadowBlur = 0;
    }
  }
  ctx.restore();
}

/** Грузовик с кузовом-слотом; dx — смещение вправо (въезд/отъезд). */
function drawTruck(A, g, dx, slotIndex) {
  const bx = g.x - 14 + dx, by = g.y - 16, bw = g.w + 28, bh = g.h + 30;
  const cabX = bx + bw + 6, cabW = EXPRESS.cabW - 16;
  ctx.save();
  ctx.lineJoin = 'round';
  // тень и колёса
  ctx.fillStyle = SH; rr(bx + 10, by + 14, bw + cabW + 12, bh, 12); ctx.fill();
  ctx.fillStyle = '#1E1B19';
  for (const wx of [bx + 30, bx + bw - 60, cabX + cabW - 46]) { rr(wx, by - 8, 34, 12, 4); ctx.fill(); rr(wx, by + bh - 4, 34, 12, 4); ctx.fill(); }
  // кузов-платформа
  ctx.fillStyle = '#5B6470'; rr(bx, by, bw, bh, 8); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#6E7884'; rr(bx + 8, by + 8, bw - 16, bh - 16, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
  for (let yy = by + 22; yy < by + bh - 10; yy += 16) line(bx + 10, yy, bx + bw - 10, yy);
  // кабина (вид сверху): крыша, лобовое стекло к правому краю, проблесковый маячок
  const cabCol = slotIndex === 0 ? '#F57C00' : '#7B3FC4';
  ctx.fillStyle = cabCol; rr(cabX, by + 10, cabW, bh - 20, 14); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = shade(cabCol, 0.18); rr(cabX + 10, by + 22, cabW - 40, bh - 44, 8); ctx.fill();
  ctx.fillStyle = '#2F4D6B'; rr(cabX + cabW - 26, by + 24, 16, bh - 48, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(cabX + cabW - 22, by + 30, 4, bh - 70);
  const blink = Math.sin(A.time * 10 + slotIndex * 2) > 0;
  ctx.fillStyle = blink ? '#FFD740' : '#B88A00';
  if (blink) { ctx.shadowColor = '#FFD740'; ctx.shadowBlur = 12; }
  circle(cabX + 22, by + 24, 6); ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
  return { cabX, cabW, by, bh };
}

/** Круговая шкала-таймер: доля оставшегося времени и секунды в центре. */
function timerRing(cx, cy, r, frac, secs, active) {
  const col = frac > 0.5 ? '#3FBF4A' : frac > 0.25 ? '#F2B705' : '#E8503C';
  ctx.save();
  ctx.fillStyle = '#FFFFFF'; circle(cx, cy, r + 5); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#D9DDE2'; ctx.lineWidth = 8; circle(cx, cy, r - 2); ctx.stroke();
  if (frac > 0) {
    ctx.strokeStyle = active ? col : '#9AA4AC'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
  }
  ctx.fillStyle = C.outline; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font(Math.round(r * 0.95)); ctx.fillText(String(secs), cx, cy + 1);
  ctx.restore();
}

function drawExpressSlots(A) {
  const feed = A.feed;
  if (!feed) return;
  drawExpressLane(A);
  for (const l of feed.leaving) {
    const g = l.slot.geo, dx = l.k * l.k * DRIVE_X;
    drawTruck(A, g, dx, l.slot.i);
    drawItem(A, l.piece, g.x + dx + l.piece.pos.c * g.cell, g.y + l.piece.pos.r * g.cellH, g.cell, g.cellH, { alpha: 1 - l.k * 0.4 });
  }
  for (const sl of feed.slots) {
    const g = sl.geo;
    if (sl.enter < 0) continue;
    const k = 1 - sl.enter, dx = k * k * DRIVE_X;
    const { cabX, cabW, by, bh } = drawTruck(A, g, dx, sl.i);
    const geo = { x: g.x + dx, y: g.y, cell: g.cell, cellH: g.cellH };
    const hl = !A.held && A.aim && A.aim.where === 'pad' && A.aim.pad.slot === sl ? A.aim.piece : null;
    drawPieces(A, sl.grid, geo, hl);
    if (A.held && A.aim && A.aim.where === 'pad' && A.aim.pad.slot === sl) {
      ctx.save(); ctx.strokeStyle = A.aim.ok ? OK_LINE : BAD_LINE; ctx.lineWidth = 4; ctx.setLineDash([10, 6]);
      rr(geo.x - 6, geo.y - 6, g.w + 12, g.h + 12, 8); ctx.stroke(); ctx.restore();
    }
    const rem = feed.remaining(sl), frac = sl.piece ? rem / feed.life : 0;
    timerRing(cabX + cabW / 2 - 6, by + bh / 2 + 6, 26, sl.piece ? frac : rem / feed.life, Math.ceil(rem), !!sl.piece);
    const tx = g.x - 14 + dx, ty = by + bh + 14, tw = g.w + 28;
    ctx.fillStyle = 'rgba(30,25,45,0.55)'; rr(tx, ty, tw, 12, 6); ctx.fill();
    if (sl.piece) {
      ctx.fillStyle = frac > 0.5 ? '#3FBF4A' : frac > 0.25 ? '#F2B705' : '#E8503C';
      rr(tx + 2, ty + 2, (tw - 4) * frac, 8, 4); ctx.fill();
    }
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; rr(tx, ty, tw, 12, 6); ctx.stroke();
  }
}

/** Таймер смены над полосой грузовиков (экспресс). */
function drawShiftTimer(A) {
  const x = EXPRESS.x - 30, y = EXPRESS.timerY, w = W - 24 - x, hgt = 40;
  const frac = clamp(A.shiftLeft / A.timeLimit, 0, 1);
  const secs = Math.ceil(Math.max(0, A.shiftLeft));
  const low = frac < 0.2;
  ctx.save();
  ctx.fillStyle = SH; rr(x + 4, y + 6, w, hgt, 14); ctx.fill();
  ctx.fillStyle = low ? '#B8473A' : '#2B2340'; rr(x, y, w, hgt, 14); ctx.fill();
  ctx.strokeStyle = low && Math.sin(A.time * 10) > 0 ? '#FFD740' : C.outline; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(x + 150, y + 10, w - 166, 20, 10); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#3FBF4A' : frac > 0.2 ? '#F2B705' : '#E8503C';
  rr(x + 150, y + 10, (w - 166) * frac, 20, 10); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const label = t('port.shift') + ' ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  fitFont(label, 136, 22); ctx.fillText(label, x + 12, y + hgt / 2 + 1);
  ctx.restore();
}

/* ===================== площадка сортировки ===================== */
function drawYard(A) {
  if (A.mode === 'express') { drawExpressSlots(A); return; }
  const g = A.yardGeo;
  ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(g.x - 10, g.y - 10, g.w + 20, g.h + 20);
  ctx.strokeStyle = C.paint; ctx.lineWidth = 5; ctx.lineJoin = 'miter';
  ctx.strokeRect(g.x - 10, g.y - 10, g.w + 20, g.h + 20);
  ctx.lineWidth = 4; ctx.lineCap = 'butt';
  for (let r = 1; r < g.rows; r++) { const yy = g.y + r * g.cellH; line(g.x - 10, yy, g.x + 6, yy); line(g.x + g.w - 6, yy, g.x + g.w + 10, yy); }
  for (let c = 1; c < g.cols; c++) { const xx = g.x + c * g.cell; line(xx, g.y - 10, xx, g.y + 6); line(xx, g.y + g.h - 6, xx, g.y + g.h + 10); }
  ctx.strokeStyle = 'rgba(244,241,234,0.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]);
  for (let c = 1; c < g.cols; c++) line(g.x + c * g.cell, g.y + 12, g.x + c * g.cell, g.y + g.h - 12);
  for (let r = 1; r < g.rows; r++) line(g.x + 12, g.y + r * g.cellH, g.x + g.w - 12, g.y + r * g.cellH);
  ctx.setLineDash([]);

  const hl = !A.held && A.aim && A.aim.where === 'pad' ? A.aim.piece : null;
  drawPieces(A, A.yard, { x: g.x, y: g.y, cell: g.cell, cellH: g.cellH }, hl);
  if (A.held && A.aim && A.aim.where === 'pad' && A.aim.cells) drawAimCells(A.aim, g);
}

/** Легенда разрядов над площадкой: гиря с точками + «1 кг», «10 кг» … (только разряды этапа). */
function drawLegend(A) {
  const lg = L.legend;
  const units = A.stage.units || [1, 10, 100, 1000];
  ctx.save();
  ctx.fillStyle = SH; rr(lg.x + 4, lg.y + 5, lg.w, lg.h, 14); ctx.fill();
  ctx.fillStyle = 'rgba(36,48,62,0.92)'; rr(lg.x, lg.y, lg.w, lg.h, 14); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const title = t('port.legend');
  fitFont(title, 92, 13); ctx.fillText(title, lg.x + 12, lg.y + lg.h / 2);
  const x0 = lg.x + 108, cw = (lg.w - 116) / units.length;
  units.forEach((u, i) => {
    const cx = x0 + i * cw;
    const col = A.unitColors[u];
    ctx.fillStyle = shade(col, -0.45); rr(cx + 2, lg.y + 8, cw - 6, lg.h - 16, 10); ctx.fill();
    drawWeightTag(ctx, cx + 20, lg.y + lg.h / 2 + 2, 22, col, pipsOf(u));
    useCtx(A.ctx);
    const txt = A.fmt(u) + ' ' + t('port.kg');
    ctx.fillStyle = '#FFFFFF'; fitFont(txt, cw - 44, 18); ctx.textAlign = 'left';
    ctx.fillText(txt, cx + 36, lg.y + lg.h / 2 + 1);
  });
  ctx.restore();
}

/* ===================== кран и магнит ===================== */
function drawHeld(A) {
  const p = A.held;
  if (!p) return;
  const m = A.magnet;
  const cell = lerp(A.padCell(), A.cell, clamp(A.heldScale, 0, 1));
  const cellH = cell * L.tilt;
  const x0 = m.x - cell / 2, y0 = m.y - cellH / 2;
  const b = bounds(p.cells);
  // отвесная тень под грузом: показывает, над какими клетками он висит
  drawCargoItemShadow(ctx, { x: x0 + b.minX * cell, y: y0 + b.minY * cellH, w: b.w * cell, h: b.h * cellH, cell, drop: true });
  useCtx(A.ctx);
  drawItem(A, p, x0, y0, cell, cellH, { lift: L.carryLift, alpha: 0.96, highlight: A.aim ? (A.aim.ok ? OK_LINE : BAD_LINE) : null });
}
/** Тени крана на полу: от магнита, от опор и от балки (рисуются до груза). */
function drawCraneShadows(A) {
  const m = A.magnet, beamY = m.y - L.beamLift;
  ctx.fillStyle = SH;
  if (!A.held) { ellipse(m.x + 8, m.y + 4, 36, 15); ctx.fill(); }
  for (const x of [L.rails.left, L.rails.right]) { rr(x - 6, m.y - 2, 40, 16, 6); ctx.fill(); }
  ctx.fillStyle = 'rgba(35,30,25,0.1)';
  ctx.fillRect(L.rails.left, beamY + L.beamLift * 0.55, L.rails.right - L.rails.left, 12);
}

function drawCrane(A) {
  const m = A.magnet, beamY = m.y - L.beamLift, magY = m.y - L.magnetLift;
  const yellow = C.crane, dark = C.craneDark, edge = C.outline;
  ctx.save();
  ctx.lineJoin = 'round';

  // прицел на земле (когда магнит пуст)
  if (!A.held) {
    ctx.strokeStyle = 'rgba(43,38,35,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.setLineDash([6, 5]);
    circle(m.x, m.y, 16); ctx.stroke(); ctx.setLineDash([]);
    line(m.x - 24, m.y, m.x - 10, m.y); line(m.x + 10, m.y, m.x + 24, m.y);
    line(m.x, m.y - 24 * L.tilt, m.x, m.y - 10); line(m.x, m.y + 10, m.x, m.y + 24 * L.tilt);
  }

  // опоры портала: ходовые тележки на рельсах и наклонные ноги
  for (const x of [L.rails.left, L.rails.right]) {
    ctx.fillStyle = '#4A4F55'; rr(x - 24, m.y - 12, 48, 24, 6); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.outline; for (const dx of [-14, 14]) { circle(x + dx, m.y, 4.5); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(x - 15, m.y - 6); ctx.lineTo(x - 9, beamY); ctx.lineTo(x + 9, beamY); ctx.lineTo(x + 15, m.y - 6); ctx.closePath();
    ctx.fillStyle = yellow; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = dark; ctx.fillRect(x + 3, beamY, 14, m.y - beamY); ctx.restore();   // теневая сторона
    ctx.strokeStyle = edge; ctx.lineWidth = 2.5; ctx.stroke();
  }

  // тросы и круглый жёлтый электромагнит с проушиной
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  line(m.x - 8, beamY + 12, m.x - 10, magY - 12); line(m.x + 8, beamY + 12, m.x + 10, magY - 12);
  if (A.held || m.pulse > 0) {
    ctx.fillStyle = 'rgba(124,198,223,' + (0.35 + 0.15 * Math.sin(A.time * 12) + m.pulse * 0.3) + ')';
    ellipse(m.x, magY + 8, 48, 21); ctx.fill();
  }
  ctx.fillStyle = dark; ellipse(m.x, magY + 6, 34, 14); ctx.fill();                 // бок диска
  ctx.fillRect(m.x - 34, magY - 6, 68, 12);
  ctx.strokeStyle = edge; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(m.x - 34, magY - 6); ctx.lineTo(m.x - 34, magY + 6);
  ctx.ellipse(m.x, magY + 6, 34, 14, 0, Math.PI, 0, true); ctx.lineTo(m.x + 34, magY - 6); ctx.stroke();
  ctx.fillStyle = yellow; ellipse(m.x, magY - 6, 34, 14); ctx.fill(); ctx.stroke();  // крышка
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(m.x, magY - 6, 26, 10, 0, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  ctx.fillStyle = '#5E676E'; ellipse(m.x, magY - 8, 12, 5); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#5E676E'; ctx.lineWidth = 3.5;                                  // проушина
  ctx.beginPath(); ctx.ellipse(m.x, magY - 14, 7, 8, 0, Math.PI, 0); ctx.stroke();

  // балка портала — решётчатая ферма с тёмным контуром: сквозь неё видны клетки и блоки
  const bx0 = L.rails.left - 26, bx1 = L.rails.right + 26;
  ctx.lineCap = 'butt';
  const truss = (lw) => {
    ctx.lineWidth = lw;
    for (let x = bx0, i = 0; x < bx1 - 24; x += 24, i++) line(x, i % 2 ? beamY - 9 : beamY + 9, x + 24, i % 2 ? beamY + 9 : beamY - 9);
  };
  ctx.strokeStyle = edge; truss(6);
  ctx.strokeStyle = yellow; truss(3);
  for (const [yy, c] of [[beamY - 11, yellow], [beamY + 11, dark]]) {             // пояса фермы
    ctx.strokeStyle = edge; ctx.lineWidth = 10; line(bx0, yy, bx1, yy);
    ctx.strokeStyle = c; ctx.lineWidth = 6; line(bx0, yy, bx1, yy);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; line(bx0, beamY - 13, bx1, beamY - 13);
  // тележка на балке: рама, лебёдка и четыре колеса
  ctx.fillStyle = C.ink; rr(m.x - 38, beamY - 22, 76, 44, 7); ctx.fill();
  ctx.fillStyle = yellow; rr(m.x - 32, beamY - 17, 64, 34, 5); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = dark; ctx.fillRect(m.x - 32, beamY + 7, 64, 10);
  ctx.fillStyle = '#8A949B'; rr(m.x - 18, beamY - 8, 36, 14, 6); ctx.fill(); ctx.stroke();   // барабан
  ctx.strokeStyle = '#5E676E'; ctx.lineWidth = 1.5;
  for (let i = -12; i <= 12; i += 6) line(m.x + i, beamY - 7, m.x + i, beamY + 5);
  ctx.fillStyle = C.outline;
  for (const [dx, dy] of [[-33, -22], [27, -22], [-33, 16], [27, 16]]) { rr(m.x + dx, beamY + dy, 6, 6, 1.5); ctx.fill(); }
  ctx.restore();
}

/* ===================== перенос партии на корабль ===================== */
function drawShipping(A) {
  if (A.phase !== 'ship') return;
  const k = easeInOut(clamp(A.phaseT / T.ship, 0, 1));
  A.boxes.forEach((box, i) => {
    const g = box.geo;
    const kk = clamp(k * 1.15 - i * 0.05, 0, 1);
    const sw = g.cell * WALL.side;
    const from = { x: g.x - sw, y: g.y - wallHeight(g.cell), w: g.w + sw * 2, h: g.h + wallHeight(g.cell) + g.cell * 0.4 };
    const to = shipSlotRect(A.shipped.length + i, A.totalContainers);
    const r = { x: lerp(from.x, to.x, kk), y: lerp(from.y, to.y, kk), w: lerp(from.w, to.w, kk), h: lerp(from.h, to.h, kk) };
    const lift = Math.sin(Math.PI * kk) * 110;
    ctx.fillStyle = 'rgba(43,38,35,' + (0.22 * (1 - Math.sin(Math.PI * kk) * 0.5)) + ')';
    rr(r.x + 10, r.y + 14, r.w, r.h, 8); ctx.fill();
    const cx = r.x + r.w / 2;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
    line(cx - 10, 70, r.x + r.w * 0.2, r.y - lift); line(cx + 10, 70, r.x + r.w * 0.8, r.y - lift);
    drawClosedContainer(r.x, r.y - lift, r.w, r.h, box.color, { label: A.fmt(box.weight) + ' ' + t('port.kg') });
    ctx.fillStyle = C.crane; rr(cx - 40, 62, 80, 16, 5); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke();
  });
}

/* ===================== табло веса со шкалой ===================== */
/** Табло над контейнером: значки категорий, «Вес: X кг», подсказка ±N кг / ✓,
    подпись цели над зелёной отметкой и шкала заполнения. */
function drawBoard(A, box) {
  const off = A.slideOffset();
  const b = { ...box.geo.board, y: box.geo.board.y + off };
  const h = b.h, pad = Math.round(h * 0.12);
  const diff = box.target - box.weight;
  const state = box.exact ? 'ok' : diff > 0 ? 'under' : diff < 0 ? 'over' : 'cells';
  const pulse = 0.5 + 0.5 * Math.sin(A.time * 5);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.textBaseline = 'middle';

  // корпус табло: тёмная панель; при точном попадании — зелёный ореол
  ctx.fillStyle = SH; rr(b.x + 4, b.y + 6, b.w, h, 14); ctx.fill();
  if (box.exact) { ctx.shadowColor = C.scaleOk; ctx.shadowBlur = 10 + pulse * 12; }
  const gr = ctx.createLinearGradient(0, b.y, 0, b.y + h);
  gr.addColorStop(0, '#2E4057'); gr.addColorStop(1, '#1F2D3F');
  ctx.fillStyle = gr; rr(b.x, b.y, b.w, h, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = box.exact ? C.scaleOk : C.outline; ctx.lineWidth = box.exact ? 3.5 : 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; rr(b.x + 4, b.y + 4, b.w - 8, h * 0.4, 10); ctx.stroke();

  // ряд 1: значки категорий, текущий вес, подсказка-фишка справа
  const r1 = b.y + pad + h * 0.17, ir = h * 0.17;
  let x = b.x + pad + ir;
  for (const cat of box.cats) {
    drawCategoryIcon(ctx, cat, x, r1, ir, A.categories[cat].color);
    x += ir * 2 + 4;
  }
  useCtx(A.ctx);
  const chipTxt = state === 'ok' ? '✓' : state === 'under' ? '+' + A.fmt(diff) + ' ' + t('port.kg')
    : state === 'over' ? '−' + A.fmt(-diff) + ' ' + t('port.kg') : '▦ ' + box.freeCells;
  const chipCol = state === 'ok' ? C.scaleOk : state === 'under' ? C.scaleUnder : state === 'over' ? C.scaleOver : '#7CC6DF';
  const chipFs = Math.round(h * 0.22);
  ctx.font = font(chipFs);
  const chipW = Math.max(h * 0.42, ctx.measureText(chipTxt).width + 18);
  const chipX = b.x + b.w - pad - chipW, chipH = h * 0.34;
  ctx.fillStyle = shade(chipCol, -0.35); rr(chipX + 1, r1 - chipH / 2 + 2, chipW, chipH, chipH / 2); ctx.fill();
  ctx.fillStyle = chipCol; rr(chipX, r1 - chipH / 2, chipW, chipH, chipH / 2); ctx.fill();
  ctx.strokeStyle = state === 'over' && pulse > 0.5 ? '#FFE0DA' : C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(43,38,35,0.55)';
  ctx.strokeText(chipTxt, chipX + chipW / 2, r1 + 1); ctx.fillStyle = '#FFFFFF'; ctx.fillText(chipTxt, chipX + chipW / 2, r1 + 1);

  const wTxt = t('port.weightNow') + ': ' + A.fmt(box.weight) + ' ' + t('port.kg');
  const wx = x + 2, wMax = chipX - wx - 8;
  fitFont(wTxt, wMax, Math.round(h * 0.25));
  ctx.textAlign = 'left'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.strokeText(wTxt, wx, r1 + 1);
  ctx.fillStyle = state === 'over' ? '#FFB3A6' : '#FFFFFF'; ctx.fillText(wTxt, wx, r1 + 1);

  // шкала: дорожка, красная зона за отметкой, заполнение, зелёная отметка цели
  const bx = b.x + pad + 4, bw = b.w - pad * 2 - 8;
  const barH = Math.max(12, h * 0.2), by = b.y + h - pad - barH;
  const tf = clamp(box.target / box.scaleMax, 0.05, 0.95);
  const wf = clamp(box.weight / box.scaleMax, 0, 1);
  const mx = bx + bw * tf;
  ctx.fillStyle = '#0F1823'; rr(bx, by, bw, barH, barH / 2); ctx.fill();
  ctx.save(); rr(bx, by, bw, barH, barH / 2); ctx.clip();
  ctx.fillStyle = 'rgba(232,68,58,0.22)'; ctx.fillRect(mx, by, bx + bw - mx, barH);           // зона перегруза
  ctx.strokeStyle = 'rgba(232,68,58,0.35)'; ctx.lineWidth = 2;
  for (let xx = mx + 4; xx < bx + bw + barH; xx += 9) line(xx, by + barH, xx + barH * 0.6, by);
  if (wf > 0) {
    if (state === 'ok') {
      ctx.fillStyle = C.scaleOk; ctx.fillRect(bx, by, bw * wf, barH);
    } else if (state === 'over') {
      ctx.fillStyle = C.scaleUnder; ctx.fillRect(bx, by, mx - bx, barH);
      ctx.fillStyle = 'rgba(232,68,58,' + (0.85 + 0.15 * pulse) + ')'; ctx.fillRect(mx, by, bx + bw * wf - mx, barH);
    } else {
      const g2 = ctx.createLinearGradient(bx, 0, bx + bw * tf, 0);
      g2.addColorStop(0, '#F6C744'); g2.addColorStop(1, C.scaleUnder);
      ctx.fillStyle = g2; ctx.fillRect(bx, by, bw * wf, barH);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(bx, by + 2, bw * wf, barH * 0.25);
  }
  ctx.restore();
  // деления по 10 % шкалы
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) line(bx + bw * i / 10, by + barH * 0.6, bx + bw * i / 10, by + barH);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; rr(bx, by, bw, barH, barH / 2); ctx.stroke();
  if (box.weight > box.scaleMax) {          // вес за пределами шкалы — стрелка-указатель
    ctx.fillStyle = C.scaleOver; ctx.beginPath(); ctx.moveTo(bx + bw + 2, by - 2); ctx.lineTo(bx + bw + 10, by + barH / 2); ctx.lineTo(bx + bw + 2, by + barH + 2); ctx.closePath(); ctx.fill();
  }
  // зелёная целевая отметка-засечка с треугольником и подписью цели сверху
  const top = by - h * 0.07;
  ctx.shadowColor = C.mark; ctx.shadowBlur = box.exact ? 14 : 6;
  ctx.strokeStyle = C.outline; ctx.lineWidth = 7; line(mx, top, mx, by + barH + 3);
  ctx.strokeStyle = C.mark; ctx.lineWidth = 4; line(mx, top, mx, by + barH + 3);
  ctx.shadowBlur = 0;
  ctx.fillStyle = C.mark; ctx.beginPath(); ctx.moveTo(mx - 6, top - 6); ctx.lineTo(mx + 6, top - 6); ctx.lineTo(mx, top + 1); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.stroke();
  const goal = t('port.goal') + ' ' + A.fmt(box.target) + ' ' + t('port.kg');
  const gfs = fitFont(goal, bw * 0.6, Math.round(h * 0.17));
  const gw = ctx.measureText(goal).width;
  const gx = clamp(mx, bx + gw / 2, bx + bw - gw / 2), gy = top - 6 - gfs * 0.62;
  ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#13202E'; ctx.strokeText(goal, gx, gy);
  ctx.fillStyle = C.mark; ctx.fillText(goal, gx, gy);
  // шторм: счётчик заполненных клеток — с той стороны, где нет подписи цели
  if (box.exactFill) {
    const filled = box.cellsTotal - box.freeCells;
    const ct = t('port.cells', { n: filled, m: box.cellsTotal });
    ctx.font = font(Math.round(h * 0.15));
    const left = gx > bx + bw / 2;
    ctx.textAlign = left ? 'left' : 'right';
    ctx.fillStyle = box.freeCells === 0 ? C.mark : '#BFD9EA';
    ctx.fillText(ct, left ? bx : bx + bw, gy);
  }
  if (box.exact) {          // галочка у отметки
    ctx.fillStyle = C.scaleOk; circle(mx, by + barH / 2, barH * 0.62); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    const s = barH * 0.32;
    ctx.beginPath(); ctx.moveTo(mx - s, by + barH / 2); ctx.lineTo(mx - s * 0.2, by + barH / 2 + s * 0.8); ctx.lineTo(mx + s, by + barH / 2 - s * 0.7); ctx.stroke();
  }
  ctx.restore();
}

/* ===================== табличка груза под магнитом ===================== */
function drawTooltip(A) {
  if (A.phase !== 'load') return;
  const p = A.held || (A.aim && A.aim.piece);
  if (!p) return;
  const m = A.magnet;
  const txt = A.pieceLabel(p);
  ctx.save();
  fitFont(txt, 340, 19);
  const tw = ctx.measureText(txt).width + 52, th = 34;
  let x = m.x + 34, y = m.y + 34;
  if (x + tw > W - 8) x = m.x - 34 - tw;
  if (y + th > H - 8) y = m.y - 120;
  const col = A.unitColors[p.unit];
  ctx.fillStyle = SH; rr(x + 3, y + 4, tw, th, 12); ctx.fill();
  ctx.fillStyle = '#FFFBEA'; rr(x, y, tw, th, 12); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = col; rr(x + 3, y + 3, 34, th - 6, 9); ctx.fill();
  drawWeightTag(ctx, x + 20, y + th / 2 + 2, 18, col, pipsOf(p.unit));
  useCtx(A.ctx);
  ctx.fillStyle = C.outline; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, x + 44, y + th / 2 + 1);
  ctx.restore();
}

/* ===================== подсказка и HUD ===================== */
function drawHint(A) {
  const h = A.hint;
  if (!h) return;
  const a = Math.min(1, h.t * 6, (h.dur - h.t) * 4);
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  fitFont(h.text, 720, 24);
  const tw = ctx.measureText(h.text).width + 40;
  const cx = L.containerArea.x + L.containerArea.w / 2, y = 846;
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
  g.addColorStop(0, A.theme.hud[0]); g.addColorStop(1, A.theme.hud[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = C.safety; ctx.fillRect(0, h - 2, W, 6);
  ctx.save(); ctx.beginPath(); ctx.rect(0, h - 2, W, 6); ctx.clip();
  ctx.fillStyle = C.ink;
  for (let x = -10; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, h + 4); ctx.lineTo(x + 8, h - 2); ctx.lineTo(x + 16, h - 2); ctx.lineTo(x + 8, h + 4); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = 'rgba(43,38,35,0.2)'; ctx.fillRect(0, h + 4, W, 3);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  const title = A.extraNum ? t('port.hudExtra', { n: A.extraNum }) : t('port.hudTitle', { n: A.stageIndex + 1 });
  fitFont(title, 440, 28); ctx.fillText(title, 24, h / 2 + 1);

  const sp = 1 + A.hudPulse * 0.25;
  ctx.save(); ctx.translate(510, h / 2); ctx.scale(sp, sp); drawStar(0, 0, 20, '#ffd740', '#c79100'); ctx.restore();
  ctx.fillStyle = A.hudPulse > 0.1 ? '#ffd740' : '#fff';
  const pts = t('points', { n: A.points });
  fitFont(pts, 220, 28); ctx.fillText(pts, 542, h / 2 + 1);

  // счётчик партий: «Партия 1 / 3»
  drawClosedContainer(790, h / 2 - 13, 40, 26, '#D96B43');
  ctx.fillStyle = '#fff';
  const tt = t('port.wave', { n: Math.min(A.wave + 1, A.waves), m: A.waves });
  fitFont(tt, 280, 28); ctx.fillText(tt, 844, h / 2 + 1);

  // сегменты по контейнерам этапа (правый край свободен под кнопки «звук» и «пауза»)
  const m = A.totalContainers;
  const x0 = 1140, x1 = 1390, segW = (x1 - x0) / m;
  const cur0 = A.history.length;
  for (let i = 0; i < m; i++) {
    let col = 'rgba(255,255,255,0.25)';
    if (i < A.history.length) col = A.history[i] ? '#6DBE5E' : '#E0604A';
    else if (i < cur0 + A.perWave && A.boxes && A.boxes[i - cur0]?.exact) col = '#9BE08F';
    else if (i < cur0 + A.perWave) col = 'rgba(242,183,5,' + (0.55 + 0.4 * Math.sin(A.time * 5)) + ')';
    ctx.fillStyle = col; rr(x0 + i * segW + 1.5, h / 2 - 10, segW - 3, 20, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(43,38,35,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

/* ===================== атмосфера спецрейсов ===================== */
function drawWeather(A) {
  const th = A.theme;
  if (th.rain) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,35,55,0.18)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(210,225,240,0.45)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const sp = 700 + (i % 5) * 60;
      const x = (hash(i) * (W + 300) + A.time * sp * 0.35) % (W + 300) - 150;
      const y = (hash(i, 3) * (H + 200) + A.time * sp) % (H + 200) - 100;
      line(x, y, x - 9, y + 26);
    }
    const flash = Math.max(0, Math.sin(A.time * 0.9) - 0.985) * 40;
    if (flash > 0) { ctx.fillStyle = 'rgba(235,245,255,' + Math.min(0.35, flash) + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
  if (th.sunset) {
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(255,140,80,0.16)'); g.addColorStop(0.6, 'rgba(255,120,90,0.05)'); g.addColorStop(1, 'rgba(120,70,190,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}

/* ===================== кадр ===================== */
export function renderPort(A) {
  useCtx(A.ctx);
  Object.assign(C, BASE_C, A.theme.palette);
  drawWater(A);
  drawQuay(A);
  drawShip(A);
  drawYard(A);
  const onPier = A.boxes && A.phase !== 'ship' && A.phase !== 'done';
  if (onPier) for (const box of A.boxes) drawContainer(A, box);
  drawCraneShadows(A);
  drawHeld(A);
  drawCrane(A);
  drawShipping(A);
  A.fx.drawParticles(ctx);
  A.fx.drawFloaters(ctx);
  useCtx(A.ctx);
  drawWeather(A);
  if (onPier) for (const box of A.boxes) drawBoard(A, box);
  drawLegend(A);
  if (A.mode === 'express') drawShiftTimer(A);
  drawTooltip(A);
  drawHint(A);
  drawHUD(A);
}
