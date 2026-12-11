/* Иконки веток бонусных разделов (экстра-этапов): молния над волной, якорь с шестерёнкой,
   секундомер. Только отрисовка на Canvas 2D.

   drawExtraIcon(c, kind, cx, cy, size)   kind: 'storm' | 'anchor' | 'stopwatch' */

const INK = '#1E1B19';

function stroke(c, w, col = INK) { c.lineWidth = w; c.strokeStyle = col; c.stroke(); }

function storm(c, s) {
  // волна
  c.beginPath();
  c.moveTo(-0.46 * s, 0.22 * s);
  c.quadraticCurveTo(-0.32 * s, 0.06 * s, -0.18 * s, 0.22 * s);
  c.quadraticCurveTo(-0.04 * s, 0.38 * s, 0.1 * s, 0.22 * s);
  c.quadraticCurveTo(0.24 * s, 0.06 * s, 0.38 * s, 0.22 * s);
  c.lineTo(0.46 * s, 0.46 * s); c.lineTo(-0.46 * s, 0.46 * s); c.closePath();
  c.fillStyle = '#4FC3F7'; c.fill(); stroke(c, s * 0.05);
  c.beginPath(); c.moveTo(-0.36 * s, 0.32 * s); c.quadraticCurveTo(-0.26 * s, 0.24 * s, -0.16 * s, 0.32 * s); stroke(c, s * 0.035, '#FFFFFF');
  // молния
  c.beginPath();
  c.moveTo(0.06 * s, -0.48 * s); c.lineTo(-0.2 * s, -0.02 * s); c.lineTo(-0.02 * s, -0.02 * s);
  c.lineTo(-0.12 * s, 0.3 * s); c.lineTo(0.22 * s, -0.14 * s); c.lineTo(0.04 * s, -0.14 * s); c.lineTo(0.16 * s, -0.48 * s);
  c.closePath();
  c.fillStyle = '#FFD740'; c.fill(); stroke(c, s * 0.05);
}

function anchor(c, s) {
  // шестерёнка на заднем плане
  c.save(); c.translate(0.2 * s, -0.22 * s);
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, r = (i % 2 ? 0.2 : 0.26) * s;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath(); c.fillStyle = '#C9A15B'; c.fill(); stroke(c, s * 0.04);
  c.beginPath(); c.arc(0, 0, 0.08 * s, 0, Math.PI * 2); c.fillStyle = '#6B3B1C'; c.fill(); stroke(c, s * 0.03);
  c.restore();
  // якорь
  c.lineCap = 'round'; c.lineJoin = 'round';
  const draw = (w, col) => {
    c.beginPath(); c.arc(-0.08 * s, -0.36 * s, 0.08 * s, 0, Math.PI * 2); stroke(c, w, col);
    c.beginPath(); c.moveTo(-0.08 * s, -0.28 * s); c.lineTo(-0.08 * s, 0.38 * s); stroke(c, w, col);
    c.beginPath(); c.moveTo(-0.28 * s, -0.14 * s); c.lineTo(0.12 * s, -0.14 * s); stroke(c, w, col);
    c.beginPath(); c.moveTo(-0.42 * s, 0.1 * s); c.quadraticCurveTo(-0.36 * s, 0.42 * s, -0.08 * s, 0.4 * s);
    c.quadraticCurveTo(0.2 * s, 0.42 * s, 0.26 * s, 0.1 * s); stroke(c, w, col);
  };
  draw(s * 0.15, INK); draw(s * 0.085, '#E7EDF2');
}

function stopwatch(c, s) {
  c.lineCap = 'round';
  c.fillStyle = '#FFFFFF';
  c.fillRect(-0.08 * s, -0.5 * s, 0.16 * s, 0.1 * s);
  c.strokeStyle = INK; c.lineWidth = s * 0.04; c.strokeRect(-0.08 * s, -0.5 * s, 0.16 * s, 0.1 * s);
  c.beginPath(); c.moveTo(0.26 * s, -0.36 * s); c.lineTo(0.34 * s, -0.44 * s); stroke(c, s * 0.08);
  c.beginPath(); c.arc(0, 0.04 * s, 0.4 * s, 0, Math.PI * 2);
  c.fillStyle = '#FFFFFF'; c.fill(); stroke(c, s * 0.06);
  // сектор оставшегося времени
  c.beginPath(); c.moveTo(0, 0.04 * s); c.arc(0, 0.04 * s, 0.3 * s, -Math.PI / 2, Math.PI * 0.35); c.closePath();
  c.fillStyle = '#FFB74D'; c.fill();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    c.beginPath(); c.moveTo(Math.cos(a) * 0.3 * s, 0.04 * s + Math.sin(a) * 0.3 * s);
    c.lineTo(Math.cos(a) * 0.35 * s, 0.04 * s + Math.sin(a) * 0.35 * s); stroke(c, s * 0.03);
  }
  c.beginPath(); c.moveTo(0, 0.04 * s); c.lineTo(0.16 * s, -0.14 * s); stroke(c, s * 0.06, '#D84315');
  c.beginPath(); c.arc(0, 0.04 * s, 0.05 * s, 0, Math.PI * 2); c.fillStyle = INK; c.fill();
}

export function drawExtraIcon(c, kind, cx, cy, size) {
  c.save();
  c.translate(cx, cy);
  c.lineJoin = 'round';
  if (kind === 'storm') storm(c, size);
  else if (kind === 'anchor') anchor(c, size);
  else stopwatch(c, size);
  c.restore();
}
