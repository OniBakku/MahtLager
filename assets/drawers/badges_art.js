/* Скаутские значки (нашивки).
   Полученный значок — цветная вышитая нашивка со строчкой по краю.
   Закрытый — серый силуэт-контур (пунктирная строчка + серый силуэт эмблемы).

   drawBadge(ctx, badge, x, y, size, { unlocked, time })
   drawEmblem(ctx, name, x, y, s, monoColor?) — эмблема отдельно (карточки локаций). */

import { ctx, useCtx, rr, circle, poly, tri, line, starPath, font } from './draw_utils.js';
import { drawCrate } from './crate.js';
import { drawMiniTruck } from './transport.js';
import { PLAIN_CRATE } from '../../js/data/items.js';

function shapePath(shape, x, y, r) {
  switch (shape) {
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(x - r * 0.86, y - r * 0.78);
      ctx.quadraticCurveTo(x, y - r * 1.02, x + r * 0.86, y - r * 0.78);
      ctx.lineTo(x + r * 0.86, y + r * 0.05);
      ctx.quadraticCurveTo(x + r * 0.8, y + r * 0.7, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.8, y + r * 0.7, x - r * 0.86, y + r * 0.05);
      ctx.closePath();
      break;
    case 'hexagon': poly(x, y, r, 6, Math.PI / 6); break;
    case 'star': starPath(x, y + r * 0.06, r * 1.05, 0.62, 8); break;
    case 'rounded': rr(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.38); break;
    default: circle(x, y, r);
  }
}

const EMBLEMS = {
  crate(x, y, s, mono) {
    if (mono) { rr(x - s * 0.32, y - s * 0.32, s * 0.64, s * 0.64, s * 0.08); ctx.fillStyle = mono; ctx.fill(); return; }
    drawCrate(ctx, x, y - s * 0.04, s * 0.62, PLAIN_CRATE, { depth: s * 0.12 });
    useCtx(ctx);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8d4b00'; ctx.lineWidth = s * 0.03;
    tri(x - s * 0.14, y - s * 0.06, x + s * 0.14, y - s * 0.06, x, y + s * 0.14); ctx.fill(); ctx.stroke();
    ctx.fillRect(x - s * 0.05, y - s * 0.24, s * 0.1, s * 0.2);
  },
  truck(x, y, s, mono) {
    const c = ctx;
    drawMiniTruck(c, x, y, s / 46, mono || '#fff');
    useCtx(c);
  },
  check(x, y, s, mono) {
    ctx.strokeStyle = mono || '#2e7d32'; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.26, y); ctx.lineTo(x - s * 0.06, y + s * 0.2); ctx.lineTo(x + s * 0.28, y - s * 0.2); ctx.stroke();
  },
  lightning(x, y, s, mono) {
    ctx.beginPath();
    ctx.moveTo(x + s * 0.08, y - s * 0.38); ctx.lineTo(x - s * 0.22, y + s * 0.06); ctx.lineTo(x - s * 0.01, y + s * 0.06);
    ctx.lineTo(x - s * 0.1, y + s * 0.38); ctx.lineTo(x + s * 0.24, y - s * 0.08); ctx.lineTo(x + s * 0.02, y - s * 0.08); ctx.closePath();
    ctx.fillStyle = mono || '#ffeb3b'; ctx.fill();
    if (!mono) { ctx.strokeStyle = '#7f0000'; ctx.lineWidth = s * 0.03; ctx.lineJoin = 'round'; ctx.stroke(); }
  },
  coin(x, y, s, mono) {
    circle(x, y, s * 0.3); ctx.fillStyle = mono || '#ffd740'; ctx.fill();
    if (mono) return;
    ctx.strokeStyle = '#8d6e00'; ctx.lineWidth = s * 0.04; ctx.stroke();
    starPath(x, y, s * 0.17, 0.45, 5); ctx.fillStyle = '#c79100'; ctx.fill();
  },
  tens(x, y, s, mono) {
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 5; k++) {
        rr(x - s * 0.27 + i * s * 0.2, y - s * 0.36 + k * s * 0.145, s * 0.14, s * 0.13, s * 0.02);
        ctx.fillStyle = mono || (i === 2 ? '#43a047' : '#fff'); ctx.fill();
      }
    }
  },
  hundreds(x, y, s, mono) {
    const a = s * 0.56;
    rr(x - a / 2, y - a / 2, a, a, s * 0.04); ctx.fillStyle = mono || '#fff'; ctx.fill();
    if (mono) return;
    ctx.strokeStyle = '#5e35b1'; ctx.lineWidth = Math.max(0.8, s * 0.012);
    for (let i = 1; i < 10; i++) {
      line(x - a / 2 + i * a / 10, y - a / 2, x - a / 2 + i * a / 10, y + a / 2);
      line(x - a / 2, y - a / 2 + i * a / 10, x + a / 2, y - a / 2 + i * a / 10);
    }
  },
  gear(x, y, s, mono) {
    const teeth = 8, R = s * 0.34, r = s * 0.25;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = i * Math.PI / teeth, a1 = (i + 1) * Math.PI / teeth, rad = i % 2 ? r : R;
      ctx.lineTo(x + Math.cos(a0 + 0.08) * rad, y + Math.sin(a0 + 0.08) * rad);
      ctx.lineTo(x + Math.cos(a1 - 0.08) * rad, y + Math.sin(a1 - 0.08) * rad);
    }
    ctx.closePath(); ctx.fillStyle = mono || '#eceff1'; ctx.fill();
    circle(x, y, s * 0.1); ctx.fillStyle = mono ? 'rgba(255,255,255,0.6)' : '#00897b'; ctx.fill();
  },
  grid(x, y, s, mono) {
    const c = s * 0.18, x0 = x - c * 1.5, y0 = y - c * 1.5;
    const cells = [[0, 0, 3, '#ffeb3b'], [0, 1, 2, '#4fc3f7'], [2, 1, 1, '#fff'], [0, 2, 1, '#fff'], [1, 2, 2, '#81c784']];
    for (const [cx, cy, w, col] of cells) {
      rr(x0 + cx * c + 1.5, y0 + cy * c + 1.5, w * c - 3, c - 3, c * 0.2);
      ctx.fillStyle = mono || col; ctx.fill();
    }
  },
  crane(x, y, s, mono) {
    // портальный кран: две опоры, балка, трос и магнит с контейнером
    const yel = mono || '#ffc107', dark = mono || '#37474f';
    ctx.fillStyle = yel;
    ctx.fillRect(x - s * 0.36, y - s * 0.3, s * 0.72, s * 0.09);               // балка
    ctx.fillRect(x - s * 0.34, y - s * 0.3, s * 0.07, s * 0.62);               // левая опора
    ctx.fillRect(x + s * 0.27, y - s * 0.3, s * 0.07, s * 0.62);               // правая опора
    ctx.fillStyle = dark; ctx.fillRect(x - s * 0.01, y - s * 0.21, s * 0.02, s * 0.16);   // трос
    rr(x - s * 0.09, y - s * 0.07, s * 0.18, s * 0.06, s * 0.02); ctx.fill();          // магнит
    ctx.fillStyle = mono || '#e53935'; rr(x - s * 0.16, y + 0.0 * s, s * 0.32, s * 0.2, s * 0.03); ctx.fill();   // контейнер
    if (!mono) {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = Math.max(1, s * 0.015);
      for (let i = 1; i < 5; i++) line(x - s * 0.16 + s * 0.064 * i, y + s * 0.02, x - s * 0.16 + s * 0.064 * i, y + s * 0.18);
    }
  },
  tractor(x, y, s, mono, time = 0) {
    // красный трактор тянет тележку с ящиками-десятками; колёса крутятся, из трубы — дымок
    const red = mono || '#e53935', dark = mono || '#8e1b16', wood = mono || '#d39a5e';
    const bob = Math.sin(time * 9) * s * 0.012, rot = time * 3;
    // тележка с ящиками
    ctx.fillStyle = mono || '#7a4a22'; ctx.fillRect(x - s * 0.44, y + s * 0.08, s * 0.38, s * 0.07);
    for (let i = 0; i < 2; i++) {
      const cx = x - s * 0.42 + i * s * 0.18, cy = y - s * 0.07 + (i ? bob : -bob);
      rr(cx, cy, s * 0.16, s * 0.15, s * 0.02); ctx.fillStyle = wood; ctx.fill();
      if (!mono) {
        ctx.fillStyle = '#fff4dc'; rr(cx + s * 0.03, cy + s * 0.07, s * 0.1, s * 0.06, s * 0.015); ctx.fill();
        ctx.fillStyle = '#1e63c8'; ctx.font = font(Math.max(6, s * 0.055), 'bold'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('10', cx + s * 0.08, cy + s * 0.102);
        for (let k = 0; k < 3; k++) { circle(cx + s * (0.035 + k * 0.045), cy + s * 0.03, s * 0.022); ctx.fillStyle = ['#e53935', '#fb8c00', '#e53935'][k]; ctx.fill(); }
      }
    }
    ctx.fillStyle = mono || '#333'; ctx.fillRect(x - s * 0.08, y + s * 0.1, s * 0.08, s * 0.03);
    // корпус и кабина
    ctx.save(); ctx.translate(0, bob);
    ctx.fillStyle = red; rr(x - s * 0.02, y - s * 0.02, s * 0.42, s * 0.16, s * 0.04); ctx.fill();
    ctx.fillStyle = dark; rr(x - s * 0.02, y - s * 0.28, s * 0.2, s * 0.05, s * 0.02); ctx.fill();
    ctx.fillRect(x - s * 0.01, y - s * 0.26, s * 0.03, s * 0.26); ctx.fillRect(x + s * 0.14, y - s * 0.26, s * 0.03, s * 0.26);
    if (!mono) { ctx.fillStyle = 'rgba(180,225,255,0.8)'; ctx.fillRect(x + s * 0.02, y - s * 0.23, s * 0.12, s * 0.2); }
    ctx.fillStyle = mono || '#555'; ctx.fillRect(x + s * 0.27, y - s * 0.17, s * 0.035, s * 0.16);
    ctx.restore();
    // дым
    if (!mono) {
      for (let i = 0; i < 3; i++) {
        const k = ((time * 0.8 + i / 3) % 1);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.75 * (1 - k)).toFixed(2) + ')';
        circle(x + s * (0.29 + k * 0.08), y - s * (0.2 + k * 0.2), s * (0.03 + k * 0.05)); ctx.fill();
      }
    }
    // колёса
    const wheel = (wx, wy, r) => {
      circle(wx, wy, r); ctx.fillStyle = mono || '#222'; ctx.fill();
      if (mono) return;
      circle(wx, wy, r * 0.5); ctx.fillStyle = '#ffc107'; ctx.fill();
      ctx.strokeStyle = '#7a5800'; ctx.lineWidth = Math.max(1, r * 0.12);
      for (let i = 0; i < 3; i++) { const a = rot + i * 2.09; line(wx, wy, wx + Math.cos(a) * r * 0.46, wy + Math.sin(a) * r * 0.46); }
    };
    wheel(x + s * 0.06, y + s * 0.16, s * 0.15);
    wheel(x + s * 0.34, y + s * 0.2, s * 0.09);
    wheel(x - s * 0.3, y + s * 0.2, s * 0.07);
  },
  flask(x, y, s, mono) {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.07, y - s * 0.34); ctx.lineTo(x - s * 0.07, y - s * 0.1); ctx.lineTo(x - s * 0.28, y + s * 0.3);
    ctx.lineTo(x + s * 0.28, y + s * 0.3); ctx.lineTo(x + s * 0.07, y - s * 0.1); ctx.lineTo(x + s * 0.07, y - s * 0.34); ctx.closePath();
    ctx.fillStyle = mono || '#e1f5fe'; ctx.fill();
    if (mono) return;
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ce93d8'; ctx.fillRect(x - s * 0.3, y + s * 0.06, s * 0.6, s * 0.3); ctx.restore();
  },
};

/** Эмблемы с собственной анимацией (карточка локации перерисовывает их каждый кадр). */
const ANIMATED = new Set(['tractor']);
export const isAnimatedEmblem = name => ANIMATED.has(name);

export function drawEmblem(c, name, x, y, s, mono, time = 0) {
  useCtx(c);
  ctx.save();
  (EMBLEMS[name] || EMBLEMS.coin)(x, y, s, mono || null, time);
  ctx.restore();
}

export function drawBadge(c, badge, x, y, size, opts = {}) {
  useCtx(c);
  const art = badge.art || {};
  const r = size / 2;
  const unlocked = !!opts.unlocked;
  const time = opts.time || 0;
  ctx.save();

  if (unlocked) {
    // тень
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; shapePath(art.shape, x + r * 0.04, y + r * 0.08, r); ctx.fill();
    // кайма
    ctx.fillStyle = art.border; shapePath(art.shape, x, y, r); ctx.fill();
    // ткань
    const fill = ctx.createLinearGradient(x, y - r, x, y + r);
    fill.addColorStop(0, art.accent); fill.addColorStop(0.35, art.bg); fill.addColorStop(1, art.bg);
    ctx.fillStyle = fill; shapePath(art.shape, x, y, r * 0.84); ctx.fill();
    // текстура ткани
    ctx.save(); shapePath(art.shape, x, y, r * 0.84); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
    for (let i = -r; i < r; i += Math.max(3, r * 0.07)) line(x + i, y - r, x + i + r, y + r);
    // блик-«пробег» света
    const sweep = ((time * 0.35) % 2) - 0.5;
    const sg = ctx.createLinearGradient(x - r + sweep * r * 3, y - r, x - r + sweep * r * 3 + r * 0.6, y + r);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.28)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    // строчка
    ctx.setLineDash([Math.max(2, r * 0.07), Math.max(2, r * 0.05)]);
    ctx.strokeStyle = art.accent; ctx.lineWidth = Math.max(1.2, r * 0.035);
    shapePath(art.shape, x, y, r * 0.74); ctx.stroke();
    ctx.setLineDash([]);
    drawEmblem(c, art.emblem, x, y, r * 1.05, null, time);
  } else {
    // серый силуэт-контур
    ctx.fillStyle = 'rgba(120,130,145,0.12)'; shapePath(art.shape, x, y, r); ctx.fill();
    ctx.setLineDash([Math.max(3, r * 0.1), Math.max(2, r * 0.07)]);
    ctx.strokeStyle = '#9aa4b2'; ctx.lineWidth = Math.max(1.5, r * 0.05);
    shapePath(art.shape, x, y, r * 0.95); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.55;
    drawEmblem(c, art.emblem, x, y, r * 1.05, '#9aa4b2');
    ctx.globalAlpha = 1;
    // замочек
    const lx = x + r * 0.62, ly = y + r * 0.62, ls = Math.max(8, r * 0.26);
    ctx.fillStyle = '#7b8798'; circle(lx, ly, ls); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.2, ls * 0.16); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(lx, ly - ls * 0.18, ls * 0.32, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#fff'; rr(lx - ls * 0.45, ly - ls * 0.15, ls * 0.9, ls * 0.6, ls * 0.12); ctx.fill();
  }
  ctx.restore();
}

/** Подпись-лента под значком (используется в уведомлении). */
export function drawRibbon(c, text, x, y, w, color) {
  useCtx(c);
  const h = 34;
  ctx.fillStyle = color || '#e53935';
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 18, y); ctx.lineTo(x + w / 2 + 18, y); ctx.lineTo(x + w / 2 + 6, y + h / 2);
  ctx.lineTo(x + w / 2 + 18, y + h); ctx.lineTo(x - w / 2 - 18, y + h); ctx.lineTo(x - w / 2 - 6, y + h / 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = font(18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + h / 2 + 1);
}
