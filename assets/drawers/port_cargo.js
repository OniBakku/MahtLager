/* Грузы порта в 2.5D (вид сверху с наклоном камеры): каждый предмет стоит на поддоне цвета своего
   разряда веса (1 / 10 / 100 / 1 000 кг) и несёт гирю-метку с точками-разрядами (1–4 точки).
   Цифр на предметах нет — вес читается по цвету поддона, гире и легенде.
   Только отрисовка — без игровых правил. Рисунок выбирается по id предмета (каталог —
   js/activities/act_02_port/cargo_catalog.js).

   drawCargoItem(ctx, kindId, {
     x, y, w, h,       // след груза на полу (экранные пиксели, левый верхний угол)
     cell,             // размер клетки (для толщины линий и высоты предметов)
     vertical,         // предмет повёрнут поперёк своего канонического положения
     unitColor, pips,  // цвет поддона и число точек на гире (1 кг — 1, 1 000 кг — 4)
     lift, alpha, highlight, time,
   })
   drawCargoItemShadow(ctx, { x, y, w, h, cell, lift, drop, alpha })
   drawCategoryIcon(ctx, catId, x, y, r, color)
   drawWeightTag(ctx, x, y, s, color, pips) */

import { ctx, useCtx, rr, circle, ellipse, line, shade } from './draw_utils.js';

const O = '#2B2623';
const SH = '35,30,25';

/* ===================== общие помощники ===================== */
function stroke(lw = 2) { ctx.strokeStyle = O; ctx.lineWidth = lw; ctx.stroke(); }
function fillS(col, lw = 2) { ctx.fillStyle = col; ctx.fill(); stroke(lw); }

/** Короб-параллелепипед: передняя грань + крышка. Возвращает прямоугольник крышки. */
function box(b, col, r = 3, frontCol) {
  const top = { x: b.x, y: b.y - b.d, w: b.w, h: b.h };
  rr(b.x, top.y + b.h * 0.5, b.w, b.d + b.h * 0.5, r); fillS(frontCol || shade(col, -0.25), b.lw);
  rr(top.x, top.y, top.w, top.h, r); fillS(col, b.lw);
  return top;
}

/** Рисовать на крышке в каноническом положении: начало — центр крышки, W — длинная сторона. */
function onTop(b, fn, lift = b.d) {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y - lift + b.h / 2);
  let W = b.w, H = b.h;
  if (b.v) { ctx.rotate(Math.PI / 2); W = b.h; H = b.w; }
  fn(W, H);
  ctx.restore();
}

/** Цилиндр, лежащий вдоль W (в координатах onTop): тело + торец. */
function lyingCyl(x0, y0, len, dia, col, endCol, lw) {
  rr(x0, y0 - dia / 2, len, dia, dia * 0.35);
  ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = lw; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(x0 + dia * 0.2, y0 - dia * 0.32, len - dia * 0.4, dia * 0.14, dia * 0.07); ctx.fill();
  ellipse(x0 + len - dia * 0.12, y0, dia * 0.2, dia / 2); ctx.fillStyle = endCol; ctx.fill(); ctx.strokeStyle = O; ctx.stroke();
}

/** Стоящий цилиндр (бочка, ведро): вид сверху — круг с ободком. */
function standCyl(cx, cy, r, col, lw) {
  circle(cx, cy + r * 0.35, r); ctx.fillStyle = shade(col, -0.3); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = lw; ctx.stroke();
  circle(cx, cy, r); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = shade(col, -0.25); ctx.lineWidth = lw * 0.8; circle(cx, cy, r * 0.72); ctx.stroke();
}

/** Деревянный ящик (доски) — крышка с планками. */
function crate(b, col) {
  const t = box(b, col, 2);
  ctx.save(); rr(t.x, t.y, t.w, t.h, 2); ctx.clip();
  ctx.strokeStyle = shade(col, -0.3); ctx.lineWidth = Math.max(1, b.s * 0.025);
  const n = Math.max(2, Math.round(t.h / (b.s * 0.22)));
  for (let i = 1; i < n; i++) line(t.x, t.y + t.h * i / n, t.x + t.w, t.y + t.h * i / n);
  ctx.restore();
  return t;
}

/** Решётка (клетка для животных) на прямоугольнике. */
function bars(x, y, w, h, n, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = lw;
  for (let i = 1; i < n; i++) line(x + w * i / n, y + 1, x + w * i / n, y + h - 1);
}

/** Звериная мордочка-кружок с глазками (у животных глаза допустимы). */
function critter(cx, cy, r, col, ears) {
  if (ears === 'cat') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * r * 0.85, cy - r * 0.2); ctx.lineTo(cx + s * r * 0.6, cy - r * 1.1); ctx.lineTo(cx + s * r * 0.15, cy - r * 0.75); ctx.closePath(); fillS(col, 1.2); } }
  if (ears === 'bunny') { for (const s of [-1, 1]) { ellipse(cx + s * r * 0.4, cy - r * 1.05, r * 0.26, r * 0.62, s * 0.2); fillS(col, 1.2); } }
  circle(cx, cy, r); fillS(col, 1.2);
  ctx.fillStyle = O; circle(cx - r * 0.35, cy - r * 0.05, Math.max(1, r * 0.14)); ctx.fill(); circle(cx + r * 0.35, cy - r * 0.05, Math.max(1, r * 0.14)); ctx.fill();
}

/* ===================== рисунки предметов ===================== */
/* b: { x, y, w, h — основание на поддоне; d — высота предмета; s — клетка; v — повёрнут; t — время; lw } */
const ART = {
  /* ---------- стройматериалы ---------- */
  nails(b) {
    const t = box(b, '#C9A46A', 2);
    ctx.fillStyle = '#3F7CAC'; ctx.fillRect(t.x + t.w * 0.18, t.y + t.h * 0.3, t.w * 0.64, t.h * 0.4);
    ctx.strokeStyle = '#E8ECEF'; ctx.lineWidth = Math.max(1.5, b.s * 0.04); ctx.lineCap = 'round';
    line(t.x + t.w * 0.3, t.y + t.h * 0.5, t.x + t.w * 0.68, t.y + t.h * 0.5);
    line(t.x + t.w * 0.3, t.y + t.h * 0.38, t.x + t.w * 0.3, t.y + t.h * 0.62);
  },
  film(b) {
    b.d *= 0.6; onTop(b, (W, H) => {
      lyingCyl(-W / 2, 0, W, H * 0.9, 'rgba(190,230,245,0.95)', '#E7F6FB', b.lw);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
      for (let i = 1; i < 5; i++) line(-W / 2 + W * i / 5, -H * 0.4, -W / 2 + W * i / 5 - 4, H * 0.4);
      ctx.fillStyle = '#8A949B'; ellipse(W / 2 - H * 0.11, 0, H * 0.07, H * 0.16); ctx.fill();
    }, b.d * 0.4);
  },
  insul(b) {
    rr(b.x, b.y - b.d + b.h * 0.4, b.w, b.d + b.h * 0.6, b.s * 0.25); fillS('#D9A93A', b.lw);
    rr(b.x, b.y - b.d, b.w, b.h, b.s * 0.25); fillS('#F2C94C', b.lw);
    ctx.strokeStyle = '#E5A0A8'; ctx.lineWidth = b.s * 0.12;
    for (const k of [0.3, 0.7]) line(b.x + b.w * k, b.y - b.d + 2, b.x + b.w * k, b.y - b.d + b.h - 2);
    ctx.strokeStyle = 'rgba(160,110,30,0.45)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.08, b.y - b.d + b.h * (0.2 + i * 0.2)); ctx.quadraticCurveTo(b.x + b.w * 0.5, b.y - b.d + b.h * (0.26 + i * 0.2), b.x + b.w * 0.92, b.y - b.d + b.h * (0.2 + i * 0.2)); ctx.stroke(); }
  },
  toolbox(b) {
    const t = box(b, '#D8443A', 3);
    ctx.fillStyle = shade('#D8443A', -0.25); ctx.fillRect(t.x, t.y + t.h * 0.45, t.w, t.h * 0.1);
    ctx.strokeStyle = O; ctx.lineWidth = b.s * 0.07; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(t.x + t.w * 0.3, t.y + t.h * 0.5); ctx.lineTo(t.x + t.w * 0.3, t.y + t.h * 0.15); ctx.lineTo(t.x + t.w * 0.7, t.y + t.h * 0.15); ctx.lineTo(t.x + t.w * 0.7, t.y + t.h * 0.5); ctx.stroke();
    ctx.fillStyle = '#C0C6CB'; ctx.fillRect(t.x + t.w * 0.44, t.y + t.h * 0.62, t.w * 0.12, t.h * 0.18);
  },
  paint(b) {
    b.d *= 0.4; onTop(b, (W, H) => {
      const r = Math.min(W / 4.4, H * 0.42);
      [['#3F7CAC', -W / 4], ['#E0A030', W / 4]].forEach(([c, x]) => {
        standCyl(x, 0, r, '#D9DDE2', b.lw);
        circle(x, 0, r * 0.66); ctx.fillStyle = c; ctx.fill();
        ctx.strokeStyle = O; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, 0, r * 1.05, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      });
    });
  },
  planks(b) {
    b.d *= 0.6; onTop(b, (W, H) => {
      const n = 3, ph = H * 0.9 / n;
      for (let i = 0; i < n; i++) { rr(-W / 2, -H * 0.45 + i * ph, W - (i % 2) * W * 0.06, ph, 2); fillS(i % 2 ? '#C98F55' : '#D9A066', b.lw * 0.8); ctx.strokeStyle = 'rgba(90,55,25,0.35)'; ctx.lineWidth = 1; line(-W * 0.4, -H * 0.45 + (i + 0.5) * ph, -W * 0.05, -H * 0.45 + (i + 0.5) * ph); }
      ctx.fillStyle = '#3A3F45'; for (const k of [-0.3, 0.3]) ctx.fillRect(W * k - 3, -H * 0.5, 6, H);
    });
  },
  cement(b) {
    b.d *= 0.5; onTop(b, (W, H) => {
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { rr(sx * W / 4 - W * 0.22, sy * H / 4 - H * 0.2, W * 0.44, H * 0.4, W * 0.1); fillS('#B9B4AA', b.lw * 0.8); }
      ctx.fillStyle = '#5A6169'; ctx.fillRect(-W * 0.12, -H * 0.06, W * 0.24, H * 0.12);
    });
  },
  slab(b) {
    b.d *= 0.55;
    const t = box(b, '#A9AAA6', 2);
    ctx.fillStyle = 'rgba(70,70,70,0.25)';
    for (let i = 0; i < 14; i++) { circle(t.x + t.w * ((i * 37) % 97) / 97, t.y + t.h * ((i * 53) % 89) / 89, 1.4); ctx.fill(); }
    for (const k of [0.25, 0.75]) { ctx.strokeStyle = '#5E676E'; ctx.lineWidth = b.s * 0.06; circle(t.x + t.w * k, t.y + t.h * 0.5, b.s * 0.12); ctx.stroke(); }
  },
  pipes(b) {
    b.d *= 0.4; onTop(b, (W, H) => {
      for (const y of [-H / 4, H / 4]) {
        lyingCyl(-W / 2, y, W, H * 0.48, '#B3B1AA', '#8E8C86', b.lw);
        ctx.fillStyle = '#4A4744'; ellipse(W / 2 - H * 0.06, y, H * 0.06, H * 0.13); ctx.fill();
      }
    });
  },
  coil(b) {
    b.d *= 0.5; onTop(b, (W, H) => {
      const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
      g.addColorStop(0, '#D7DDE2'); g.addColorStop(0.5, '#8C979F'); g.addColorStop(1, '#5E676E');
      lyingCyl(-W / 2, 0, W, H * 0.95, g, '#AEB7BE', b.lw);
      ctx.strokeStyle = '#6E7880'; ctx.lineWidth = 1;
      for (const k of [0.75, 0.5]) { ellipse(W / 2 - H * 0.11, 0, H * 0.2 * k, H * 0.47 * k); ctx.stroke(); }
      ctx.fillStyle = O; ellipse(W / 2 - H * 0.11, 0, H * 0.05, H * 0.12); ctx.fill();
    });
  },
  beams(b) {
    b.d *= 0.55; onTop(b, (W, H) => {
      const n = 3, bh = H * 0.9 / n;
      for (let i = 0; i < n; i++) {
        const y = -H * 0.45 + i * bh;
        rr(-W / 2, y, W, bh - 1, 1); fillS('#4E6A8A', b.lw * 0.8);
        ctx.fillStyle = '#6F8BAB'; ctx.fillRect(-W / 2 + 3, y + bh * 0.35, W - 6, bh * 0.25);
        ctx.fillStyle = O; ctx.fillRect(W / 2 - 4, y + 2, 3, bh - 5);
      }
      ctx.fillStyle = '#E0A030'; for (const k of [-0.32, 0.32]) ctx.fillRect(W * k - 3, -H * 0.5, 6, H);
    });
  },

  /* ---------- живой груз ---------- */
  kitten(b) {
    const t = box(b, '#F2A7B8', 5);
    rr(t.x + t.w * 0.2, t.y + t.h * 0.55, t.w * 0.6, b.d + t.h * 0.3, 4); fillS('#3A3532', 1.5);
    critter(t.x + t.w / 2, t.y + t.h * 0.95, Math.min(t.w, b.d + t.h) * 0.2, '#F0A050', 'cat');
    bars(t.x + t.w * 0.2, t.y + t.h * 0.55, t.w * 0.6, b.d + t.h * 0.3, 4, '#D9DDE2', 1.5);
    ctx.strokeStyle = O; ctx.lineWidth = b.s * 0.06; ctx.beginPath(); ctx.arc(t.x + t.w / 2, t.y + t.h * 0.35, t.w * 0.2, Math.PI, 0); ctx.stroke();
  },
  chicks(b) {
    b.d *= 0.5;
    ellipse(b.x + b.w / 2, b.y - b.d + b.h * 0.6, b.w / 2, b.h * 0.48); fillS('#B07A3C', b.lw);
    ellipse(b.x + b.w / 2, b.y - b.d + b.h * 0.45, b.w * 0.44, b.h * 0.36); fillS('#8E5A28', b.lw);
    ctx.strokeStyle = 'rgba(240,200,140,0.5)'; ctx.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) line(b.x + b.w * i / 6, b.y - b.d + b.h * 0.2, b.x + b.w * i / 6, b.y - b.d + b.h * 0.95);
    const r = Math.min(b.w, b.h) * 0.11;
    for (const [kx, ky] of [[0.3, 0.38], [0.52, 0.3], [0.7, 0.45], [0.42, 0.58], [0.62, 0.62]]) {
      const cx = b.x + b.w * kx, cy = b.y - b.d + b.h * ky + Math.sin(b.t * 6 + kx * 9) * 1.5;
      critter(cx, cy, r, '#FFE14D');
      ctx.fillStyle = '#F08A24'; ctx.beginPath(); ctx.moveTo(cx - r * 0.25, cy + r * 0.3); ctx.lineTo(cx + r * 0.25, cy + r * 0.3); ctx.lineTo(cx, cy + r * 0.75); ctx.fill();
    }
  },
  parrot(b) {
    b.d *= 0.9;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h / 2, r = Math.min(b.w, b.h) * 0.46;
    ellipse(cx, cy + b.d * 0.5, r, r * 0.6); fillS('#B88A2C', b.lw);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; circle(cx, cy, r); ctx.fill();
    const py = cy + Math.sin(b.t * 3) * 2;
    ellipse(cx, py + r * 0.2, r * 0.3, r * 0.45); fillS('#3FB24A', 1.5);
    critter(cx, py - r * 0.3, r * 0.25, '#E8443A');
    ctx.fillStyle = '#F2C230'; ctx.beginPath(); ctx.moveTo(cx - r * 0.07, py - r * 0.2); ctx.lineTo(cx + r * 0.07, py - r * 0.2); ctx.lineTo(cx, py - r * 0.02); ctx.fill();
    ctx.strokeStyle = '#D9B23A'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; line(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.25 + b.d * 0.4, cx + Math.cos(a) * r * 0.9, cy - r * 0.75); }
    circle(cx, cy - r * 0.8, 3); ctx.fillStyle = '#D9B23A'; ctx.fill();
  },
  rabbits(b) {
    b.d *= 0.7;
    const t = box(b, '#C98F55', 2);
    rr(t.x + 4, t.y + 4, t.w - 8, t.h - 8, 3); fillS('#7FA36A', 1.5);
    onTop(b, (W, H) => {
      for (const x of [-W * 0.28, 0.02 * W, W * 0.3]) {
        const y = Math.sin(b.t * 4 + x) * 1.5;
        ellipse(x, y + H * 0.08, H * 0.26, H * 0.2); fillS('#F4F1EA', 1.2);
        critter(x - H * 0.18, y - H * 0.02, H * 0.14, '#F4F1EA', 'bunny');
      }
      ctx.strokeStyle = 'rgba(220,225,230,0.9)'; ctx.lineWidth = 1;
      for (let i = 1; i < 12; i++) line(-W / 2 + W * i / 12, -H / 2 + 4, -W / 2 + W * i / 12, H / 2 - 4);
    });
  },
  penguins(b) {
    b.d *= 0.6;
    const t = box(b, '#BFE4F2', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 5; i++) { rr(t.x + t.w * (0.08 + i * 0.18), t.y + t.h * 0.12, t.w * 0.1, t.h * 0.1, 2); ctx.fill(); }
    onTop(b, (W, H) => {
      for (const x of [-W * 0.22, W * 0.22]) {
        const r = H * 0.3;
        circle(x, 0, r); fillS('#22262B', 1.2);
        ellipse(x, r * 0.15, r * 0.62, r * 0.6); ctx.fillStyle = '#F4F1EA'; ctx.fill();
        ctx.fillStyle = O; circle(x - r * 0.25, -r * 0.05, Math.max(1, r * 0.1)); ctx.fill(); circle(x + r * 0.25, -r * 0.05, Math.max(1, r * 0.1)); ctx.fill();
        ctx.fillStyle = '#F0A020'; ctx.beginPath(); ctx.moveTo(x - r * 0.15, r * 0.12); ctx.lineTo(x + r * 0.15, r * 0.12); ctx.lineTo(x, r * 0.4); ctx.fill();
      }
    });
  },
  elephant(b) {
    const t = box(b, '#C98F55', 3);
    rr(t.x + 5, t.y + 5, t.w - 10, t.h - 10, 3); fillS('#E9D9B6', 1.2);
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2, r = Math.min(t.w, t.h) * 0.26;
    const flap = Math.sin(b.t * 3) * 0.12;
    for (const s of [-1, 1]) { ellipse(cx + s * r * 1.05, cy - r * 0.1, r * (0.7 + flap), r * 0.85); fillS('#A5ABB2', 1.5); }
    circle(cx, cy, r); fillS('#B6BCC3', 1.5);
    ctx.fillStyle = O; circle(cx - r * 0.35, cy - r * 0.2, 2); ctx.fill(); circle(cx + r * 0.35, cy - r * 0.2, 2); ctx.fill();
    ctx.strokeStyle = O; ctx.lineWidth = r * 0.42; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.2); ctx.quadraticCurveTo(cx + r * 0.1, cy + r * 1.1, cx + r * 0.5, cy + r * 1.2); ctx.stroke();
    ctx.strokeStyle = '#B6BCC3'; ctx.lineWidth = r * 0.3; ctx.stroke();
    bars(t.x, t.y, t.w, t.h, 6, 'rgba(110,70,35,0.8)', 2.5);
  },
  giraffe(b) {
    b.d *= 0.6;
    const t = box(b, '#C98F55', 3);
    rr(t.x + 5, t.y + 5, t.w - 10, t.h - 10, 3); fillS('#E9D9B6', 1.2);
    onTop(b, (W, H) => {
      ellipse(-W * 0.12, H * 0.05, W * 0.22, H * 0.28); fillS('#F2B84B', 1.5);
      ctx.fillStyle = '#B86A2A'; for (const [x, y] of [[-0.2, -0.05], [-0.05, 0.12], [-0.18, 0.18], [0, -0.1]]) { ellipse(W * x, H * y, W * 0.035, H * 0.06); ctx.fill(); }
      const sway = Math.sin(b.t * 2) * H * 0.05;
      ctx.strokeStyle = O; ctx.lineWidth = H * 0.16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W * 0.04, 0); ctx.quadraticCurveTo(W * 0.2, -H * 0.1 + sway, W * 0.3, sway); ctx.stroke();
      ctx.strokeStyle = '#F2B84B'; ctx.lineWidth = H * 0.12; ctx.stroke();
      critter(W * 0.34, sway, H * 0.12, '#F2B84B');
      ctx.fillStyle = '#8E5A28'; circle(W * 0.33, sway - H * 0.14, 2); ctx.fill(); circle(W * 0.39, sway - H * 0.12, 2); ctx.fill();
    });
    bars(t.x, t.y, t.w, t.h, 8, 'rgba(110,70,35,0.8)', 2.5);
  },
  walrus(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      rr(-W / 2, -H / 2, W, H, H * 0.4); fillS('#3F7CAC', b.lw);
      rr(-W / 2 + 4, -H / 2 + 4, W - 8, H - 8, H * 0.35); ctx.fillStyle = '#7CC6DF'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { const x = -W * 0.4 + ((b.t * 12 + i * W * 0.3) % (W * 0.8)); line(x, H * 0.25, x + 8, H * 0.25); }
      ellipse(-W * 0.05, 0, W * 0.28, H * 0.3); fillS('#9A6A4A', 1.5);
      critter(W * 0.2, 0, H * 0.24, '#A87656');
      ctx.fillStyle = '#F4F1EA'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(W * 0.2 + s * H * 0.08, H * 0.12); ctx.lineTo(W * 0.2 + s * H * 0.06, H * 0.42); ctx.lineTo(W * 0.2 + s * H * 0.02, H * 0.14); ctx.fill(); }
    });
  },
  aquarium(b) {
    b.d *= 0.9;
    const top = { x: b.x, y: b.y - b.d, w: b.w, h: b.h };
    // стеклянный куб: прозрачная голубая вода, рамка, пузырьки и плавающая акула
    rr(b.x, top.y + b.h * 0.5, b.w, b.d + b.h * 0.5, 4);
    const g = ctx.createLinearGradient(0, top.y, 0, b.y + b.h);
    g.addColorStop(0, '#7FD0EA'); g.addColorStop(1, '#2F86B8');
    ctx.fillStyle = g; ctx.fill(); stroke(b.lw);
    rr(top.x, top.y, top.w, top.h, 4); ctx.fillStyle = 'rgba(170,228,245,0.92)'; ctx.fill(); stroke(b.lw);
    ctx.save(); rr(b.x + 3, top.y + 3, b.w - 6, b.d + b.h - 6, 4); ctx.clip();
    onTop(b, (W, H) => {
      const sx = Math.sin(b.t * 0.8) * W * 0.18, dir = Math.cos(b.t * 0.8) >= 0 ? 1 : -1;
      ctx.save(); ctx.translate(sx, H * 0.05); ctx.scale(dir, 1);
      ctx.fillStyle = '#6E8494';
      ctx.beginPath(); ctx.ellipse(0, 0, W * 0.2, H * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-W * 0.18, 0); ctx.lineTo(-W * 0.3, -H * 0.12); ctx.lineTo(-W * 0.27, 0); ctx.lineTo(-W * 0.3, H * 0.12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-W * 0.02, -H * 0.1); ctx.lineTo(W * 0.04, -H * 0.26); ctx.lineTo(W * 0.08, -H * 0.08); ctx.fill();
      ctx.fillStyle = '#DDE6EC'; ctx.beginPath(); ctx.ellipse(W * 0.04, H * 0.05, W * 0.12, H * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = O; circle(W * 0.13, -H * 0.02, 2); ctx.fill();
      ctx.restore();
    }, b.d * 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      const k = (b.t * 0.35 + i * 0.37) % 1;
      circle(b.x + b.w * (0.1 + (i * 0.13) % 0.8), b.y + b.h - k * (b.d + b.h), 1.5 + (i % 3)); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#E9C46A'; for (let i = 0; i < 3; i++) { ellipse(b.x + b.w * (0.2 + i * 0.25), b.y + b.h - 6, b.w * 0.06, 3); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; line(b.x + 6, top.y + 6, b.x + b.w * 0.3, top.y + 6);
    ctx.strokeStyle = '#3A4650'; ctx.lineWidth = 3; rr(b.x, top.y, b.w, b.d + b.h, 4); ctx.stroke();
  },

  /* ---------- техника ---------- */
  microwave(b) {
    const t = box(b, '#C9A46A', 2);
    rr(t.x + t.w * 0.15, t.y + t.h * 0.25, t.w * 0.7, t.h * 0.5, 2); fillS('#F4F1EA', 1.2);
    ctx.fillStyle = '#3A4650'; ctx.fillRect(t.x + t.w * 0.2, t.y + t.h * 0.32, t.w * 0.38, t.h * 0.36);
    ctx.fillStyle = '#E0533F'; circle(t.x + t.w * 0.72, t.y + t.h * 0.5, Math.max(1.5, t.w * 0.05)); ctx.fill();
  },
  tvbox(b) {
    b.d *= 0.6;
    const t = box(b, '#C9A46A', 2);
    onTop(b, (W, H) => {
      rr(-W * 0.3, -H * 0.3, W * 0.6, H * 0.55, 3); fillS('#2F3A44', 1.5);
      ctx.fillStyle = '#7CC6DF'; ctx.fillRect(-W * 0.26, -H * 0.24, W * 0.52, H * 0.4);
      ctx.fillStyle = '#F2C230'; circle(-W * 0.1, -H * 0.05, H * 0.08); ctx.fill();
      ctx.strokeStyle = O; ctx.lineWidth = 1.5; line(-W * 0.08, H * 0.25, W * 0.08, H * 0.25);
      ctx.fillStyle = '#E0533F'; ctx.fillRect(W * 0.36, -H * 0.4, W * 0.08, H * 0.8);
    });
    void t;
  },
  foam(b) {
    b.d *= 0.6;
    const t = box(b, '#F4F1EA', 4, '#D9DDE2');
    ctx.fillStyle = 'rgba(160,170,180,0.6)';
    for (let i = 0; i < 18; i++) { circle(t.x + t.w * (0.08 + ((i * 41) % 84) / 100), t.y + t.h * (0.1 + ((i * 29) % 80) / 100), 1.6); ctx.fill(); }
    ctx.strokeStyle = '#C5CCD2'; ctx.lineWidth = 2; line(t.x + t.w / 2, t.y + 3, t.x + t.w / 2, t.y + t.h - 3); line(t.x + 3, t.y + t.h / 2, t.x + t.w - 3, t.y + t.h / 2);
  },
  pump(b) {
    b.d *= 0.6;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h / 2;
    rr(b.x + b.w * 0.1, cy - b.h * 0.25, b.w * 0.8, b.h * 0.5 + b.d * 0.5, 4); fillS('#2F7DD1', b.lw);
    lyingCyl(b.x + b.w * 0.1, cy, b.w * 0.55, b.h * 0.42, '#3F8FE0', '#A9C7E6', b.lw);
    ctx.strokeStyle = O; ctx.lineWidth = b.s * 0.12; ctx.lineCap = 'butt'; line(cx + b.w * 0.15, cy - b.h * 0.1, cx + b.w * 0.15, cy - b.h * 0.42);
    ctx.strokeStyle = '#C0C6CB'; ctx.lineWidth = b.s * 0.08; ctx.stroke();
  },
  generator(b) {
    const t = box(b, '#F2C230', 3);
    ctx.strokeStyle = O; ctx.lineWidth = b.s * 0.05; rr(t.x + 3, t.y + 3, t.w - 6, t.h - 6, 3); ctx.stroke();
    onTop(b, (W, H) => {
      rr(-W * 0.25, -H * 0.25, W * 0.3, H * 0.5, 2); fillS('#3A4650', 1.2);
      ctx.fillStyle = '#6DBE5E'; circle(-W * 0.18, -H * 0.1, 2.5); ctx.fill();
      ctx.fillStyle = '#E0533F'; circle(-W * 0.1, -H * 0.1, 2.5); ctx.fill();
      ctx.strokeStyle = '#7A6410'; ctx.lineWidth = 1.5; for (let i = 0; i < 4; i++) line(W * 0.12 + i * W * 0.07, -H * 0.25, W * 0.12 + i * W * 0.07, H * 0.25);
    });
  },
  tyres(b) {
    b.d *= 0.8;
    const r = Math.min(b.w, b.h) * 0.22;
    for (const [kx, ky] of [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]]) {
      const cx = b.x + b.w * kx, cy = b.y - b.d + b.h * ky;
      rr(cx - r, cy, r * 2, b.d, 2); fillS('#1E1B19', b.lw);
      ctx.strokeStyle = '#4A4F55'; ctx.lineWidth = 1.5; for (let i = 1; i < 4; i++) line(cx - r, cy + b.d * i / 4, cx + r, cy + b.d * i / 4);
      circle(cx, cy, r); fillS('#2B2826', b.lw);
      circle(cx, cy, r * 0.5); fillS('#8A949B', 1.2);
      ctx.fillStyle = '#4A4F55'; circle(cx, cy, r * 0.2); ctx.fill();
    }
  },
  fridge(b) {
    b.d *= 1.3;
    const t = box(b, '#F4F7FA', 3, '#DCE3EA');
    ctx.strokeStyle = '#9AA4AC'; ctx.lineWidth = 1.5; line(t.x, t.y + t.h * 0.5 + b.d * 0.45, t.x + t.w, t.y + t.h * 0.5 + b.d * 0.45);
    ctx.fillStyle = '#9AA4AC'; ctx.fillRect(t.x + t.w * 0.78, t.y + t.h + b.d * 0.12, 3, b.d * 0.3);
    ctx.fillStyle = '#7CC6DF'; circle(t.x + t.w * 0.25, t.y + t.h * 0.35, 2.5); ctx.fill();
  },
  moto(b) {
    b.d *= 0.4;
    onTop(b, (W, H) => {
      for (const x of [-W * 0.32, W * 0.32]) { rr(x - W * 0.13, -H * 0.12, W * 0.26, H * 0.24, H * 0.1); fillS('#1E1B19', 1.5); }
      rr(-W * 0.25, -H * 0.16, W * 0.5, H * 0.32, H * 0.14); fillS('#D8443A', b.lw);
      rr(-W * 0.12, -H * 0.1, W * 0.22, H * 0.2, H * 0.08); fillS('#3A3532', 1.2);
      ctx.strokeStyle = O; ctx.lineWidth = 3; ctx.lineCap = 'round'; line(W * 0.2, -H * 0.36, W * 0.2, H * 0.36);
      ctx.fillStyle = '#F2C230'; circle(W * 0.44, 0, H * 0.06); ctx.fill();
    });
  },
  drill(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      rr(-W / 2, -H * 0.35, W * 0.4, H * 0.7, 3); fillS('#F08A24', b.lw);
      ctx.strokeStyle = O; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-W * 0.1, -H * 0.3); for (let i = 0; i < 6; i++) ctx.lineTo(-W * 0.1 + i * W * 0.08, i % 2 ? H * 0.3 : -H * 0.3); ctx.stroke();
      line(-W * 0.1, -H * 0.3, W * 0.35, -H * 0.3); line(-W * 0.1, H * 0.3, W * 0.35, H * 0.3);
      ctx.fillStyle = '#9AA4AC'; ctx.beginPath(); ctx.moveTo(W * 0.3, -H * 0.15); ctx.lineTo(W * 0.5, 0); ctx.lineTo(W * 0.3, H * 0.15); ctx.closePath(); ctx.fill(); stroke(1.2);
      ctx.strokeStyle = '#5E676E'; ctx.lineWidth = 1.2; for (let i = 0; i < 4; i++) line(W * 0.32 + i * 4, -H * 0.12 + i * 2, W * 0.34 + i * 4, H * 0.12 - i * 2);
      rr(-W * 0.45, -H * 0.2, W * 0.15, H * 0.4, 2); fillS('#3A4650', 1.2);
    });
  },
  tractor(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      for (const [x, y, w, h] of [[-W * 0.42, -H * 0.48, W * 0.3, H * 0.24], [-W * 0.42, H * 0.24, W * 0.3, H * 0.24], [W * 0.22, -H * 0.4, W * 0.18, H * 0.14], [W * 0.22, H * 0.26, W * 0.18, H * 0.14]]) { rr(x, y, w, h, 3); fillS('#1E1B19', 1.5); }
      rr(-W * 0.3, -H * 0.28, W * 0.75, H * 0.56, 5); fillS('#3FA34D', b.lw);
      rr(-W * 0.36, -H * 0.24, W * 0.36, H * 0.48, 4); fillS('#F4F1EA', 1.5);
      ctx.fillStyle = 'rgba(47,77,107,0.6)'; rr(-W * 0.06, -H * 0.2, W * 0.06, H * 0.4, 2); ctx.fill();
      ctx.fillStyle = '#3A3532'; circle(W * 0.22, -H * 0.12, H * 0.05); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(W * 0.08, -H * 0.2, W * 0.3, H * 0.05);
    });
  },
  car(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      for (const [x, y] of [[-W * 0.3, -H * 0.46], [W * 0.18, -H * 0.46], [-W * 0.3, H * 0.3], [W * 0.18, H * 0.3]]) { rr(x, y, W * 0.15, H * 0.16, 3); fillS('#1E1B19', 1.5); }
      rr(-W * 0.46, -H * 0.36, W * 0.92, H * 0.72, H * 0.24); fillS('#2F86C8', b.lw);
      rr(-W * 0.2, -H * 0.3, W * 0.36, H * 0.6, H * 0.14); fillS('#4FA0DC', 1.5);
      ctx.fillStyle = '#2F4D6B'; rr(W * 0.16, -H * 0.27, W * 0.1, H * 0.54, 4); ctx.fill(); rr(-W * 0.3, -H * 0.25, W * 0.08, H * 0.5, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(W * 0.18, -H * 0.22, 3, H * 0.3);
      ctx.fillStyle = '#FFE57A'; for (const y of [-H * 0.24, H * 0.24]) { ellipse(W * 0.43, y, W * 0.02, H * 0.06); ctx.fill(); }
      ctx.fillStyle = '#E0533F'; for (const y of [-H * 0.24, H * 0.24]) { ellipse(-W * 0.44, y, W * 0.015, H * 0.06); ctx.fill(); }
    });
  },

  /* ---------- продукты ---------- */
  juice(b) {
    b.d *= 1.1;
    const t = box(b, '#F2C230', 2, '#F08A24');
    ctx.fillStyle = '#F08A24'; circle(t.x + t.w * 0.45, t.y + t.h * 0.55, t.w * 0.2); ctx.fill(); stroke(1.2);
    ctx.fillStyle = '#3FA34D'; ellipse(t.x + t.w * 0.55, t.y + t.h * 0.32, t.w * 0.1, t.h * 0.06, -0.5); ctx.fill();
    ctx.strokeStyle = '#E0533F'; ctx.lineWidth = 3; ctx.lineCap = 'round'; line(t.x + t.w * 0.78, t.y + t.h * 0.2, t.x + t.w * 0.9, t.y - t.h * 0.2);
  },
  grain(b) {
    b.d *= 0.6;
    onTop(b, (W, H) => {
      for (const x of [-W * 0.24, W * 0.24]) {
        rr(x - W * 0.22, -H * 0.4, W * 0.44, H * 0.8, H * 0.2); fillS('#E9D9B6', b.lw * 0.8);
        ctx.strokeStyle = '#C9A46A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, H * 0.25); ctx.lineTo(x, -H * 0.2); ctx.stroke();
        ctx.fillStyle = '#C9A46A'; for (let i = 0; i < 3; i++) { ellipse(x - 3, -H * 0.12 + i * H * 0.12, 2.5, 4, -0.6); ctx.fill(); ellipse(x + 3, -H * 0.12 + i * H * 0.12, 2.5, 4, 0.6); ctx.fill(); }
      }
    });
  },
  popcorn(b) {
    b.d *= 0.7;
    const t = box(b, '#F4F1EA', 3, '#E0533F');
    ctx.save(); rr(t.x, t.y, t.w, t.h, 3); ctx.clip();
    ctx.fillStyle = '#E0533F'; for (let i = 0; i < 6; i += 2) ctx.fillRect(t.x + t.w * i / 6, t.y, t.w / 6, t.h);
    ctx.restore();
    ctx.fillStyle = '#FFF6D8';
    for (let i = 0; i < 16; i++) { circle(t.x + t.w * (0.12 + ((i * 37) % 76) / 100), t.y + t.h * (0.12 + ((i * 53) % 76) / 100), Math.max(3, b.s * 0.1)); ctx.fill(); ctx.strokeStyle = 'rgba(200,150,60,0.7)'; ctx.lineWidth = 1; ctx.stroke(); }
  },
  apples(b) {
    b.d *= 0.6;
    const t = crate(b, '#C98F55');
    const r = Math.min(t.w, t.h) * 0.17;
    for (const [kx, ky] of [[0.3, 0.3], [0.7, 0.3], [0.5, 0.55], [0.3, 0.75], [0.7, 0.75]]) { circle(t.x + t.w * kx, t.y + t.h * ky, r); fillS('#D8443A', 1.2); ctx.fillStyle = 'rgba(255,255,255,0.45)'; circle(t.x + t.w * kx - r * 0.3, t.y + t.h * ky - r * 0.3, r * 0.3); ctx.fill(); }
  },
  melons(b) {
    b.d *= 0.6;
    const t = crate(b, '#C98F55');
    const r = Math.min(t.w, t.h) * 0.2;
    for (const [kx, ky] of [[0.28, 0.3], [0.72, 0.3], [0.28, 0.72], [0.72, 0.72]]) {
      const cx = t.x + t.w * kx, cy = t.y + t.h * ky;
      ellipse(cx, cy, r * 1.15, r); fillS('#3E8E4A', 1.5);
      ctx.strokeStyle = '#1F5E2A'; ctx.lineWidth = 2; for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.1 * Math.abs(Math.cos(k * 1.4)) + 1, r * 0.95, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
  },
  oil(b) {
    b.d *= 1.1;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h / 2, r = Math.min(b.w, b.h) * 0.45;
    rr(cx - r, cy, r * 2, b.d + b.h * 0.1, 3); fillS('#E0A030', b.lw);
    ctx.strokeStyle = O; ctx.lineWidth = 1.5; for (const k of [0.35, 0.7]) line(cx - r, cy + b.d * k, cx + r, cy + b.d * k);
    standCyl(cx, cy, r, '#F2C230', b.lw);
    ctx.fillStyle = O; circle(cx + r * 0.4, cy - r * 0.3, r * 0.12); ctx.fill();
  },
  honey(b) {
    b.d *= 0.9;
    onTop(b, (W, H) => {
      const r = Math.min(W / 4.3, H * 0.45);
      for (const x of [-W / 4, W / 4]) {
        standCyl(x, 0, r, '#B07A3C', b.lw);
        ctx.fillStyle = '#F2B705'; circle(x, 0, r * 0.45); ctx.fill();
        ctx.fillStyle = '#8E5A28'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; circle(x + Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, 1.4); ctx.fill(); }
      }
    }, b.d * 0.4);
  },
  flour(b) {
    b.d *= 0.6;
    onTop(b, (W, H) => {
      for (const x of [-W / 3, 0, W / 3]) {
        rr(x - W * 0.15, -H * 0.4, W * 0.3, H * 0.8, H * 0.2); fillS('#F4F1EA', b.lw * 0.8);
        ctx.fillStyle = '#3F7CAC'; ctx.fillRect(x - W * 0.08, -H * 0.12, W * 0.16, H * 0.24);
        ctx.strokeStyle = '#C9A46A'; ctx.lineWidth = 1.5; line(x - W * 0.12, -H * 0.32, x + W * 0.12, -H * 0.32);
      }
    });
  },
  cheese(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      const r = Math.min(W / 4.3, H * 0.44);
      for (const x of [-W / 4, W / 4]) {
        circle(x, r * 0.3, r); fillS('#D99A1E', b.lw);
        circle(x, 0, r); fillS('#F6C744', b.lw);
        ctx.fillStyle = '#FFE38A'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.arc(x, 0, r, -0.4, 0.4); ctx.closePath(); ctx.fill(); stroke(1.2);
        ctx.fillStyle = 'rgba(200,140,20,0.6)'; circle(x - r * 0.4, -r * 0.2, 2.5); ctx.fill(); circle(x - r * 0.1, r * 0.4, 2); ctx.fill();
      }
    });
  },
  reefer(b) {
    b.d *= 0.8;
    const t = box(b, '#F4F7FA', 3, '#DCE3EA');
    ctx.fillStyle = '#2F7DD1'; ctx.fillRect(b.x, t.y + t.h + b.d * 0.3, b.w, b.d * 0.25);
    onTop(b, (W, H) => {
      rr(-W * 0.42, -H * 0.38, W * 0.84, H * 0.76, 4); fillS('#BFE4F2', 1.5);
      for (const [x, y, s] of [[-0.22, -0.1, 1], [0.1, 0.12, -1], [0.25, -0.15, 1]]) {
        ctx.save(); ctx.translate(W * x, H * y); ctx.scale(s, 1);
        ctx.fillStyle = '#7A9AB0'; ctx.beginPath(); ctx.ellipse(0, 0, W * 0.1, H * 0.09, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-W * 0.09, 0); ctx.lineTo(-W * 0.15, -H * 0.08); ctx.lineTo(-W * 0.15, H * 0.08); ctx.fill();
        ctx.fillStyle = O; circle(W * 0.06, -H * 0.02, 1.5); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 7; i++) { rr(-W * 0.38 + ((i * 47) % 70) / 100 * W, -H * 0.3 + ((i * 31) % 55) / 100 * H, 7, 6, 1.5); ctx.fill(); }
      ctx.fillStyle = '#7CC6DF'; ctx.font = 'bold ' + Math.round(H * 0.22) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❄', W * 0.36, H * 0.26);
    });
  },

  /* ---------- наука ---------- */
  case(b) {
    b.d *= 0.6;
    const t = box(b, '#5E676E', 4);
    ctx.strokeStyle = '#8A949B'; ctx.lineWidth = 2; rr(t.x + 4, t.y + 4, t.w - 8, t.h - 8, 3); ctx.stroke();
    ctx.fillStyle = '#F2C230'; for (const k of [0.25, 0.75]) ctx.fillRect(t.x + t.w * k - 3, t.y + t.h - 6, 6, 5);
    ctx.strokeStyle = O; ctx.lineWidth = b.s * 0.06; ctx.beginPath(); ctx.arc(t.x + t.w / 2, t.y + t.h * 0.2, t.w * 0.16, Math.PI, 0); ctx.stroke();
  },
  balloon(b) {
    b.d *= 0.3;
    const t = box(b, '#C0C6CB', 3);
    rr(t.x + t.w * 0.38, t.y + t.h * 0.58, t.w * 0.24, t.h * 0.3, 2); fillS('#F2B705', 1.2);
    const bob = Math.sin(b.t * 2) * 3;
    ctx.strokeStyle = O; ctx.lineWidth = 1; line(t.x + t.w / 2, t.y + t.h * 0.6, t.x + t.w / 2, t.y + t.h * 0.4 + bob);
    const g = ctx.createRadialGradient(t.x + t.w * 0.42, t.y + t.h * 0.22 + bob, 2, t.x + t.w / 2, t.y + t.h * 0.3 + bob, t.w * 0.36);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#D5DCE4');
    circle(t.x + t.w / 2, t.y + t.h * 0.3 + bob, Math.min(t.w, t.h) * 0.34); ctx.fillStyle = g; ctx.fill(); stroke(1.5);
    ctx.strokeStyle = 'rgba(224,83,63,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(t.x + t.w / 2, t.y + t.h * 0.3 + bob, Math.min(t.w, t.h) * 0.34, 0.2, 0.9); ctx.stroke();
  },
  microscope(b) {
    b.d *= 0.3;
    const t = box(b, '#F4F1EA', 3);
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    rr(cx - t.w * 0.28, cy - t.h * 0.05, t.w * 0.56, t.h * 0.36, 3); fillS('#3A4650', 1.2);
    ctx.strokeStyle = O; ctx.lineWidth = t.w * 0.14; ctx.lineCap = 'round'; line(cx + t.w * 0.15, cy + t.h * 0.1, cx - t.w * 0.05, cy - t.h * 0.42);
    ctx.strokeStyle = '#F4F7FA'; ctx.lineWidth = t.w * 0.09; ctx.stroke();
    ctx.fillStyle = '#7CC6DF'; circle(cx - t.w * 0.05, cy - t.h * 0.42, t.w * 0.07); ctx.fill(); stroke(1.2);
  },
  solar(b) {
    b.d *= 0.3;
    onTop(b, (W, H) => {
      rr(-W / 2, -H / 2, W, H, 2); fillS('#C0C6CB', b.lw);
      ctx.fillStyle = '#1F3F66'; ctx.fillRect(-W / 2 + 4, -H / 2 + 4, W - 8, H - 8);
      ctx.strokeStyle = '#6F9BD1'; ctx.lineWidth = 1;
      for (let i = 1; i < 9; i++) line(-W / 2 + 4 + (W - 8) * i / 9, -H / 2 + 4, -W / 2 + 4 + (W - 8) * i / 9, H / 2 - 4);
      for (let i = 1; i < 3; i++) line(-W / 2 + 4, -H / 2 + 4 + (H - 8) * i / 3, W / 2 - 4, -H / 2 + 4 + (H - 8) * i / 3);
      const k = (b.t * 0.3) % 1;
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(-W / 2 + W * k, -H / 2 + 4); ctx.lineTo(-W / 2 + W * k + 14, -H / 2 + 4); ctx.lineTo(-W / 2 + W * k + 4, H / 2 - 4); ctx.lineTo(-W / 2 + W * k - 10, H / 2 - 4); ctx.fill();
    });
  },
  server(b) {
    b.d *= 1.3;
    const t = box(b, '#2B2F36', 2, '#1E2126');
    for (let i = 0; i < 4; i++) {
      const y = t.y + t.h + b.d * (0.1 + i * 0.2);
      ctx.fillStyle = '#3A4048'; ctx.fillRect(t.x + 3, y, t.w - 6, b.d * 0.14);
      const on = Math.sin(b.t * 6 + i * 1.7) > 0;
      ctx.fillStyle = on ? '#6DFF7A' : '#2E6B35'; circle(t.x + t.w * 0.78, y + b.d * 0.07, 1.8); ctx.fill();
      ctx.fillStyle = i % 2 ? '#7CC6DF' : '#F2B705'; circle(t.x + t.w * 0.66, y + b.d * 0.07, 1.5); ctx.fill();
    }
    ctx.strokeStyle = '#4A525C'; ctx.lineWidth = 1; for (let i = 1; i < 5; i++) line(t.x + 4, t.y + t.h * i / 5, t.x + t.w - 4, t.y + t.h * i / 5);
  },
  robot(b) {
    b.d *= 0.4;
    const t = box(b, '#5E676E', 3);
    const cx = t.x + t.w * 0.3, cy = t.y + t.h * 0.65;
    circle(cx, cy, Math.min(t.w, t.h) * 0.16); fillS('#F08A24', b.lw);
    const a = Math.sin(b.t * 1.5) * 0.4;
    const ex = cx + Math.cos(-0.6 + a) * t.w * 0.3, ey = cy + Math.sin(-0.6 + a) * t.h * 0.35;
    const hx = ex + Math.cos(0.3 - a) * t.w * 0.25, hy = ey + Math.sin(0.3 - a) * t.h * 0.2;
    ctx.lineCap = 'round';
    for (const [lw, col] of [[b.s * 0.22, O], [b.s * 0.15, '#F2A44A']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke(); }
    circle(ex, ey, b.s * 0.09); fillS('#3A4650', 1.2);
    ctx.strokeStyle = O; ctx.lineWidth = 3; line(hx, hy, hx + 7, hy - 6); line(hx, hy, hx + 8, hy + 4);
  },
  bathy(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      rr(-W * 0.45, -H * 0.4, W * 0.82, H * 0.8, H * 0.4); fillS('#F2C230', b.lw);
      ctx.fillStyle = '#D99A1E'; ctx.fillRect(-W * 0.1, -H * 0.4, W * 0.08, H * 0.8);
      for (const x of [-W * 0.26, W * 0.12]) { circle(x, 0, H * 0.18); fillS('#2F86B8', 1.5); ctx.fillStyle = 'rgba(255,255,255,0.6)'; circle(x - H * 0.05, -H * 0.05, H * 0.05); ctx.fill(); }
      ctx.fillStyle = '#5E676E'; ctx.beginPath(); ctx.moveTo(W * 0.36, 0); ctx.lineTo(W * 0.48, -H * 0.2); ctx.lineTo(W * 0.48, H * 0.2); ctx.closePath(); ctx.fill(); stroke(1.2);
    });
  },
  rocket(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      ctx.fillStyle = '#D8443A';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-W * 0.42, s * H * 0.15); ctx.lineTo(-W * 0.5, s * H * 0.48); ctx.lineTo(-W * 0.26, s * H * 0.2); ctx.closePath(); fillS('#D8443A', 1.5); }
      rr(-W * 0.45, -H * 0.28, W * 0.7, H * 0.56, H * 0.2); fillS('#F4F7FA', b.lw);
      ctx.beginPath(); ctx.moveTo(W * 0.24, -H * 0.28); ctx.quadraticCurveTo(W * 0.5, -H * 0.1, W * 0.5, 0); ctx.quadraticCurveTo(W * 0.5, H * 0.1, W * 0.24, H * 0.28); ctx.closePath(); fillS('#D8443A', b.lw);
      circle(W * 0.06, 0, H * 0.14); fillS('#2F86B8', 1.5);
      ctx.fillStyle = '#3A4650'; ctx.fillRect(-W * 0.3, -H * 0.28, W * 0.03, H * 0.56);
    });
  },

  /* ---------- музыка ---------- */
  maracas(b) {
    b.d *= 0.5;
    const t = box(b, '#F6E7C1', 2);
    const sh = Math.sin(b.t * 10) * 0.12;
    for (const [k, col] of [[0.35, '#E0533F'], [0.65, '#3FA34D']]) {
      ctx.save(); ctx.translate(t.x + t.w * k, t.y + t.h * 0.5); ctx.rotate((k < 0.5 ? -0.3 : 0.3) + sh);
      ctx.strokeStyle = '#8E5A28'; ctx.lineWidth = 3; ctx.lineCap = 'round'; line(0, 0, 0, t.h * 0.35);
      ellipse(0, -t.h * 0.08, t.w * 0.14, t.h * 0.22); fillS(col, 1.2);
      ctx.fillStyle = '#F2C230'; ctx.fillRect(-t.w * 0.12, -t.h * 0.1, t.w * 0.24, 3);
      ctx.restore();
    }
  },
  violin(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      ctx.beginPath(); ctx.moveTo(-W * 0.48, -H * 0.38); ctx.quadraticCurveTo(-W * 0.1, -H * 0.5, W * 0.48, -H * 0.15); ctx.lineTo(W * 0.48, H * 0.15); ctx.quadraticCurveTo(-W * 0.1, H * 0.5, -W * 0.48, H * 0.38); ctx.closePath();
      fillS('#3A3532', b.lw);
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#8E2F3A'; ellipse(-W * 0.18, 0, W * 0.2, H * 0.32); ctx.fill();
      ctx.fillStyle = '#B85A2A'; ellipse(-W * 0.18, 0, W * 0.15, H * 0.25); ctx.fill();
      ctx.fillStyle = '#5A2F1A'; ctx.fillRect(-W * 0.05, -H * 0.04, W * 0.4, H * 0.08);
      ctx.restore();
      ctx.fillStyle = '#C0C6CB'; ctx.fillRect(-W * 0.02, -H * 0.42, 5, 4);
    });
  },
  guitar(b) {
    b.d *= 0.4;
    onTop(b, (W, H) => {
      ctx.beginPath();
      ctx.moveTo(-W * 0.48, 0); ctx.bezierCurveTo(-W * 0.48, -H * 0.55, -W * 0.18, -H * 0.5, -W * 0.18, -H * 0.25);
      ctx.bezierCurveTo(-W * 0.12, -H * 0.38, -W * 0.02, -H * 0.38, 0, -H * 0.15); ctx.lineTo(W * 0.48, -H * 0.12); ctx.lineTo(W * 0.48, H * 0.12); ctx.lineTo(0, H * 0.15);
      ctx.bezierCurveTo(-W * 0.02, H * 0.38, -W * 0.12, H * 0.38, -W * 0.18, H * 0.25); ctx.bezierCurveTo(-W * 0.18, H * 0.5, -W * 0.48, H * 0.55, -W * 0.48, 0);
      fillS('#2B2F36', b.lw);
      ctx.strokeStyle = '#C2477E'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#C2477E'; ctx.fillRect(W * 0.05, -2, W * 0.3, 4);
    });
  },
  drum(b) {
    b.d *= 0.9;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h / 2, r = Math.min(b.w, b.h) * 0.46;
    rr(cx - r, cy, r * 2, b.d, 2); fillS('#D8443A', b.lw);
    ctx.strokeStyle = '#F2C230'; ctx.lineWidth = 1.5;
    ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(cx - r + i * r / 3, cy + 2); ctx.lineTo(cx - r + (i + 1) * r / 3, cy + b.d - 2); } ctx.stroke();
    circle(cx, cy, r); fillS('#F6EEDC', b.lw);
    ctx.strokeStyle = '#C0C6CB'; ctx.lineWidth = 2.5; circle(cx, cy, r - 1); ctx.stroke();
    const hit = Math.max(0, Math.sin(b.t * 4)) * r * 0.2;
    ctx.fillStyle = 'rgba(200,180,140,0.5)'; circle(cx, cy, r * 0.3 + hit); ctx.fill();
  },
  synth(b) {
    b.d *= 0.4;
    onTop(b, (W, H) => {
      rr(-W / 2, -H * 0.42, W, H * 0.84, 4); fillS('#2B2F36', b.lw);
      ctx.fillStyle = '#F4F7FA'; ctx.fillRect(-W * 0.46, -H * 0.05, W * 0.92, H * 0.4);
      ctx.strokeStyle = O; ctx.lineWidth = 1; for (let i = 1; i < 14; i++) line(-W * 0.46 + W * 0.92 * i / 14, -H * 0.05, -W * 0.46 + W * 0.92 * i / 14, H * 0.35);
      ctx.fillStyle = O; for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) ctx.fillRect(-W * 0.46 + W * 0.92 * (i + 0.7) / 14, -H * 0.05, W * 0.035, H * 0.22);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#E0533F', '#F2C230', '#6DBE5E', '#7CC6DF', '#C2477E'][i]; circle(-W * 0.4 + i * W * 0.08, -H * 0.24, 2.5); ctx.fill(); }
    });
  },
  piano(b) {
    b.d *= 1.0;
    const t = box(b, '#5A2F1A', 3, '#43220F');
    onTop(b, (W, H) => { ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; line(-W * 0.45, -H * 0.3, W * 0.45, -H * 0.3); });
    const ky = t.y + t.h + b.d * 0.35;
    ctx.fillStyle = '#F4F7FA'; ctx.fillRect(b.x + 3, ky, b.w - 6, b.d * 0.3);
    ctx.fillStyle = O; for (let i = 0; i < 12; i++) if (i % 7 !== 2 && i % 7 !== 6) ctx.fillRect(b.x + 3 + (b.w - 6) * (i + 0.7) / 12, ky, (b.w - 6) * 0.04, b.d * 0.17);
    ctx.fillStyle = '#F2C230'; for (const k of [0.2, 0.8]) { circle(b.x + b.w * k, t.y + t.h + b.d * 0.15, 2); ctx.fill(); }
  },
  drumkit(b) {
    b.d *= 0.3;
    const t = box(b, '#3A3532', 3);
    const dr = (kx, ky, r, col) => { circle(t.x + t.w * kx, t.y + t.h * ky, r); fillS(col, 1.5); circle(t.x + t.w * kx, t.y + t.h * ky, r * 0.75); ctx.fillStyle = '#F6EEDC'; ctx.fill(); };
    const s = Math.min(t.w, t.h);
    dr(0.5, 0.62, s * 0.24, '#2F7DD1'); dr(0.25, 0.4, s * 0.13, '#2F7DD1'); dr(0.72, 0.38, s * 0.13, '#2F7DD1');
    const sh = Math.sin(b.t * 7) * 1.5;
    for (const [kx, ky] of [[0.2, 0.18], [0.82, 0.2]]) { ellipse(t.x + t.w * kx, t.y + t.h * ky + sh, s * 0.15, s * 0.1); fillS('#E9C46A', 1.2); ctx.fillStyle = '#B88A2C'; circle(t.x + t.w * kx, t.y + t.h * ky + sh, 2); ctx.fill(); }
  },
  bell(b) {
    b.d *= 0.8;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h / 2, r = Math.min(b.w, b.h) * 0.45;
    const sw = Math.sin(b.t * 2.5) * r * 0.06;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.5 + sw, cy - r * 0.4); ctx.quadraticCurveTo(cx - r * 0.55, cy + r * 0.5, cx - r, cy + r * 0.8 + b.d * 0.3); ctx.lineTo(cx + r, cy + r * 0.8 + b.d * 0.3); ctx.quadraticCurveTo(cx + r * 0.55, cy + r * 0.5, cx + r * 0.5 + sw, cy - r * 0.4); ctx.closePath();
    const g = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
    g.addColorStop(0, '#8C5A1E'); g.addColorStop(0.4, '#E8B04A'); g.addColorStop(1, '#8C5A1E');
    ctx.fillStyle = g; ctx.fill(); stroke(b.lw);
    ellipse(cx + sw, cy - r * 0.4, r * 0.5, r * 0.18); fillS('#C98A2E', 1.5);
    ctx.strokeStyle = O; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx + sw, cy - r * 0.55, r * 0.18, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.lineWidth = 1.5; line(cx - r * 0.75, cy + r * 0.6, cx + r * 0.75, cy + r * 0.6);
  },
  organ(b) {
    b.d *= 0.5;
    const t = box(b, '#7A4A28', 3, '#5A3418');
    onTop(b, (W, H) => {
      const n = 11;
      for (let i = 0; i < n; i++) {
        const x = -W * 0.44 + W * 0.88 * i / (n - 1), ph = H * (0.35 + 0.35 * Math.sin(i / (n - 1) * Math.PI));
        rr(x - W * 0.03, -ph / 2 - H * 0.05, W * 0.06, ph, W * 0.03);
        const g = ctx.createLinearGradient(x - W * 0.03, 0, x + W * 0.03, 0);
        g.addColorStop(0, '#B88A2C'); g.addColorStop(0.5, '#F6D67A'); g.addColorStop(1, '#B88A2C');
        ctx.fillStyle = g; ctx.fill(); stroke(1);
        ctx.fillStyle = O; ctx.fillRect(x - W * 0.012, -ph / 2 - H * 0.05 + ph * 0.75, W * 0.024, 3);
      }
      ctx.fillStyle = '#F4F7FA'; ctx.fillRect(-W * 0.3, H * 0.32, W * 0.6, H * 0.1);
    });
    void t;
  },

  /* ---------- сад ---------- */
  seeds(b) {
    b.d *= 0.5;
    const t = crate(b, '#E9D9B6');
    const cols = ['#E0533F', '#F2C230', '#7B5CC4', '#3FA34D'];
    for (let i = 0; i < 4; i++) {
      const x = t.x + t.w * (0.12 + i * 0.2), y = t.y + t.h * 0.18;
      rr(x, y, t.w * 0.18, t.h * 0.64, 2); fillS('#F4F1EA', 1);
      ctx.fillStyle = cols[i]; circle(x + t.w * 0.09, y + t.h * 0.25, t.w * 0.06); ctx.fill();
      ctx.fillStyle = '#3FA34D'; ctx.fillRect(x + t.w * 0.08, y + t.h * 0.32, 2, t.h * 0.2);
    }
  },
  moss(b) {
    b.d *= 0.6;
    rr(b.x, b.y - b.d + b.h * 0.4, b.w, b.d + b.h * 0.6, b.s * 0.3); fillS('#7A5A2E', b.lw);
    rr(b.x, b.y - b.d, b.w, b.h, b.s * 0.3); fillS('#B08A55', b.lw);
    ctx.fillStyle = '#6E9B2F';
    for (let i = 0; i < 12; i++) { circle(b.x + b.w * (0.2 + ((i * 37) % 60) / 100), b.y - b.d + b.h * (0.2 + ((i * 23) % 60) / 100), Math.max(3, b.s * 0.12)); ctx.fill(); }
    ctx.strokeStyle = '#5A3418'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.4, b.y - b.d + 4); ctx.quadraticCurveTo(b.x + b.w * 0.5, b.y - b.d + 14, b.x + b.w * 0.6, b.y - b.d + 4); ctx.stroke();
  },
  pumpkin(b) {
    b.d *= 0.6;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h / 2, r = Math.min(b.w, b.h) * 0.44;
    ellipse(cx, cy + b.d * 0.5, r, r * 0.8); fillS('#C9601A', b.lw);
    for (const k of [-0.55, 0.55, 0]) { ellipse(cx + k * r, cy, r * (k ? 0.5 : 0.55), r * 0.85); fillS(k ? '#F08A24' : '#F49A38', 1.5); }
    ctx.strokeStyle = '#3E6B2A'; ctx.lineWidth = 4; ctx.lineCap = 'round'; line(cx, cy - r * 0.6, cx + 4, cy - r * 0.95);
    ctx.fillStyle = '#3FA34D'; ellipse(cx + r * 0.3, cy - r * 0.75, r * 0.22, r * 0.12, -0.4); ctx.fill();
  },
  seedlings(b) {
    b.d *= 0.4;
    onTop(b, (W, H) => {
      rr(-W / 2, -H / 2, W, H, 3); fillS('#2B2F36', b.lw);
      const n = 6;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        const x = -W / 2 + W * (i + 0.5) / n, y = -H / 2 + H * (j + 0.5) / 2;
        rr(x - W / n * 0.42, y - H * 0.22, W / n * 0.84, H * 0.44, 2); ctx.fillStyle = '#6B4A2A'; ctx.fill();
        const sw = Math.sin(b.t * 2 + i + j) * 1.5;
        ctx.fillStyle = '#6DBE5E'; ellipse(x - 3 + sw, y - 2, 4, 2.5, -0.5); ctx.fill(); ellipse(x + 3 + sw, y - 2, 4, 2.5, 0.5); ctx.fill();
      }
    });
  },
  mower(b) {
    b.d *= 0.5;
    onTop(b, (W, H) => {
      for (const [x, y] of [[-W * 0.3, -H * 0.42], [W * 0.05, -H * 0.42], [-W * 0.3, H * 0.28], [W * 0.05, H * 0.28]]) { rr(x, y, W * 0.12, H * 0.14, 2); fillS('#1E1B19', 1.2); }
      rr(-W * 0.38, -H * 0.32, W * 0.56, H * 0.64, H * 0.2); fillS('#D8443A', b.lw);
      circle(-W * 0.1, 0, H * 0.18); fillS('#3A3532', 1.5);
      ctx.strokeStyle = O; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(W * 0.18, -H * 0.2); ctx.lineTo(W * 0.46, -H * 0.25); ctx.lineTo(W * 0.46, H * 0.25); ctx.lineTo(W * 0.18, H * 0.2); ctx.stroke();
      ctx.fillStyle = '#6DBE5E'; ctx.fillRect(-W * 0.36, H * 0.3, W * 0.5, 3);
    });
  },
  palm(b) {
    b.d *= 0.5;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h * 0.55, r = Math.min(b.w, b.h) * 0.26;
    rr(cx - r, cy, r * 2, b.d + r * 0.6, 4); fillS('#8E5A28', b.lw);
    ctx.strokeStyle = '#5A3418'; ctx.lineWidth = 2; line(cx - r, cy + b.d * 0.5, cx + r, cy + b.d * 0.5);
    ellipse(cx, cy, r, r * 0.5); fillS('#6B4A2A', 1.5);
    const sway = Math.sin(b.t * 1.5) * 0.08;
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + sway, L = Math.min(b.w, b.h) * 0.46;
      ctx.save(); ctx.translate(cx, cy - r * 0.8); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.5, -L * 0.22, L, 0); ctx.quadraticCurveTo(L * 0.5, L * 0.12, 0, 0);
      fillS(i % 2 ? '#3FA34D' : '#56B85A', 1.2);
      ctx.restore();
    }
    ctx.fillStyle = '#8E5A28'; circle(cx, cy - r * 0.8, 4); ctx.fill();
  },
  boulder(b) {
    b.d *= 0.7;
    onTop(b, (W, H) => {
      ctx.beginPath();
      const pts = [[-0.46, 0.1], [-0.38, -0.32], [-0.05, -0.44], [0.3, -0.38], [0.47, -0.05], [0.38, 0.35], [0, 0.44], [-0.32, 0.38]];
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(W * x, H * y) : ctx.moveTo(W * x, H * y)));
      ctx.closePath();
      const g = ctx.createLinearGradient(-W / 2, -H / 2, W / 2, H / 2);
      g.addColorStop(0, '#C5C8CC'); g.addColorStop(1, '#6E747A');
      ctx.fillStyle = g; ctx.fill(); stroke(b.lw);
      ctx.fillStyle = 'rgba(40,40,40,0.35)'; for (let i = 0; i < 10; i++) { circle(W * (((i * 37) % 70) / 100 - 0.35), H * (((i * 53) % 60) / 100 - 0.3), 1.6); ctx.fill(); }
      ctx.fillStyle = '#E9A3B0'; for (let i = 0; i < 6; i++) { circle(W * (((i * 41) % 60) / 100 - 0.3), H * (((i * 29) % 50) / 100 - 0.25), 1.4); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; line(-W * 0.25, -H * 0.3, W * 0.05, -H * 0.36);
    }, b.d * 0.6);
  },
  fountain(b) {
    b.d *= 0.5;
    const cx = b.x + b.w / 2, cy = b.y - b.d + b.h / 2, r = Math.min(b.w, b.h) * 0.46;
    ellipse(cx, cy + b.d * 0.5, r, r * 0.9); fillS('#8E949A', b.lw);
    circle(cx, cy, r); fillS('#B5ADA0', b.lw);
    circle(cx, cy, r * 0.78); ctx.fillStyle = '#5FB8D8'; ctx.fill(); stroke(1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) { const k = (b.t * 0.6 + i * 0.5) % 1; circle(cx, cy, r * (0.25 + k * 0.5)); ctx.globalAlpha = 1 - k; ctx.stroke(); ctx.globalAlpha = 1; }
    circle(cx, cy, r * 0.22); fillS('#C9C3B0', 1.5);
    ctx.fillStyle = 'rgba(200,240,255,0.9)'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + b.t; circle(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35 - 3, 2); ctx.fill(); }
  },
  greenhouse(b) {
    b.d *= 0.8;
    const top = { x: b.x, y: b.y - b.d, w: b.w, h: b.h };
    rr(b.x, top.y + b.h * 0.5, b.w, b.d + b.h * 0.5, 3); ctx.fillStyle = 'rgba(190,230,220,0.85)'; ctx.fill(); stroke(b.lw);
    rr(top.x, top.y, top.w, top.h, 3); ctx.fillStyle = 'rgba(205,240,230,0.9)'; ctx.fill(); stroke(b.lw);
    onTop(b, (W, H) => {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = i % 2 ? '#56B85A' : '#E0533F'; circle(-W * 0.36 + i * W * 0.24, -H * 0.18 + j * H * 0.36, H * 0.1); ctx.fill(); ctx.fillStyle = '#3FA34D'; circle(-W * 0.36 + i * W * 0.24 + 3, -H * 0.18 + j * H * 0.36 + 3, H * 0.06); ctx.fill(); }
      ctx.strokeStyle = '#F4F7FA'; ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) line(-W / 2 + W * i / 6, -H / 2, -W / 2 + W * i / 6, H / 2);
      ctx.lineWidth = 3; line(-W / 2, 0, W / 2, 0);
    });
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(b.x + 6, top.y + 4, b.w * 0.3, 3);
  },
};

/* ===================== поддон, гиря, тени ===================== */

/** Гиря-метка разряда: цветной корпус с ручкой и pips белыми точками (1 кг — 1 … 1 000 кг — 4). */
export function drawWeightTag(c, x, y, s, color, pips) {
  useCtx(c);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = O; ctx.lineWidth = Math.max(2, s * 0.22);
  ctx.beginPath(); ctx.arc(x, y - s * 0.42, s * 0.3, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.strokeStyle = shade(color, -0.2); ctx.lineWidth = Math.max(1, s * 0.12); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.32, y - s * 0.5); ctx.lineTo(x + s * 0.32, y - s * 0.5);
  ctx.quadraticCurveTo(x + s * 0.62, y - s * 0.1, x + s * 0.5, y + s * 0.42);
  ctx.lineTo(x - s * 0.5, y + s * 0.42); ctx.quadraticCurveTo(x - s * 0.62, y - s * 0.1, x - s * 0.32, y - s * 0.5);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = O; ctx.lineWidth = Math.max(1.2, s * 0.09); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  const pr = Math.max(1.2, s * 0.085), gap = pr * 2.6, x0 = x - gap * (pips - 1) / 2;
  for (let i = 0; i < pips; i++) { circle(x0 + i * gap, y + s * 0.02, pr); ctx.fill(); }
  ctx.restore();
}

export function drawCargoItemShadow(c, o) {
  useCtx(c);
  const off = o.drop ? 0 : (o.lift || 0) * 0.5 + o.cell * 0.14;
  ctx.save();
  ctx.fillStyle = 'rgba(' + SH + ',' + (o.drop ? 0.3 : 0.22) * (o.alpha ?? 1) + ')';
  if (o.drop) rr(o.x + 4, o.y + 4, o.w - 8, o.h - 8, 6);
  else rr(o.x + 3 + off * 0.6, o.y + 4 + off * 0.3, o.w - 2, o.h - 2, 6);
  ctx.fill();
  ctx.restore();
}

/** Груз на поддоне. Если рисунка для kindId нет — простой ящик (на случай новых id в каталоге). */
export function drawCargoItem(c, kindId, o) {
  useCtx(c);
  const s = o.cell, lift = o.lift || 0;
  const pad = Math.max(2, s * 0.05), ph = Math.max(3, s * 0.1);
  const px = o.x + pad, pw = o.w - pad * 2, phTop = o.h - pad * 2;
  const py = o.y + pad - ph - lift;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // поддон цвета разряда: передняя грань с «ножками» и крышка с досками
  const col = o.unitColor || '#B98552';
  ctx.fillStyle = shade(col, -0.35); ctx.fillRect(px, py + phTop, pw, ph);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  const legs = Math.max(2, Math.round(pw / (s * 0.7)) + 1);
  for (let i = 0; i < legs - 1; i++) ctx.fillRect(px + (pw * (i + 0.5)) / (legs - 1) - s * 0.08, py + phTop + ph * 0.35, s * 0.16, ph * 0.65);
  ctx.strokeStyle = O; ctx.lineWidth = 1.5; ctx.strokeRect(px, py + phTop, pw, ph);
  rr(px, py, pw, phTop, 3); ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = shade(col, -0.25); ctx.lineWidth = 1;
  const along = o.w >= o.h;
  const n = Math.max(3, Math.round((along ? phTop : pw) / (s * 0.2)));
  for (let i = 1; i < n; i++) {
    if (along) line(px + 2, py + phTop * i / n, px + pw - 2, py + phTop * i / n);
    else line(px + pw * i / n, py + 2, px + pw * i / n, py + phTop - 2);
  }
  ctx.strokeStyle = O; ctx.lineWidth = 2; rr(px, py, pw, phTop, 3); ctx.stroke();

  // сам предмет — на крышке поддона
  const m = Math.max(2, s * 0.08);
  const b = { x: px + m, y: py + m, w: pw - m * 2, h: phTop - m * 2, d: s * 0.32, s, v: !!o.vertical, t: o.time || 0, lw: Math.max(1.5, s * 0.035) };
  const art = ART[kindId];
  ctx.save();
  if (art) art(b); else crate(b, '#B98552');
  ctx.restore();

  // гиря-метка разряда у переднего левого угла поддона
  if (o.pips) drawWeightTag(c, px + s * 0.2, py + phTop - s * 0.02, s * 0.26, col, o.pips);

  if (o.highlight) {
    ctx.strokeStyle = o.highlight; ctx.lineWidth = Math.max(3, s * 0.06);
    rr(px - 2, py - s * 0.35, pw + 4, phTop + ph + s * 0.35 + 2, 6); ctx.stroke();
  }
  ctx.restore();
}

/* ===================== значки категорий ===================== */
const ICONS = {
  build(r) {   // кирпичная кладка
    ctx.fillStyle = '#FFFFFF';
    const bw = r * 0.5, bh = r * 0.26;
    for (let row = 0; row < 3; row++) for (let i = -1; i < 2; i++) {
      const x = i * bw * 1.08 + (row % 2 ? bw * 0.54 : 0) - bw / 2, y = -r * 0.45 + row * bh * 1.2;
      if (x < -r * 0.8 || x + bw > r * 0.8) continue;
      rr(x, y, bw, bh, 1.5); ctx.fill();
    }
  },
  zoo(r) {     // отпечаток лапы
    ctx.fillStyle = '#FFFFFF';
    ellipse(0, r * 0.22, r * 0.34, r * 0.28); ctx.fill();
    for (const [x, y] of [[-0.42, -0.12], [-0.16, -0.42], [0.16, -0.42], [0.42, -0.12]]) { ellipse(x * r, y * r, r * 0.13, r * 0.17); ctx.fill(); }
  },
  tech(r) {    // шестерёнка
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rad = i % 2 ? r * 0.48 : r * 0.62; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; circle(0, 0, r * 0.2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  },
  food(r) {    // яблоко
    ctx.fillStyle = '#FFFFFF';
    ellipse(-r * 0.2, r * 0.08, r * 0.36, r * 0.42); ctx.fill(); ellipse(r * 0.2, r * 0.08, r * 0.36, r * 0.42); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.12; line(0, -r * 0.3, r * 0.08, -r * 0.55);
    ellipse(r * 0.28, -r * 0.48, r * 0.18, r * 0.09, -0.5); ctx.fill();
  },
  science(r) { // атом
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r * 0.24, i * Math.PI / 3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#FFFFFF'; circle(0, 0, r * 0.13); ctx.fill();
  },
  music(r) {   // нота
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.12;
    ellipse(-r * 0.22, r * 0.34, r * 0.2, r * 0.15, -0.4); ctx.fill();
    ellipse(r * 0.34, r * 0.22, r * 0.2, r * 0.15, -0.4); ctx.fill();
    line(-r * 0.05, r * 0.32, -r * 0.05, -r * 0.45); line(r * 0.51, r * 0.2, r * 0.51, -r * 0.57);
    ctx.lineWidth = r * 0.2; line(-r * 0.05, -r * 0.42, r * 0.51, -r * 0.54);
  },
  garden(r) {  // цветок
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; ellipse(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, r * 0.22, r * 0.15, a); ctx.fill(); }
    ctx.fillStyle = '#F2C230'; circle(0, 0, r * 0.16); ctx.fill();
  },
};

/** Круглый значок категории: цветной круг, белая эмблема, тёмный контур. */
export function drawCategoryIcon(c, catId, x, y, r, color) {
  useCtx(c);
  ctx.save();
  ctx.fillStyle = 'rgba(35,30,25,0.25)'; circle(x + 1.5, y + 2.5, r); ctx.fill();
  circle(x, y, r); ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = O; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1, r * 0.08); circle(x, y, r * 0.84); ctx.stroke();
  ctx.translate(x, y);
  ICONS[catId]?.(r);
  ctx.restore();
}
