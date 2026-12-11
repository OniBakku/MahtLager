/* Главный герой: минималистичный человечек СТРОГО БЕЗ глаз, носа и рта.
   Голова — гладкий круг. Эмоции передаются только позой и значком рядом с головой
   (зелёная галочка / красный крестик).
   Одежду выбирает профессия: параметр `outfit` (комплекты — assets/drawers/outfits.js).

   drawHero(ctx, {
     x, y,               // точка между ступнями (тень)
     scale, time,
     moving, walkT, fx,  // ходьба и направление взгляда (−1..1 по горизонтали)
     bounce,             // 0..1 — подпрыгивание при действии
     mood,               // 'neutral' | 'happy' | 'angry' | 'wave'
     carry, carryMax,    // стопка предметов в руках
     carryBadge,         // необязательно: текст значка над ношей (по умолчанию «×n»; false — без значка)
     crateDrawer,        // необязательно: свой отрисовщик ящика (c, x, y, size, item, opts), по умолчанию drawCrate
     outfit,             // 'default' | 'warehouse' | 'architect' | 'scientist' | … (см. OUTFITS)
                         // или { helmet, suit, palette }; null / 'hidden' — герой не рисуется
   }) */

import { ctx, useCtx, rr, circle, ellipse, line, tri, font } from './draw_utils.js';
import { drawCrate } from './crate.js';
import { resolveOutfit, getPalette } from './outfits.js';

const SKIN = '#f7cda8';

export function drawHero(c, o) {
  const gear = resolveOutfit(o.outfit === undefined ? 'default' : o.outfit);
  if (!gear) return;   // профессия, где героя на экране нет
  useCtx(c);
  const time = o.time != null ? o.time : performance.now() / 1000;
  const pal = getPalette(gear.palette);
  const suit = gear.suit;
  const s = o.scale || 1;
  const angry = o.mood === 'angry', happy = o.mood === 'happy', wave = o.mood === 'wave';

  ctx.save();
  ctx.translate(o.x + (angry ? Math.sin(time * 45) * 2 : 0), o.y);
  ctx.scale(s, s);
  const step = o.moving ? Math.sin(o.walkT * 14) : 0;
  const idle = o.moving ? 0 : Math.sin(time * 2.2) * 0.8;
  const bob = (o.moving ? -Math.abs(Math.cos(o.walkT * 14)) * 3 : idle) - (o.bounce || 0) * 6 - (happy ? Math.abs(Math.sin(time * 8)) * 4 : 0);
  const fx = o.fx || 0;

  const pants = suit === 'space_suit' ? '#cfd8dc' : pal.pants;
  const shoes = suit === 'space_suit' ? pal.dark : '#3e2723';
  const armColor = suit === 'lab_coat' ? '#f5f7fa' : suit === 'space_suit' ? '#eceff1' : pal.main;

  // тень
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ellipse(0, 0, 24, 8); ctx.fill();

  // ноги
  ctx.fillStyle = pants;
  rr(-13, -30 + bob * 0.3 - Math.max(0, step) * 5, 11, 28, 4); ctx.fill();
  rr(2, -30 + bob * 0.3 - Math.max(0, -step) * 5, 11, 28, 4); ctx.fill();
  ctx.fillStyle = shoes;
  rr(-14, -6 - Math.max(0, step) * 5, 13, 7, 3); ctx.fill();
  rr(1, -6 - Math.max(0, -step) * 5, 13, 7, 3); ctx.fill();

  // туловище и костюм
  drawSuit(suit, pal, bob, pants);

  // руки
  ctx.lineCap = 'round'; ctx.lineWidth = 9;
  ctx.strokeStyle = armColor;
  const carrying = o.carry && o.carry.length;
  if (carrying) {
    line(-17, -58 + bob, -24, -102 + bob);
    line(17, -58 + bob, 24, -102 + bob);
  } else {
    let lhx = -24 + step * 5, lhy = -32 + bob, rhx = 24 - step * 5, rhy = -32 + bob;
    if (happy || wave) { rhx = 30 + Math.sin(time * 14) * 8; rhy = -102 + bob; }   // машет рукой
    if (angry) { lhx = -14; lhy = -44 + bob; rhx = 14; rhy = -44 + bob; }          // руки «в боки»
    line(-18, -58 + bob, lhx, lhy + 2);
    line(18, -58 + bob, rhx, rhy + 2);
    ctx.fillStyle = suit === 'space_suit' ? pal.dark : SKIN;
    circle(lhx, lhy, 5); ctx.fill(); circle(rhx, rhy, 5); ctx.fill();
  }

  // гладкая голова без черт лица
  const hy = -80 + bob;
  ctx.fillStyle = SKIN; circle(0, hy, 17); ctx.fill();
  ctx.save(); circle(0, hy, 17); ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.10)'; circle(7, hy + 8, 17); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1.5; circle(0, hy, 17); ctx.stroke();

  drawHelmet(gear.helmet, pal, hy, fx, time);

  // стопка предметов в руках
  if (carrying) {
    const n = o.carry.length;
    const sway = o.moving ? Math.sin(o.walkT * 7) : 0;
    const crate = o.crateDrawer || drawCrate;
    o.carry.forEach((it, i) => {
      crate(c,-5 + i * 4 + sway * i * 1.2, -124 + bob - i * 15, 44, it, { depth: 10, noShadow: i > 0 });
    });
    useCtx(c);
    ctx.fillStyle = suit === 'space_suit' ? pal.dark : SKIN;
    circle(-24, -104 + bob, 6); ctx.fill(); circle(24, -104 + bob, 6); ctx.fill();
    const badge = o.carryBadge === undefined ? '×' + n : o.carryBadge;
    const full = o.carryMax && n >= o.carryMax;
    if (badge) {
      const bs = 1 + (o.bounce || 0) * 0.35;
      ctx.save();
      ctx.translate(40, -118 + bob); ctx.scale(bs, bs);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(-19, -13, 42, 30, 15); ctx.fill();
      ctx.fillStyle = full ? '#e53935' : '#2b3a55'; rr(-21, -16, 42, 30, 15); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = font(19); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(badge), 0, 0);
      ctx.restore();
    }
  }

  // эмоция: значок рядом с головой (лица у героя нет)
  if (happy || angry) {
    const sc = 1 + Math.sin(time * 8) * 0.06;
    ctx.save();
    ctx.translate(-44, hy - 12 + Math.sin(time * 5) * 3); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; circle(2, 3, 19); ctx.fill();
    ctx.fillStyle = happy ? '#2e9d48' : '#e53935'; circle(0, 0, 19); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (happy) { ctx.moveTo(-8, 0); ctx.lineTo(-2, 7); ctx.lineTo(9, -7); }
    else { ctx.moveTo(-7, -7); ctx.lineTo(7, 7); ctx.moveTo(7, -7); ctx.lineTo(-7, 7); }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSuit(suit, pal, bob, pants) {
  const top = -64 + bob;
  switch (suit) {
    case 'vest':
      ctx.fillStyle = pal.main; rr(-19, top, 38, 38, 11); ctx.fill();
      ctx.fillStyle = '#eceff1'; ctx.fillRect(-19, top + 14, 38, 5); ctx.fillRect(-19, top + 26, 38, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(-1, top, 2, 38);
      break;
    case 'overalls':
      ctx.fillStyle = pal.main; rr(-19, top, 38, 38, 11); ctx.fill();
      ctx.fillStyle = pants; ctx.fillRect(-12, top, 6, 30); ctx.fillRect(6, top, 6, 30);
      rr(-14, top + 20, 28, 18, 4); ctx.fill();
      ctx.fillStyle = pal.accent; circle(-9, top + 4, 2); ctx.fill(); circle(9, top + 4, 2); ctx.fill();
      break;
    case 'scout': {
      ctx.fillStyle = pal.main; rr(-19, top, 38, 38, 11); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(-15, top + 14, 10, 9, 2); ctx.fill(); rr(5, top + 14, 10, 9, 2); ctx.fill();
      ctx.fillStyle = pal.accent === '#ffffff' ? '#fdd835' : pal.accent;
      tri(-14, top + 1, 14, top + 1, 0, top + 20); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#8d6e63'; circle(0, top + 9, 3.5); ctx.fill();
      ctx.fillStyle = pants; ctx.fillRect(-19, top + 32, 38, 6);
      break;
    }
    case 'lab_coat':
      ctx.fillStyle = '#f5f7fa'; rr(-21, top, 42, 50, 10); ctx.fill();
      ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = pal.main; tri(-8, top, 8, top, 0, top + 14); ctx.fill();
      ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 2; line(0, top + 14, 0, top + 50);
      ctx.fillStyle = pal.dark; circle(-4, top + 22, 2); ctx.fill(); circle(-4, top + 33, 2); ctx.fill();
      ctx.fillStyle = pal.main; ctx.fillRect(8, top + 16, 8, 3);
      break;
    case 'space_suit':
      ctx.fillStyle = '#eceff1'; rr(-21, top - 2, 42, 42, 13); ctx.fill();
      ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = pal.main; rr(-11, top + 8, 22, 15, 4); ctx.fill();
      ctx.fillStyle = '#76ff03'; circle(-5, top + 15, 2.5); ctx.fill();
      ctx.fillStyle = '#ff1744'; circle(1, top + 15, 2.5); ctx.fill();
      ctx.fillStyle = '#ffea00'; circle(7, top + 15, 2.5); ctx.fill();
      ctx.fillStyle = pal.dark; ctx.fillRect(-21, top + 30, 42, 6);
      break;
    case 'office':   // рубашка, пиджак и галстук: бухгалтер, программист, учитель, архитектор
      ctx.fillStyle = '#f5f7fa'; rr(-19, top, 38, 38, 11); ctx.fill();
      ctx.fillStyle = pal.main; rr(-19, top, 12, 38, 6); ctx.fill(); rr(7, top, 12, 38, 6); ctx.fill();
      ctx.fillStyle = pal.accent === '#ffffff' ? '#e53935' : pal.accent;
      tri(-4, top + 1, 4, top + 1, 0, top + 6); ctx.fill();
      tri(-3.5, top + 5, 3.5, top + 5, 0, top + 25); ctx.fill();
      ctx.fillStyle = pants; ctx.fillRect(-19, top + 33, 38, 5);
      break;
    default: // 'shirt'
      ctx.fillStyle = pal.main; rr(-19, top, 38, 38, 11); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(-19, top + 30, 38, 3);
  }
}

function drawHelmet(helmet, pal, hy, fx, time) {
  switch (helmet) {
    case 'hard_hat':
    case 'hard_hat_white': {
      const [shell, edge, brim, ridge] = helmet === 'hard_hat_white'
        ? ['#f5f7fa', '#9e9e9e', '#ffffff', '#e0e0e0']
        : ['#ffcc00', '#c79a00', '#ffd740', '#e6b800'];
      ctx.fillStyle = shell;
      ctx.beginPath(); ctx.arc(0, hy - 4, 19, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = brim; ellipse(fx * 3, hy - 4, 24, 5); ctx.fill();
      ctx.strokeStyle = edge; ctx.stroke();
      ctx.fillStyle = ridge; ctx.fillRect(-3, hy - 23, 6, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ellipse(-8, hy - 14, 5, 3, -0.5); ctx.fill();
      break;
    }
    case 'cap':
      ctx.fillStyle = pal.dark;
      ctx.beginPath(); ctx.arc(0, hy - 5, 17.5, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.main; rr(-4 + fx * 6, hy - 8, 26, 7, 3); ctx.fill();
      ctx.fillStyle = '#fff'; circle(0, hy - 14, 3); ctx.fill();
      break;
    case 'straw_hat':   // соломенная шляпа фермера: широкие поля и лента, лицо не изображается
      ctx.fillStyle = '#E9C46A'; ellipse(fx * 2, hy - 7, 32, 8); ctx.fill();
      ctx.strokeStyle = '#B98B2E'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#F2D27E';
      ctx.beginPath(); ctx.moveTo(-15, hy - 8); ctx.quadraticCurveTo(-14, hy - 27, 0, hy - 27); ctx.quadraticCurveTo(14, hy - 27, 15, hy - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#B98B2E'; ctx.stroke();
      ctx.fillStyle = pal.main; ctx.fillRect(-15, hy - 13, 30, 5);
      ctx.strokeStyle = 'rgba(150,110,40,0.45)'; ctx.lineWidth = 1;
      for (let i = -22; i <= 22; i += 7) line(i, hy - 10, i * 1.2, hy - 4);
      break;
    case 'beanie':
      ctx.fillStyle = pal.main;
      ctx.beginPath(); ctx.arc(0, hy - 3, 18.5, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1.5;
      for (let i = -12; i <= 12; i += 6) line(i, hy - 18 + Math.abs(i) * 0.4, i, hy - 6);
      ctx.fillStyle = pal.dark; rr(-19, hy - 8, 38, 8, 4); ctx.fill();
      ctx.fillStyle = pal.accent; circle(0, hy - 23, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.stroke();
      break;
    case 'scout_hat':
      ctx.fillStyle = '#8d6e63'; ellipse(fx * 2, hy - 6, 30, 7); ctx.fill();
      ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#a1887f';
      ctx.beginPath(); ctx.moveTo(-14, hy - 7); ctx.lineTo(-10, hy - 24); ctx.lineTo(-3, hy - 20); ctx.lineTo(0, hy - 27);
      ctx.lineTo(3, hy - 20); ctx.lineTo(10, hy - 24); ctx.lineTo(14, hy - 7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5d4037'; ctx.stroke();
      ctx.fillStyle = pal.main; ctx.fillRect(-14, hy - 12, 28, 5);
      break;
    case 'space_helmet': {
      ctx.fillStyle = pal.dark; rr(-17, hy + 13, 34, 7, 3); ctx.fill();
      ctx.fillStyle = 'rgba(179,229,252,0.35)'; circle(0, hy - 1, 25); ctx.fill();
      ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, hy - 1, 19, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
      ctx.fillStyle = '#90a4ae'; ctx.fillRect(-2, hy - 33, 4, 8);
      ctx.fillStyle = '#ff5252'; circle(0, hy - 34, 3); ctx.fill();
      break;
    }
    default: break; // 'none'
  }
}
