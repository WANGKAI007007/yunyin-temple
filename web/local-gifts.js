// All dimensions below are in metres. The altar top, sand and standing lamps
// are part of halls.js. Only the objects added by the visitor are painted here.
import { altarProjection, oilFire, incenseTip } from './offerings.js';
import { byView } from './precinct.js';

const { sin, cos, PI, abs, min, max } = Math;
function oval(g, x, y, w, h, paint, a = 0) {
  g.fillStyle = paint;
  g.beginPath();
  g.ellipse(x, y, w, h, a, 0, 2 * PI);
  g.fill();
}
function shade(gradient, colors) {
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}
function brass(g, r) {
  return shade(g.createLinearGradient(-r, 0, r, 0), [
    '#78431b',
    '#ffdd83',
    '#bd6927',
    '#874117',
    '#ffd36e',
  ]);
}
function halo(g, x, y, r, color) {
  oval(
    g,
    x,
    y,
    r,
    r,
    shade(g.createRadialGradient(x, y, 0, x, y, r), [
      color,
      color.slice(0, 7) + '22',
      color.slice(0, 7) + '00',
    ])
  );
}
function dish(g, r, light = null) {
  if (light !== null) {
    g.save();
    g.scale(1, 0.188);
    halo(g, 0, 0.036, r * 2.65, '#ff922b43');
    halo(g, 0, 0.07, r * 1.9, '#ffd07550');
    g.restore();
  }
  oval(g, 0.014, 0, r * 1.15, r * 0.24, '#250e0bb0');
  oval(g, 0, -0.021, r, r * 0.26, brass(g, r));
  oval(g, 0, -0.033, r, r * 0.2, '#ffe6a0');
  oval(g, 0, -0.032, r * 0.91, r * 0.16, '#80411d');
  if (light !== null) {
    const glint = 0.006 * sin(5.1 * light);
    const oil = shade(g.createLinearGradient(-r, 0, r, 0), [
      '#54291a',
      '#ad5a18',
      '#ffe084',
      '#bf611a',
      '#592814',
    ]);
    oval(g, 0, -0.032, r * 0.91, r * 0.15, oil);
    oval(g, glint, -0.031, r * 0.096, r * 0.119, '#fff599db');
    oval(g, glint * 0.35, -0.015, r * 0.235, 0.0026, '#fffbc0');
    oval(g, glint * 0.2, -0.011, r * 0.085, 0.0034, '#ff9d38');
  }
}

function flame(g, t) {
  const h = 0.203 + 0.012 * sin(5.8 * t) + 0.008 * cos(14 * t);
  const drift = 0.019 * sin(5.1 * t) + 0.006 * sin(12.5 * t);
  halo(g, 0, -0.08, 0.362, '#ff932959');
  halo(g, 0, -0.06, 0.154, '#ffb440a6');
  oval(g, 0, 0, 0.067, 0.012, '#ffcd6d');
  oval(g, 0, 0, 0.029, 0.008, '#ffefa5');
  oilFire(g, 0, 0, 0.034, h, drift, t, 0);
}
function fruit(g, n) {
  const apple = n === 0,
    peach = n === 2;
  const colors = [
    ['#ffc18b', '#f64b26', '#bc1b10', '#660d09'],
    ['#fff48e', '#ffad19', '#ed6110', '#993114'],
    ['#fff9d9', '#ffd3a9', '#fe8986', '#ce505d'],
  ][n];
  dish(g, 0.156);
  g.translate(0, -0.147);
  const skin = shade(g.createRadialGradient(-0.052, -0.066, 0.002, 0, 0, 0.151), colors);
  if (apple) {
    g.fillStyle = skin;
    g.beginPath();
    g.moveTo(0, -0.094);
    g.bezierCurveTo(-0.18, -0.191, -0.148, 0.102, -0.049, 0.114);
    g.quadraticCurveTo(0, 0.103, 0.049, 0.114);
    g.bezierCurveTo(0.148, 0.102, 0.18, -0.191, 0, -0.094);
    g.fill();
  } else {
    oval(g, 0, 0, 0.13, 0.113, skin);
    if (peach) {
      g.fillStyle = skin;
      g.beginPath();
      g.moveTo(-0.117, -0.049);
      g.quadraticCurveTo(0.001, -0.139, 0.015, -0.183);
      g.quadraticCurveTo(0.117, -0.096, 0.124, -0.03);
      g.fill();
      g.beginPath();
      g.moveTo(0.015, -0.173);
      g.quadraticCurveTo(0.069, 0.03, -0.026, 0.101);
      g.lineWidth = 0.006;
      g.strokeStyle = '#d74c4e66';
      g.stroke();
    }
  }
  if (!peach) {
    oval(g, 0, -0.121, 0.011, 0.042, '#673f17', -0.33);
    oval(g, 0.048, -0.143, 0.064, 0.021, '#5b8026', -0.51);
    oval(g, 0.044, -0.151, 0.061, 0.007, '#a8b73d', -0.48);
  }
  oval(g, -0.067, -0.061, 0.018, 0.029, peach ? '#fff7de5f' : '#fff8d8a6', 0.64);
  for (let j = 0; j < 25; j++)
    oval(g, 0.095 * sin(j * 7.3), 0.086 * cos(j * 1.9), 0.003, 0.003, '#fff4c944');
}

function lotus(g, lit, t) {
  const petal = shade(g.createLinearGradient(0, 0, 0, -0.36), [
    '#b43856',
    '#f78e9a',
    '#fff8d9',
    '#fffbe8',
  ]);
  halo(g, 0, -0.13, lit ? 0.58 : 0.42, lit ? '#ffb47ac0' : '#ffb39b6d');
  for (let j = 0; j < 2; j++) {
    if (j === 1) {
      oval(g, 0, -0.14, 0.085, 0.042, '#ffb311');
      if (lit) {
        g.save();
        g.translate(0, -0.14);
        flame(g, t);
        g.restore();
      }
    }
    for (const i of [0, -1, 1, -2, 2, -3, 3]) {
      g.save();
      g.rotate(i * (0.39 + 0.04 * j));
      g.scale(1, j === 0 ? 1 : 0.31 + 0.16 * abs(i));
      g.beginPath();
      g.moveTo(0, 0.014);
      g.bezierCurveTo(-0.045, -0.041, -0.178, -0.134, 0, -0.384);
      g.bezierCurveTo(0.157, -0.165, 0.074, -0.062, 0, 0.014);
      g.fillStyle = petal;
      g.fill();
      g.strokeStyle = '#a137525e';
      g.lineWidth = 0.006;
      g.stroke();
      g.restore();
    }
  }
}

// Project the foot and tip of each stick independently. The old flat
// sprite looked vertical even when viewed from a low angle off the aisle.
function incense(g, project, x, y, z, t) {
  g.save();
  for (let j = -1; j <= 1; j++) {
    const X = x + 0.076 * j;
    const point = (offset) => project(X, y + offset, z);
    const [startX, startY, k] = point(0);
    const [tipX, tipY, d] = point(0.52);
    if (!k || !d) continue;
    const pigment = g.createLinearGradient(startX, startY, tipX, tipY);
    pigment.addColorStop(0, '#581e15');
    pigment.addColorStop(0.194, '#c53d18');
    pigment.addColorStop(0.195, '#aa9273');
    pigment.addColorStop(0.91, '#82634e');
    pigment.addColorStop(0.976, '#352119');
    pigment.addColorStop(1, '#ff661f');
    g.fillStyle = pigment;
    g.beginPath();
    g.lineTo(startX - k * 0.008, startY);
    g.lineTo(startX + k * 0.008, startY);
    g.lineTo(tipX + d * 0.008, tipY);
    g.lineTo(tipX - d * 0.008, tipY);
    g.closePath();
    g.fill();
    incenseTip(g, project, X, y + 0.52, z, j, t, 0, g.canvas.width < 700, 0.93, 0.0085);
  }
  g.restore();
}

// Project the paper as a tilted quadrilateral so its edges recede with the table.
function scroll(g, at) {
  const paper = (u, v) => at((u - 0.5) * 1.12, 1.22 + 0.134 * (1 - v), 0.502 + v * 0.14);
  const bounds = [paper(0, 0), paper(1, 0), paper(1, 1), paper(0, 1)];
  if (bounds.some(([, , k]) => !k)) return;
  g.beginPath();
  for (const [x, y] of bounds) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = '#f4d891';
  g.fill();
  for (let j = 0; j <= 26; j++) {
    const [x, y, k] = paper(j / 26, 0.5);
    const [a, b] = paper(j / 26, 0),
      [c, d] = paper(j / 26, 1);
    if (!j || j === 26) {
      g.strokeStyle = '#7e4820';
      g.lineWidth = 0.058 * k;
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.stroke();
      oval(g, c, d, 0.032 * k, 0.02 * k, '#e3a854');
    } else {
      const size = 0.016 * k;
      g.fillStyle = '#573216a8';
      for (let i = 1; i <= 5; i++)
        if (j % 5 || i <= 3) {
          const p = i / 6;
          g.fillRect(a + (c - a) * p - size * 0.5, b + (d - b) * p - size * 0.5, size, size);
        }
      if (j === 2) oval(g, x, y, 0.02 * k, 0.019 * k, '#ae3619');
    }
  }
}

function blossoms(g, paint, n, t) {
  for (let i = 0; i < n * 16; i++) {
    const p = (i * 0.61803 + t * (0.127 + 0.021 * sin(i * 4))) % 1;
    const drift = t * 0.8 + i * 13.49;
    const x = 13.5 + 3.4 * cos(i * 4.56) + 0.72 * sin(drift + p * 4);
    const y = 7.4 - 5.92 * p;
    const z = -26.56 + 1.4 * cos(i * 6.75) + 0.33 * sin(drift);
    paint(x, y, z, 0.15, () => {
      g.globalAlpha = min(1, p * 9, (1 - p) * 7);
      g.rotate(drift * 2);
      const size = 0.028 + (0.023 * (i % 4)) / 3;
      const color = i % 3 ? '#ffdfde' : '#ff939f';
      if (i % 7 === 0) {
        for (let k = 0; k < 5; k++) {
          g.rotate(PI * 0.4);
          oval(g, 0, -size, size * 0.78, size, color);
        }
        oval(g, 0, 0, size * 0.45, size * 0.45, '#ffd778');
      } else oval(g, 0, 0, size * (0.15 + 0.56 * abs(sin(2 * drift))), size, color);
    });
  }
}

export function drawHallGifts(ctx, c, active, value, t = 0) {
  const shrine = byView.get(active),
    plum = active === 11;
  if (!Number.isInteger(value) || value < 1 || (!shrine && !plum)) return;
  const { x, y, z, id } = shrine || { x: 13.5, y: 1.2, z: -29, id: 'plum' };
  const kings = id === 'kings';
  if (abs(c.x - x) > (plum ? 6 : 4.75) || abs(c.z - z) > (plum ? 12 : 5.7)) return;
  // A solid altar hides the sprites when its back faces the visitor.
  if (!plum && !kings && c.z <= z + 0.85) return;
  const { width, height } = ctx.canvas;
  const project = altarProjection(c, width, height);
  function paint(a, b, d, r, draw) {
    const [u, v, k] = project(a, b, d),
      padding = k * r;
    if (!(k > 0 && u > -padding && u < width + padding && v > -padding && v < height + padding)) return;
    ctx.save();
    ctx.translate(u, v);
    ctx.scale(k, k);
    draw();
    ctx.restore();
  }
  if (plum) return blossoms(ctx, paint, min(3, value), t);
  if (kings) {
    for (let i = 0; i < min(4, value); i++) {
      paint((i < 2 ? -1 : 1) * 4.22, y + 0.48, z + (i % 2 ? -2.25 : 2.25), 0.47, () => {
        dish(ctx, 0.105, t + i * 2.16);
        ctx.translate(0, -0.045);
        flame(ctx, t + i * 2.16);
      });
    }
    return;
  }
  if (id === 'medicine') {
    for (let i = 0; i < min(7, value); i++) {
      paint(x + (i - 3) * 0.402, y + 1.18, z + 0.551, 0.51, () => {
        dish(ctx, 0.127, t + i * 1.39);
        ctx.translate(0, -0.047);
        flame(ctx, t + i * 1.39);
      });
    }
    return;
  }
  for (const side of [-1, 1])
    paint(x + 0.88 * side, y + 1.49, z + 0.28, 0.51, () => flame(ctx, t + side));
  if (id === 'maitreya') {
    for (let i = 0; i < min(3, value); i++)
      paint(x + [-0.46, 0.46, 0][i], y + 1.18, z + (i === 2 ? 0.545 : 0.34), 0.37, () => fruit(ctx, i));
  } else if (id === 'guanyin') paint(x, y + 1.45, z + 0.28, 0.63, () => lotus(ctx, value > 1, t));
  else if (id === 'manjusri') {
    ctx.save();
    scroll(ctx, (a, b, d) => project(x + a, y + b, z + d));
    ctx.restore();
  } else if (id === 'zen') incense(ctx, project, x, y + 1.45, z + 0.28, t);
}
