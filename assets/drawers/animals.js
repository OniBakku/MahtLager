/* Тема «Животные» (у иконок животных глаза есть — правило «без лица» касается только героя).
   Каждая функция рисует иконку в квадрате размера s с центром (x, y). */

/* eslint-disable no-unused-vars */
import { ctx, rr, circle, ellipse, poly, tri, line, fs, gloss, dotEyes, blobOutline, drawStar, lerp } from './draw_utils.js';

export const ANIMAL_ICONS = {
  cat(x, y, s) {
    const c = '#ffb74d', d = '#e65100';
    tri(x - s * 0.36, y - s * 0.04, x - s * 0.3, y - s * 0.44, x - s * 0.04, y - s * 0.24); fs(c, d, s);
    tri(x + s * 0.36, y - s * 0.04, x + s * 0.3, y - s * 0.44, x + s * 0.04, y - s * 0.24); fs(c, d, s);
    ctx.fillStyle = '#f8bbd0';
    tri(x - s * 0.29, y - s * 0.12, x - s * 0.27, y - s * 0.34, x - s * 0.12, y - s * 0.22); ctx.fill();
    tri(x + s * 0.29, y - s * 0.12, x + s * 0.27, y - s * 0.34, x + s * 0.12, y - s * 0.22); ctx.fill();
    ellipse(x, y + s * 0.06, s * 0.37, s * 0.31); fs(c, d, s);
    ctx.strokeStyle = '#ef6c00'; ctx.lineWidth = Math.max(1.2, s * 0.04); ctx.lineCap = 'round';
    line(x, y - s * 0.22, x, y - s * 0.13); line(x - s * 0.09, y - s * 0.2, x - s * 0.08, y - s * 0.13); line(x + s * 0.09, y - s * 0.2, x + s * 0.08, y - s * 0.13);
    dotEyes(x - s * 0.13, y + s * 0.02, x + s * 0.13, y + s * 0.02, s * 0.048);
    ctx.fillStyle = '#ec407a'; tri(x - s * 0.04, y + s * 0.1, x + s * 0.04, y + s * 0.1, x, y + s * 0.15); ctx.fill();
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = Math.max(1, s * 0.02);
    line(x - s * 0.1, y + s * 0.15, x - s * 0.4, y + s * 0.1); line(x - s * 0.1, y + s * 0.18, x - s * 0.4, y + s * 0.22);
    line(x + s * 0.1, y + s * 0.15, x + s * 0.4, y + s * 0.1); line(x + s * 0.1, y + s * 0.18, x + s * 0.4, y + s * 0.22);
  },
  dog(x, y, s) {
    ellipse(x, y + s * 0.02, s * 0.32, s * 0.34); fs('#d7b899', '#6d4c41', s);
    ellipse(x - s * 0.3, y + s * 0.04, s * 0.1, s * 0.24, 0.25); fs('#6d4c41', '#4e342e', s);
    ellipse(x + s * 0.3, y + s * 0.04, s * 0.1, s * 0.24, -0.25); fs('#6d4c41', '#4e342e', s);
    ctx.fillStyle = '#a1887f'; ellipse(x + s * 0.13, y - s * 0.1, s * 0.1, s * 0.08); ctx.fill();
    ctx.fillStyle = '#fff8f0'; ellipse(x, y + s * 0.18, s * 0.17, s * 0.12); ctx.fill();
    ctx.fillStyle = '#212121'; ellipse(x, y + s * 0.11, s * 0.07, s * 0.05); ctx.fill();
    ctx.strokeStyle = '#212121'; ctx.lineWidth = Math.max(1, s * 0.025); line(x, y + s * 0.15, x, y + s * 0.22);
    dotEyes(x - s * 0.12, y - s * 0.06, x + s * 0.12, y - s * 0.06, s * 0.045);
  },
  rabbit(x, y, s) {
    [[-1, -0.12], [1, 0.12]].forEach(([sg, rot]) => {
      ellipse(x + sg * s * 0.11, y - s * 0.24, s * 0.08, s * 0.22, rot); fs('#f5f5f5', '#90a4ae', s);
      ctx.fillStyle = '#f8bbd0'; ellipse(x + sg * s * 0.11, y - s * 0.22, s * 0.04, s * 0.15, rot); ctx.fill();
    });
    ellipse(x, y + s * 0.14, s * 0.31, s * 0.27); fs('#f5f5f5', '#90a4ae', s);
    dotEyes(x - s * 0.11, y + s * 0.09, x + s * 0.11, y + s * 0.09, s * 0.042);
    ctx.fillStyle = '#ec407a'; ellipse(x, y + s * 0.2, s * 0.04, s * 0.03); ctx.fill();
    ctx.fillStyle = 'rgba(236,64,122,0.25)'; circle(x - s * 0.19, y + s * 0.22, s * 0.05); ctx.fill(); circle(x + s * 0.19, y + s * 0.22, s * 0.05); ctx.fill();
  },
  bear(x, y, s) {
    [-1, 1].forEach(sg => {
      circle(x + sg * s * 0.25, y - s * 0.2, s * 0.12); fs('#8d6e63', '#4e342e', s);
      ctx.fillStyle = '#d7ccc8'; circle(x + sg * s * 0.25, y - s * 0.2, s * 0.06); ctx.fill();
    });
    circle(x, y + s * 0.05, s * 0.34); fs('#8d6e63', '#4e342e', s);
    ctx.fillStyle = '#d7ccc8'; ellipse(x, y + s * 0.18, s * 0.16, s * 0.12); ctx.fill();
    ctx.fillStyle = '#3e2723'; ellipse(x, y + s * 0.13, s * 0.07, s * 0.05); ctx.fill();
    dotEyes(x - s * 0.13, y - s * 0.02, x + s * 0.13, y - s * 0.02, s * 0.045);
  },
  fox(x, y, s) {
    [-1, 1].forEach(sg => {
      const ax = x + sg * s * 0.3, ay = y - s * 0.44, bx = x + sg * s * 0.38, by = y - s * 0.1, cx = x + sg * s * 0.08, cy = y - s * 0.2;
      tri(bx, by, ax, ay, cx, cy); fs('#ff7043', '#bf360c', s);
      ctx.fillStyle = '#4e342e'; tri(ax, ay, lerp(ax, bx, 0.38), lerp(ay, by, 0.38), lerp(ax, cx, 0.38), lerp(ay, cy, 0.38)); ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(x - s * 0.42, y - s * 0.14);
    ctx.quadraticCurveTo(x, y - s * 0.3, x + s * 0.42, y - s * 0.14);
    ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.2, x, y + s * 0.38);
    ctx.quadraticCurveTo(x - s * 0.3, y + s * 0.2, x - s * 0.42, y - s * 0.14);
    ctx.closePath(); fs('#ff7043', '#bf360c', s);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.37, y - s * 0.04);
    ctx.quadraticCurveTo(x - s * 0.12, y + s * 0.0, x, y + s * 0.12);
    ctx.quadraticCurveTo(x + s * 0.12, y + s * 0.0, x + s * 0.37, y - s * 0.04);
    ctx.quadraticCurveTo(x + s * 0.26, y + s * 0.22, x, y + s * 0.36);
    ctx.quadraticCurveTo(x - s * 0.26, y + s * 0.22, x - s * 0.37, y - s * 0.04);
    ctx.closePath(); ctx.fillStyle = '#fff3e0'; ctx.fill();
    ctx.fillStyle = '#212121'; circle(x, y + s * 0.33, s * 0.045); ctx.fill();
    dotEyes(x - s * 0.14, y - s * 0.07, x + s * 0.14, y - s * 0.07, s * 0.045);
  },
  owl(x, y, s) {
    ctx.fillStyle = '#5d4037';
    tri(x - s * 0.3, y - s * 0.2, x - s * 0.32, y - s * 0.44, x - s * 0.1, y - s * 0.3); ctx.fill();
    tri(x + s * 0.3, y - s * 0.2, x + s * 0.32, y - s * 0.44, x + s * 0.1, y - s * 0.3); ctx.fill();
    ellipse(x, y + s * 0.04, s * 0.32, s * 0.4); fs('#8d6e63', '#4e342e', s);
    ctx.fillStyle = '#d7ccc8'; ellipse(x, y + s * 0.2, s * 0.19, s * 0.21); ctx.fill();
    [-1, 1].forEach(sg => {
      circle(x + sg * s * 0.13, y - s * 0.1, s * 0.12); fs('#ffffff', '#ff8f00', s);
      ctx.fillStyle = '#212121'; circle(x + sg * s * 0.13, y - s * 0.1, s * 0.055); ctx.fill();
    });
    ctx.fillStyle = '#ffa000'; tri(x - s * 0.05, y + s * 0.0, x + s * 0.05, y + s * 0.0, x, y + s * 0.1); ctx.fill();
  },
  frog(x, y, s) {
    circle(x - s * 0.19, y - s * 0.18, s * 0.13); fs('#66bb6a', '#2e7d32', s);
    circle(x + s * 0.19, y - s * 0.18, s * 0.13); fs('#66bb6a', '#2e7d32', s);
    ellipse(x, y + s * 0.08, s * 0.43, s * 0.28); fs('#66bb6a', '#2e7d32', s);
    [-1, 1].forEach(sg => {
      ctx.fillStyle = '#fff'; circle(x + sg * s * 0.19, y - s * 0.19, s * 0.08); ctx.fill();
      ctx.fillStyle = '#212121'; circle(x + sg * s * 0.19, y - s * 0.18, s * 0.045); ctx.fill();
    });
    ctx.strokeStyle = '#1b5e20'; ctx.lineWidth = Math.max(1.2, s * 0.035); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y + s * 0.02, s * 0.2, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    ctx.fillStyle = 'rgba(236,64,122,0.3)'; circle(x - s * 0.28, y + s * 0.12, s * 0.05); ctx.fill(); circle(x + s * 0.28, y + s * 0.12, s * 0.05); ctx.fill();
  },
  fish(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x + s * 0.18, y); ctx.lineTo(x + s * 0.46, y - s * 0.22); ctx.lineTo(x + s * 0.4, y); ctx.lineTo(x + s * 0.46, y + s * 0.22); ctx.closePath();
    fs('#0288d1', '#01579b', s);
    ctx.beginPath(); ctx.moveTo(x - s * 0.12, y - s * 0.17); ctx.quadraticCurveTo(x + s * 0.04, y - s * 0.36, x + s * 0.16, y - s * 0.12); ctx.closePath();
    fs('#0288d1', '#01579b', s);
    ellipse(x - s * 0.06, y, s * 0.32, s * 0.21); fs('#29b6f6', '#0277bd', s);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.beginPath(); ctx.arc(x + s * 0.0, y, s * 0.12, Math.PI * 0.65, Math.PI * 1.35); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + s * 0.12, y, s * 0.12, Math.PI * 0.65, Math.PI * 1.35); ctx.stroke();
    ctx.fillStyle = '#fff'; circle(x - s * 0.24, y - s * 0.04, s * 0.06); ctx.fill();
    ctx.fillStyle = '#212121'; circle(x - s * 0.25, y - s * 0.04, s * 0.032); ctx.fill();
  },
};
