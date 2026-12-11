/* Отрисовка склада. Все функции получают активность A (состояние) и рисуют в A.ctx.
   Стиль: светлый солнечный склад, чистая 2.5D-векторная графика с чёткими тёмными контурами.
   Слева направо: стеллаж у левой стены → сетка паллет 3×3 → зона погрузки → ворота → грузовик. */

import { ctx, useCtx, rr, circle, ellipse, tri, line, font, fitFont, drawStar, shade } from '../../../assets/drawers/draw_utils.js';
import { drawIcon } from '../../../assets/drawers/icons.js';
import { drawMiniTruck } from '../../../assets/drawers/transport.js';
import { drawHero } from '../../../assets/drawers/hero.js';
import { OP_SYMBOL } from '../../shared_gameplay/formula_generator.js';
import { t } from '../../core/i18n.js';
import { clamp, lerp, easeOutBack, easeInOut, approach } from '../../core/utils.js';
import { LAYOUT as L } from './layout.js';
import { drawWoodCrate } from './warehouse_crate.js';

const W = 1600, H = 900;

/* Палитра сцены */
const C = {
  outline: '#2B2623', ink: '#3A3532',
  floor: '#CBC4B8', seam: '#B3AB9E',
  wall: '#E8E3DB', wallTrim: '#D3CCC1', wallTop: '#C9C1B5',
  beam: '#E0A93A', beamDark: '#B98226',
  shadow: 'rgba(35,30,25,0.22)',
  shutter: '#A8B0B8', shutterDark: '#8D959D',
  safety: '#F2B705',
  rack: '#7A828A', rackDeck: '#C9CDD1',
  pallet: '#C69358', palletSide: '#9A6B3A', palletGap: '#7E5530',
  road: '#9BA2A9',
  cab: '#E67E22', body: '#EAECEF',
};

/* Жёлто-чёрная полоса безопасности с контуром */
function stripes(x, y, w, h) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = C.safety; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.outline;
  for (let i = -h - 20; i < w + h; i += 20) {
    ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + 10, y + h); ctx.lineTo(x + i + 10 + h, y); ctx.lineTo(x + i + h, y); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
}

/* ===================== окружение ===================== */
function drawRoad() {
  const rd = L.road;
  ctx.fillStyle = C.road; ctx.fillRect(rd.x, L.hudHeight, rd.w, H - L.hudHeight);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = L.hudHeight; y < H; y += 26) ctx.fillRect(rd.x, y, rd.w, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(W - 24, L.hudHeight, 5, H);                                   // кромка дороги
  for (let y = L.hudHeight + 10; y < H; y += 60) ctx.fillRect(rd.x + 22, y, 5, 32);   // разметка у стены
  // жёлтый козырёк-разметка у ворот рампы
  ctx.fillStyle = 'rgba(242,183,5,0.85)';
  ctx.fillRect(rd.x, L.gate.top, 12, L.gate.bottom - L.gate.top);
}

/** Грузовой фургон, вид сверху (кабиной вниз). (x, y) — центр верхнего края кузова.
    rampT 0..1 — выдвинутый влево пандус длиной rampLen; accent — цвет полос на кузове. */
function drawTruck(x, y, accent, rampT, rampLen) {
  const bw = 136, bh = 282, cabH = 98, left = x - bw / 2;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = C.shadow; rr(left + 10, y + 12, bw, bh + cabH + 8, 16); ctx.fill();
  // колёса
  ctx.fillStyle = C.outline;
  for (const wy of [y + 36, y + 96, y + bh + cabH * 0.55]) {
    rr(left - 9, wy - 22, 16, 44, 5); ctx.fill();
    rr(left + bw - 7, wy - 22, 16, 44, 5); ctx.fill();
  }
  // пандус к воротам склада (влево)
  if (rampT > 0.01) {
    const rw = (rampLen || 50) * rampT;
    ctx.fillStyle = '#BCC2C7'; ctx.fillRect(left - rw - 2, y + 110, rw + 6, 120);
    ctx.strokeStyle = '#8D959D'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const ly = y + 118 + i * 19; line(left - rw, ly, left, ly); }
    ctx.strokeStyle = C.outline; ctx.strokeRect(left - rw - 2, y + 110, rw + 6, 120);
  }
  // светлый кузов
  ctx.fillStyle = C.body; rr(left, y, bw, bh, 8); ctx.fill();
  ctx.strokeStyle = '#D2D6DB'; ctx.lineWidth = 3;
  for (let ly = y + 30; ly < y + bh - 10; ly += 34) line(left + 14, ly, left + bw - 14, ly);
  // оранжевые борта фургона (как в ориентире), белая крыша-рама
  ctx.fillStyle = '#F39A2E'; ctx.fillRect(left + 3, y + 6, 14, bh - 12); ctx.fillRect(left + bw - 17, y + 6, 14, bh - 12);
  ctx.fillStyle = '#C9741C'; ctx.fillRect(left + 3, y + 6, 4, bh - 12); ctx.fillRect(left + bw - 7, y + 6, 4, bh - 12);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5;
  ctx.strokeRect(left + 3, y + 6, 14, bh - 12); ctx.strokeRect(left + bw - 17, y + 6, 14, bh - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(left + 22, y + 6, 6, bh - 12);   // блик крыши
  ctx.fillStyle = '#C5CBD1'; ctx.fillRect(left + 4, y + 2, bw - 8, 10);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; rr(left, y, bw, bh, 8); ctx.stroke();
  if (rampT > 0.01) {                                                        // открытая боковая дверь
    ctx.fillStyle = 'rgba(43,38,35,' + (0.85 * rampT) + ')';
    ctx.fillRect(left, y + 104, 12, 132);
  }
  // логотип на крыше: стрелка в ящик (без текста)
  ctx.save();
  ctx.translate(x, y + bh / 2);
  ctx.fillStyle = accent; rr(-34, -34, 68, 68, 10); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff'; rr(-22, -22, 44, 44, 6); ctx.fill();
  ctx.fillStyle = accent; tri(-12, -4, 12, -4, 0, 12); ctx.fill(); ctx.fillRect(-4, -16, 8, 14);
  ctx.restore();
  ctx.fillStyle = C.ink; ctx.fillRect(x - 30, y + bh - 2, 60, 10);
  // яркая оранжевая кабина
  const cy = y + bh + 6;
  ctx.fillStyle = shade(C.cab, -0.25); rr(left + 6, cy + 4, bw - 12, cabH, [10, 10, 26, 26]); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = C.cab; rr(left + 6, cy, bw - 12, cabH - 4, [10, 10, 24, 24]); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = shade(C.cab, 0.25); rr(left + 18, cy + 8, bw - 36, 34, 8); ctx.fill();   // крыша кабины
  ctx.lineWidth = 2; ctx.stroke();
  // лобовое стекло с бликами
  ctx.fillStyle = '#35506A';
  ctx.beginPath();
  ctx.moveTo(left + 18, cy + 52); ctx.lineTo(left + bw - 18, cy + 52);
  ctx.lineTo(left + bw - 24, cy + 78); ctx.lineTo(left + 24, cy + 78); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.moveTo(left + 32, cy + 55); ctx.lineTo(left + 50, cy + 55); ctx.lineTo(left + 40, cy + 75); ctx.lineTo(left + 26, cy + 75); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.moveTo(left + 58, cy + 55); ctx.lineTo(left + 66, cy + 55); ctx.lineTo(left + 56, cy + 75); ctx.lineTo(left + 48, cy + 75); ctx.closePath(); ctx.fill();
  // зеркала и фары
  ctx.fillStyle = C.ink; rr(left - 2, cy + 46, 10, 18, 3); ctx.fill(); rr(left + bw - 8, cy + 46, 10, 18, 3); ctx.fill();
  ctx.fillStyle = '#FFF3B0';
  rr(left + 16, cy + cabH - 12, 22, 9, 4); ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.stroke();
  rr(left + bw - 38, cy + cabH - 12, 22, 9, 4); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawFloor(A) {
  const f = L.floor;
  ctx.fillStyle = C.floor; ctx.fillRect(f.x, f.y, f.w, f.h);
  // крупные бетонные плиты с лёгкой разницей тона и мягкими швами
  let i = 0;
  for (let x = f.x; x < f.x + f.w; x += 150, i++) {
    let j = 0;
    for (let y = f.y; y < f.y + f.h; y += 125, j++) {
      const k = (i * 5 + j * 3) % 4;
      if (k === 0) { ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(x, y, 150, 125); }
      else if (k === 2) { ctx.fillStyle = 'rgba(35,30,25,0.035)'; ctx.fillRect(x, y, 150, 125); }
    }
  }
  ctx.strokeStyle = C.seam; ctx.lineWidth = 2;
  for (let x = f.x + 150; x < f.x + f.w; x += 150) line(x, f.y, x, f.y + f.h);
  for (let y = f.y + 125; y < f.y + f.h; y += 125) line(f.x, y, f.x + f.w, y);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  for (let x = f.x + 152; x < f.x + f.w; x += 150) line(x, f.y, x, f.y + f.h);
  for (let y = f.y + 127; y < f.y + f.h; y += 125) line(f.x, y, f.x + f.w, y);
  // мягкие тени от стен
  let g = ctx.createLinearGradient(0, f.y, 0, f.y + 18);
  g.addColorStop(0, 'rgba(43,38,35,0.16)'); g.addColorStop(1, 'rgba(43,38,35,0)');
  ctx.fillStyle = g; ctx.fillRect(f.x, f.y, f.w, 18);
  g = ctx.createLinearGradient(f.x, 0, f.x + 14, 0);
  g.addColorStop(0, 'rgba(43,38,35,0.14)'); g.addColorStop(1, 'rgba(43,38,35,0)');
  ctx.fillStyle = g; ctx.fillRect(f.x, f.y, 14, f.h);

  // жёлтые уголки-разметка мест паллет
  ctx.strokeStyle = C.safety; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const p of A.pallets) {
    const r = p.rect, m = 16, k = 22;
    const x0 = r.x - m, y0 = r.y - m - 36, x1 = r.x + r.w + m, y1 = r.y + r.h + m + 8;
    for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx * k, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * k); ctx.stroke();
    }
  }
  // жёлто-чёрная разметка рампы вдоль ворот
  stripes(L.wallX - 16, L.gate.top, 16, L.gate.bottom - L.gate.top);
}

/** Рольставня ворот в задней стене. */
function drawShutter(x, y, w, h) {
  ctx.fillStyle = C.shutter; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.shutterDark; ctx.lineWidth = 2;
  for (let yy = y + 14; yy < y + h; yy += 7) line(x + 2, yy, x + w - 2, yy);
  ctx.fillStyle = '#8A939B'; ctx.fillRect(x - 4, y, w + 8, 10);              // короб ставни
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.strokeRect(x - 4, y, w + 8, 10);
  ctx.strokeRect(x, y + 10, w, h - 10);
  ctx.fillStyle = C.ink; rr(x + w / 2 - 12, y + h - 10, 24, 5, 2); ctx.fill();  // ручка
  stripes(x - 14, y + 16, 10, h - 16);                                         // отбойники по бокам
  stripes(x + w + 4, y + 16, 10, h - 16);
}

/** Декоративный погрузчик у задней стены (вид сверху, вилами к залу). */
function drawForklift(cx, by) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = C.shadow; ellipse(cx + 6, by + 62, 40, 30); ctx.fill();
  ctx.fillStyle = '#9AA3AB';                                                 // вилы
  rr(cx - 19, by + 60, 9, 34, 2); ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  rr(cx + 10, by + 60, 9, 34, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.ink; rr(cx - 26, by + 54, 52, 9, 3); ctx.fill();         // мачта
  ctx.fillStyle = C.outline;                                                 // колёса
  for (const [dx, dy] of [[-32, 8], [24, 8], [-32, 36], [24, 36]]) { rr(cx + dx, by + dy, 8, 16, 3); ctx.fill(); }
  ctx.fillStyle = C.safety; rr(cx - 26, by, 52, 58, 10); ctx.fill();        // корпус
  ctx.stroke();
  ctx.fillStyle = C.ink; rr(cx - 23, by - 6, 46, 14, 6); ctx.fill();         // противовес
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3;                                // защитная крыша
  ctx.strokeRect(cx - 17, by + 14, 34, 32);
  line(cx - 17, by + 25, cx + 17, by + 25); line(cx - 17, by + 36, cx + 17, by + 36);
  ctx.fillStyle = '#F7E3A0'; rr(cx - 9, by + 46, 18, 6, 2); ctx.fill();      // фары
  ctx.restore();
}

/** Стопка пустых паллет у задней стены (симметрично погрузчику). */
function drawPalletStack(cx, by) {
  ctx.fillStyle = C.shadow; rr(cx - 52, by + 14, 112, 76, 4); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const y = by + 12 - i * 8;
    ctx.fillStyle = C.palletSide; rr(cx - 55, y + 6, 110, 64, 3); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.pallet; rr(cx - 55, y, 110, 64, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.palletGap;
    for (let k = 1; k < 4; k++) ctx.fillRect(cx - 53, y + k * 16 - 2, 106, 4);
  }
}

function drawBackWall() {
  const b = L.backWall, x0 = L.leftWall.x, x1 = L.wallX + L.wallW;
  ctx.fillStyle = C.wall; ctx.fillRect(x0, b.y, x1 - x0, b.h);
  ctx.strokeStyle = 'rgba(43,38,35,0.08)'; ctx.lineWidth = 2;
  for (let x = x0 + 50; x < x1; x += 50) line(x, b.y + 12, x, b.y + b.h - 10);   // стеновые панели
  ctx.fillStyle = C.wallTop; ctx.fillRect(x0, b.y, x1 - x0, 10);                 // карниз
  ctx.fillStyle = C.wallTrim; ctx.fillRect(x0, b.y + b.h - 10, x1 - x0, 10);     // цоколь
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2;
  line(x0, b.y + 10, x1, b.y + 10); line(x0, b.y + b.h, x1, b.y + b.h);

  // высокие рольставни — строго над столбцами паллет
  const pw = L.palletSize.w;
  const cols = [...new Set(L.pallets.map(p => p.x))];
  for (const cx of cols) drawShutter(cx - pw / 2, b.y + 14, pw, b.h - 14);
  // тёплый каркас здания (как в ориентире): жёлтые колонны в простенках, балка и подкосы
  const step = cols.length > 1 ? cols[1] - cols[0] : 300;
  const posts = [cols[0] - step / 2, ...cols.map(cx => cx + step / 2)];
  ctx.fillStyle = C.beam; ctx.fillRect(x0, b.y + 10, x1 - x0, 9);
  ctx.fillStyle = C.beamDark; ctx.fillRect(x0, b.y + 16, x1 - x0, 3);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.strokeRect(x0, b.y + 10, x1 - x0, 9);
  for (const px of posts) {
    ctx.strokeStyle = C.outline; ctx.lineWidth = 7;                             // подкосы
    line(px - 30, b.y + 19, px - 6, b.y + 40); line(px + 30, b.y + 19, px + 6, b.y + 40);
    ctx.strokeStyle = C.beam; ctx.lineWidth = 4;
    line(px - 30, b.y + 19, px - 6, b.y + 40); line(px + 30, b.y + 19, px + 6, b.y + 40);
    ctx.fillStyle = C.beam; ctx.fillRect(px - 9, b.y + 10, 18, b.h - 10);
    ctx.fillStyle = C.beamDark; ctx.fillRect(px + 3, b.y + 10, 6, b.h - 10);
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.strokeRect(px - 9, b.y + 10, 18, b.h - 10);
    ctx.fillStyle = C.ink; circle(px - 3, b.y + 26, 1.8); ctx.fill(); circle(px - 3, b.y + 60, 1.8); ctx.fill();
  }
  // огнетушитель у последней колонны
  const ex = posts[posts.length - 1] + 26;
  ctx.fillStyle = '#D94B3A'; rr(ex, b.y + 36, 13, 28, 5); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillRect(ex + 3, b.y + 31, 7, 6);

  // погрузчик и стопка пустых паллет — в простенках между воротами
  if (cols.length >= 3) {
    drawPalletStack((cols[0] + cols[1]) / 2, b.y + b.h - 34);
    drawForklift((cols[1] + cols[2]) / 2, b.y + b.h - 44);
  }
}

function drawWalls() {
  const wx = L.wallX, ww = L.wallW, top = L.hudHeight;
  const wall = (x, y, w, h) => {
    ctx.fillStyle = C.wallTrim; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x, y, w, 3);
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  };
  wall(L.leftWall.x, top, L.leftWall.w, H - top);                               // левая стена
  wall(0, L.floor.y + L.floor.h, wx + ww, H - L.floor.y - L.floor.h);           // нижняя стена
  wall(wx, top, ww, L.gate.top - top);                                          // правая стена с воротами
  wall(wx, L.gate.bottom, ww, H - L.gate.bottom);
  stripes(wx - 4, L.gate.top - 16, ww + 8, 16);
  stripes(wx - 4, L.gate.bottom, ww + 8, 16);
  ctx.strokeStyle = 'rgba(43,38,35,0.45)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  line(wx + ww / 2, L.gate.top, wx + ww / 2, L.gate.bottom);
  ctx.setLineDash([]);
}

function drawGateSign() {
  const w = 212, h = 44, x = W - w - 10, y = 78;
  ctx.fillStyle = 'rgba(43,38,35,0.25)'; rr(x + 3, y + 4, w, h, 8); ctx.fill();
  ctx.fillStyle = '#2F8A55'; rr(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; rr(x + 5, y + 5, w - 10, h - 10, 6); ctx.stroke();
  ctx.fillStyle = '#fff'; fitFont(t('wh.gate'), w - 24, 19); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(t('wh.gate'), x + w / 2, y + h / 2 + 1);
}

/** Один ряд стеллажей вдоль левой стены (вид сверху): стойки, балки и картонные коробки. */
function drawRack(r) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = C.shadow; ctx.fillRect(r.x + 6, r.y + 6, r.w, r.h);
  ctx.fillStyle = C.rackDeck; ctx.fillRect(r.x, r.y, r.w, r.h);
  const n = Math.max(1, Math.round(r.h / 88)), seg = r.h / n;
  const boxCols = ['#D9B27A', '#C99A5E', '#E2BE88'];
  for (let i = 0; i < n; i++) {
    const sy = r.y + i * seg;
    for (let k = 0; k < 2; k++) {
      const bx = r.x + 10, by = sy + 8 + k * (seg / 2 - 4), bw = r.w - 20, bh = seg / 2 - 12;
      ctx.fillStyle = boxCols[(i + k) % 3]; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(bx + bw / 2 - 3, by, 6, bh);   // скотч
      ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, bh);
    }
    ctx.fillStyle = C.rack; ctx.fillRect(r.x, sy - 3, r.w, 6);               // поперечная балка
  }
  ctx.fillStyle = C.rack; ctx.fillRect(r.x, r.y + r.h - 3, r.w, 6);
  ctx.fillRect(r.x, r.y, 7, r.h); ctx.fillRect(r.x + r.w - 7, r.y, 7, r.h); // стойки
  ctx.fillStyle = shade(C.rack, -0.3);
  for (let y = r.y + 10; y < r.y + r.h; y += 14) { ctx.fillRect(r.x + 2.5, y, 2, 4); ctx.fillRect(r.x + r.w - 4.5, y, 2, 4); }
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.restore();
}

/* ===================== зона погрузки ===================== */
function drawZone(A) {
  const z = A.zoneGrid, b = L.zoneBorder;
  const highlight = A.target && A.target.kind === 'zone';
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = highlight ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.5)';
  ctx.fillRect(z.x, z.y, z.w, z.h);
  // жёлтая рамка с белым пунктиром
  ctx.strokeStyle = C.safety; ctx.lineWidth = b; ctx.strokeRect(z.x + b / 2, z.y + b / 2, z.w - b, z.h - b);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
  ctx.strokeRect(z.x + b / 2, z.y + b / 2, z.w - b, z.h - b); ctx.setLineDash([]);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2;
  ctx.strokeRect(z.x, z.y, z.w, z.h); ctx.strokeRect(z.x + b, z.y + b, z.w - b * 2, z.h - b * 2);
  // сплошная светлая сетка ячеек (как разметка на полу в ориентире)
  for (const sp of z.slots) {
    const cx = sp.x - z.cellW / 2, cy = sp.y - z.cellH / 2;
    ctx.fillStyle = (sp.col + sp.row) % 2 ? '#F7F5F0' : '#FFFFFF'; ctx.fillRect(cx, cy, z.cellW, z.cellH);
    ctx.strokeStyle = '#B9B2A6'; ctx.lineWidth = 1.5; ctx.strokeRect(cx, cy, z.cellW, z.cellH);
  }
  // границы столбцов-десятков
  ctx.strokeStyle = '#8F887D'; ctx.lineWidth = 2;
  for (let col = 1; col < z.cols; col++) {
    const x = z.inner.x + z.cellW * col;
    line(x, z.inner.y + 2, x, z.inner.y + z.inner.h - 2);
  }
  // заметный разделитель «5 + 5» посередине каждого столбца
  ctx.lineCap = 'round';
  for (const d of z.dividers) {
    ctx.strokeStyle = C.outline; ctx.lineWidth = 5; line(d.x1, d.y, d.x2, d.y);
    ctx.strokeStyle = C.safety; ctx.lineWidth = 2; line(d.x1 + 3, d.y, d.x2 - 3, d.y);
  }
  if (highlight) {
    ctx.strokeStyle = 'rgba(242,183,5,' + (0.6 + 0.4 * Math.sin(A.time * 8)) + ')'; ctx.lineWidth = 5;
    ctx.strokeRect(z.x - 5, z.y - 5, z.w + 10, z.h + 10);
  }
  fitFont(t('wh.zone'), z.w + 20, 20); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = C.outline;
  ctx.fillText(t('wh.zone'), z.x + z.w / 2, z.y + z.h + 20);
  // счётчик ящиков в зоне (слева сверху — справа стоит водитель)
  if (A.zone.length) {
    const cx = z.x + 6, cy = z.y - 6;
    ctx.fillStyle = '#3F7CAC'; circle(cx, cy, 20); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = font(19); ctx.fillText(String(A.zone.length), cx, cy + 1);
  }
  ctx.restore();
}

function drawZoneCrates(A) {
  const z = A.zoneGrid;
  // рисуем сверху вниз по экрану (слоты нумеруются по столбцам, а перекрытие — по строкам)
  A.zone.slice().sort((a, b) => (z.slots[a.slot].y - z.slots[b.slot].y) || (a.slot - b.slot)).forEach(c => {
    const sp = z.slots[c.slot];
    const k = easeOutBack(clamp(c.pop, 0, 1));
    if (k <= 0.01) return;
    ctx.save(); ctx.translate(sp.x, sp.y - 6); ctx.scale(k, k);
    drawWoodCrate(ctx, 0, 0, z.size - 4, c.item, { depth: 10 });
    ctx.restore();
  });
  for (const f of A.fading) {
    const k = f.t / 0.7;
    ctx.save(); ctx.translate(f.x + Math.sin(f.t * 60) * 4 * (1 - k), f.y - 6);
    ctx.scale(1 - k * 0.5, 1 - k * 0.5);
    drawWoodCrate(ctx, 0, 0, z.size - 4, f.item, { depth: 10, alpha: 1 - k });
    ctx.restore();
  }
}

function drawPallet(A, p) {
  const r = p.rect;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = C.shadow; rr(r.x + 8, r.y + 12, r.w + 2, r.h + 2, 6); ctx.fill();   // контактная тень
  // боковая грань с опорными брусками
  ctx.fillStyle = C.palletSide; rr(r.x, r.y + 8, r.w, r.h, 4); ctx.fill();
  ctx.fillStyle = C.palletGap;
  for (const k of [0.27, 0.73]) ctx.fillRect(r.x + r.w * k - 14, r.y + r.h + 1, 28, 6);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; rr(r.x, r.y + 8, r.w, r.h, 4); ctx.stroke();
  // верхний настил: доски с прорезями
  ctx.fillStyle = C.pallet; rr(r.x, r.y, r.w, r.h, 4); ctx.fill();
  ctx.fillStyle = C.palletGap;
  for (let i = 1; i < 5; i++) ctx.fillRect(r.x + 3, r.y + (r.h / 5) * i - 2, r.w - 6, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 5; i++) ctx.fillRect(r.x + 4, r.y + (r.h / 5) * i + 3, r.w - 8, 2);
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2; rr(r.x, r.y, r.w, r.h, 4); ctx.stroke();
  ctx.restore();
  if (!p.item) return;

  if (p.glow > 0.01) {
    ctx.save();
    ctx.globalAlpha = p.glow * (0.65 + 0.35 * Math.sin(A.time * 8));
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
    rr(r.x - 8, r.y - 72, r.w + 16, r.h + 88, 14); ctx.stroke();
    ctx.restore();
  }
  // полная паллета: 2×2 ящика-кубика на настиле и один сверху (объёмные передние грани)
  const cs = 54, d = 24;
  drawWoodCrate(ctx, p.x - 33, p.y - 26, cs, p.item, { depth: d });
  drawWoodCrate(ctx, p.x + 33, p.y - 26, cs, p.item, { depth: d });
  drawWoodCrate(ctx, p.x - 33, p.y + 4, cs, p.item, { depth: d });
  drawWoodCrate(ctx, p.x + 33, p.y + 4, cs, p.item, { depth: d });
  drawWoodCrate(ctx, p.x, p.y - 46, cs, p.item, { depth: d, noShadow: true });
  useCtx(A.ctx);

  if (p.glow > 0.5) {
    const ay = r.y - 92 + Math.sin(A.time * 6) * 6;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = C.outline; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    tri(p.x - 14, ay - 14, p.x + 14, ay - 14, p.x, ay + 4); ctx.fill(); ctx.stroke();
  }
}

/* ===================== формула (накладная и калькулятор) ===================== */
export function drawFormula(c, order, centerX, cy, maxW, opt, time) {
  useCtx(c);
  const tokens = [];
  order.terms.forEach((tm, i) => {
    const minus = i > 0 && order.ops[i - 1] === '-';
    if (i > 0) tokens.push({ kind: 'op', text: OP_SYMBOL[order.ops[i - 1]] || order.ops[i - 1], minus });
    tokens.push({ kind: 'num', text: String(tm.count), minus });
    tokens.push({ kind: 'icon', item: tm.item, minus });
  });
  tokens.push({ kind: 'op', text: '=' });
  tokens.push({ kind: 'ans', text: opt.answerText || '?' });

  let numSize = opt.numSize, iconSize = opt.iconSize, gap = opt.gap, k = 1;
  const measure = () => {
    let w = 0;
    tokens.forEach(tk => {
      if (tk.kind === 'icon') tk.w = iconSize;
      else if (tk.kind === 'ans' && opt.box) tk.w = opt.box.w * k;
      else { ctx.font = font(numSize); tk.w = ctx.measureText(tk.text).width; }
      w += tk.w;
    });
    return w + gap * (tokens.length - 1);
  };
  let total = measure();
  if (total > maxW) { k = maxW / total; numSize *= k; iconSize *= k; gap *= k; total = measure(); }
  let x = centerX - total / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  tokens.forEach(tk => {
    if (tk.kind === 'icon') {
      if (tk.minus) {
        ctx.fillStyle = 'rgba(229,57,53,0.12)'; rr(x - 3, cy - iconSize / 2 - 3, tk.w + 6, iconSize + 6, 10); ctx.fill();
      }
      drawIcon(c, tk.item, x + tk.w / 2, cy, iconSize);
    } else if (tk.kind === 'ans' && opt.box) {
      const bw = opt.box.w * k, bh = opt.box.h * k;
      ctx.fillStyle = '#ffffff'; rr(x, cy - bh / 2, bw, bh, 16 * k); ctx.fill();
      ctx.strokeStyle = '#1e88e5'; ctx.lineWidth = 6; ctx.stroke();
      ctx.font = font(numSize); ctx.textAlign = 'center';
      if (opt.box.text) { ctx.fillStyle = '#2b3a55'; ctx.fillText(opt.box.text, x + bw / 2, cy + 4); }
      else {
        ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 6);
        ctx.fillStyle = '#8e44ad'; ctx.fillText('?', x + bw / 2, cy + 4);
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = 'left';
    } else {
      ctx.font = font(numSize);
      let col = '#2b3a55';
      if (tk.kind === 'op') col = tk.minus ? '#e53935' : '#e67e22';
      if (tk.kind === 'num' && tk.minus) col = '#c62828';
      if (tk.kind === 'ans') col = opt.answerColor || '#8e44ad';
      ctx.save();
      if (tk.kind === 'ans' && opt.pulse) {
        const pz = 1 + Math.sin(time * 5) * 0.08;
        ctx.translate(x + tk.w / 2, cy); ctx.scale(pz, pz); ctx.translate(-(x + tk.w / 2), -cy);
      }
      ctx.fillStyle = col; ctx.fillText(tk.text, x, cy + 3);
      ctx.restore();
    }
    x += tk.w + gap;
  });
}

function drawBubble(A) {
  const r = A.round;
  if (!r || r.bubbleT <= 0.01) return;
  const b = L.bubble, ds = L.driver.stand;
  const k = r.bubbleT >= 1 ? 1 : easeOutBack(r.bubbleT);
  const anchorX = ds.x, anchorY = ds.y - 114;
  // если герой со стопкой зашёл под накладную — делаем её полупрозрачной
  const p = A.player, n = A.carry.count;
  const top = p.y - 110 - n * 15 - (n ? 40 : 0);
  const under = p.x + 45 > b.x && p.x - 30 < b.x + b.w && top < b.y + b.h && p.y > b.y;
  r.see = approach(r.see == null ? 1 : r.see, under ? 0.35 : 1, 0.08);
  ctx.save();
  ctx.globalAlpha = r.see;
  ctx.translate(anchorX, anchorY); ctx.scale(k, k); ctx.translate(-anchorX, -anchorY);

  const border = r.result === 'ok' ? '#2e9d48' : r.result === 'fail' ? '#e53935' : '#2b3a55';
  const tail = () => {
    ctx.beginPath();
    // хвостик со стороны водителя (он стоит справа, у зоны погрузки)
    const tx0 = anchorX > b.x + b.w / 2 ? b.x + b.w - 84 : b.x + 30;
    ctx.moveTo(tx0, b.y + b.h - 4); ctx.lineTo(tx0 + 54, b.y + b.h - 4); ctx.lineTo(anchorX + 4, anchorY + 4); ctx.closePath();
  };
  ctx.fillStyle = 'rgba(43,38,35,0.22)'; rr(b.x + 5, b.y + 7, b.w, b.h, 22); ctx.fill();
  ctx.fillStyle = '#fffdf5'; tail(); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = r.result === 'fail' ? 7 : 5; ctx.lineJoin = 'round'; ctx.stroke();
  rr(b.x, b.y, b.w, b.h, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fffdf5'; tail(); ctx.fill();

  ctx.save(); rr(b.x, b.y, b.w, b.h, 22); ctx.clip();
  ctx.fillStyle = r.result === 'ok' ? '#d6f2dc' : r.result === 'fail' ? '#fde0de' : '#dfe9f7';
  ctx.fillRect(b.x, b.y, b.w, 36);
  ctx.restore();
  ctx.strokeStyle = border; ctx.lineWidth = r.result === 'fail' ? 7 : 5; rr(b.x, b.y, b.w, b.h, 22); ctx.stroke();
  const inv = t('wh.invoice', { n: r.number });
  fitFont(inv, b.w * 0.45, 19); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2b3a55';
  ctx.fillText(inv, b.x + 22, b.y + 19);
  const st = r.result === 'ok' ? t('wh.stOk') : r.result === 'fail' ? t('wh.stFail') : t('wh.stCollect');
  fitFont(st, b.w * 0.47, 16, '600'); ctx.textAlign = 'right'; ctx.fillStyle = '#5a6b85';
  ctx.fillText(st, b.x + b.w - 22, b.y + 19);

  drawFormula(ctx, r.order, b.x + b.w / 2, b.y + 36 + (b.h - 36) / 2 + 2, b.w - 40, {
    numSize: 66, iconSize: 64, gap: 12,
    answerText: r.result ? String(r.order.total) : '?',
    answerColor: r.result === 'ok' ? '#2e9d48' : r.result === 'fail' ? '#e53935' : '#8e44ad',
    pulse: !r.result,
  }, A.time);

  if (r.result) {
    const bx = b.x + b.w - 8, by = b.y + b.h - 8;
    ctx.fillStyle = r.result === 'ok' ? '#2e9d48' : '#e53935';
    circle(bx, by, 26); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
    if (r.result === 'ok') { ctx.moveTo(bx - 11, by); ctx.lineTo(bx - 3, by + 9); ctx.lineTo(bx + 12, by - 9); }
    else { ctx.moveTo(bx - 9, by - 9); ctx.lineTo(bx + 9, by + 9); ctx.moveTo(bx + 9, by - 9); ctx.lineTo(bx - 9, by + 9); }
    ctx.stroke();
  }
  ctx.restore();
}

/* ===================== эффекты, подсказки, HUD ===================== */
function drawFlying(A) {
  for (const f of A.flying) {
    if (f.t < 0) continue;
    const k = clamp(f.t / f.dur, 0, 1), e = easeInOut(k);
    const x = lerp(f.x0, f.x1, e), y = lerp(f.y0, f.y1, e) - Math.sin(Math.PI * k) * 90;
    const s = lerp(1, 0.45, e);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    drawWoodCrate(ctx, 0, 0, 50, f.item, { depth: 12 });
    ctx.restore();
  }
}

function drawHint(A) {
  const h = A.hint;
  if (!h) return;
  const a = Math.min(1, h.t * 6, (h.dur - h.t) * 4);
  const p = A.player, n = A.carry.count;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  fitFont(h.text, 900, 24);
  const tw = ctx.measureText(h.text).width + 36;
  const x = clamp(p.x - tw / 2, L.floor.x + 4, W - tw - 24);
  const y = Math.max(100, p.y - (n ? 205 + n * 15 : 165));
  ctx.fillStyle = 'rgba(43,38,35,0.22)'; rr(x + 3, y + 4, tw, 46, 23); ctx.fill();
  ctx.fillStyle = '#FFFBEA'; rr(x, y, tw, 46, 23); ctx.fill();
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = C.outline; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(h.text, x + tw / 2, y + 24);
  ctx.restore();
}

function drawHUD(A) {
  const h = L.hudHeight;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#4686B6'); g.addColorStop(1, '#3B729C');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  stripes(-2, h - 2, W + 4, 7);                                  // полоса безопасности под панелью

  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  const title = t('wh.hudTitle', { n: A.stageIndex + 1 });
  fitFont(title, 470, 28);
  ctx.fillText(title, 24, h / 2 + 1);

  const sp = 1 + A.hudPulse * 0.25;
  ctx.save(); ctx.translate(530, h / 2); ctx.scale(sp, sp);
  drawStar(0, 0, 20, '#ffd740', '#c79100');
  ctx.restore();
  ctx.fillStyle = A.hudPulse > 0.1 ? '#ffd740' : '#fff';
  const pts = t('points', { n: A.points });
  fitFont(pts, 220, 28);
  ctx.fillText(pts, 562, h / 2 + 1);

  const orders = A.stage.orders;
  drawMiniTruck(ctx, 815, h / 2, 1.1, C.cab);
  ctx.fillStyle = '#fff';
  const tt = t('wh.truck', { n: Math.min(A.truckIndex + 1, orders), m: orders });
  fitFont(tt, 270, 28);
  ctx.fillText(tt, 847, h / 2 + 1);

  // правый край свободен под круглые кнопки «звук» и «пауза» экрана игры
  const x0 = 1135, x1 = 1390, segW = (x1 - x0) / orders;
  for (let i = 0; i < orders; i++) {
    let col = 'rgba(255,255,255,0.25)';
    if (i < A.history.length) col = A.history[i] ? '#6DBE5E' : '#E0604A';
    else if (i === A.truckIndex) col = 'rgba(242,183,5,' + (0.55 + 0.4 * Math.sin(A.time * 5)) + ')';
    ctx.fillStyle = col; rr(x0 + i * segW + 2, h / 2 - 10, segW - 4, 20, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(43,38,35,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

/* ===================== кадр ===================== */
export function renderWarehouse(A) {
  useCtx(A.ctx);
  drawRoad();
  const r = A.round;
  if (r) drawTruck(L.truck.x, r.truckY, r.color, r.rampT, (L.truck.x - 68) - (L.wallX + L.wallW));
  drawFloor(A);
  drawBackWall();
  drawWalls();
  L.racks.forEach(drawRack);
  drawZone(A);
  drawZoneCrates(A);

  const list = A.pallets.map(p => ({ y: p.rect.y + p.rect.h, draw: () => drawPallet(A, p) }));
  const p = A.player;
  list.push({ y: p.y, draw: () => drawHero(ctx, {
    x: p.x, y: p.y, moving: p.moving, walkT: p.walkT, fx: p.fx, bounce: p.bounce, time: A.time,
    carry: A.carry.items, carryMax: A.carry.capacity, mood: 'neutral', outfit: A.outfit,
    crateDrawer: drawWoodCrate,
  }) });
  const d = A.driverState();
  if (d) list.push({ y: d.y, draw: () => drawHero(ctx, d) });
  list.sort((a, b) => a.y - b.y).forEach(o => { o.draw(); useCtx(A.ctx); });

  drawFlying(A);
  A.fx.drawParticles(ctx);
  drawGateSign();
  drawBubble(A);
  A.fx.drawFloaters(ctx);
  drawHint(A);
  drawHUD(A);
}
