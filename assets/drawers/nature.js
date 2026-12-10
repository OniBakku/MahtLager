/* Тема «Природа и космос».
   Каждая функция рисует иконку в квадрате размера s с центром (x, y). */

/* eslint-disable no-unused-vars */
import { ctx, rr, circle, ellipse, poly, tri, line, fs, gloss, dotEyes, blobOutline, drawStar, lerp } from './draw_utils.js';

export const NATURE_ICONS = {
  star(x, y, s) { drawStar(x, y + s * 0.03, s * 0.46, '#fdd835', '#c49000'); },
  sun(x, y, s) {
    ctx.fillStyle = '#ffa000';
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      tri(x + Math.cos(a - 0.15) * s * 0.27, y + Math.sin(a - 0.15) * s * 0.27,
          x + Math.cos(a) * s * 0.46, y + Math.sin(a) * s * 0.46,
          x + Math.cos(a + 0.15) * s * 0.27, y + Math.sin(a + 0.15) * s * 0.27);
      ctx.fill();
    }
    circle(x, y, s * 0.27); fs('#fdd835', '#f57f17', s);
    gloss(x - s * 0.09, y - s * 0.1, s * 0.07, s * 0.05);
  },
  moon(x, y, s) {
    const R = s * 0.42;
    ctx.save(); ctx.translate(x - s * 0.05, y); ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.arc(0, 0, R, 1.015, 2 * Math.PI - 1.015);
    ctx.arc(0.5 * R, 0, 0.85 * R, -1.5384, 1.5384, true);
    ctx.closePath(); fs('#fff176', '#c9a800', s);
    ctx.fillStyle = 'rgba(200,160,0,0.35)';
    circle(-R * 0.6, -R * 0.1, R * 0.1); ctx.fill(); circle(-R * 0.4, R * 0.45, R * 0.07); ctx.fill();
    ctx.restore();
  },
  cloud(x, y, s) {
    const parts = [[-0.22, 0.08, 0.17], [0.0, -0.06, 0.24], [0.22, 0.07, 0.18], [-0.08, 0.14, 0.15], [0.1, 0.14, 0.15]];
    blobOutline(parts, x, y, s, '#ffffff', '#64b5f6');
    ctx.fillStyle = '#e3f2fd'; ellipse(x, y + s * 0.2, s * 0.26, s * 0.06); ctx.fill();
  },
  flower(x, y, s) {
    ctx.strokeStyle = '#388e3c'; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.02); ctx.quadraticCurveTo(x + s * 0.05, y + s * 0.25, x, y + s * 0.46); ctx.stroke();
    ctx.fillStyle = '#43a047'; ellipse(x + s * 0.11, y + s * 0.3, s * 0.12, s * 0.05, -0.5); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
      circle(x + Math.cos(a) * s * 0.17, y - s * 0.1 + Math.sin(a) * s * 0.17, s * 0.13); fs('#ec407a', '#ad1457', s);
    }
    circle(x, y - s * 0.1, s * 0.1); fs('#fdd835', '#f57f17', s);
  },
  tree(x, y, s) {
    rr(x - s * 0.07, y + s * 0.08, s * 0.14, s * 0.36, s * 0.03); fs('#8d6e63', '#4e342e', s);
    blobOutline([[0, -0.18, 0.24], [-0.2, 0.0, 0.18], [0.2, 0.0, 0.18], [0, 0.06, 0.2]], x, y, s, '#43a047', '#1b5e20');
    ctx.fillStyle = '#66bb6a'; circle(x - s * 0.08, y - s * 0.24, s * 0.07); ctx.fill(); circle(x - s * 0.22, y - s * 0.04, s * 0.05); ctx.fill();
  },
  mushroom(x, y, s) {
    rr(x - s * 0.11, y - s * 0.04, s * 0.22, s * 0.46, s * 0.08); fs('#ffe0b2', '#bc8f5f', s);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.45, y + s * 0.04);
    ctx.quadraticCurveTo(x - s * 0.43, y - s * 0.42, x, y - s * 0.42);
    ctx.quadraticCurveTo(x + s * 0.43, y - s * 0.42, x + s * 0.45, y + s * 0.04);
    ctx.quadraticCurveTo(x, y - s * 0.04, x - s * 0.45, y + s * 0.04);
    ctx.closePath(); fs('#e53935', '#a31f1c', s);
    ctx.fillStyle = '#ffffff';
    [[-0.22, -0.14, 0.06], [0.04, -0.28, 0.07], [0.24, -0.1, 0.05], [-0.02, -0.1, 0.04]]
      .forEach(([dx, dy, r]) => { circle(x + dx * s, y + dy * s, r * s); ctx.fill(); });
  },
  crystal(x, y, s) {
    const P = (dx, dy) => [x + dx * s, y + dy * s];
    const pts = [P(-0.2, -0.36), P(0.2, -0.36), P(0.38, -0.12), P(0, 0.44), P(-0.38, -0.12)];
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    fs('#4dd0e1', '#00838f', s);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    const a = P(-0.2, -0.36), b = P(-0.1, -0.12), c = P(-0.38, -0.12);
    tri(a[0], a[1], b[0], b[1], c[0], c[1]); ctx.fill();
    ctx.strokeStyle = 'rgba(0,96,100,0.6)'; ctx.lineWidth = Math.max(1, s * 0.025);
    const seg = (p, q) => line(p[0], p[1], q[0], q[1]);
    seg(P(-0.38, -0.12), P(0.38, -0.12));
    seg(P(-0.2, -0.36), P(-0.1, -0.12)); seg(P(-0.1, -0.12), P(0, 0.44));
    seg(P(0.2, -0.36), P(0.1, -0.12)); seg(P(0.1, -0.12), P(0, 0.44));
  },
};
