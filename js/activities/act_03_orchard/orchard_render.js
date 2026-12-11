/* Отрисовка «Фруктового сада» (яркий спокойный 2.5D: вид сбоку-сверху, мягкие тени).
   Порядок: трава, полоса двора и площадки складов → дорога → поезд (прицепы с ящиками, лотками,
   пандусами и табло; трактор) → луг (изгородь, дерево, стог, корова, бочки, тачка, кусты) →
   склады → фермер → летящие предметы и частицы → HUD → подсказка.
   Поезд рисуется в координатах стоянки и сдвигается по горизонтали (rigShift). */

import { ctx, useCtx, rr, circle, line, font, fitFont, wrapLines, drawStar } from '../../../assets/drawers/draw_utils.js';
import {
  drawFruit, drawSlatCrate, drawTray, drawHandBasket, drawTractor, drawOrchardTree,
  drawCow, drawHaystack, drawBarrel, drawWheelbarrow, drawBerryBush,
} from '../../../assets/drawers/orchard_art.js';
import { drawHero } from '../../../assets/drawers/hero.js';
import { t, tr } from '../../core/i18n.js';
import { easeInOut, easeOutBack, seededRandom } from '../../core/utils.js';
import {
  W, H, HUD_H, TRACTOR_SCALE, TRACTOR_C, RIG, BED, TRAILER, CRATE, SPLIT, STORE, MEADOW_X, HINT, FRUIT_R,
  trailerX, rigShift, trailerCrate, trailerTray, trayFruitPos, storeCrate, storeTray, boardRect, packButton,
} from './layout.js';

const C = {
  ink: '#3E2A1A', wood: '#B07440', woodL: '#DDA566', woodD: '#7A4A22', plank: '#CF9A5E', plankD: '#B98249',
  blue: '#1E63C8', orange: '#F07800', green: '#2E9D48', red: '#E0362C', amber: '#FFB300',
  dirt: '#DDBA80', dirtD: '#C49A60', sand: '#E9D39C', sandD: '#D8BC80',
};
const GLOW = 'rgba(255,214,0,0.95)';

/* ---------- статичный декор (один раз): немного цветов на лугу ---------- */
const DECOR = (() => {
  const rnd = seededRandom(11);
  const flowers = [];
  while (flowers.length < 10) {
    flowers.push({ x: MEADOW_X + 20 + rnd() * 270, y: 490 + rnd() * 280, c: ['#FFFFFF', '#FFE082', '#F8BBD0'][flowers.length % 3], s: 0.9 + rnd() * 0.4 });
  }
  return { flowers };
})();

/* ===================== земля, дорога ===================== */
function drawGround(A) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, A.garden.grass[0]); g.addColorStop(1, A.garden.grass[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // полоса двора под пандусами (по ней ходит фермер)
  ctx.fillStyle = C.sandD; rr(8, 434, MEADOW_X - 14, 184, 34); ctx.fill();
  ctx.fillStyle = C.sand; rr(8, 430, MEADOW_X - 14, 180, 34); ctx.fill();
  // площадки складов
  for (let i = 0; i < 3; i++) {
    const x = trailerX(i);
    ctx.fillStyle = 'rgba(120,90,40,0.18)'; rr(x + 2, STORE.base - 186, TRAILER.w - 4, 214, 26); ctx.fill();
    ctx.fillStyle = C.sand; rr(x + 2, STORE.base - 192, TRAILER.w - 4, 212, 26); ctx.fill();
  }
  for (const f of DECOR.flowers) {
    ctx.fillStyle = f.c;
    for (let k = 0; k < 5; k++) { const a = k * 1.256; circle(f.x + Math.cos(a) * 3.4 * f.s, f.y + Math.sin(a) * 3.4 * f.s, 2.8 * f.s); ctx.fill(); }
    ctx.fillStyle = '#FFB300'; circle(f.x, f.y, 2 * f.s); ctx.fill();
  }
}

const ROAD = { top: 136, bottom: 446 };
function drawRoad() {
  ctx.fillStyle = C.dirtD; ctx.fillRect(0, ROAD.top - 6, W, ROAD.bottom - ROAD.top + 10);
  const g = ctx.createLinearGradient(0, ROAD.top, 0, ROAD.bottom);
  g.addColorStop(0, '#E6C892'); g.addColorStop(1, C.dirt);
  ctx.fillStyle = g; ctx.fillRect(0, ROAD.top, W, ROAD.bottom - ROAD.top);
  ctx.fillStyle = 'rgba(150,105,55,0.18)'; ctx.fillRect(0, BED.wall + 2, W, 14);
}

/* ===================== числа: десятки синие, единицы оранжевые ===================== */
function digitsText(n, cx, y, size) {
  const s = String(Math.max(0, n));
  ctx.font = font(size, 'bold');
  let x = cx - ctx.measureText(s).width / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < s.length; i++) {
    ctx.fillStyle = i === s.length - 1 ? C.orange : C.blue;
    ctx.fillText(s[i], x, y);
    x += ctx.measureText(s[i]).width;
  }
}
function measure(text, size) { ctx.font = font(size, 'bold'); return ctx.measureText(text).width; }

/* ===================== табло над прицепом ===================== */
function drawBoard(A, i, c, crop, time, parked) {
  const b = boardRect(i);
  const near = parked && c && c.glow > 0.5;
  const bounce = c ? Math.sin(c.pulse * Math.PI) * 6 : 0;
  const shake = c && c.shake > 0 ? Math.sin(time * 60) * 5 * c.shake : 0;
  ctx.fillStyle = C.woodD;
  for (const px of [b.x + 46, b.x + b.w - 46]) { rr(px - 6, b.y + b.h - 6, 12, BED.top - b.y - b.h + 2, 3); ctx.fill(); }
  ctx.save();
  ctx.translate(b.x + shake, b.y - bounce);
  ctx.fillStyle = 'rgba(40,25,10,0.26)'; rr(4, 6, b.w, b.h, 18); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, 0, b.h);
  g.addColorStop(0, '#FFFBEF'); g.addColorStop(1, '#F3E2BC');
  ctx.fillStyle = g; rr(0, 0, b.w, b.h, 18); ctx.fill();
  ctx.strokeStyle = near ? '#FFC400' : C.woodD; ctx.lineWidth = near ? 7 : 4;
  rr(0, 0, b.w, b.h, 18); ctx.stroke();

  // урожай прицепа
  drawFruit(ctx, crop, 36, b.h / 2 + 2, 22, { shadow: false });

  const cur = c ? A.value(c) : null, tg = c ? c.target : null;
  const lx = 112, ax = 172, rx = 238, ly = 17, vy = b.h / 2 + 12;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,196,0,0.25)'; rr(rx - 50, 7, 100, b.h - 14, 12); ctx.fill();
  ctx.fillStyle = 'rgba(62,42,26,0.7)';
  fitFont(t('orch.now'), 100, 18, 'bold'); ctx.fillText(t('orch.now'), lx, ly);
  fitFont(t('orch.goal'), 92, 18, 'bold'); ctx.fillText(t('orch.goal'), rx, ly);
  if (cur == null) { ctx.fillStyle = '#9E9E9E'; ctx.font = font(44, 'bold'); ctx.fillText('—', lx, vy); }
  else digitsText(cur, lx, vy, 46);
  if (tg != null) digitsText(tg, rx, vy, 46);
  ctx.strokeStyle = '#A1887F'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  line(ax - 13, vy, ax + 11, vy);
  ctx.beginPath(); ctx.moveTo(ax + 1, vy - 10); ctx.lineTo(ax + 12, vy); ctx.lineTo(ax + 1, vy + 10); ctx.stroke();

  // плашка ±N / ✓ — сколько ещё догрузить или снять
  if (c) {
    const d = c.target - cur, txt = (d > 0 ? '+' : '−') + Math.abs(d);
    const cx = b.w - 46, cy = b.h / 2, ph = 50;
    const pw = d === 0 ? 62 : Math.min(84, Math.max(70, measure(txt, 30) + 22));
    ctx.save();
    if (d === 0) { const k = 1 + Math.sin(c.pulse * Math.PI) * 0.3; ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); }
    ctx.fillStyle = 'rgba(40,25,10,0.22)'; rr(cx - pw / 2 + 2, cy - ph / 2 + 4, pw, ph, 14); ctx.fill();
    ctx.fillStyle = d === 0 ? '#43A047' : d > 0 ? C.amber : C.red;
    rr(cx - pw / 2, cy - ph / 2, pw, ph, 14); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; rr(cx - pw / 2, cy - ph / 2, pw, ph, 14); ctx.stroke();
    if (d === 0) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 13, cy); ctx.lineTo(cx - 3, cy + 10); ctx.lineTo(cx + 14, cy - 10); ctx.stroke();
    } else {
      ctx.fillStyle = d > 0 ? '#4E2A00' : '#fff'; ctx.textAlign = 'center';
      fitFont(txt, pw - 12, 30, 'bold'); ctx.fillText(txt, cx, cy + 1);
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ===================== поезд ===================== */
function wheelSmall(x, y, r, rot) {
  ctx.fillStyle = '#262626'; circle(x, y, r); ctx.fill();
  ctx.fillStyle = '#FFC107'; circle(x, y, r * 0.5); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; line(x, y, x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46); }
}

function drawRig(A, rig, time, parked) {
  const rot = rig.s / 40, moving = Math.abs(rig.speed || 0) > 5;
  ctx.save();
  ctx.translate(rigShift(rig.s), 0);
  // сцепки между прицепами и до трактора
  ctx.fillStyle = '#3B3B3B';
  for (let i = 0; i < 2; i++) { rr(trailerX(i) + TRAILER.w - 6, BED.wall - 18, TRAILER.gap + 12, 9, 4); ctx.fill(); }
  rr(RIG.hitchX - 6, BED.wall - 18, 46, 9, 4); ctx.fill();
  for (let i = 0; i < 3; i++) drawTrailer(A, i, rig.comps[i], A.crops[i], rig.rampT, time, rot, parked);
  // трактор
  const bob = moving ? Math.sin(time * 40) * 1.4 : Math.sin(time * 26) * 0.6;
  ctx.save();
  ctx.translate(TRACTOR_C.x, TRACTOR_C.y); ctx.scale(TRACTOR_SCALE, TRACTOR_SCALE);
  drawTractor(ctx, 0, 0, { wheel: rot * 0.9, bob });
  ctx.restore();
  ctx.restore();
}

/** Пунктирная рамка вокруг стопок ящиков — «здесь стоит фермер». */
function crateZoneGlow(x0, base, nC, time) {
  const n = Math.max(1, Math.min(CRATE.levels, Math.ceil(Math.max(1, nC) / CRATE.cols)));
  ctx.save(); ctx.strokeStyle = GLOW; ctx.lineWidth = 5; ctx.setLineDash([16, 9]); ctx.lineDashOffset = -time * 30;
  rr(x0 + 6, base - n * CRATE.fh - CRATE.d - 10, SPLIT - 4, n * CRATE.fh + CRATE.d + 18, 12); ctx.stroke();
  ctx.restore();
}

function drawTrailer(A, i, c, crop, rampT, time, rot, parked) {
  const x0 = trailerX(i), w = TRAILER.w, top = BED.top, base = BED.base;
  const tg = parked ? A.target : null;
  const here = tg && tg.kind === 'trailer' && tg.i === i;
  // тень и колёса
  ctx.fillStyle = 'rgba(60,35,10,0.18)'; rr(x0 + 14, BED.wall + 22, w - 10, 24, 12); ctx.fill();
  wheelSmall(x0 + 74, BED.wall + 14, 26, rot); wheelSmall(x0 + w - 74, BED.wall + 14, 26, rot + 0.5);
  drawBoard(A, i, c, crop, time, parked);
  // пол и задний борт
  const fg = ctx.createLinearGradient(0, top, 0, BED.front);
  fg.addColorStop(0, C.plankD); fg.addColorStop(1, C.plank);
  ctx.fillStyle = fg; ctx.fillRect(x0, top, w, BED.front - top);
  ctx.strokeStyle = 'rgba(110,65,25,0.16)'; ctx.lineWidth = 1.5;
  for (let y = top + 34; y < BED.front; y += 34) line(x0 + 10, y, x0 + w - 10, y);
  ctx.fillStyle = C.woodD; ctx.fillRect(x0, top - 10, w, 12);
  ctx.fillStyle = C.woodL; ctx.fillRect(x0, top - 10, w, 4);

  if (c) {
    const nC = A.visCrates(c);
    if (here && tg.part === 'crates') crateZoneGlow(x0, base, nC, time);
    for (let k = 0; k < nC; k++) {
      const s = trailerCrate(i, k);
      drawSlatCrate(ctx, crop, s.x, s.y, s.w, s.fh, s.d, { shadow: k < CRATE.cols });
    }
    const tray = trailerTray(i), nL = A.visLoose(c);
    drawTray(ctx, crop, tray, 'back');
    for (let k = 0; k < Math.min(nL, 20); k++) {
      const p = trayFruitPos(tray, k, FRUIT_R.tray);
      drawFruit(ctx, crop, p.x, p.y, FRUIT_R.tray, { shadow: false, rot: ((k * 37) % 7 - 3) * 0.08 });
    }
    drawTray(ctx, crop, tray, 'front', { count: Math.max(0, c.loose), glow: here && tg.part === 'tray' ? GLOW : null });
  }
  // боковые борта
  ctx.fillStyle = C.woodD;
  ctx.fillRect(x0, top - 10, 10, BED.wall - top + 10); ctx.fillRect(x0 + w - 10, top - 10, 10, BED.wall - top + 10);
  ctx.fillStyle = C.woodL; ctx.fillRect(x0 + 2, top - 10, 5, BED.wall - top + 6); ctx.fillRect(x0 + w - 8, top - 10, 5, BED.wall - top + 6);
  // передний борт
  const wg = ctx.createLinearGradient(0, BED.front, 0, BED.wall);
  wg.addColorStop(0, '#C0844A'); wg.addColorStop(1, '#93592A');
  ctx.fillStyle = wg; ctx.fillRect(x0, BED.front, w, BED.wall - BED.front);
  ctx.fillStyle = 'rgba(255,230,180,0.45)'; ctx.fillRect(x0, BED.front, w, 3);
  if (rampT > 0.01) drawRamp(x0, w, rampT);
  if (A.regroup && parked && rampT > 0.9) drawPackButton(A, i, crop, time);
}

/** Широкий пандус во всю длину прицепа; k — насколько опущен (0…1). */
function drawRamp(x0, w, k) {
  const yT = BED.wall - 2, yB = BED.wall + (BED.ramp - BED.wall) * k;
  const l0 = x0 + 6, r0 = x0 + w - 6, l1 = x0 - 2, r1 = x0 + w + 2;
  ctx.fillStyle = 'rgba(60,35,10,0.2)';
  ctx.beginPath(); ctx.moveTo(l1, yB); ctx.lineTo(r1, yB); ctx.lineTo(r1 + 4, yB + 8); ctx.lineTo(l1 + 4, yB + 8); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, yT, 0, yB);
  g.addColorStop(0, '#C98B4E'); g.addColorStop(1, '#E2AE6E');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(l0, yT); ctx.lineTo(r0, yT); ctx.lineTo(r1, yB); ctx.lineTo(l1, yB); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(110,65,25,0.35)'; ctx.lineWidth = 2;
  const n = Math.max(1, Math.round(5 * k));
  for (let j = 1; j < n; j++) { const y = yT + (yB - yT) * j / n, s = j / n; line(l0 + (l1 - l0) * s + 3, y, r0 + (r1 - r0) * s - 3, y); }
  ctx.strokeStyle = C.woodD; ctx.lineWidth = 6; ctx.lineCap = 'round';
  line(l0, yT, l1, yB); line(r0, yT, r1, yB);
}

/** Кнопка «плоды → ящик» на пандусе перед лотком. */
function drawPackButton(A, i, crop, time) {
  const b = packButton(i), on = A.canPack(i);
  const pressed = A.btnPress && A.btnPress.i === i;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  ctx.save();
  if (pressed) { ctx.translate(cx, cy + 2); ctx.scale(0.93, 0.93); ctx.translate(-cx, -cy); }
  if (!on) ctx.globalAlpha = 0.5;
  if (on) { const gl = 0.5 + 0.5 * Math.sin(time * 5); ctx.fillStyle = `rgba(255,236,120,${0.4 * gl})`; rr(b.x - 6, b.y - 6, b.w + 12, b.h + 12, 18); ctx.fill(); }
  ctx.fillStyle = 'rgba(40,20,5,0.3)'; rr(b.x, b.y + 4, b.w, b.h, 14); ctx.fill();
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  if (on) { g.addColorStop(0, '#FFA94D'); g.addColorStop(1, '#E66A00'); } else { g.addColorStop(0, '#C9C2B8'); g.addColorStop(1, '#9C948A'); }
  ctx.fillStyle = g; rr(b.x, b.y, b.w, b.h, 14); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; rr(b.x, b.y, b.w, b.h, 14); ctx.stroke();
  drawFruit(ctx, crop, b.x + 18, cy + 7, 9, { shadow: false }); drawFruit(ctx, crop, b.x + 36, cy + 7, 9, { shadow: false }); drawFruit(ctx, crop, b.x + 27, cy - 7, 9, { shadow: false });
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  line(cx - 16, cy, cx + 4, cy); ctx.beginPath(); ctx.moveTo(cx - 4, cy - 8); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx - 4, cy + 8); ctx.stroke();
  drawSlatCrate(ctx, crop, b.x + b.w - 56, cy - 20, 44, 26, 12, { shadow: false, fruits: false });
  ctx.restore();
}

/* ===================== луг ===================== */
function fence(x0, y0, x1, y1) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 70));
  ctx.fillStyle = C.woodD;
  for (let j = 0; j <= n; j++) { const px = x0 + (x1 - x0) * j / n, py = y0 + (y1 - y0) * j / n; rr(px - 5, py - 38, 10, 42, 3); ctx.fill(); }
  ctx.strokeStyle = C.wood; ctx.lineWidth = 7; ctx.lineCap = 'round';
  line(x0, y0 - 28, x1, y1 - 28); line(x0, y0 - 12, x1, y1 - 12);
}

function drawMeadow(A, time) {
  fence(MEADOW_X, 470, W + 10, 470);
  const tree = A.garden.trees[0] === 'vine' ? 'peach' : A.garden.trees[0];
  drawOrchardTree(ctx, tree, 1530, 590, 0.78, time);
  drawWheelbarrow(ctx, 1388, 560, 0.9);
  drawBerryBush(ctx, 1350, 650, 1);
  drawHaystack(ctx, 1490, 708, 0.85);
  drawCow(ctx, 1420, 796, 0.9, time);
  drawBarrel(ctx, 1560, 780, 0.9);
  fence(MEADOW_X, 470, MEADOW_X, 830);
}

/* ===================== склады ===================== */
function drawStores(A, time) {
  const tg = A.target;
  for (let i = 0; i < 3; i++) {
    const s = A.stores[i], crop = A.crops[i];
    const here = tg && tg.kind === 'store' && tg.i === i;
    const nC = Math.max(0, s.crates - s.inC), cap = CRATE.cols * CRATE.levels;
    if (here && tg.part === 'crates') crateZoneGlow(trailerX(i), STORE.base, nC, time);
    for (let k = 0; k < Math.min(nC, cap); k++) {
      const c = storeCrate(i, k);
      drawSlatCrate(ctx, crop, c.x, c.y, c.w, c.fh, c.d, { shadow: k < CRATE.cols });
    }
    if (nC > cap) {
      const c = storeCrate(i, cap - 1), bx = c.x + c.w - 4, by = c.y - 8;
      ctx.fillStyle = C.green; circle(bx, by, 22); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; circle(bx, by, 22); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = font(20, 'bold'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+' + (nC - cap), bx, by + 1);
    }
    const tray = storeTray(i), nL = Math.max(0, s.loose - s.inL);
    drawTray(ctx, crop, tray, 'back');
    for (let k = 0; k < nL; k++) {
      const p = trayFruitPos(tray, k, FRUIT_R.tray);
      drawFruit(ctx, crop, p.x, p.y, FRUIT_R.tray, { shadow: false, rot: ((k * 29) % 7 - 3) * 0.08 });
    }
    if (A.kind === 'tens') {
      // единиц сегодня нет: лоток накрыт клетчатой тканью
      ctx.save(); rr(tray.x + 4, tray.y + 2, tray.w - 8, tray.d - 2, 6); ctx.clip();
      for (let y = tray.y - 16; y < tray.y + tray.d; y += 16) for (let x = tray.x - 16; x < tray.x + tray.w; x += 16) {
        ctx.fillStyle = ((x - tray.x + y - tray.y) / 16) % 2 ? '#E35D52' : '#FFF4F0'; ctx.fillRect(x, y, 16, 16);
      }
      ctx.restore();
    }
    drawTray(ctx, crop, tray, 'front', { count: Math.max(0, s.loose), glow: here && tg.part === 'tray' ? GLOW : null });
  }
}

/* ===================== фермер ===================== */
function drawFarmer(A, time) {
  const p = A.player, cr = A.carry;
  const vis = cr ? Math.max(0, cr.n - cr.inN) : 0;
  let carry = null, drawer, badge = '';
  if (cr && vis > 0) {
    if (cr.type === 'crate') {
      carry = Array.from({ length: vis }, () => cr.crop);
      drawer = (c, x, y, size) => { const w = size * 1.3, fh = size * 0.78, d = size * 0.36; drawSlatCrate(c, cr.crop, x - w / 2, y - (fh + d) / 2, w, fh, d, { shadow: false }); };
    } else {
      carry = [cr.crop];
      drawer = (c, x, y, size) => drawHandBasket(c, cr.crop, x, y + 4, size * 1.05, vis);
      badge = '×' + vis;
    }
  }
  drawHero(ctx, {
    x: p.x, y: p.y, scale: 1.2, time, moving: p.moving, walkT: p.walkT, fx: p.fx, bounce: p.bounce,
    mood: A.heroMood ? A.heroMood.m : 'neutral', outfit: A.outfit,
    carry, crateDrawer: drawer, carryBadge: badge, carryMax: cr ? (cr.type === 'crate' ? 3 : 9) : 0,
  });
}

/* ===================== предметы в полёте ===================== */
function drawSpot(sp, crop, o = {}) {
  if (sp.kind === 'crate') drawSlatCrate(ctx, crop, sp.x, sp.y, sp.w, sp.fh, sp.d, o);
  else drawFruit(ctx, crop, sp.x, sp.y, sp.r, o);
}

function lerpSpot(a, b, k) {
  const m = (u, v) => u + (v - u) * k;
  if (a.kind !== b.kind) return k < 0.5 ? a : b;
  if (a.kind === 'crate') return { kind: 'crate', x: m(a.x, b.x), y: m(a.y, b.y), w: m(a.w, b.w), fh: m(a.fh, b.fh), d: m(a.d, b.d) };
  return { kind: 'fruit', x: m(a.x, b.x), y: m(a.y, b.y), r: m(a.r, b.r) };
}

function drawFlyers(A) {
  for (const f of A.flyers) {
    if (f.delay > 0) continue;
    const k = Math.min(1, f.t / f.dur), e = easeInOut(k);
    if (f.pop) {
      const s = Math.max(0.05, easeOutBack(k)), sp = f.to, cx = sp.x + sp.w / 2, cy = sp.y + (sp.d + sp.fh) / 2;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
      drawSpot(sp, f.crop); ctx.restore();
      continue;
    }
    const sp = lerpSpot(f.from, f.to, e);
    const dist = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
    const lift = Math.sin(Math.PI * k) * Math.min(90, 16 + dist * 0.18);
    drawSpot({ ...sp, y: sp.y - lift }, f.crop, { shadow: false });
  }
}

/* ===================== HUD и подсказка ===================== */
function drawHUD(A) {
  const h = HUD_H;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#4C9A38'); g.addColorStop(1, '#2F6E26');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = C.wood; ctx.fillRect(0, h - 3, W, 6);
  drawFruit(ctx, A.garden.icon, 34, h / 2 + 2, 17, { shadow: false });
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  const title = tr(A.garden.title) + ' • ' + t('orch.hud', { n: A.stageIndex + 1 });
  fitFont(title, 400, 28, 'bold'); ctx.fillText(title, 60, h / 2 + 1);

  const sp = 1 + A.hudPulse * 0.25;
  ctx.save(); ctx.translate(500, h / 2); ctx.scale(sp, sp); drawStar(0, 0, 19, '#FFD740', '#C79100'); ctx.restore();
  ctx.fillStyle = A.hudPulse > 0.1 ? '#FFD740' : '#fff';
  const pts = t('points', { n: A.points });
  fitFont(pts, 200, 28, 'bold'); ctx.fillText(pts, 528, h / 2 + 1);

  ctx.save(); ctx.translate(774, h / 2 + 2); ctx.scale(0.17, 0.17); drawTractor(ctx, 0, -20, { driver: false }); ctx.restore();
  ctx.fillStyle = '#fff';
  const tt = t('orch.tractor', { n: Math.min(A.wave + 1, A.waves), m: A.waves });
  fitFont(tt, 220, 28, 'bold'); ctx.fillText(tt, 808, h / 2 + 1);

  const total = A.waves * 3, x0 = 1060, x1 = 1400, sw = (x1 - x0) / total;
  for (let k = 0; k < total; k++) {
    const res = A.history[k];
    ctx.fillStyle = res === true ? '#7CE08A' : res === false ? '#FF8A80' : 'rgba(255,255,255,0.22)';
    rr(x0 + k * sw + 2, h / 2 - 9, sw - 4, 18, 5); ctx.fill();
    if (k % 3 === 2 && k < total - 1) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x0 + (k + 1) * sw - 1, h / 2 - 13, 2, 26); }
  }
}

/** Подсказка — реплика фермера: облачко над головой (на пандусе — под ногами, чтобы не
    закрывать прицеп), 1–2 строки крупным шрифтом, хвостик к фермеру. */
function drawHint(A) {
  const hn = A.hint;
  if (!hn) return;
  const a = Math.min(1, hn.t * 5, (hn.dur - hn.t) * 3);
  if (a <= 0) return;
  const p = A.player;
  ctx.save();
  ctx.globalAlpha = a;
  let size = 30, lines = wrapLines(hn.text, HINT.maxW - 48, size, 'bold');
  const widest = () => Math.max(...lines.map(l => measure(l, size)));
  while (widest() > HINT.maxW - 48 && size > 20) { size--; lines = wrapLines(hn.text, HINT.maxW - 48, size, 'bold'); }
  const lh = size * 1.2, w = Math.min(HINT.maxW, widest() + 52), h = lines.length * lh + 26;
  const below = p.y < 500;
  const x = Math.max(16, Math.min(MEADOW_X + 120 - w, p.x - w / 2));
  const y = (below ? p.y + 34 : p.y - 196 - h) + (1 - a) * 8;
  const tx = Math.max(x + 30, Math.min(x + w - 30, p.x));
  const tail = () => {
    ctx.beginPath();
    if (below) { ctx.moveTo(tx - 16, y + 1); ctx.lineTo(tx, y - 18); ctx.lineTo(tx + 16, y + 1); }
    else { ctx.moveTo(tx - 16, y + h - 1); ctx.lineTo(tx, y + h + 18); ctx.lineTo(tx + 16, y + h - 1); }
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(40,25,10,0.25)'; rr(x + 3, y + 5, w, h, 24); ctx.fill();
  ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = C.green; ctx.lineWidth = 3.5;
  tail(); ctx.fill(); ctx.stroke();
  rr(x, y, w, h, 24); ctx.fill(); ctx.stroke();
  tail(); ctx.fill();
  ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(size, 'bold');
  lines.forEach((l, k) => ctx.fillText(l, x + w / 2, y + 13 + lh * (k + 0.5) + 1));
  ctx.restore();
}

/* ===================== кадр ===================== */
export function renderOrchard(A) {
  useCtx(A.ctx);
  const time = A.time;
  drawGround(A);
  drawRoad();
  if (A.oldRig) drawRig(A, A.oldRig, time, false);
  if (A.rig) drawRig(A, A.rig, time, A.phase === 'load');
  useCtx(A.ctx);
  drawMeadow(A, time);
  useCtx(A.ctx);
  drawStores(A, time);
  drawFarmer(A, time);
  useCtx(A.ctx);
  drawFlyers(A);
  A.fx.drawParticles(A.ctx);
  A.fx.drawFloaters(A.ctx);
  useCtx(A.ctx);
  drawHUD(A);
  drawHint(A);
}
