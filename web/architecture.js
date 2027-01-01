// Layered architectural carving. This batch has no entries in the original
// vertex-occlusion stream. The painted details share a single mipmapped atlas.
import { PlaneGeometry } from './three.module.js';

const tau = 2 * Math.PI;
const { sin, cos, abs, pow } = Math;
const jade = 0x154541,
  ochre = 0x96602e,
  bronze = 0xb48a4e;
const umber = 0x43251b;
const silk = '#ecc077';
function engrave() {
  const panel = document.createElement('canvas');
  panel.width = panel.height = 1024;
  const c = panel.getContext('2d');
  const frame = (x, y, w, h, tone, width) => {
    c.lineWidth = width;
    c.strokeStyle = tone;
    c.strokeRect(x, y, w, h);
  };
  const path = (points, ink, width = 4, fill) => {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  };
  const arc = (x, y, r, ink, width = 3, fill) => {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  };
  function lotus(x, y, r, ink, well, petal) {
    arc(x, y, r, ink, r * 0.045, well);
    arc(x, y, r * 0.9, ink, r * 0.018);
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      const at = (u, z) => [x + cos(a + u) * r * z, y + sin(a + u) * r * z];
      path(
        [
          at(0, 0.86),
          at(-0.16, 0.655),
          at(-0.21, 0.45),
          at(0, 0.24),
          at(0.21, 0.45),
          at(0.16, 0.655),
          at(0, 0.86),
        ],
        ink,
        r * 0.021,
        petal
      );
      path([at(0, 0.68), at(0, 0.37)], ink, r * 0.019);
      arc(...at(tau / 24, 0.73), r * 0.034, ink, 1, ink);
    }
    arc(x, y, r * 0.29, ink, r * 0.037, well);
    arc(x, y, r * 0.18, ink, r * 0.028, petal);
    arc(x, y, r * 0.07, ink, 2, ink);
  }
  function cloud(x, y, s, sign, ink, width) {
    const points = [];
    for (let i = 0; i <= 36; i++) {
      const a = i / 36,
        angle = 0.11 + a * tau * 1.54;
      const r = s * (1 - a * 0.84);
      points.push([x + sign * cos(angle) * r, y + sin(angle) * r]);
    }
    path(points, ink, width);
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const bands = [
    ['#183837', '#185c54', '#0d2323', silk, '#a5552f', '#508983'],
    ['#441b15', '#893b23', '#30160e', '#d79a51', '#225852', '#b65d31'],
    ['#928571', '#c4b8a1', '#7a6b50', '#e6d8bc', '#b09f86', '#ded0b9'],
  ];
  for (let i = 0; i < 3; i++) {
    const [top, bg, well, ink, petal, lite] = bands[i];
    c.save();
    c.translate(0, i * 192);
    const field = c.createLinearGradient(0, 0, 0, 192);
    field.addColorStop(0, top);
    field.addColorStop(0.47, bg);
    field.addColorStop(1, well);
    c.fillStyle = field;
    c.fillRect(0, 0, 1024, 192);
    const line = (p, w = 3) => {
      path(
        p.map(([x, y]) => [x + 1.6, y + 3.6]),
        well,
        w + 3
      );
      path(p, ink, w);
    };
    frame(7, 7, 1010, 178, ink, 5);
    frame(15, 15, 994, 162, well, 5);
    frame(19, 19, 986, 154, ink, 2);
    for (const s of [-1, 1]) {
      const X = (t) => 512 + s * t;
      for (const k of [-1, 1]) {
        const Y = (t) => 96 + k * t;
        line(
          [
            [X(68), Y(49)],
            [X(121), Y(49)],
            [X(150), Y(68)],
            [X(410), Y(68)],
            [X(472), Y(11)],
          ],
          3.2
        );
        for (let j = 0; j < 3; j++) {
          const x = X(147 + 106 * j);
          const a = j % 2 === 0 ? 1 : -1;
          cloud(x + 2, Y(16) + 3, 30, s * a, well, 7);
          cloud(x, Y(16), 30, s * a, lite, 4);
        }
      }
      let vine = [];
      for (let j = 0; j <= 88; j++) {
        const a = j / 88;
        vine.push([X(71 + 345 * a), 96 + 44 * sin(a * tau * 1.5)]);
      }
      line(vine, 4);
      line(
        [
          [X(453), 96],
          [X(474), 72],
          [X(491), 96],
          [X(474), 120],
          [X(453), 96],
        ],
        4
      );
      lotus(X(405), 96, 36, ink, well, petal);
    }
    lotus(512, 96, 74, ink, well, petal);
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    const [top, bg, well, ink, petal, lite] = bands[i];
    c.save();
    c.translate(i * 340, 576);
    c.fillStyle = well;
    c.fillRect(0, 0, 340, 340);
    c.fillStyle = bg;
    c.fillRect(17, 17, 306, 306);
    frame(9, 9, 322, 322, ink, 7);
    frame(23, 23, 294, 294, ink, 3);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const mark = (x, y) => [170 + sx * x, 170 + sy * y];
        path(
          [
            mark(40, 136),
            mark(136, 136),
            mark(136, 40),
            mark(116, 48),
            mark(116, 111),
            mark(78, 111),
            mark(78, 89),
            mark(92, 89),
          ],
          ink,
          5
        );
        arc(...mark(117, 117), 8, lite, 3, well);
      }
    path(
      [
        [170, 33],
        [307, 170],
        [170, 307],
        [33, 170],
        [170, 33],
      ],
      ink,
      3,
      top
    );
    lotus(170, 170, 104, ink, well, petal);
    c.restore();
  }
  return panel;
}

export function architecture({ batch, put, box, cyl, orb, arch }) {
  const relief = [];
  const plate = (...args) => relief.push(args);
  batch('joinery');
  // Bronze corner hardware and inset lattice door leaves.
  for (const s of [-1, 1]) {
    for (let i = 1; i <= 3; i++) {
      const x = s * i * 3.33;
      for (const dx of [-0.7, 0.7]) {
        const X = x + dx;
        plate(4, X, 2.46, -3.861, 0.834, 0.945);
        for (const k of [-1, 1]) {
          box(X + 0.452 * k, 2.46, -3.866, 0.042, 1.12, 0.056, ochre, 22);
          box(X, 2.46 + k * 0.548, -3.866, 0.929, 0.035, 0.056, bronze, 22);
          box(X + 0.5 * k, 2.46, -3.89, 0.054, 1.24, 0.065, umber, 1);
        }
        const a = X - Math.sign(dx) * 0.31;
        orb(a, 2.89, -3.8, 0.047, 0.05, 0.049, bronze, 22, 7);
      }
      for (const k of [-1, 1]) {
        box(x + k * 1.386, 5.32, -3.887, 0.097, 4.1, 0.111, umber, 1);
        box(x + k * 1.352, 5.32, -3.819, 0.021, 4.06, 0.023, bronze, 22);
        box(x, 5.32 + k * 2.01, -3.867, 2.81, 0.088, 0.127, ochre, 22);
      }
      for (let row = 0; row < 2; row++) {
        const y = 5.32 + (row - 0.5) * 1.58;
        for (let col = -1; col <= 1; col++) {
          const X = x + 0.642 * col;
          box(X, y, -3.847, 0.319, 0.319, 0.057, bronze, 22, 0, 0, Math.PI / 4);
          plate(3, X, y, -3.816, 0.287, 0.287, 0, 0, Math.PI / 4);
        }
      }
      for (const dy of [2.21, 2.33, 6.91, 7.05]) cyl(x, dy, -1.2, 0.377, 0.047, bronze, 22, 18);
    }
    // Close-up interior. Lacquered rear bays, fluted frames and gilt column bands.
    for (const X of [4.1, 6.9]) {
      const x = X * s;
      for (const [y, h, r, metal] of [
        [2.29, 0.132, 0.42, umber],
        [2.39, 0.044, 0.431, bronze],
        [6.36, 0.069, 0.408, bronze],
        [6.58, 0.375, 0.394, jade],
        [6.78, 0.064, 0.408, bronze],
        [6.87, 0.038, 0.414, ochre],
      ]) {
        cyl(x, y, -9.66, r, h, metal, metal === umber ? 1 : 22, 20);
      }
      for (let j = 0; j < 9; j++) {
        const a = (j - 4) * 0.316;
        plate(3, x + 0.398 * sin(a), 6.585, -9.66 + 0.398 * cos(a), 0.122, 0.259, a);
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (4.48 + 2 * i);
      box(x, 5.175, -13.289, 1.83, 5.42, 0.14, umber, 1);
      for (const d of [-1, 1]) {
        box(x + d * 0.841, 5.175, -13.17, 0.067, 5.31, 0.087, bronze, 22);
        box(x + d * 0.749, 5.175, -13.164, 0.027, 5.31, 0.098, ochre, 22);
      }
      for (let j = 0; j < 3; j++) plate(4, x, 3.49 + 1.67 * j, -13.19, 1.443, 1.598);
    }
    // Small turned brass hardware on the main tablet.
    for (const k of [-1, 1]) {
      const x = 2.195 * s,
        y = 8 + k * 0.673;
      box(x - s * 0.117, y, -0.267, 0.368, 0.071, 0.069, bronze, 22);
      box(x, y - k * 0.096, -0.267, 0.071, 0.254, 0.069, bronze, 22);
      orb(x, y, -0.222, 0.054, 0.052, 0.039, bronze, 22, 7);
    }
    // Bridge balusters, sloped cloud reliefs and layered lotus finials.
    for (let i = 0; i <= 8; i++) {
      const x = s * 2.09,
        z = 8 + i * 1.5,
        h = arch(z);
      for (const k of [-1, 1]) {
        plate(5, x, h + 0.675, z + k * 0.146, 0.226, 0.249, k === 1 ? 0 : Math.PI);
        plate(5, x + k * 0.146, h + 0.675, z, 0.226, 0.249, (k * Math.PI) / 2);
      }
      for (const [dy, r, scale, c] of [
        [1.291, 0.163, 0.92, umber],
        [1.33, 0.154, 0.89, bronze],
        [1.398, 0.128, 1.09, ochre],
      ]) {
        cyl(x, h + dy, z, r, 0.044, c, 22, 10, scale);
      }
      for (let k = 0; k < 8; k++) {
        const a = (tau * k) / 8;
        orb(
          x + 0.098 * cos(a),
          h + 1.465,
          z + 0.098 * sin(a),
          0.036,
          0.09 + 0.016 * (k % 2),
          0.036,
          bronze,
          22,
          5
        );
      }
      if (i < 8) {
        const h2 = arch(z + 1.5),
          a = -Math.atan((h2 - h) / 1.5),
          y = (h + h2) * 0.5 + 0.61;
        const len = Math.hypot(h2 - h, 1.5) - 0.318;
        box(x, y, z + 0.75, 0.135, 0.27, len, 0xb6a992, 2, a);
        for (const k of [-1, 1]) {
          box(x, y + k * 0.141, z + 0.75, 0.157, 0.04, len, 0xe1ceb2, 2, a);
          plate(2, x + k * 0.071, y, z + 0.75, len - 0.014, 0.243, (k * Math.PI) / 2, 0, k * a);
        }
      }
    }
  }
  // Original roof profile retained, so tile ends track both hips exactly.
  for (const [w, d, y, z, n] of [
    [12.6, 8.1, 8.92, 0.95, 40],
    [10.7, 6.24, 12.21, -0.91, 34],
    [7.53, 3.71, 6.12, 31.71, 24],
  ]) {
    const lift = Math.min(1.78, d * 0.23);
    const eave = (u) => y + lift * pow(abs(u), 3.8);
    for (let i = 0; i < n; i++) {
      const u = (2 * (i + 0.5)) / n - 1;
      const x = w * u,
        Y = eave(u);
      const slope = Math.atan((eave(u + 0.01) - eave(u - 0.01)) / (w * 0.02));
      plate(0, x, Y - 0.197, z + 0.125, (2 * w) / n / Math.cos(slope), 0.168, 0, 0, slope);
      box(x, Y - 0.19, z + 0.102, 0.192, 0.206, 0.075, umber, 1, 0, 0, slope);
      plate(3, x, Y - 0.077, z + 0.147, 0.18, 0.18, 0, 0, slope);
    }
  }
  for (const [x, y, z, w, n] of [
    [0, 7.88, -1.01, 21.28, 16],
    [0, 8.22, -12.37, 21.28, 12],
    [0, 11.68, -2.73, 16.78, 11],
    [-13, 4.82, 4.15, 5.8, 4],
    [14, 4.82, 5.45, 5.8, 4],
    [0, 5.25, 28.28, 11.8, 8],
  ]) {
    for (let i = 0; i < n; i++) {
      const X = x + w * ((i + 0.5) / n - 0.5);
      plate(0, X, y, z, w / n, 0.295);
      plate(1, X, y - 0.446, z + 0.014, w / n, 0.274);
    }
  }
  // Overhead recessed ceiling panels over the open nave.
  for (let i = -5; i < 5; i++)
    for (let j = 0; j < 7; j++) {
      const x = (i + 0.5) * 1.4,
        z = -1.95 - j * 1.61;
      box(x, 8.695, z - 0.785, 1.14, 0.18, 0.072, umber, 1);
      plate((i + j) % 2 === 0 ? 3 : 4, x, 8.781, z, 1.092, 1.518, 0, Math.PI / 2);
    }
  const panels = Array.from({ length: 6 }, (_, i) => {
    const plane = new PlaneGeometry();
    const uv = plane.attributes.uv;
    const [x, y, w, h] = i < 3 ? [4, i * 192 + 4, 1016, 184] : [(i - 3) * 340 + 4, 580, 332, 332];
    for (let k = 0; k < 4; k++)
      uv.setXY(k, (x + uv.getX(k) * w) / 1024, 1 - (y + (1 - uv.getY(k)) * h) / 1024);
    return plane;
  });
  batch(engrave());
  for (const [i, x, y, z, w, h, ry = 0, rx = 0, rz = 0] of relief)
    put(panels[i], x, y, z, w, h, 1, 0xffffff, i === 2 || i === 5 ? 24 : 23, rx, ry, rz);
}
