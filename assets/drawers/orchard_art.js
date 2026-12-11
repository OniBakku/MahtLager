/* «Фруктовый сад»: процедурная отрисовка на Canvas (без игровой логики, без картинок).

   drawFruit(c, crop, x, y, r, { rot, alpha })           — один плод (центр, радиус)
   плоды: 'apple' | 'orange' | 'pear' | 'banana' | 'tomato' | 'grape' | 'peach' | 'strawberry'
   drawSlatCrate(c, crop, x, y, w, fh, d, o)             — высокий реечный ящик «10» в 2.5D: верхняя
                                                            грань w×d с крупными плодами, передняя
                                                            стенка fh из досок с белой плашкой «10»
   drawTray(c, crop, rect, part, o)                      — приподнятый лоток для поштучных плодов:
                                                            'back' (ножки, дно) / 'front' (стенка +
                                                            табличка «[плод] N» при o.count)
   drawHandBasket(c, crop, x, y, s, n)                   — корзинка с плодами в руках фермера
   drawCow / drawHaystack / drawBarrel / drawWheelbarrow / drawBerryBush (c, x, y, s) — двор фермы
   drawTractor(c, x, y, o)                               — красный трактор капотом направо;
                                                            (x, y) — центр, длина 220;
                                                            o: { wheel, bob, time, driver }
   drawOrchardTree(c, kind, x, y, s, time)               — дерево/растение сада:
                                                            'apple' | 'orange' | 'pear' | 'peach' |
                                                            'banana' | 'tomato' | 'vine'
   Люди — без лица (правило проекта): у тракториста только гладкая голова и кепка. */

import { ctx, useCtx, rr, circle, ellipse, line, font } from './draw_utils.js';

const TAU = Math.PI * 2;

/* ============================ плоды ============================ */
const FRUITS = {
  apple(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, '#FF6B5E'); g.addColorStop(0.6, '#E0352B'); g.addColorStop(1, '#A61E19');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.68);
    ctx.bezierCurveTo(x + r * 0.5, y - r * 1.05, x + r * 1.08, y - r * 0.6, x + r * 0.98, y + r * 0.05);
    ctx.bezierCurveTo(x + r * 0.9, y + r * 0.75, x + r * 0.42, y + r * 1.02, x, y + r * 0.86);
    ctx.bezierCurveTo(x - r * 0.42, y + r * 1.02, x - r * 0.9, y + r * 0.75, x - r * 0.98, y + r * 0.05);
    ctx.bezierCurveTo(x - r * 1.08, y - r * 0.6, x - r * 0.5, y - r * 1.05, x, y - r * 0.68);
    ctx.fill();
    ctx.strokeStyle = '#6D4C41'; ctx.lineWidth = Math.max(1, r * 0.14); ctx.lineCap = 'round';
    line(x, y - r * 0.62, x + r * 0.12, y - r * 1.05);
    ctx.fillStyle = '#4CAF50'; ellipse(x + r * 0.38, y - r * 0.95, r * 0.34, r * 0.16, -0.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ellipse(x - r * 0.42, y - r * 0.28, r * 0.2, r * 0.3, 0.5); ctx.fill();
  },
  orange(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, '#FFC15A'); g.addColorStop(0.6, '#FB8C00'); g.addColorStop(1, '#D86200');
    ctx.fillStyle = g; circle(x, y, r); ctx.fill();
    if (r > 6) {
      ctx.fillStyle = 'rgba(150,60,0,0.22)';
      for (let i = 0; i < 7; i++) { const a = i * 2.4, d = r * (0.3 + (i % 3) * 0.2); circle(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.05); ctx.fill(); }
    }
    ctx.fillStyle = '#2E7D32'; ellipse(x + r * 0.25, y - r * 0.92, r * 0.32, r * 0.14, -0.4); ctx.fill();
    ctx.fillStyle = '#5D4037'; circle(x, y - r * 0.84, r * 0.09); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ellipse(x - r * 0.4, y - r * 0.35, r * 0.18, r * 0.26, 0.5); ctx.fill();
  },
  pear(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y, r * 0.1, x, y + r * 0.2, r * 1.2);
    g.addColorStop(0, '#F4F27A'); g.addColorStop(0.6, '#D7D533'); g.addColorStop(1, '#A7A21E');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.0);
    ctx.bezierCurveTo(x + r * 0.42, y - r * 1.0, x + r * 0.4, y - r * 0.35, x + r * 0.82, y + r * 0.15);
    ctx.bezierCurveTo(x + r * 1.15, y + r * 0.6, x + r * 0.7, y + r * 1.05, x, y + r * 1.02);
    ctx.bezierCurveTo(x - r * 0.7, y + r * 1.05, x - r * 1.15, y + r * 0.6, x - r * 0.82, y + r * 0.15);
    ctx.bezierCurveTo(x - r * 0.4, y - r * 0.35, x - r * 0.42, y - r * 1.0, x, y - r * 1.0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,140,60,0.28)'; ellipse(x + r * 0.35, y + r * 0.45, r * 0.4, r * 0.32); ctx.fill();
    ctx.strokeStyle = '#6D4C41'; ctx.lineWidth = Math.max(1, r * 0.13); ctx.lineCap = 'round';
    line(x, y - r * 0.95, x - r * 0.1, y - r * 1.35);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ellipse(x - r * 0.38, y + r * 0.2, r * 0.16, r * 0.3, 0.3); ctx.fill();
  },
  banana(x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.moveTo(-r * 1.15, -r * 0.35);
    ctx.quadraticCurveTo(0, r * 1.15, r * 1.15, -r * 0.45);
    ctx.quadraticCurveTo(0, r * 0.45, -r * 1.15, -r * 0.35);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -r * 0.3, 0, r * 0.8);
    g.addColorStop(0, '#FFE985'); g.addColorStop(1, '#F2B705');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#B8860B'; ctx.lineWidth = Math.max(0.8, r * 0.08); ctx.stroke();
    ctx.fillStyle = '#5D4037';
    circle(r * 1.13, -r * 0.45, r * 0.1); ctx.fill();
    rr(-r * 1.3, -r * 0.48, r * 0.22, r * 0.2, r * 0.05); ctx.fill();
    ctx.restore();
  },
  tomato(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.3, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, '#FF7A6B'); g.addColorStop(0.6, '#E8332A'); g.addColorStop(1, '#B3211B');
    ctx.fillStyle = g; ellipse(x, y + r * 0.05, r, r * 0.88); ctx.fill();
    ctx.strokeStyle = 'rgba(140,20,15,0.35)'; ctx.lineWidth = Math.max(0.8, r * 0.07);
    ctx.beginPath(); ctx.moveTo(x - r * 0.4, y - r * 0.6); ctx.quadraticCurveTo(x - r * 0.55, y + r * 0.2, x - r * 0.3, y + r * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + r * 0.4, y - r * 0.6); ctx.quadraticCurveTo(x + r * 0.55, y + r * 0.2, x + r * 0.3, y + r * 0.8); ctx.stroke();
    ctx.fillStyle = '#2E7D32';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * TAU / 10, d = i % 2 ? r * 0.16 : r * 0.5;
      ctx.lineTo(x + Math.cos(a) * d, y - r * 0.7 + Math.sin(a) * d * 0.55);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ellipse(x - r * 0.45, y - r * 0.2, r * 0.16, r * 0.24, 0.5); ctx.fill();
  },
  grape(x, y, r) {
    const b = r * 0.36;
    const spots = [[-0.6, -0.55], [0, -0.6], [0.6, -0.55], [-0.32, -0.05], [0.32, -0.05], [-0.6, 0.0], [0.6, 0.0], [0, 0.42], [-0.3, 0.45], [0.3, 0.45], [0, 0.88]];
    ctx.strokeStyle = '#6D4C41'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.lineCap = 'round';
    line(x, y - r * 0.85, x + r * 0.15, y - r * 1.2);
    ctx.fillStyle = '#66BB6A'; ellipse(x + r * 0.48, y - r * 1.0, r * 0.38, r * 0.2, -0.3); ctx.fill();
    for (const [dx, dy] of spots) {
      const g = ctx.createRadialGradient(x + dx * r - b * 0.3, y + dy * r - b * 0.3, b * 0.1, x + dx * r, y + dy * r, b);
      g.addColorStop(0, '#B39DDB'); g.addColorStop(0.55, '#7E57C2'); g.addColorStop(1, '#4527A0');
      ctx.fillStyle = g; circle(x + dx * r, y + dy * r, b); ctx.fill();
    }
  },
  peach(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, '#FFD3A8'); g.addColorStop(0.5, '#FFA071'); g.addColorStop(1, '#E0583A');
    ctx.fillStyle = g; circle(x, y, r); ctx.fill();
    ctx.fillStyle = 'rgba(230,60,60,0.25)'; ellipse(x + r * 0.3, y + r * 0.1, r * 0.55, r * 0.6); ctx.fill();
    ctx.strokeStyle = 'rgba(160,60,30,0.45)'; ctx.lineWidth = Math.max(0.8, r * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.85); ctx.quadraticCurveTo(x - r * 0.45, y, x - r * 0.05, y + r * 0.9); ctx.stroke();
    ctx.fillStyle = '#43A047'; ellipse(x + r * 0.32, y - r * 0.92, r * 0.36, r * 0.15, -0.35); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ellipse(x - r * 0.42, y - r * 0.35, r * 0.16, r * 0.24, 0.5); ctx.fill();
  },
  strawberry(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.2, r * 0.1, x, y, r * 1.15);
    g.addColorStop(0, '#FF6F6A'); g.addColorStop(0.6, '#E8312F'); g.addColorStop(1, '#B51E22');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.05);
    ctx.bezierCurveTo(x - r * 0.55, y + r * 0.75, x - r * 1.05, y - r * 0.1, x - r * 0.82, y - r * 0.55);
    ctx.quadraticCurveTo(x, y - r * 0.92, x + r * 0.82, y - r * 0.55);
    ctx.bezierCurveTo(x + r * 1.05, y - r * 0.1, x + r * 0.55, y + r * 0.75, x, y + r * 1.05);
    ctx.fill();
    if (r > 7) {
      ctx.fillStyle = 'rgba(255,236,160,0.85)';
      [[-0.4, -0.15], [0.35, -0.2], [0, 0.2], [-0.25, 0.5], [0.28, 0.45]].forEach(([dx, dy]) => { ellipse(x + dx * r, y + dy * r, r * 0.06, r * 0.09); ctx.fill(); });
    }
    ctx.fillStyle = '#2E9D48';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + i * Math.PI / 9, d = i % 2 ? r * 0.22 : r * 0.62;
      ctx.lineTo(x + Math.cos(a) * d, y - r * 0.62 + Math.sin(a) * d * 0.5);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ellipse(x - r * 0.42, y - r * 0.1, r * 0.13, r * 0.22, 0.4); ctx.fill();
  },
};

export function drawFruit(c, crop, x, y, r, o = {}) {
  useCtx(c);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); ctx.translate(-x, -y); }
  if (o.shadow !== false) { ctx.fillStyle = 'rgba(60,35,10,0.22)'; ellipse(x + r * 0.15, y + r * 0.82, r * 0.85, r * 0.28); ctx.fill(); }
  (FRUITS[crop] || FRUITS.apple)(x, y, r);
  ctx.restore();
}

/* ============================ реечный ящик «10» ============================ */
const WOOD = { top: '#E8B877', slat: '#D69A58', slatL: '#EDBB7C', slatD: '#A9672E', gap: '#5E3A1C', inner: '#6E4423' };

/** Высокий реечный ящик-десяток в 2.5D: (x, y) — левый верхний угол верхней грани w×d,
    под ней передняя стенка высотой fh из досок с зазорами и белой плашкой «10».
    На верхней грани — 5 крупных плодов (ящик всё равно «10» — это пишет плашка).
    o: { alpha, glow, shadow, fruits } */
export function drawSlatCrate(c, crop, x, y, w, fh, d, o = {}) {
  useCtx(c);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const fy = y + d;
  if (o.shadow !== false) { ctx.fillStyle = 'rgba(60,35,10,0.26)'; rr(x + 4, fy + fh - 4, w + 2, 10, 5); ctx.fill(); }
  // передняя стенка: тёмная основа (зазоры) и 3 доски
  ctx.fillStyle = WOOD.gap; rr(x, fy, w, fh, 4); ctx.fill();
  const slats = 3, gap = Math.max(2, fh * 0.07), sh = (fh - gap * (slats + 1)) / slats;
  for (let i = 0; i < slats; i++) {
    const sy = fy + gap + i * (sh + gap);
    const g = ctx.createLinearGradient(0, sy, 0, sy + sh);
    g.addColorStop(0, WOOD.slatL); g.addColorStop(1, WOOD.slat);
    ctx.fillStyle = g; rr(x + 1, sy, w - 2, sh, 2); ctx.fill();
  }
  // угловые стойки
  ctx.fillStyle = WOOD.slatD;
  rr(x, fy, w * 0.09, fh, 3); ctx.fill(); rr(x + w * 0.91, fy, w * 0.09, fh, 3); ctx.fill();
  // белая плашка «10» (десятки — синие)
  const lw = Math.min(w * 0.5, fh * 1.25), lh = Math.min(fh * 0.56, lw * 0.62);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(x + w / 2 - lw / 2 + 1, fy + (fh - lh) / 2 + 2, lw, lh, lh * 0.28); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; rr(x + w / 2 - lw / 2, fy + (fh - lh) / 2, lw, lh, lh * 0.28); ctx.fill();
  ctx.fillStyle = '#1E63C8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font(Math.round(lh * 0.86), 'bold'); ctx.fillText('10', x + w / 2, fy + fh / 2 + lh * 0.05);
  // верхняя грань: обод и нутро с крупными плодами
  ctx.fillStyle = WOOD.top; rr(x, y, w, d, 3); ctx.fill();
  const ix = x + w * 0.08, iy = y + d * 0.16, iw = w * 0.84, ih = d * 0.72;
  ctx.fillStyle = WOOD.inner; rr(ix, iy, iw, ih, 2); ctx.fill();
  if (o.fruits !== false) {
    const r = Math.min(iw / 6.2, d * 0.42);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 4, y - r * 2, w + 8, d + r * 2); ctx.clip();
    [[0.18, 0.3], [0.5, 0.24], [0.82, 0.3], [0.33, 0.78], [0.67, 0.78]].forEach(([fx, fy2]) =>
      drawFruitRaw(crop, ix + iw * fx, iy + ih * fy2 - r * 0.25, r));
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(255,235,190,0.6)'; ctx.lineWidth = 1.5; line(x + 3, y + 1.5, x + w - 3, y + 1.5);
  if (o.glow) { ctx.strokeStyle = o.glow; ctx.lineWidth = 4; rr(x - 4, y - 4, w + 8, d + fh + 8, 7); ctx.stroke(); }
  ctx.restore();
}

function drawFruitRaw(crop, x, y, r) { (FRUITS[crop] || FRUITS.apple)(x, y, r); }

/* ============================ лоток для поштучных плодов ============================ */
/** Приподнятый деревянный лоток: rect { x, y, w, d, fh, legs } — верхняя грань w×d (y — её верх),
    передняя стенка fh, ножки legs. Плоды рисует вызывающий между частями 'back' и 'front'.
    'front' — стенка с табличкой «[плод] N» (единицы — оранжевые). o: { count, glow } */
export function drawTray(c, crop, rect, part, o = {}) {
  useCtx(c);
  const { x, y, w, d, fh, legs } = rect;
  ctx.save();
  if (part === 'back') {
    ctx.fillStyle = 'rgba(60,35,10,0.24)'; ellipse(x + w / 2 + 6, y + d + fh + legs, w * 0.56, 10); ctx.fill();
    // ножки
    ctx.fillStyle = WOOD.slatD;
    for (const lx of [x + 8, x + w - 20]) { rr(lx, y + d + fh - 4, 12, legs + 4, 3); ctx.fill(); }
    // дно и бортики
    ctx.fillStyle = WOOD.slat; rr(x, y, w, d, 6); ctx.fill();
    ctx.fillStyle = WOOD.inner; rr(x + 7, y + 6, w - 14, d - 10, 4); ctx.fill();
    ctx.restore();
    return;
  }
  const fy = y + d;
  const g = ctx.createLinearGradient(0, fy, 0, fy + fh);
  g.addColorStop(0, WOOD.slatL); g.addColorStop(1, WOOD.slat);
  ctx.fillStyle = g; rr(x, fy - 6, w, fh + 6, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.55)'; ctx.fillRect(x + 4, fy - 5, w - 8, 3);
  if (o.count != null) {
    const th = fh * 0.86, tw = Math.max(th * 2.3, w * 0.62), tx = x + w / 2 - tw / 2, ty = fy - 6 + (fh + 6 - th) / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(tx + 1, ty + 2, tw, th, 7); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; rr(tx, ty, tw, th, 7); ctx.fill();
    ctx.strokeStyle = '#F08A00'; ctx.lineWidth = 2.5; rr(tx, ty, tw, th, 7); ctx.stroke();
    drawFruitRaw(crop, tx + th * 0.6, ty + th / 2 + 1, th * 0.34);
    ctx.fillStyle = '#F07800'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(Math.round(th * 0.78), 'bold'); ctx.fillText(String(o.count), tx + tw / 2 + th * 0.4, ty + th / 2 + 1);
  }
  if (o.glow) { ctx.strokeStyle = o.glow; ctx.lineWidth = 4; rr(x - 5, y - 5, w + 10, d + fh + 10, 9); ctx.stroke(); }
  ctx.restore();
}

/** Ручная корзинка с плодами (в руках фермера). (x, y) — центр. */
export function drawHandBasket(c, crop, x, y, s, n) {
  useCtx(c);
  ctx.save();
  const w = s * 1.25, h = s * 0.62, top = y - h * 0.2;
  ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = s * 0.07;
  ctx.beginPath(); ctx.arc(x, top, w * 0.42, Math.PI, 0); ctx.stroke();
  const r = s * 0.17, k = Math.min(n, 5);
  for (let i = 0; i < k; i++) drawFruitRaw(crop, x + (i - (k - 1) / 2) * r * 1.5, top - r * 0.2 - (i % 2) * r * 0.5, r);
  const g = ctx.createLinearGradient(0, top, 0, top + h);
  g.addColorStop(0, '#E2AD62'); g.addColorStop(1, '#A8712F');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x - w / 2, top); ctx.lineTo(x + w / 2, top); ctx.lineTo(x + w * 0.4, top + h); ctx.lineTo(x - w * 0.4, top + h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(110,65,20,0.4)'; ctx.lineWidth = 1.2; line(x - w * 0.45, top + h * 0.5, x + w * 0.45, top + h * 0.5);
  ctx.restore();
}

/* ============================ двор: корова, стог, бочка, тачка, куст ============================ */
/** Пятнистая корова сбоку (мордой влево). (x, y) — точка между копытами. */
export function drawCow(c, x, y, s = 1, time = 0) {
  useCtx(c);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,60,10,0.25)'; ellipse(6, 0, 66, 11); ctx.fill();
  ctx.fillStyle = '#E8E2DA';
  for (const lx of [-40, -22, 22, 40]) { rr(lx - 6, -40, 12, 40, 4); ctx.fill(); }
  ctx.fillStyle = '#5D4037'; for (const lx of [-40, -22, 22, 40]) { rr(lx - 6, -6, 12, 6, 2); ctx.fill(); }
  ctx.fillStyle = '#FAF7F2'; rr(-56, -84, 112, 52, 24); ctx.fill();
  ctx.fillStyle = '#3E3A36';
  ellipse(-14, -66, 16, 11, 0.3); ctx.fill(); ellipse(26, -52, 13, 9, -0.2); ctx.fill(); ellipse(40, -74, 9, 7); ctx.fill();
  ctx.fillStyle = '#F8BBD0'; ellipse(20, -32, 12, 6); ctx.fill();
  // хвост
  const sw = Math.sin(time * 2.2) * 0.25;
  ctx.strokeStyle = '#E8E2DA'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(54, -78); ctx.quadraticCurveTo(68, -60 + sw * 20, 62 + sw * 10, -40); ctx.stroke();
  ctx.fillStyle = '#3E3A36'; circle(62 + sw * 10, -38, 5); ctx.fill();
  // голова
  const nod = Math.sin(time * 1.3) * 2;
  ctx.save(); ctx.translate(-60, -76 + nod);
  ctx.fillStyle = '#FAF7F2'; rr(-24, -20, 36, 40, 14); ctx.fill();
  ctx.fillStyle = '#F4B6A0'; rr(-28, 6, 42, 22, 11); ctx.fill();
  ctx.fillStyle = '#C97F6A'; circle(-16, 16, 3); ctx.fill(); circle(2, 16, 3); ctx.fill();
  ctx.fillStyle = '#3E3A36'; circle(-14, -4, 3.5); ctx.fill(); circle(4, -4, 3.5); ctx.fill();
  ctx.fillStyle = '#E8DCC8'; ellipse(-22, -22, 4, 9, -0.5); ctx.fill(); ellipse(10, -22, 4, 9, 0.5); ctx.fill();
  ctx.fillStyle = '#FAF7F2'; ellipse(-30, -10, 10, 5, 0.4); ctx.fill(); ellipse(18, -10, 10, 5, -0.4); ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawHaystack(c, x, y, s = 1) {
  useCtx(c);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,60,10,0.25)'; ellipse(8, 0, 78, 14); ctx.fill();
  const g = ctx.createLinearGradient(0, -120, 0, 0);
  g.addColorStop(0, '#F7DC7A'); g.addColorStop(1, '#D9A93E');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-74, 0); ctx.quadraticCurveTo(-70, -116, 0, -122); ctx.quadraticCurveTo(70, -116, 74, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,110,30,0.35)'; ctx.lineWidth = 3;
  for (const yy of [-36, -72]) { ctx.beginPath(); ctx.moveTo(-66, yy + 6); ctx.quadraticCurveTo(0, yy - 6, 66, yy + 6); ctx.stroke(); }
  ctx.restore();
}

export function drawBarrel(c, x, y, s = 1) {
  useCtx(c);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,60,10,0.25)'; ellipse(5, 0, 30, 8); ctx.fill();
  const g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, '#8A5528'); g.addColorStop(0.45, '#C78A4C'); g.addColorStop(1, '#7A4A22');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-22, -70); ctx.quadraticCurveTo(-30, -35, -22, 0); ctx.lineTo(22, 0); ctx.quadraticCurveTo(30, -35, 22, -70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5E6A70'; for (const yy of [-58, -14]) { rr(-26, yy, 52, 6, 3); ctx.fill(); }
  ctx.fillStyle = '#6E4423'; ellipse(0, -70, 22, 7); ctx.fill();
  ctx.restore();
}

export function drawWheelbarrow(c, x, y, s = 1) {
  useCtx(c);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,60,10,0.25)'; ellipse(0, 0, 58, 9); ctx.fill();
  ctx.strokeStyle = '#6D4C41'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  line(10, -30, 62, -52); line(-10, -30, 0, 0);
  ctx.fillStyle = '#2E9D48';
  ctx.beginPath(); ctx.moveTo(-52, -62); ctx.lineTo(24, -62); ctx.lineTo(12, -26); ctx.lineTo(-40, -26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-50, -62, 72, 5);
  ctx.fillStyle = '#262626'; circle(-44, -14, 14); ctx.fill();
  ctx.fillStyle = '#FFC107'; circle(-44, -14, 6); ctx.fill();
  ctx.restore();
}

/** Куст клубники (низкий, с крупными ягодами). */
export function drawBerryBush(c, x, y, s = 1) {
  useCtx(c);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,60,10,0.25)'; ellipse(4, 0, 46, 10); ctx.fill();
  [[-26, -16, 20], [0, -26, 24], [26, -16, 20], [-10, -10, 18], [14, -8, 18]].forEach(([dx, dy, r], i) => {
    ctx.fillStyle = i % 2 ? '#43A047' : '#4CAF50'; circle(dx, dy, r); ctx.fill();
  });
  [[-22, -12], [6, -18], [24, -8]].forEach(([dx, dy]) => drawFruitRaw('strawberry', dx, dy, 9));
  ctx.restore();
}

/* ============================ трактор ============================ */
function wheel(x, y, r, rot, rim) {
  ctx.fillStyle = '#262626'; circle(x, y, r); ctx.fill();
  ctx.fillStyle = '#3A3A3A';
  const n = Math.max(8, Math.round(r / 3));
  for (let i = 0; i < n; i++) {
    const a = rot + i * TAU / n;
    ctx.save(); ctx.translate(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); ctx.rotate(a);
    ctx.fillRect(-r * 0.1, -r * 0.13, r * 0.2, r * 0.26); ctx.restore();
  }
  ctx.fillStyle = '#1A1A1A'; circle(x, y, r * 0.78); ctx.fill();
  ctx.fillStyle = rim; circle(x, y, r * 0.52); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = Math.max(1, r * 0.05);
  for (let i = 0; i < 5; i++) { const a = rot + i * TAU / 5; line(x, y, x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48); }
  ctx.fillStyle = '#FFF3C4'; circle(x, y, r * 0.16); ctx.fill();
}

/** Красный трактор капотом направо. (x, y) — центр на осевой линии дороги, длина 220. */
export function drawTractor(c, x, y, o = {}) {
  useCtx(c);
  const rot = o.wheel || 0, bob = o.bob || 0;
  ctx.save();
  ctx.translate(x, y);
  // тень
  ctx.fillStyle = 'rgba(40,25,10,0.28)'; ellipse(4, 82, 126, 16); ctx.fill();
  // дальние колёса (видны чуть выше и темнее)
  ctx.globalAlpha = 0.85;
  wheel(-56, 14, 40, rot, '#C79100');
  wheel(66, 36, 24, rot * 1.6, '#C79100');
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(0, bob);
  // рама
  ctx.fillStyle = '#3B3B3B'; rr(-104, 22, 210, 16, 5); ctx.fill();
  // кабина: стойки, крыша, стёкла
  const red = '#D7261E', redD = '#9E1712', redL = '#F2564B';
  ctx.fillStyle = 'rgba(180,225,255,0.55)'; rr(-98, -90, 84, 96, 8); ctx.fill();
  // тракторист без лица: гладкая голова и кепка
  if (o.driver !== false) {
    ctx.fillStyle = '#1E5AA8'; rr(-70, -40, 32, 40, 9); ctx.fill();
    ctx.fillStyle = '#F7CDA8'; circle(-54, -54, 13); ctx.fill();
    ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.arc(-54, -57, 13.5, Math.PI, 0); ctx.closePath(); ctx.fill();
    rr(-56, -60, 22, 5, 2); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 4; line(-30, -26, -22, -8);
    ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(-24, -10, 9, 3.5, -0.5, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.moveTo(-94, -86); ctx.lineTo(-70, -86); ctx.lineTo(-94, -40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = redD;
  rr(-104, -92, 8, 118, 3); ctx.fill();
  rr(-18, -92, 8, 118, 3); ctx.fill();
  const rg = ctx.createLinearGradient(0, -106, 0, -88);
  rg.addColorStop(0, redL); rg.addColorStop(1, redD);
  ctx.fillStyle = rg; rr(-112, -106, 108, 18, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; rr(-106, -104, 90, 4, 2); ctx.fill();
  // корпус под кабиной
  ctx.fillStyle = red; rr(-106, 0, 104, 30, 6); ctx.fill();
  // капот: верхняя грань + бок
  const hg = ctx.createLinearGradient(0, -32, 0, 30);
  hg.addColorStop(0, redL); hg.addColorStop(0.3, red); hg.addColorStop(1, redD);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-12, -30); ctx.lineTo(94, -30); ctx.quadraticCurveTo(112, -30, 112, -10);
  ctx.lineTo(112, 26); ctx.lineTo(-12, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; rr(-6, -27, 96, 6, 3); ctx.fill();
  // решётка радиатора и фара
  ctx.fillStyle = '#2B2B2B'; rr(100, -18, 12, 40, 3); ctx.fill();
  ctx.strokeStyle = '#7A7A7A'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) line(102, -12 + i * 10, 110, -12 + i * 10);
  ctx.fillStyle = '#FFF59D'; circle(108, -24, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; circle(106, -26, 2); ctx.fill();
  // вентиляционные прорези на боку капота
  ctx.strokeStyle = redD; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) line(40 + i * 12, -10, 40 + i * 12, 12);
  // выхлопная труба
  ctx.fillStyle = '#4A4A4A'; rr(20, -76, 9, 50, 3); ctx.fill();
  ctx.fillStyle = '#2A2A2A'; rr(17, -80, 15, 7, 2); ctx.fill();
  // крыло над задним колесом
  ctx.fillStyle = redD;
  ctx.beginPath(); ctx.arc(-56, 40, 52, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(-4, 44); ctx.lineTo(-108, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = red;
  ctx.beginPath(); ctx.arc(-56, 40, 48, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
  // фаркоп
  ctx.fillStyle = '#333'; rr(-124, 30, 22, 8, 3); ctx.fill();
  ctx.restore();
  // ближние колёса
  wheel(-56, 40, 46, rot, '#FFC107');
  wheel(66, 58, 28, rot * 1.6, '#FFC107');
  ctx.restore();
}
/** Конец выхлопной трубы в координатах трактора (для дыма). */
export const TRACTOR_PIPE = { x: 24, y: -82 };

/* ============================ деревья и грядки ============================ */
function crown(x, y, s, sway, colors) {
  const parts = [[0, -1.0, 0.62], [-0.5, -0.78, 0.5], [0.52, -0.8, 0.5], [-0.25, -1.28, 0.46], [0.3, -1.26, 0.44], [0, -0.62, 0.5]];
  ctx.fillStyle = 'rgba(30,60,10,0.25)'; ellipse(x + 8 * s, y - 2 * s, 58 * s, 16 * s); ctx.fill();
  parts.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = colors[i % colors.length];
    circle(x + dx * 70 * s + sway * (1 - dy * 0.3), y + dy * 70 * s, r * 70 * s); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; circle(x - 18 * s + sway, y - 90 * s, 26 * s); ctx.fill();
}

function trunk(x, y, s, h = 70) {
  ctx.fillStyle = '#7B5233';
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y); ctx.lineTo(x - 6 * s, y - h * s); ctx.lineTo(x + 6 * s, y - h * s); ctx.lineTo(x + 10 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x + 1 * s, y - h * s, 5 * s, h * s);
}

const TREE_FRUIT = { apple: 'apple', orange: 'orange', pear: 'pear', peach: 'peach' };

export function drawOrchardTree(c, kind, x, y, s = 1, time = 0) {
  useCtx(c);
  ctx.save();
  const sway = Math.sin(time * 0.9 + x * 0.013) * 2 * s;
  if (TREE_FRUIT[kind]) {
    ctx.fillStyle = 'rgba(40,60,10,0.28)'; ellipse(x + 10 * s, y + 4 * s, 62 * s, 15 * s); ctx.fill();
    trunk(x, y, s);
    const greens = kind === 'orange' ? ['#2F7D32', '#3E8E41', '#2A6E2C'] : kind === 'pear' ? ['#5FA83A', '#6DB544', '#4E9632'] : kind === 'peach' ? ['#4C9A3A', '#5BAA44', '#3F8A31'] : ['#4CAF50', '#5DBB55', '#3E9B43'];
    crown(x, y - 34 * s, s, sway, greens);
    const spots = [[-0.45, -1.0], [0.4, -0.95], [0, -0.7], [-0.15, -1.35], [0.55, -0.6], [-0.6, -0.62], [0.2, -1.2]];
    for (const [dx, dy] of spots) drawFruitRaw(TREE_FRUIT[kind], x + dx * 70 * s + sway, y - 34 * s + dy * 70 * s, 8 * s);
  } else if (kind === 'banana') {
    ctx.fillStyle = 'rgba(40,60,10,0.28)'; ellipse(x + 10 * s, y + 4 * s, 56 * s, 14 * s); ctx.fill();
    ctx.fillStyle = '#8D9A4A'; rr(x - 9 * s, y - 120 * s, 18 * s, 120 * s, 6 * s); ctx.fill();
    ctx.strokeStyle = 'rgba(80,70,20,0.35)'; ctx.lineWidth = 2 * s;
    for (let i = 1; i < 6; i++) line(x - 9 * s, y - i * 20 * s, x + 9 * s, y - i * 20 * s - 6 * s);
    const leaves = [-2.6, -2.1, -1.5, -1.0, -0.5];
    leaves.forEach((a, i) => {
      ctx.save(); ctx.translate(x, y - 118 * s); ctx.rotate(a + Math.sin(time * 1.1 + i) * 0.05);
      ctx.fillStyle = i % 2 ? '#3FA34D' : '#4DB85A';
      ctx.beginPath(); ctx.ellipse(52 * s, 0, 56 * s, 15 * s, 0.15, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 2 * s; line(0, 0, 104 * s, 8 * s);
      ctx.restore();
    });
    // связка бананов
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) drawFruitRaw('banana', x + 16 * s + i * 6 * s, y - 92 * s + r * 11 * s, 7 * s);
  } else if (kind === 'tomato') {
    ctx.fillStyle = 'rgba(40,60,10,0.25)'; ellipse(x + 6 * s, y + 3 * s, 34 * s, 9 * s); ctx.fill();
    ctx.fillStyle = '#8D6E63'; rr(x - 3 * s, y - 110 * s, 6 * s, 112 * s, 2 * s); ctx.fill();
    ctx.strokeStyle = '#3E8E41'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = 1; i <= 5; i++) ctx.lineTo(x + (i % 2 ? 8 : -8) * s + sway * 0.3, y - i * 20 * s);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#4CAF50' : '#3E9B43';
      ellipse(x + (i % 2 ? 18 : -18) * s + sway * 0.4, y - (16 + i * 17) * s, 16 * s, 8 * s, i % 2 ? 0.4 : -0.4); ctx.fill();
    }
    [[-12, -36], [12, -58], [-10, -78], [14, -24], [6, -96]].forEach(([dx, dy]) => drawFruitRaw('tomato', x + dx * s, y + dy * s, 8 * s));
  } else if (kind === 'vine') {
    // ряд виноградника: столбики, проволока, лиственная полоса и грозди
    const len = 150 * s;
    ctx.fillStyle = 'rgba(40,60,10,0.22)'; ellipse(x + len / 2, y + 3 * s, len * 0.6, 9 * s); ctx.fill();
    ctx.fillStyle = '#7B5233';
    for (const px of [x, x + len]) { rr(px - 3 * s, y - 70 * s, 6 * s, 72 * s, 2 * s); ctx.fill(); }
    ctx.strokeStyle = '#9E9E9E'; ctx.lineWidth = 1.2; line(x, y - 60 * s, x + len, y - 60 * s);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = ['#4E9A3A', '#5BAA44', '#3F8A31'][i % 3];
      circle(x + (i + 0.5) * len / 9 + sway * 0.4, y - 58 * s + (i % 2 ? -6 : 4) * s, 15 * s); ctx.fill();
    }
    for (let i = 0; i < 4; i++) drawFruitRaw('grape', x + (i + 0.6) * len / 4.2, y - 34 * s, 9 * s);
  }
  ctx.restore();
}
