/* Визуальные эффекты для Canvas-локаций: дым, конфетти, всплывающие надписи. */

import { ctx, useCtx, circle, font, textOutlined } from '../../assets/drawers/draw_utils.js';
import { clamp, pick } from '../core/utils.js';

const CONFETTI = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];

export class Effects {
  constructor() { this.particles = []; this.floaters = []; }

  clear() { this.particles = []; this.floaters = []; }

  puff(x, y, n, dark) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        type: 'smoke', x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 40,
        life: 0.8 + Math.random() * 0.5, max: 1.3, size: 10 + Math.random() * 10,
        color: dark ? '80,80,80' : '200,200,200',
      });
    }
  }

  confetti(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = 250 + Math.random() * 300;
      this.particles.push({
        type: 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1.4 + Math.random() * 0.6, max: 2, size: 6 + Math.random() * 6,
        color: pick(CONFETTI), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
      });
    }
  }

  floater(text, x, y, color, size) {
    this.floaters.push({ text, x, y, t: 0, color: color || '#fff', size: size || 40 });
  }

  update(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === 'confetti') { p.vy += 600 * dt; p.vx *= 0.99; p.rot += p.vr * dt; }
      else { p.size += dt * 18; p.vx *= 0.97; }
    }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter(f => f.t < 1.4);
  }

  drawParticles(c) {
    useCtx(c);
    for (const p of this.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      if (p.type === 'smoke') {
        ctx.fillStyle = 'rgba(' + p.color + ',' + (a * 0.55) + ')';
        circle(p.x, p.y, p.size); ctx.fill();
      } else {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, a * 2);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
    }
  }

  drawFloaters(c) {
    useCtx(c);
    for (const f of this.floaters) {
      const k = f.t / 1.4;
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
      ctx.font = font(f.size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      textOutlined(f.text, f.x, f.y - k * 60, f.color, 'rgba(0,0,0,0.55)', 7);
      ctx.restore();
    }
  }
}
