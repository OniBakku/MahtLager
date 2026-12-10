/* Тема «Лаборатория» — детали для «Секретной лаборатории / Тайных заказов».
   Каждая функция рисует иконку в квадрате размера s с центром (x, y). */

import { ctx, rr, circle, ellipse, poly, tri, line, fs, gloss } from './draw_utils.js';

export const LAB_ICONS = {
  flask(x, y, s) {
    const neckW = s * 0.16, top = y - s * 0.44, shoulder = y - s * 0.1, bottom = y + s * 0.4, half = s * 0.38;
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(x - neckW / 2, top); ctx.lineTo(x - neckW / 2, shoulder);
      ctx.lineTo(x - half, bottom - s * 0.04); ctx.quadraticCurveTo(x - half, bottom, x - half + s * 0.05, bottom);
      ctx.lineTo(x + half - s * 0.05, bottom); ctx.quadraticCurveTo(x + half, bottom, x + half, bottom - s * 0.04);
      ctx.lineTo(x + neckW / 2, shoulder); ctx.lineTo(x + neckW / 2, top); ctx.closePath();
    };
    body(); ctx.fillStyle = 'rgba(225,245,254,0.9)'; ctx.fill();
    ctx.save(); body(); ctx.clip();
    ctx.fillStyle = '#9575cd'; ctx.fillRect(x - half, y + s * 0.1, half * 2, s * 0.4);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; circle(x - s * 0.1, y + s * 0.22, s * 0.04); ctx.fill(); circle(x + s * 0.08, y + s * 0.3, s * 0.03); ctx.fill();
    ctx.restore();
    body(); ctx.strokeStyle = '#4527a0'; ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.lineJoin = 'round'; ctx.stroke();
    rr(x - neckW / 2 - s * 0.03, top - s * 0.04, neckW + s * 0.06, s * 0.06, s * 0.02); fs('#b39ddb', '#4527a0', s);
  },
  test_tube(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.35);
    const w = s * 0.22, h = s * 0.8;
    const tube = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-w / 2, h / 2 - w / 2);
      ctx.arc(0, h / 2 - w / 2, w / 2, Math.PI, 0, true);
      ctx.lineTo(w / 2, -h / 2); ctx.closePath();
    };
    tube(); ctx.fillStyle = 'rgba(225,245,254,0.9)'; ctx.fill();
    ctx.save(); tube(); ctx.clip(); ctx.fillStyle = '#26a69a'; ctx.fillRect(-w, 0, w * 2, h); ctx.restore();
    tube(); ctx.strokeStyle = '#00695c'; ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.stroke();
    rr(-w / 2 - s * 0.04, -h / 2 - s * 0.03, w + s * 0.08, s * 0.07, s * 0.02); fs('#80cbc4', '#00695c', s);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-w * 0.3, -h * 0.35, w * 0.18, h * 0.5);
    ctx.restore();
  },
  beaker(x, y, s) {
    const w = s * 0.62, h = s * 0.72, x0 = x - w / 2, y0 = y - h / 2 + s * 0.02;
    const cup = () => {
      ctx.beginPath();
      ctx.moveTo(x0 - s * 0.06, y0); ctx.lineTo(x0, y0 + s * 0.05); ctx.lineTo(x0, y0 + h - s * 0.05);
      ctx.quadraticCurveTo(x0, y0 + h, x0 + s * 0.05, y0 + h); ctx.lineTo(x0 + w - s * 0.05, y0 + h);
      ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w, y0 + h - s * 0.05); ctx.lineTo(x0 + w, y0); ctx.closePath();
    };
    cup(); ctx.fillStyle = 'rgba(225,245,254,0.9)'; ctx.fill();
    ctx.save(); cup(); ctx.clip(); ctx.fillStyle = '#4fc3f7'; ctx.fillRect(x0 - s * 0.1, y0 + h * 0.45, w + s * 0.2, h); ctx.restore();
    cup(); ctx.strokeStyle = '#01579b'; ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = '#01579b'; ctx.lineWidth = Math.max(1, s * 0.03);
    for (let i = 1; i <= 3; i++) line(x0 + w - s * 0.16, y0 + h * 0.22 * i, x0 + w - s * 0.02, y0 + h * 0.22 * i);
  },
  magnet(x, y, s) {
    const R = s * 0.32, r = s * 0.13, cy = y - s * 0.02;
    ctx.beginPath();
    ctx.arc(x, cy, R, Math.PI, 0, true);
    ctx.lineTo(x + R, cy - s * 0.28); ctx.lineTo(x + r, cy - s * 0.28); ctx.lineTo(x + r, cy);
    ctx.arc(x, cy, r, 0, Math.PI, false);
    ctx.lineTo(x - r, cy - s * 0.28); ctx.lineTo(x - R, cy - s * 0.28); ctx.closePath();
    fs('#e53935', '#8e1b18', s);
    rr(x - R, cy - s * 0.42, R - r, s * 0.15, s * 0.02); fs('#eceff1', '#607d8b', s);
    rr(x + r, cy - s * 0.42, R - r, s * 0.15, s * 0.02); fs('#eceff1', '#607d8b', s);
    gloss(x - s * 0.2, cy + s * 0.12, s * 0.05, s * 0.09, 0.6);
  },
  gear(x, y, s) {
    const teeth = 8, R = s * 0.44, r = s * 0.33;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = i * Math.PI / teeth, a1 = (i + 1) * Math.PI / teeth;
      const rad = i % 2 ? r : R;
      ctx.lineTo(x + Math.cos(a0 + 0.08) * rad, y + Math.sin(a0 + 0.08) * rad);
      ctx.lineTo(x + Math.cos(a1 - 0.08) * rad, y + Math.sin(a1 - 0.08) * rad);
    }
    ctx.closePath(); fs('#90a4ae', '#37474f', s);
    circle(x, y, s * 0.13); fs('#eceff1', '#37474f', s);
    gloss(x - s * 0.18, y - s * 0.18, s * 0.07, s * 0.04);
  },
  battery(x, y, s) {
    const w = s * 0.42, h = s * 0.74;
    rr(x - s * 0.08, y - h / 2 - s * 0.07, s * 0.16, s * 0.09, s * 0.02); fs('#b0bec5', '#455a64', s);
    rr(x - w / 2, y - h / 2, w, h, s * 0.06); fs('#37474f', '#212121', s);
    ctx.fillStyle = '#66bb6a'; rr(x - w / 2 + s * 0.05, y - h * 0.12, w - s * 0.1, h * 0.58, s * 0.03); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.lineCap = 'round';
    line(x - s * 0.08, y - h * 0.3, x + s * 0.08, y - h * 0.3); line(x, y - h * 0.3 - s * 0.08, x, y - h * 0.3 + s * 0.08);
  },
  bulb(x, y, s) {
    ctx.fillStyle = 'rgba(255,241,118,0.35)'; circle(x, y - s * 0.1, s * 0.44); ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - s * 0.1, s * 0.28, Math.PI * 0.8, Math.PI * 2.2);
    ctx.lineTo(x + s * 0.12, y + s * 0.22); ctx.lineTo(x - s * 0.12, y + s * 0.22); ctx.closePath();
    fs('#fff176', '#f9a825', s);
    ctx.strokeStyle = '#f57f17'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.moveTo(x - s * 0.07, y + s * 0.16); ctx.lineTo(x - s * 0.05, y - s * 0.06); ctx.lineTo(x, y - s * 0.12);
    ctx.lineTo(x + s * 0.05, y - s * 0.06); ctx.lineTo(x + s * 0.07, y + s * 0.16); ctx.stroke();
    rr(x - s * 0.13, y + s * 0.22, s * 0.26, s * 0.16, s * 0.03); fs('#b0bec5', '#455a64', s);
    ctx.strokeStyle = '#455a64'; line(x - s * 0.13, y + s * 0.28, x + s * 0.13, y + s * 0.28); line(x - s * 0.13, y + s * 0.33, x + s * 0.13, y + s * 0.33);
    gloss(x - s * 0.12, y - s * 0.2, s * 0.05, s * 0.08, 0.4);
  },
  atom(x, y, s) {
    ctx.strokeStyle = '#ad1457'; ctx.lineWidth = Math.max(1.5, s * 0.05);
    for (let i = 0; i < 3; i++) { ellipse(x, y, s * 0.44, s * 0.16, i * Math.PI / 3); ctx.stroke(); }
    circle(x, y, s * 0.1); fs('#ec407a', '#880e4f', s);
    ctx.fillStyle = '#1e88e5';
    for (let i = 0; i < 3; i++) {
      const rot = i * Math.PI / 3, side = i === 1 ? -1 : 1;   // электрон на конце каждой орбиты
      circle(x + Math.cos(rot) * s * 0.44 * side, y + Math.sin(rot) * s * 0.44 * side, s * 0.05); ctx.fill();
    }
  },
};
