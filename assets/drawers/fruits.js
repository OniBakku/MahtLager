/* Тема «Фрукты».
   Каждая функция рисует иконку в квадрате размера s с центром (x, y). */

/* eslint-disable no-unused-vars */
import { ctx, rr, circle, ellipse, poly, tri, line, fs, gloss, dotEyes, blobOutline, drawStar, lerp } from './draw_utils.js';

export const FRUIT_ICONS = {
  apple(x, y, s) {
    const r = s * 0.36;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.55);
    ctx.bezierCurveTo(x + r * 0.9, y - r * 1.25, x + r * 1.65, y - r * 0.1, x + r * 0.95, y + r * 0.78);
    ctx.bezierCurveTo(x + r * 0.6, y + r * 1.2, x + r * 0.2, y + r * 1.05, x, y + r * 0.92);
    ctx.bezierCurveTo(x - r * 0.2, y + r * 1.05, x - r * 0.6, y + r * 1.2, x - r * 0.95, y + r * 0.78);
    ctx.bezierCurveTo(x - r * 1.65, y - r * 0.1, x - r * 0.9, y - r * 1.25, x, y - r * 0.55);
    ctx.closePath(); fs('#e53935', '#a31f1c', s);
    gloss(x - r * 0.52, y - r * 0.15, r * 0.17, r * 0.32, -0.4);
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.5); ctx.quadraticCurveTo(x + r * 0.05, y - r * 1.0, x + r * 0.25, y - r * 1.2); ctx.stroke();
    ctx.fillStyle = '#43a047'; ellipse(x + r * 0.58, y - r * 1.02, r * 0.36, r * 0.16, -0.5); ctx.fill();
  },
  banana(x, y, s) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(-0.25);
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, -s * 0.2);
    ctx.quadraticCurveTo(-s * 0.08, s * 0.46, s * 0.42, -s * 0.12);
    ctx.quadraticCurveTo(-s * 0.02, s * 0.16, -s * 0.4, -s * 0.2);
    ctx.closePath(); fs('#ffd740', '#c79100', s);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.moveTo(-s * 0.25, -s * 0.04); ctx.quadraticCurveTo(-s * 0.02, s * 0.22, s * 0.25, -s * 0.02); ctx.stroke();
    ctx.fillStyle = '#5d4037'; circle(-s * 0.4, -s * 0.2, s * 0.045); ctx.fill();
    ctx.fillStyle = '#7cb342'; rr(s * 0.38, -s * 0.2, s * 0.09, s * 0.1, s * 0.02); ctx.fill();
    ctx.restore();
  },
  pear(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.3);
    ctx.bezierCurveTo(x + s * 0.16, y - s * 0.3, x + s * 0.12, y - s * 0.06, x + s * 0.27, y + s * 0.12);
    ctx.bezierCurveTo(x + s * 0.4, y + s * 0.42, x - s * 0.4, y + s * 0.42, x - s * 0.27, y + s * 0.12);
    ctx.bezierCurveTo(x - s * 0.12, y - s * 0.06, x - s * 0.16, y - s * 0.3, x, y - s * 0.3);
    ctx.closePath(); fs('#c0ca33', '#7c8a14', s);
    gloss(x - s * 0.12, y + s * 0.12, s * 0.06, s * 0.11, -0.3);
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = Math.max(1.5, s * 0.055); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.29); ctx.quadraticCurveTo(x + s * 0.02, y - s * 0.4, x + s * 0.08, y - s * 0.45); ctx.stroke();
    ctx.fillStyle = '#43a047'; ellipse(x + s * 0.18, y - s * 0.38, s * 0.12, s * 0.055, -0.4); ctx.fill();
  },
  orange(x, y, s) {
    circle(x, y + s * 0.04, s * 0.38); fs('#fb8c00', '#c25e00', s);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    [[-0.15, -0.0], [0.1, 0.14], [-0.05, 0.24], [0.2, -0.02], [-0.22, 0.16], [0.04, -0.12]].forEach(([dx, dy]) => { circle(x + dx * s, y + dy * s, s * 0.022); ctx.fill(); });
    gloss(x - s * 0.15, y - s * 0.08, s * 0.06, s * 0.1);
    ctx.fillStyle = '#6d4c41'; circle(x, y - s * 0.33, s * 0.035); ctx.fill();
    ctx.fillStyle = '#43a047'; ellipse(x + s * 0.13, y - s * 0.38, s * 0.14, s * 0.06, -0.4); ctx.fill();
  },
  strawberry(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.44);
    ctx.bezierCurveTo(x - s * 0.46, y + s * 0.12, x - s * 0.42, y - s * 0.3, x, y - s * 0.22);
    ctx.bezierCurveTo(x + s * 0.42, y - s * 0.3, x + s * 0.46, y + s * 0.12, x, y + s * 0.44);
    ctx.closePath(); fs('#e53935', '#a31f1c', s);
    ctx.fillStyle = '#fff59d';
    [[-0.16, -0.04], [0, -0.06], [0.16, -0.04], [-0.1, 0.1], [0.1, 0.1], [0, 0.24], [-0.22, 0.06], [0.22, 0.06]]
      .forEach(([dx, dy]) => { ellipse(x + dx * s, y + dy * s, s * 0.022, s * 0.035); ctx.fill(); });
    ctx.fillStyle = '#43a047';
    [[-0.13, -0.22, 0.4], [0.13, -0.22, -0.4], [-0.05, -0.27, 1.1], [0.05, -0.27, -1.1]]
      .forEach(([dx, dy, a]) => { ellipse(x + dx * s, y + dy * s, s * 0.13, s * 0.05, a); ctx.fill(); });
    ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.lineCap = 'round';
    line(x, y - s * 0.26, x + s * 0.03, y - s * 0.42);
  },
  cherry(x, y, s) {
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.17, y + s * 0.1); ctx.quadraticCurveTo(x - s * 0.1, y - s * 0.2, x + s * 0.06, y - s * 0.38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.19, y + s * 0.14); ctx.quadraticCurveTo(x + s * 0.14, y - s * 0.15, x + s * 0.06, y - s * 0.38); ctx.stroke();
    ctx.fillStyle = '#43a047'; ellipse(x + s * 0.2, y - s * 0.36, s * 0.14, s * 0.06, 0.3); ctx.fill();
    circle(x - s * 0.17, y + s * 0.22, s * 0.17); fs('#d32f2f', '#7f0000', s);
    circle(x + s * 0.19, y + s * 0.25, s * 0.17); fs('#c62828', '#7f0000', s);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    circle(x - s * 0.23, y + s * 0.16, s * 0.04); ctx.fill(); circle(x + s * 0.13, y + s * 0.19, s * 0.04); ctx.fill();
  },
  watermelon(x, y, s) {
    const cy = y - s * 0.16;
    ctx.beginPath(); ctx.arc(x, cy, s * 0.46, 0, Math.PI); ctx.closePath(); fs('#2e7d32', '#1b5e20', s);
    ctx.beginPath(); ctx.arc(x, cy, s * 0.39, 0, Math.PI); ctx.closePath(); ctx.fillStyle = '#c8e6c9'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, cy, s * 0.35, 0, Math.PI); ctx.closePath(); ctx.fillStyle = '#ef5350'; ctx.fill();
    ctx.fillStyle = '#212121';
    [[-0.18, 0.07], [0, 0.1], [0.18, 0.07], [-0.08, 0.21], [0.1, 0.21]]
      .forEach(([dx, dy]) => { ellipse(x + dx * s, cy + dy * s, s * 0.025, s * 0.04); ctx.fill(); });
  },
  grapes(x, y, s) {
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.lineCap = 'round';
    line(x, y - s * 0.24, x + s * 0.04, y - s * 0.42);
    ctx.fillStyle = '#43a047'; ellipse(x + s * 0.17, y - s * 0.34, s * 0.14, s * 0.07, -0.3); ctx.fill();
    const pts = [[-0.2, -0.14], [0, -0.14], [0.2, -0.14], [-0.1, 0.05], [0.1, 0.05], [0, 0.24]];
    pts.forEach(([dx, dy]) => { circle(x + dx * s, y + dy * s, s * 0.12); fs('#8e24aa', '#4a148c', s); });
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    pts.forEach(([dx, dy]) => { circle(x + dx * s - s * 0.04, y + dy * s - s * 0.04, s * 0.03); ctx.fill(); });
  },
};
