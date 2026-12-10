/* Общие примитивы рисования на Canvas 2D.
   Все отрисовщики рисуют в «текущий» контекст: вызовите useCtx(ctx) перед
   рисованием (функции drawIcon / drawCrate / drawHero / drawBadge делают это сами).
   `ctx` экспортируется как live-binding, поэтому код иконок пишет просто ctx.fill(). */

import { shade, lerp } from '../../js/core/utils.js';

export let ctx = null;
export function useCtx(c) { ctx = c; return c; }

export { shade, lerp };

export const FONT = '"Trebuchet MS", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const font = (size, weight) => (weight || 'bold') + ' ' + size + 'px ' + FONT;

export function rr(x, y, w, h, r) {
  if (typeof r === 'number') r = [r, r, r, r];
  const m = Math.min(w / 2, h / 2);
  const tl = Math.min(r[0], m), tr = Math.min(r[1], m), br = Math.min(r[2], m), bl = Math.min(r[3], m);
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br); ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl); ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}
export function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
export function ellipse(x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }
export function poly(x, y, r, n, rot) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + i * 2 * Math.PI / n;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}
export function tri(ax, ay, bx, by, cx, cy) { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); }
export function line(ax, ay, bx, by) { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }

export function textOutlined(text, x, y, fill, stroke, lw) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw || 6;
  ctx.strokeStyle = stroke || 'rgba(0,0,0,0.6)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
/** Подбирает размер шрифта, чтобы текст влез в maxW; возвращает итоговый размер. */
export function fitFont(text, maxW, size, weight) {
  ctx.font = font(size, weight);
  const w = ctx.measureText(text).width;
  if (w > maxW) { size = Math.max(10, Math.floor(size * maxW / w)); ctx.font = font(size, weight); }
  return size;
}
/** Разбивает текст на 1–2 строки. */
export function wrapLines(text, maxW, size, weight) {
  ctx.font = font(size, weight);
  if (ctx.measureText(text).width <= maxW) return [text];
  const words = text.split(' ');
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
    if (!best || w < best.w) best = { lines: [a, b], w };
  }
  return best ? best.lines : [text];
}

/* ---- помощники для иконок ---- */
export function fs(fill, stroke, s) {
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.lineJoin = 'round'; ctx.stroke(); }
}
export function gloss(x, y, rx, ry, rot) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ellipse(x, y, rx, ry, rot || -0.5); ctx.fill(); }
/** Глазки — только для иконок животных (у героя лица нет!). */
export function dotEyes(x1, y1, x2, y2, r) {
  ctx.fillStyle = '#212121'; circle(x1, y1, r); ctx.fill(); circle(x2, y2, r); ctx.fill();
  ctx.fillStyle = '#fff'; circle(x1 - r * 0.3, y1 - r * 0.35, r * 0.35); ctx.fill(); circle(x2 - r * 0.3, y2 - r * 0.35, r * 0.35); ctx.fill();
}
export function blobOutline(parts, x, y, s, fill, stroke) {
  const lw = Math.max(1.5, s * 0.045);
  ctx.fillStyle = stroke;
  parts.forEach(([dx, dy, r]) => { circle(x + dx * s, y + dy * s, r * s + lw); ctx.fill(); });
  ctx.fillStyle = fill;
  parts.forEach(([dx, dy, r]) => { circle(x + dx * s, y + dy * s, r * s); ctx.fill(); });
}

export function starPath(x, y, r, inner = 0.45, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / points, rad = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}
export function drawStar(x, y, r, fill, stroke) {
  starPath(x, y, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.lineJoin = 'round'; ctx.stroke(); }
}

export function hazardRect(x, y, w, h) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#f2c230'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#222';
  for (let i = -h - w; i < w + h; i += 16) {
    ctx.beginPath();
    ctx.moveTo(x + i, y); ctx.lineTo(x + i + 8, y); ctx.lineTo(x + i + 8 + h, y + h); ctx.lineTo(x + i + h, y + h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** Подготовить canvas под devicePixelRatio: логические размеры w×h. */
export function setupHiDPI(canvas, w, h) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return c;
}
