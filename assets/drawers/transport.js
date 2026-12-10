/* Тема «Транспорт» (8 иконок) + грузовик склада и мини-грузовик для HUD/кнопок. */

/* eslint-disable no-unused-vars */
import { ctx, useCtx, rr, circle, ellipse, poly, tri, line, fs, gloss, shade } from './draw_utils.js';

export const TRANSPORT_ICONS = {
  car(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x - s * 0.26, y - s * 0.04); ctx.lineTo(x - s * 0.15, y - s * 0.26); ctx.lineTo(x + s * 0.14, y - s * 0.26); ctx.lineTo(x + s * 0.28, y - s * 0.04); ctx.closePath();
    fs('#e53935', '#a31f1c', s);
    ctx.fillStyle = '#b3e5fc';
    ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.06); ctx.lineTo(x - s * 0.13, y - s * 0.21); ctx.lineTo(x - s * 0.02, y - s * 0.21); ctx.lineTo(x - s * 0.02, y - s * 0.06); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + s * 0.02, y - s * 0.06); ctx.lineTo(x + s * 0.02, y - s * 0.21); ctx.lineTo(x + s * 0.12, y - s * 0.21); ctx.lineTo(x + s * 0.22, y - s * 0.06); ctx.closePath(); ctx.fill();
    rr(x - s * 0.45, y - s * 0.06, s * 0.9, s * 0.25, s * 0.08); fs('#e53935', '#a31f1c', s);
    ctx.fillStyle = '#fff59d'; rr(x + s * 0.36, y - s * 0.01, s * 0.07, s * 0.06, s * 0.02); ctx.fill();
    [-1, 1].forEach(sg => {
      circle(x + sg * s * 0.24, y + s * 0.2, s * 0.11); fs('#263238', '#000', s);
      ctx.fillStyle = '#b0bec5'; circle(x + sg * s * 0.24, y + s * 0.2, s * 0.045); ctx.fill();
    });
  },
  bus(x, y, s) {
    rr(x - s * 0.46, y - s * 0.3, s * 0.92, s * 0.5, s * 0.08); fs('#fdd835', '#c49000', s);
    ctx.fillStyle = '#ef6c00'; ctx.fillRect(x - s * 0.44, y + s * 0.04, s * 0.88, s * 0.05);
    ctx.fillStyle = '#b3e5fc';
    for (let i = 0; i < 3; i++) { rr(x - s * 0.39 + i * s * 0.19, y - s * 0.22, s * 0.15, s * 0.16, s * 0.02); ctx.fill(); }
    rr(x + s * 0.2, y - s * 0.22, s * 0.16, s * 0.36, s * 0.02); fs('#90caf9', '#c49000', s);
    [-1, 1].forEach(sg => {
      circle(x + sg * s * 0.26, y + s * 0.22, s * 0.1); fs('#263238', '#000', s);
      ctx.fillStyle = '#b0bec5'; circle(x + sg * s * 0.26, y + s * 0.22, s * 0.04); ctx.fill();
    });
  },
  plane(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 4);
    ctx.beginPath(); ctx.moveTo(-s * 0.46, s * 0.06); ctx.lineTo(s * 0.46, s * 0.06); ctx.lineTo(s * 0.08, -s * 0.14); ctx.lineTo(-s * 0.08, -s * 0.14); ctx.closePath();
    fs('#42a5f5', '#1565c0', s);
    ctx.beginPath(); ctx.moveTo(-s * 0.19, s * 0.42); ctx.lineTo(s * 0.19, s * 0.42); ctx.lineTo(s * 0.05, s * 0.3); ctx.lineTo(-s * 0.05, s * 0.3); ctx.closePath();
    fs('#42a5f5', '#1565c0', s);
    ellipse(0, 0, s * 0.09, s * 0.47); fs('#eceff1', '#546e7a', s);
    ctx.fillStyle = '#29b6f6'; ellipse(0, -s * 0.3, s * 0.05, s * 0.08); ctx.fill();
    ctx.restore();
  },
  ship(x, y, s) {
    rr(x + s * 0.04, y - s * 0.38, s * 0.12, s * 0.24, s * 0.02); fs('#e53935', '#a31f1c', s);
    ctx.fillStyle = '#212121'; ctx.fillRect(x + s * 0.04, y - s * 0.38, s * 0.12, s * 0.05);
    rr(x - s * 0.26, y - s * 0.18, s * 0.42, s * 0.22, s * 0.03); fs('#fafafa', '#78909c', s);
    ctx.fillStyle = '#29b6f6';
    [-0.16, -0.05, 0.06].forEach(dx => { circle(x + dx * s, y - s * 0.07, s * 0.035); ctx.fill(); });
    ctx.beginPath(); ctx.moveTo(x - s * 0.46, y + s * 0.02); ctx.lineTo(x + s * 0.46, y + s * 0.02); ctx.lineTo(x + s * 0.32, y + s * 0.28); ctx.lineTo(x - s * 0.32, y + s * 0.28); ctx.closePath();
    fs('#1565c0', '#0d47a1', s);
    ctx.fillStyle = '#ef5350'; ctx.fillRect(x - s * 0.41, y + s * 0.06, s * 0.82, s * 0.045);
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.46, y + s * 0.38);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(x - s * 0.46 + (i + 0.5) * s * 0.23, y + s * (i % 2 ? 0.44 : 0.32), x - s * 0.46 + (i + 1) * s * 0.23, y + s * 0.38);
    ctx.stroke();
  },
  train(x, y, s) {
    rr(x - s * 0.33, y - s * 0.34, s * 0.1, s * 0.22, s * 0.02); fs('#37474f', '#000', s);
    rr(x - s * 0.44, y - s * 0.14, s * 0.54, s * 0.32, s * 0.06); fs('#43a047', '#1b5e20', s);
    rr(x + s * 0.08, y - s * 0.32, s * 0.34, s * 0.5, s * 0.04); fs('#2e7d32', '#1b5e20', s);
    rr(x + s * 0.04, y - s * 0.38, s * 0.42, s * 0.07, s * 0.02); fs('#c62828', '#7f0000', s);
    ctx.fillStyle = '#b3e5fc'; rr(x + s * 0.16, y - s * 0.24, s * 0.18, s * 0.14, s * 0.02); ctx.fill();
    ctx.fillStyle = '#ffb300'; tri(x - s * 0.44, y + s * 0.1, x - s * 0.49, y + s * 0.28, x - s * 0.36, y + s * 0.28); ctx.fill();
    [[-0.3, 0.09], [-0.07, 0.09], [0.25, 0.11]].forEach(([dx, r]) => {
      circle(x + dx * s, y + s * 0.26, r * s); fs('#263238', '#000', s);
      ctx.fillStyle = '#b0bec5'; circle(x + dx * s, y + s * 0.26, r * s * 0.4); ctx.fill();
    });
  },
  bicycle(x, y, s) {
    const lw = Math.max(1.5, s * 0.055);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = lw;
    circle(x - s * 0.26, y + s * 0.12, s * 0.19); ctx.stroke();
    circle(x + s * 0.26, y + s * 0.12, s * 0.19); ctx.stroke();
    const R = [x - s * 0.26, y + s * 0.12], F = [x + s * 0.26, y + s * 0.12], B = [x - s * 0.02, y + s * 0.12];
    const S = [x - s * 0.1, y - s * 0.12], Hd = [x + s * 0.17, y - s * 0.12];
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(R[0], R[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(S[0], S[1]); ctx.lineTo(R[0], R[1]);
    ctx.moveTo(S[0], S[1]); ctx.lineTo(Hd[0], Hd[1]); ctx.lineTo(B[0], B[1]);
    ctx.moveTo(Hd[0], Hd[1]); ctx.lineTo(F[0], F[1]);
    ctx.stroke();
    ctx.strokeStyle = '#212121';
    line(S[0], S[1], x - s * 0.11, y - s * 0.19); line(x - s * 0.19, y - s * 0.19, x - s * 0.03, y - s * 0.19);
    line(Hd[0], Hd[1], x + s * 0.14, y - s * 0.26); line(x + s * 0.14, y - s * 0.26, x + s * 0.26, y - s * 0.26);
    ctx.fillStyle = '#37474f'; circle(R[0], R[1], lw); ctx.fill(); circle(F[0], F[1], lw); ctx.fill();
  },
  rocket(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x - s * 0.09, y + s * 0.2); ctx.quadraticCurveTo(x - s * 0.05, y + s * 0.36, x, y + s * 0.47); ctx.quadraticCurveTo(x + s * 0.05, y + s * 0.36, x + s * 0.09, y + s * 0.2); ctx.closePath();
    ctx.fillStyle = '#ff9800'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - s * 0.045, y + s * 0.2); ctx.quadraticCurveTo(x, y + s * 0.34, x, y + s * 0.38); ctx.quadraticCurveTo(x, y + s * 0.34, x + s * 0.045, y + s * 0.2); ctx.closePath();
    ctx.fillStyle = '#ffee58'; ctx.fill();
    tri(x - s * 0.13, y - s * 0.0, x - s * 0.28, y + s * 0.28, x - s * 0.1, y + s * 0.21); fs('#e53935', '#a31f1c', s);
    tri(x + s * 0.13, y - s * 0.0, x + s * 0.28, y + s * 0.28, x + s * 0.1, y + s * 0.21); fs('#e53935', '#a31f1c', s);
    const body = () => {
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.46);
      ctx.quadraticCurveTo(x + s * 0.22, y - s * 0.22, x + s * 0.14, y + s * 0.22);
      ctx.lineTo(x - s * 0.14, y + s * 0.22);
      ctx.quadraticCurveTo(x - s * 0.22, y - s * 0.22, x, y - s * 0.46); ctx.closePath();
    };
    body(); ctx.fillStyle = '#eceff1'; ctx.fill();
    ctx.save(); body(); ctx.clip(); ctx.fillStyle = '#e53935'; ctx.fillRect(x - s * 0.3, y - s * 0.5, s * 0.6, s * 0.25); ctx.restore();
    body(); ctx.strokeStyle = '#607d8b'; ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.stroke();
    circle(x, y - s * 0.05, s * 0.075); fs('#4fc3f7', '#607d8b', s);
  },
  helicopter(x, y, s) {
    rr(x + s * 0.08, y - s * 0.04, s * 0.34, s * 0.08, s * 0.03); fs('#ec407a', '#ad1457', s);
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = Math.max(1.5, s * 0.04); ctx.lineCap = 'round';
    circle(x + s * 0.42, y - s * 0.02, s * 0.07); ctx.stroke();
    line(x - s * 0.32, y + s * 0.33, x + s * 0.14, y + s * 0.33);
    line(x - s * 0.2, y + s * 0.2, x - s * 0.22, y + s * 0.33); line(x + s * 0.02, y + s * 0.2, x + s * 0.04, y + s * 0.33);
    line(x - s * 0.08, y - s * 0.14, x - s * 0.08, y - s * 0.26);
    ellipse(x - s * 0.08, y + s * 0.04, s * 0.26, s * 0.19); fs('#ec407a', '#ad1457', s);
    ctx.fillStyle = '#b3e5fc'; ellipse(x - s * 0.19, y - s * 0.01, s * 0.1, s * 0.09); ctx.fill();
    ctx.fillStyle = '#37474f'; rr(x - s * 0.46, y - s * 0.31, s * 0.78, s * 0.05, s * 0.025); ctx.fill();
  },
};

/**
 * Грузовик вид сверху (кабиной вниз). (x, y) — центр верхнего края кузова.
 * rampT 0..1 — выдвинутый пандус справа длиной rampLen.
 */
export function drawTruck(c, x, y, color, rampT, rampLen) {
  useCtx(c);
  const bw = 136, bh = 282, cabH = 98;
  const left = x - bw / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(left + 10, y + 12, bw, bh + cabH + 8, 16); ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  [y + 36, y + 96, y + bh + cabH * 0.55].forEach(wy => {
    rr(left - 9, wy - 22, 16, 44, 5); ctx.fill();
    rr(left + bw - 7, wy - 22, 16, 44, 5); ctx.fill();
  });
  if (rampT > 0.01) {
    const rw = (rampLen || 50) * rampT;
    ctx.fillStyle = '#9ea4aa'; ctx.fillRect(left + bw - 4, y + 110, rw + 6, 120);
    ctx.strokeStyle = '#6c7278'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const ly = y + 118 + i * 19; ctx.beginPath(); ctx.moveTo(left + bw, ly); ctx.lineTo(left + bw + rw, ly); ctx.stroke(); }
  }
  ctx.fillStyle = '#f3f5f7'; rr(left, y, bw, bh, 8); ctx.fill();
  ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#dde2e7'; ctx.lineWidth = 3;
  for (let ly = y + 30; ly < y + bh - 10; ly += 34) { ctx.beginPath(); ctx.moveTo(left + 8, ly); ctx.lineTo(left + bw - 8, ly); ctx.stroke(); }
  ctx.fillStyle = color; ctx.fillRect(left + 2, y + 6, 10, bh - 12); ctx.fillRect(left + bw - 12, y + 6, 10, bh - 12);
  ctx.fillStyle = '#c5ccd3'; ctx.fillRect(left + 4, y + 2, bw - 8, 10);
  ctx.fillStyle = '#7d8790'; ctx.fillRect(x - 1, y + 2, 2, 10);
  if (rampT > 0.01) {
    ctx.fillStyle = 'rgba(40,40,50,' + (0.85 * rampT) + ')';
    ctx.fillRect(left + bw - 12, y + 104, 12, 132);
  }
  // логотип на крыше: стрелка в ящик (без текста — одинаково на всех языках)
  ctx.save();
  ctx.translate(x, y + bh / 2);
  ctx.fillStyle = color; rr(-34, -34, 68, 68, 10); ctx.fill();
  ctx.fillStyle = '#fff'; rr(-22, -22, 44, 44, 6); ctx.fill();
  ctx.fillStyle = color; tri(-12, -4, 12, -4, 0, 12); ctx.fill(); ctx.fillRect(-4, -16, 8, 14);
  ctx.restore();
  ctx.fillStyle = '#444'; ctx.fillRect(x - 30, y + bh - 2, 60, 10);
  const cy = y + bh + 6;
  ctx.fillStyle = shade(color, -0.25); rr(left + 6, cy + 4, bw - 12, cabH, [10, 10, 26, 26]); ctx.fill();
  ctx.fillStyle = color; rr(left + 6, cy, bw - 12, cabH - 4, [10, 10, 24, 24]); ctx.fill();
  ctx.fillStyle = shade(color, 0.25); rr(left + 18, cy + 8, bw - 36, 34, 8); ctx.fill();
  ctx.fillStyle = '#2c3e50';
  ctx.beginPath();
  ctx.moveTo(left + 18, cy + 52); ctx.lineTo(left + bw - 18, cy + 52);
  ctx.lineTo(left + bw - 24, cy + 78); ctx.lineTo(left + 24, cy + 78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.moveTo(left + 30, cy + 55); ctx.lineTo(left + 52, cy + 55); ctx.lineTo(left + 40, cy + 75); ctx.lineTo(left + 26, cy + 75); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#333'; ctx.fillRect(left - 2, cy + 46, 10, 18); ctx.fillRect(left + bw - 8, cy + 46, 10, 18);
  ctx.fillStyle = '#fff59d';
  rr(left + 16, cy + cabH - 12, 22, 9, 4); ctx.fill();
  rr(left + bw - 38, cy + cabH - 12, 22, 9, 4); ctx.fill();
}

/** Маленький грузовик сбоку (HUD, кнопки, эмблемы). */
export function drawMiniTruck(c, x, y, s, color) {
  useCtx(c);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color; rr(-20, -12, 26, 20, 3); ctx.fill();
  ctx.fillStyle = color === '#fff' || color === '#ffffff' ? '#dfe7f1' : shade(color, -0.2); rr(7, -6, 13, 14, [3, 6, 3, 3]); ctx.fill();
  ctx.fillStyle = '#bfe3ff'; ctx.fillRect(11, -3, 6, 5);
  ctx.fillStyle = '#222'; circle(-12, 9, 4.5); ctx.fill(); circle(12, 9, 4.5); ctx.fill();
  ctx.restore();
}
