/* Движение персонажа сверху (top-down), столкновения с прямоугольными
   препятствиями, границы мира и стопка предметов в руках (CarryStack). */

import { approach, clamp } from '../core/utils.js';

/** Объединяет клавиатуру и джойстик в один вектор длиной ≤ 1. */
export function readMoveVector(keyboard, joystick) {
  const k = keyboard ? keyboard.moveVector() : { x: 0, y: 0 };
  const j = joystick ? joystick : { x: 0, y: 0 };
  let x = k.x + j.x, y = k.y + j.y;
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  return { x, y };
}

export class PlayerController {
  constructor(cfg = {}) {
    this.cfg = Object.assign({ speed: 340, accel: 2600, radius: 22 }, cfg);
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.fx = 0; this.fy = 1;
    this.walkT = 0; this.moving = false; this.bounce = 0;
  }

  setPosition(x, y) { this.x = x; this.y = y; this.vx = 0; this.vy = 0; }
  stop() { this.vx = 0; this.vy = 0; this.moving = false; }
  kick() { this.bounce = 1; }

  /**
   * @param {number} dt
   * @param {{x:number,y:number}} input  вектор движения
   * @param {{obstacles?: Array<{x,y,w,h}>, bounds?: {minX,maxX,minY,maxY}}} world
   */
  update(dt, input, world = {}) {
    const cfg = this.cfg;
    const step = cfg.accel * dt;
    this.vx = approach(this.vx, input.x * cfg.speed, step);
    this.vy = approach(this.vy, input.y * cfg.speed, step);
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const r = cfg.radius;
    for (const o of world.obstacles || []) {
      const cx = clamp(this.x, o.x, o.x + o.w), cy = clamp(this.y, o.y, o.y + o.h);
      const dx = this.x - cx, dy = this.y - cy;
      const d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d > 0.0001) { this.x += dx / d * (r - d); this.y += dy / d * (r - d); }
      else {
        const left = this.x - o.x, right = o.x + o.w - this.x, top = this.y - o.y, bottom = o.y + o.h - this.y;
        const m = Math.min(left, right, top, bottom);
        if (m === left) this.x = o.x - r; else if (m === right) this.x = o.x + o.w + r;
        else if (m === top) this.y = o.y - r; else this.y = o.y + o.h + r;
      }
    }
    const b = world.bounds;
    if (b) {
      this.x = clamp(this.x, b.minX, b.maxX);
      this.y = clamp(this.y, b.minY, b.maxY);
    }

    const sp = Math.hypot(this.vx, this.vy);
    this.moving = sp > 30;
    if (this.moving) {
      this.walkT += dt * (sp / cfg.speed);
      this.fx = this.vx / sp; this.fy = this.vy / sp;
    }
    this.bounce = approach(this.bounce, 0, dt * 5);
  }
}

/** Стопка предметов в руках: до capacity штук, по умолчанию только одного вида. */
export class CarryStack {
  constructor(capacity = 5, { singleType = true } = {}) {
    this.capacity = capacity;
    this.singleType = singleType;
    this.items = [];
    this.source = null;   // откуда взяты предметы (решает механика: 'pallet', 'zone' …)
  }
  get count() { return this.items.length; }
  get type() { return this.items[0] || null; }
  get isEmpty() { return this.items.length === 0; }
  get isFull() { return this.items.length >= this.capacity; }
  canAccept(item) {
    if (this.isFull) return false;
    return !this.singleType || this.isEmpty || this.type.id === item.id;
  }
  push(item, source) {
    if (!this.canAccept(item)) return false;
    if (this.isEmpty) this.source = source || null;
    this.items.push(item);
    return true;
  }
  pop() {
    const it = this.items.pop() || null;
    if (this.isEmpty) this.source = null;
    return it;
  }
  clear() { const all = this.items; this.items = []; this.source = null; return all; }
}
