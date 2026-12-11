/* Отрисовка «Фруктового сада» (спокойный 2.5D: вид сверху под наклоном, мягкие тени).
   Порядок: трава → прямая дорога → тракторы (уезжающий и текущий; таблички-заказы и кнопки
   борта — часть прицепа) → амбар → сад и фермер → летящие предметы, предмет в руке,
   частицы → HUD → пузырь-подсказка фермера.
   Прицеп и трактор рисуются в координатах стоянки; пока они едут, картинка сдвигается (rigPose). */

import { ctx, useCtx, rr, circle, ellipse, line, font, fitFont, wrapLines, drawStar } from '../../../assets/drawers/draw_utils.js';
import { drawFruit, drawTenCrate, drawWicker, drawTractor, drawOrchardTree } from '../../../assets/drawers/orchard_art.js';
import { drawHero } from '../../../assets/drawers/hero.js';
import { t, tr } from '../../core/i18n.js';
import { easeInOut, easeOutBack, seededRandom } from '../../core/utils.js';
import {
  W, H, HUD_H, RIG, BED, TRACTOR_SCALE, FRUIT_R, rigPose, PARKED, compRect, crateSlot, basketRect, basketFruitPos,
  boardRect, compButtons, BARN, BCRATE, barnCrateSlot, BARN_BASKET, FARMER, HINT,
} from './layout.js';

const C = {
  ink: '#3E2A1A', wood: '#B07440', woodL: '#D39A5E', woodD: '#7A4A22', plank: '#C8925A',
  blue: '#1E63C8', orange: '#F07800', green: '#2E9D48', red: '#E0362C', amber: '#FFB300',
  dirt: '#D9B47C', dirtD: '#C29A62',
};

/* ---------- статичный декор (один раз): немного цветов, только на свободной траве ---------- */
const DECOR = (() => {
  const rnd = seededRandom(7);
  const flowers = [];
  while (flowers.length < 14) {
    const x = 840 + rnd() * 740, y = 500 + rnd() * 380;
    if (x > 1080 && y > 780) continue;               // под кнопкой «Отправить»
    flowers.push({ x, y, c: ['#FFFFFF', '#FFE082', '#F8BBD0'][flowers.length % 3], s: 0.9 + rnd() * 0.5 });
  }
  return { flowers };
})();

/* ===================== трава, дорога ===================== */
function drawGround(A) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, A.garden.grass[0]); g.addColorStop(1, A.garden.grass[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // мягкие полосы скошенной травы
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let x = 820; x < W; x += 150) ctx.fillRect(x, 480, 70, H - 480);
  for (const f of DECOR.flowers) {
    ctx.fillStyle = f.c;
    for (let k = 0; k < 5; k++) { const a = k * 1.256; circle(f.x + Math.cos(a) * 3.4 * f.s, f.y + Math.sin(a) * 3.4 * f.s, 2.8 * f.s); ctx.fill(); }
    ctx.fillStyle = '#FFB300'; circle(f.x, f.y, 2 * f.s); ctx.fill();
  }
}

const ROAD = { top: 142, bottom: 470 };
function drawRoad() {
  ctx.fillStyle = 'rgba(70,50,15,0.16)'; ctx.fillRect(0, ROAD.bottom, W, 8);
  ctx.fillStyle = C.dirtD; ctx.fillRect(0, ROAD.top - 6, W, ROAD.bottom - ROAD.top + 12);
  const g = ctx.createLinearGradient(0, ROAD.top, 0, ROAD.bottom);
  g.addColorStop(0, '#E3C38E'); g.addColorStop(1, C.dirt);
  ctx.fillStyle = g; ctx.fillRect(0, ROAD.top, W, ROAD.bottom - ROAD.top);
  // две колеи под колёсами
  ctx.fillStyle = 'rgba(150,105,55,0.22)';
  ctx.fillRect(0, BED.front - 2, W, 16);
  ctx.fillRect(0, BED.top + 6, W, 12);
}

/* ===================== числа: десятки синие, единицы оранжевые ===================== */
function digitsText(n, cx, y, size) {
  const s = String(Math.max(0, n));
  ctx.font = font(size, 'bold');
  const w = ctx.measureText(s).width;
  let x = cx - w / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < s.length; i++) {
    ctx.fillStyle = i === s.length - 1 ? C.orange : C.blue;
    ctx.fillText(s[i], x, y);
    x += ctx.measureText(s[i]).width;
  }
  return w;
}

function measure(text, size) { ctx.font = font(size, 'bold'); return ctx.measureText(text).width; }

/* ===================== табличка-заказ над отделом ===================== */
function drawBoard(A, i, c, time, parkedNow) {
  const b = boardRect(i);
  const sel = parkedNow && A.phase === 'load' && A.sel === i;
  const bounce = c ? Math.sin(c.pulse * Math.PI) * 6 : 0;
  const shake = c && c.shake > 0 ? Math.sin(time * 60) * 5 * c.shake : 0;
  // стойки до заднего борта
  ctx.fillStyle = C.woodD;
  for (const px of [b.x + 40, b.x + b.w - 40]) rr(px - 6, b.y + b.h - 6, 12, BED.top - b.y - b.h + 2, 3), ctx.fill();
  ctx.save();
  ctx.translate(b.x + shake, b.y - bounce);
  ctx.fillStyle = 'rgba(40,25,10,0.28)'; rr(4, 6, b.w, b.h, 14); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, 0, b.h);
  g.addColorStop(0, '#FFF8E6'); g.addColorStop(1, '#F1DDB2');
  ctx.fillStyle = g; rr(0, 0, b.w, b.h, 14); ctx.fill();
  ctx.strokeStyle = sel ? '#FFC400' : C.woodD; ctx.lineWidth = sel ? 7 : 4;
  rr(0, 0, b.w, b.h, 14); ctx.stroke();

  // номер отдела
  const ny = b.h / 2;
  ctx.fillStyle = sel ? '#FFC400' : C.green; circle(26, ny, 18); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; circle(26, ny, 18); ctx.stroke();
  ctx.fillStyle = sel ? C.ink : '#fff'; ctx.font = font(22, 'bold'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(i + 1), 26, ny + 1);

  // «Сейчас 41 → Цель 25 | −16»: подпись мелко сверху, число крупно
  const cur = c ? A.shownValue(c) : null, tg = c ? c.target : null;
  const lx = 98, ax = 162, rx = 232, ly = 18, vy = b.h / 2 + 12;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  // цель — в золотой рамке
  ctx.fillStyle = 'rgba(255,196,0,0.24)'; rr(rx - 58, 7, 116, b.h - 14, 12); ctx.fill();
  ctx.fillStyle = 'rgba(62,42,26,0.72)';
  fitFont(t('orch.now'), 110, 18, 'bold'); ctx.fillText(t('orch.now'), lx, ly);
  fitFont(t('orch.goal'), 106, 18, 'bold'); ctx.fillText(t('orch.goal'), rx, ly);
  if (cur == null) { ctx.fillStyle = '#9E9E9E'; ctx.font = font(44, 'bold'); ctx.fillText('—', lx, vy); }
  else digitsText(cur, lx, vy, 46);
  if (tg != null) digitsText(tg, rx, vy, 46);
  // стрелка
  ctx.strokeStyle = '#A1887F'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  line(ax - 14, vy, ax + 12, vy);
  ctx.beginPath(); ctx.moveTo(ax + 2, vy - 10); ctx.lineTo(ax + 13, vy); ctx.lineTo(ax + 2, vy + 10); ctx.stroke();

  // плашка +N / −N / ✓ — сколько ещё догрузить или снять
  if (c) {
    const d = c.target - cur;
    const cx = b.w - 48, cy = b.h / 2;
    const ph = 50, pw = d === 0 ? 62 : Math.min(86, Math.max(70, measure((d > 0 ? '+' : '−') + Math.abs(d), 30) + 24));
    ctx.save();
    if (d === 0) { const k = 1 + Math.sin(c.pulse * Math.PI) * 0.3; ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); }
    ctx.fillStyle = 'rgba(40,25,10,0.25)'; rr(cx - pw / 2 + 2, cy - ph / 2 + 4, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = d === 0 ? '#43A047' : d > 0 ? C.amber : C.red;
    rr(cx - pw / 2, cy - ph / 2, pw, ph, ph / 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; rr(cx - pw / 2, cy - ph / 2, pw, ph, ph / 2); ctx.stroke();
    if (d === 0) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 13, cy); ctx.lineTo(cx - 3, cy + 10); ctx.lineTo(cx + 14, cy - 10); ctx.stroke();
    } else {
      ctx.fillStyle = d > 0 ? '#4E2A00' : '#fff'; ctx.textAlign = 'center';
      fitFont((d > 0 ? '+' : '−') + Math.abs(d), pw - 14, 30, 'bold');
      ctx.fillText((d > 0 ? '+' : '−') + Math.abs(d), cx, cy + 1);
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ===================== трактор и прицеп ===================== */
function withPose(pose, parked, fn) {
  ctx.save();
  ctx.translate(pose.x, pose.y); ctx.rotate(pose.a); ctx.translate(-parked.x, -parked.y);
  fn();
  ctx.restore();
}

function smallWheel(x, y, r, rot) {
  ctx.fillStyle = '#262626'; circle(x, y, r); ctx.fill();
  ctx.fillStyle = '#FFC107'; circle(x, y, r * 0.5); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; line(x, y, x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46); }
}

function drawRig(A, rig, time, parkedNow) {
  const pose = rigPose(rig.s);
  const moving = Math.abs(rig.speed || 0) > 5;
  const rot = rig.s / 40;
  withPose(pose.trailer, PARKED.trailer, () => drawTrailer(A, rig, time, rot, parkedNow));
  const bob = moving ? Math.sin(time * 40) * 1.4 : Math.sin(time * 26) * 0.6;
  withPose(pose.tractor, PARKED.tractor, () => {
    // сцепка до прицепа
    ctx.fillStyle = '#3B3B3B'; rr(RIG.trailerFront - 6, BED.front - 26, RIG.gap + 30, 10, 4); ctx.fill();
    ctx.save();
    ctx.translate(PARKED.tractor.x, PARKED.tractor.y); ctx.scale(TRACTOR_SCALE, TRACTOR_SCALE);
    drawTractor(ctx, 0, 0, { wheel: rot * 0.9, bob });
    ctx.restore();
  });
}

function drawTrailer(A, rig, time, rot, parkedNow) {
  const x0 = RIG.trailerRear, x1 = RIG.trailerFront, len = RIG.trailerLen;
  const top = BED.top - 8, bot = BED.bottom, front = BED.front;
  // тень и колёса
  ctx.fillStyle = 'rgba(50,30,10,0.14)'; rr(x0 + 20, front + 14, len - 20, 22, 11); ctx.fill();
  for (const i of [0, 2]) {
    const r = compRect(i);
    smallWheel(r.cx - 44, front + 8, 28, rot); smallWheel(r.cx + 44, front + 8, 28, rot + 0.5);
  }
  // таблички-заказы на стойках
  for (let i = 0; i < 3; i++) drawBoard(A, i, rig.comps[i], time, parkedNow);
  // пол из досок
  ctx.fillStyle = C.plank; ctx.fillRect(x0, top, len, bot - top);
  ctx.strokeStyle = 'rgba(110,65,25,0.22)'; ctx.lineWidth = 1.5;
  for (let y = top + 28; y < bot; y += 30) line(x0, y, x1, y);
  // задний борт
  ctx.fillStyle = C.woodD; ctx.fillRect(x0, top - 8, len, 12);
  ctx.fillStyle = C.woodL; ctx.fillRect(x0, top - 8, len, 4);

  const drag = A.drag && A.drag.started ? A.drag : null;
  const dropT = drag && parkedNow ? A.hitTarget({ x: drag.x, y: drag.y }) : null;
  for (let i = 0; i < 3; i++) {
    const r = compRect(i), c = rig.comps[i];
    if (parkedNow && A.phase === 'load' && A.sel === i && !drag) {
      ctx.fillStyle = 'rgba(255,240,120,0.16)'; rr(r.x + 3, r.y - 3, r.w - 6, r.h, 12); ctx.fill();
      ctx.save();
      ctx.strokeStyle = 'rgba(255,214,0,0.95)'; ctx.lineWidth = 5; ctx.setLineDash([18, 10]); ctx.lineDashOffset = -time * 30;
      rr(r.x + 3, r.y - 3, r.w - 6, r.h, 12); ctx.stroke();
      ctx.restore();
    }
    if (dropT && dropT.kind === 'comp' && dropT.i === i) {
      ctx.fillStyle = 'rgba(80,220,110,0.25)'; rr(r.x + 3, r.y - 3, r.w - 6, r.h, 12); ctx.fill();
      ctx.strokeStyle = '#43D06A'; ctx.lineWidth = 5; rr(r.x + 3, r.y - 3, r.w - 6, r.h, 12); ctx.stroke();
    }
    drawCompContent(A, i, c, rig.crop);
  }
  // перегородки и торцы
  const walls = [x0, ...[1, 2].map(i => compRect(i).x - RIG.part), x1 - RIG.end];
  walls.forEach((wx, k) => {
    const ww = k === 0 || k === walls.length - 1 ? RIG.end : RIG.part;
    ctx.fillStyle = C.woodD; ctx.fillRect(wx, top - 10, ww, bot - top + 12);
    ctx.fillStyle = C.woodL; ctx.fillRect(wx + 2, top - 10, ww - 4, bot - top + 8);
  });
  // передний борт
  const fg = ctx.createLinearGradient(0, bot, 0, front);
  fg.addColorStop(0, '#B8783E'); fg.addColorStop(1, '#8A5528');
  ctx.fillStyle = fg; ctx.fillRect(x0, bot, len, front - bot);
  ctx.fillStyle = 'rgba(255,230,180,0.4)'; ctx.fillRect(x0, bot, len, 3);
  for (const wx of walls) { ctx.fillStyle = C.woodD; ctx.fillRect(wx, bot, wx === x0 || wx === x1 - RIG.end ? RIG.end : RIG.part, front - bot); }
  // кнопки «ящик → плоды» и «плоды → ящик»
  if (A.regroup && parkedNow) for (let i = 0; i < 3; i++) drawCompButtons(A, i, rig.comps[i], rig.crop, time);
}

function drawCompContent(A, i, c, crop) {
  if (!c) return;
  const nC = A.visCrates(c), nL = A.visLoose(c);
  for (let k = 0; k < nC; k++) {
    const s = crateSlot(i, k);
    drawTenCrate(ctx, crop, s.x, s.y, s.w, s.d, s.fh);
  }
  const br = basketRect(i);
  drawWicker(ctx, br, 'back');
  for (let k = 0; k < nL; k++) {
    const p = basketFruitPos(br, k, FRUIT_R.comp);
    drawFruit(ctx, crop, p.x, p.y, FRUIT_R.comp, { shadow: false, rot: ((k * 37) % 7 - 3) * 0.08 });
  }
  drawWicker(ctx, br, 'front', { tag: Math.max(0, c.loose - c.liftL) });
}

/** Кнопка на борту: круглый прямоугольник с картинкой «ящик → плоды» или «плоды → ящик». */
function drawCompButtons(A, i, c, crop, time) {
  const bs = compButtons(i);
  for (const id of ['unpack', 'pack']) {
    const b = bs[id];
    const on = id === 'unpack' ? A.canUnpack(c) : A.canPack(c);
    const pressed = A.btnPress && A.btnPress.i === i && A.btnPress.id === id;
    const glow = id === 'pack' && on ? 0.5 + 0.5 * Math.sin(time * 5) : 0;
    ctx.save();
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (pressed) { ctx.translate(cx, cy + 2); ctx.scale(0.93, 0.93); ctx.translate(-cx, -cy); }
    if (!on) ctx.globalAlpha = 0.45;
    if (glow) { ctx.fillStyle = `rgba(255,236,120,${0.35 * glow})`; rr(b.x - 6, b.y - 6, b.w + 12, b.h + 12, 18); ctx.fill(); }
    ctx.fillStyle = 'rgba(40,20,5,0.35)'; rr(b.x, b.y + 4, b.w, b.h, 14); ctx.fill();
    const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (!on) { g.addColorStop(0, '#C9C2B8'); g.addColorStop(1, '#9C948A'); }
    else if (id === 'unpack') { g.addColorStop(0, '#4FA3F7'); g.addColorStop(1, '#1565C0'); }
    else { g.addColorStop(0, '#FFA94D'); g.addColorStop(1, '#E66A00'); }
    ctx.fillStyle = g; rr(b.x, b.y, b.w, b.h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3.5; rr(b.x, b.y, b.w, b.h, 14); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(b.x + 5, b.y + 4, b.w - 10, b.h * 0.38, 10); ctx.fill();
    // картинка
    const crateW = 50, cr = 9;
    const fruits = (fx) => { drawFruit(ctx, crop, fx - 11, cy + 6, cr, { shadow: false }); drawFruit(ctx, crop, fx + 11, cy + 6, cr, { shadow: false }); drawFruit(ctx, crop, fx, cy - 8, cr, { shadow: false }); };
    const crate = (x) => drawTenCrate(ctx, crop, x - crateW / 2, cy - 18, crateW, 20, 16, { shadow: false });
    const arrow = (x) => {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      line(x - 11, cy, x + 9, cy);
      ctx.beginPath(); ctx.moveTo(x + 1, cy - 8); ctx.lineTo(x + 10, cy); ctx.lineTo(x + 1, cy + 8); ctx.stroke();
    };
    const span = Math.min(b.w - 20, 130), sx = cx - span / 2;
    if (id === 'unpack') { crate(sx + 26); arrow(cx + 4); fruits(sx + span - 20); }
    else { fruits(sx + 20); arrow(cx - 2); crate(sx + span - 26); }
    ctx.restore();
  }
}

/* ===================== амбар ===================== */
function drawBarn(A) {
  const b = BARN;
  const floorY = b.y + 100;
  // пол
  ctx.fillStyle = 'rgba(60,40,10,0.2)'; rr(b.x + 8, floorY + 10, b.w, b.y + b.h - floorY, 14); ctx.fill();
  ctx.fillStyle = '#EBD7A0'; rr(b.x, floorY, b.w, b.y + b.h - floorY, 14); ctx.fill();
  // задняя стена из досок
  ctx.fillStyle = '#B07443'; ctx.fillRect(b.x + 10, b.y + 50, b.w - 20, 104);
  ctx.strokeStyle = 'rgba(70,35,10,0.22)'; ctx.lineWidth = 2;
  for (let x = b.x + 50; x < b.x + b.w - 20; x += 40) line(x, b.y + 54, x, b.y + 150);
  ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(b.x + 10, b.y + 144, b.w - 20, 10);
  // столбы
  for (const px of [b.x + 4, b.x + b.w - 18]) { ctx.fillStyle = C.woodD; rr(px, b.y + 40, 14, b.h - 44, 4); ctx.fill(); }
  // крыша
  ctx.fillStyle = 'rgba(40,20,10,0.25)'; rr(b.x - 6, b.y + 8, b.w + 16, 58, 10); ctx.fill();
  const rg = ctx.createLinearGradient(0, b.y - 4, 0, b.y + 56);
  rg.addColorStop(0, '#E0574A'); rg.addColorStop(1, '#AE2E23');
  ctx.fillStyle = rg; rr(b.x - 10, b.y - 4, b.w + 20, 60, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(b.x - 6, b.y, b.w + 12, 4);
  drawLegend(A, b.x + b.w / 2, b.y + 26);

  // подсветка при броске в амбар
  const dropT = A.drag && A.drag.started ? A.hitTarget({ x: A.drag.x, y: A.drag.y }) : null;
  if (dropT && dropT.kind === 'barn') {
    ctx.fillStyle = 'rgba(80,220,110,0.2)'; rr(b.x + 20, floorY, b.w - 40, b.y + b.h - floorY - 8, 14); ctx.fill();
    ctx.strokeStyle = '#43D06A'; ctx.lineWidth = 5; rr(b.x + 20, floorY, b.w - 40, b.y + b.h - floorY - 8, 14); ctx.stroke();
  }

  // стопки ящиков по 5
  const shown = Math.max(0, A.barn.crates - A.barn.inCrates - A.barn.liftC);
  const cap = BCRATE.cols * BCRATE.levels;
  for (let k = 0; k < Math.min(shown, cap); k++) {
    const s = barnCrateSlot(k);
    drawTenCrate(ctx, A.crop, s.x, s.y, s.w, s.d, s.fh, { shadow: k % BCRATE.levels === 0 });
  }
  if (shown > cap) {
    const x = BCRATE.x0 + BCRATE.pitchX * BCRATE.cols - 20, y = BCRATE.base - BCRATE.levels * BCRATE.fh - 40;
    ctx.fillStyle = C.green; circle(x, y, 24); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; circle(x, y, 24); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = font(22, 'bold'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('+' + (shown - cap), x, y + 1);
  }

  // большая корзина (≤ 9)
  const bb = BARN_BASKET;
  drawWicker(ctx, bb, 'back');
  const nL = Math.max(0, A.barn.loose - A.barn.inLoose - A.barn.liftL);
  for (let k = 0; k < nL; k++) {
    const p = basketFruitPos(bb, k, FRUIT_R.barn);
    drawFruit(ctx, A.crop, p.x, p.y, FRUIT_R.barn, { shadow: false, rot: ((k * 29) % 7 - 3) * 0.08 });
  }
  if (A.kind === 'tens') {
    // единиц сегодня нет: корзина накрыта клетчатой тканью
    ctx.save();
    ctx.beginPath(); ctx.ellipse(bb.x + bb.w / 2, bb.y + bb.open / 2, bb.w / 2 + 2, bb.open / 2 + 3, 0, 0, Math.PI * 2); ctx.clip();
    for (let y = bb.y - 14; y < bb.y + bb.open + 14; y += 16) for (let x = bb.x - 14; x < bb.x + bb.w + 14; x += 16) {
      ctx.fillStyle = ((x + y) / 16) % 2 ? '#E35D52' : '#FFF4F0'; ctx.fillRect(x, y, 16, 16);
    }
    ctx.restore();
  }
  drawWicker(ctx, bb, 'front', { tag: Math.max(0, A.barn.loose - A.barn.liftL) });
}

/** Табличка на крыше амбара: «[ящик] = 10   [плод] = 1». */
function drawLegend(A, cx, cy) {
  const w = 360, h = 44, x = cx - w / 2, y = cy - h / 2;
  ctx.fillStyle = 'rgba(60,20,10,0.3)'; rr(x + 3, y + 4, w, h, 12); ctx.fill();
  ctx.fillStyle = '#FFF6E2'; rr(x, y, w, h, 12); ctx.fill();
  drawTenCrate(ctx, A.crop, x + 22, y + 6, 62, 20, 15, { shadow: false });
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(28, 'bold');
  ctx.fillStyle = C.ink; ctx.fillText('=', x + 96, cy + 1);
  ctx.fillStyle = C.blue; ctx.fillText('10', x + 124, cy + 1);
  drawFruit(ctx, A.crop, x + 236, cy, 14, { shadow: false });
  ctx.fillStyle = C.ink; ctx.fillText('=', x + 262, cy + 1);
  ctx.fillStyle = C.orange; ctx.fillText('1', x + 290, cy + 1);
}

/* ===================== сад и фермер ===================== */
function drawGardenSide(A, time) {
  const kinds = A.garden.trees;
  const spots = [[1180, 790, 0.85], [1500, 770, 0.95]];
  spots.forEach(([x, y, s], k) => {
    const kind = kinds[k % kinds.length];
    if (kind === 'vine') drawOrchardTree(ctx, 'vine', x - 70 * s, y, s, time);
    else drawOrchardTree(ctx, kind, x, y, s, time);
  });
}

function drawFarmer(A, time) {
  const f = A.farmer, s = FARMER.scale;
  drawHero(ctx, { x: FARMER.x, y: FARMER.y, scale: s, time, mood: f.mood, outfit: A.outfit, fx: 0.5 });
  if (f.icon) {
    const x = FARMER.x - 40 * s, y = FARMER.y - 112 * s, k = Math.min(1, (f.t || 0) * 4);
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = f.icon === 'check' ? '#43A047' : C.red; circle(0, 0, 22); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; circle(0, 0, 22); ctx.stroke();
    ctx.lineWidth = 5.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (f.icon === 'check') { ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-3, 8); ctx.lineTo(11, -8); ctx.stroke(); }
    else { line(-8, -8, 8, 8); line(8, -8, -8, 8); }
    ctx.restore();
  }
}

/* ===================== предметы в полёте и в руке ===================== */
function drawSpot(spot, crop, o = {}) {
  if (spot.kind === 'crate') drawTenCrate(ctx, crop, spot.x, spot.y, spot.w, spot.d, spot.fh, o);
  else drawFruit(ctx, crop, spot.x, spot.y, spot.r, o);
}

function lerpSpot(a, b, k) {
  const m = (u, v) => u + (v - u) * k;
  if (a.kind !== b.kind) return k < 0.5 ? a : b;
  if (a.kind === 'crate') return { kind: 'crate', x: m(a.x, b.x), y: m(a.y, b.y), w: m(a.w, b.w), d: m(a.d, b.d), fh: m(a.fh, b.fh) };
  return { kind: 'fruit', x: m(a.x, b.x), y: m(a.y, b.y), r: m(a.r, b.r) };
}

function drawFlyers(A) {
  for (const f of A.flyers) {
    if (f.delay > 0) continue;
    const k = Math.min(1, f.t / f.dur), e = easeInOut(k);
    if (f.pop) {
      const s = Math.max(0.05, easeOutBack(k)), sp = f.to;
      ctx.save();
      ctx.translate(sp.x + sp.w / 2, sp.y + sp.d / 2); ctx.scale(s, s); ctx.translate(-(sp.x + sp.w / 2), -(sp.y + sp.d / 2));
      drawSpot(sp, f.crop);
      ctx.restore();
      continue;
    }
    const sp = lerpSpot(f.from, f.to, e);
    const dist = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
    const lift = Math.sin(Math.PI * k) * Math.min(120, 20 + dist * 0.2);
    ctx.fillStyle = 'rgba(50,30,10,0.18)';
    if (sp.kind === 'crate') { rr(sp.x + 4, sp.y + sp.d + sp.fh - 2, sp.w, 8, 4); ctx.fill(); }
    else { ellipse(sp.x, sp.y + sp.r * 0.8, sp.r * 0.8, sp.r * 0.3); ctx.fill(); }
    drawSpot({ ...sp, y: sp.y - lift }, f.crop, { shadow: false });
  }
}

function drawDrag(A, time) {
  const d = A.drag;
  if (!d || !d.started) return;
  const sp = A.dragSpot(d.type, { x: d.x, y: d.y });
  ctx.fillStyle = 'rgba(40,25,10,0.25)';
  ellipse(d.x + 6, d.y + 40, sp.kind === 'crate' ? 52 : 20, sp.kind === 'crate' ? 12 : 7); ctx.fill();
  const wob = Math.sin(time * 12) * 0.03;
  ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(wob); ctx.translate(-d.x, -d.y);
  drawSpot(sp, d.crop, { shadow: false, glow: sp.kind === 'crate' ? 'rgba(255,214,0,0.9)' : null });
  ctx.restore();
  // над пальцем: сколько прибавится или убавится
  const dst = A.hitTarget({ x: d.x, y: d.y }), src = d.src, val = d.type === 'crate' ? 10 : 1;
  let label = null, color = C.green;
  if (dst && dst.kind === 'comp' && !(src.kind === 'comp' && src.i === dst.i)) label = '+' + val;
  else if (src.kind === 'comp' && !(dst && dst.kind === 'comp' && dst.i === src.i)) { label = '−' + val; color = C.red; }
  if (label) {
    const x = d.x + 50, y = d.y - 62;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(x - 36, y - 20, 76, 44, 22); ctx.fill();
    ctx.fillStyle = color; rr(x - 38, y - 22, 76, 44, 22); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; rr(x - 38, y - 22, 76, 44, 22); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = font(28, 'bold'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }
}

/* ===================== HUD и подсказка ===================== */
function drawHUD(A) {
  const h = HUD_H;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#4C8C36'); g.addColorStop(1, '#2F6526');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = C.wood; ctx.fillRect(0, h - 3, W, 6);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  const title = tr(A.garden.title) + ' · ' + t('orch.hud', { n: A.stageIndex + 1 });
  fitFont(title, 430, 28, 'bold'); ctx.fillText(title, 22, h / 2 + 1);

  const sp = 1 + A.hudPulse * 0.25;
  ctx.save(); ctx.translate(490, h / 2); ctx.scale(sp, sp); drawStar(0, 0, 19, '#FFD740', '#C79100'); ctx.restore();
  ctx.fillStyle = A.hudPulse > 0.1 ? '#FFD740' : '#fff';
  const pts = t('points', { n: A.points });
  fitFont(pts, 200, 28, 'bold'); ctx.fillText(pts, 518, h / 2 + 1);

  // счётчик тракторов
  ctx.save(); ctx.translate(768, h / 2 + 2); ctx.scale(0.17, 0.17);
  drawTractor(ctx, 0, -20, { driver: false });
  ctx.restore();
  ctx.fillStyle = '#fff';
  const tt = t('orch.tractor', { n: Math.min(A.wave + 1, A.waves), m: A.waves });
  fitFont(tt, 230, 28, 'bold'); ctx.fillText(tt, 802, h / 2 + 1);

  // по отделам этапа: зелёный — без ошибок, красный — с ошибкой
  const total = A.waves * 3, x0 = 1060, x1 = 1400, sw = (x1 - x0) / total;
  for (let k = 0; k < total; k++) {
    const res = A.history[k];
    ctx.fillStyle = res === true ? '#7CE08A' : res === false ? '#FF8A80' : 'rgba(255,255,255,0.22)';
    rr(x0 + k * sw + 2, h / 2 - 9, sw - 4, 18, 5); ctx.fill();
    if (k % 3 === 2 && k < total - 1) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x0 + (k + 1) * sw - 1, h / 2 - 13, 2, 26); }
  }
}

/** Подсказка — пузырь-реплика фермера (1–2 строки крупным шрифтом). */
function drawHint(A) {
  const hn = A.hint;
  if (!hn) return;
  const a = Math.min(1, hn.t * 5, (hn.dur - hn.t) * 3);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  let size = 30;
  let lines = wrapLines(hn.text, HINT.maxW - 48, size, 'bold');
  const widest = () => Math.max(...lines.map(l => measure(l, size)));
  while (widest() > HINT.maxW - 48 && size > 20) { size--; lines = wrapLines(hn.text, HINT.maxW - 48, size, 'bold'); }
  const lh = size * 1.22;
  const w = Math.min(HINT.maxW, widest() + 52), h = lines.length * lh + 30;
  const x = Math.max(FARMER.x - 40, Math.min(W - 16 - w, HINT.x - w / 2)), y = HINT.y - h / 2 + (1 - a) * 10;
  // хвостик к голове фермера
  const tx = Math.max(x + 40, Math.min(x + w - 40, FARMER.x + 70));
  ctx.fillStyle = 'rgba(40,25,10,0.22)'; rr(x + 3, y + 5, w, h, 24); ctx.fill();
  ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = C.green; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(tx - 18, y + h - 2); ctx.lineTo(FARMER.x + 26, FARMER.y - 160 * FARMER.scale + 20); ctx.lineTo(tx + 18, y + h - 2); ctx.closePath();
  ctx.fill(); ctx.stroke();
  rr(x, y, w, h, 24); ctx.fill(); ctx.stroke();
  ctx.fillRect(tx - 15, y + h - 6, 30, 5);
  ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(size, 'bold');
  lines.forEach((l, k) => ctx.fillText(l, x + w / 2, y + 15 + lh * (k + 0.5) + 1));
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
  drawBarn(A);
  drawGardenSide(A, time);
  drawFarmer(A, time);
  useCtx(A.ctx);
  drawFlyers(A);
  drawDrag(A, time);
  A.fx.drawParticles(A.ctx);
  A.fx.drawFloaters(A.ctx);
  useCtx(A.ctx);
  drawHUD(A);
  drawHint(A);
}
