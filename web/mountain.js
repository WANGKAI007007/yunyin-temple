// The footprint is an interpretation. Ochre walls and the east turn frame a
// sequence of small courts. Back terraces use the very same heights as walking.
import * as T from './three.module.js';
import { trees4, terrace, ramp } from './precinct.js';
import { figure } from './figures.js';
import { halls } from './halls.js';

import {seated} from './retreat.js';
export function mountain(api, scan) {
  const { batch, box, orb, cyl, roof, beam, mesh, plaque, lantern, pole, put, prop, halo, plant } = api;
  const { sin, cos, PI } = Math;
  const dark = 0x423631,
    ash = 0x4f5655,
    stone = 0xb7ab93,
    pale = 0xe3d7ba,
    yellow = 0xe8ad47,
    red = 0x883027,
    gold = 0xc08d43;
  const wall = (x, y, z, w, d, h = 3.3) => {
    box(x, y + h / 2, z, w, h, d, yellow, 27);
    box(x, y + 0.33, z, w + 0.06, 0.7, d + 0.06, 0x777064, 11);
    for (const [t, a, b] of [
      [-0.14, 0.22, 0.12],
      [0.03, 0.18, 0.54],
      [0.19, 0.12, 0.3],
      [0.31, 0.13, 0],
    ])
      box(x, y + h + t, z, w + b, a, d + b, ash, 9);
  };
  const fence = (x, y, z, w, d) => {
    box(x, y + 0.22, z, w, 0.44, d, stone, 2);
    box(x, y + 0.51, z, w + 0.09, 0.15, d + 0.09, pale, 2);
  };
  batch('land');
  box(0, -0.55, 54, 59, 1.1, 44, 0xac9f88, 11);
  box(0, -1, -46, 56, 1, 62, 0x777863, 11);
  for (const [start, end, y, top] of ramp) {
    const n = Math.round((top - y) / 0.15);
    for (let i = 0; i < n; i++) {
      const depth = (start - end) / n,
        b = y + 0.15 * i;
      box(0, b - 0.002, start - depth * (i + 0.5), 46, 0.3, depth + 0.004, stone, 11);
      box(0, b + 0.136, start - depth * i, 46, 0.038, 0.048, pale, 2);
    }
    const next = end === -18.6 ? -32.5 : end === -35.7 ? -52 : -78;
    box(0, (top - 0.55) / 2, (end + next) / 2, 46, top + 0.55, end - next, 0xbfb296, 11);
  }
  // East entrance, wall returning onto the mountain path and narrow stream.
  wall(-3, 0, 76, 27, 0.65, 4.27);
  wall(10, 0, 73.95, 0.74, 4.56, 4.2);
  wall(10, 0, 65.95, 0.74, 4.56, 4.2);
  wall(15.33, 0, 63.7, 11, 0.53, 3.15);
  wall(10, 0, 67.29, 0.85, 1.92, 4.22);
  wall(10, 0, 72.71, 0.85, 1.92, 4.22);
  box(10, 3.92, 70, 0.86, 1.42, 5.8, yellow, 27);
  box(10.4, 3.22, 70, 0.43, 0.37, 4.64, dark, 1);
  // Saddle roof mounted across the east-facing threshold.
  for (const s of [-1, 1]) {
    const edge = (u) => 0.51 * Math.abs(u * 2 - 1) ** 6;
    const shape = (u, v) => [
      10 + s * (1 - v) * 2.12,
      4.5 + 1.32 * v * v + 0.39 * v + edge(u) * (1 - v * 0.5),
      70 + (u - 0.5) * 13.1,
    ];
    mesh(shape, 94, 12, ash, 9);
    for (let i = 0; i < 30; i++) {
      const a = shape(i / 30, 0),
        b = shape((i + 1) / 30, 0);
      beam(a, b, 0.16, 0.16, 0x544539, 1);
      beam(a, shape(i / 30, 0.88), 0.068, 0.095, dark, 1);
      orb(...a, 0.094, 0.112, 0.094, 0x585745, 9, 6);
    }
    for (const t of [-1, 1]) {
      box(10 + s * 1.11, 4.29, 70 + t * 2.96, 2.37, 0.27, 0.3, 0x734226, 1);
      for (let k = 0; k < 8; k++) {
        const a = shape(t < 0 ? 0 : 1, k / 8),
          b = shape(t < 0 ? 0 : 1, (k + 1) / 8);
        beam(a, b, 0.22, 0.22, ash, 9);
      }
    }
  }
  box(10, 6.26, 70, 0.33, 0.3, 13.39, ash, 9);
  box(10, 4.48, 70, 2.17, 0.35, 12.38, 0x684630, 1);
  wall(-9.5, 0, 70, 0.53, 12.8, 3.8);
  plaque('一念莲开', -9.11, 2.42, 70, 3.7, 1.1, PI / 2);
  batch('land');
  for (const s of [-1, 1]) {
    box(10.3, 1.68, 70 + 1.78 * s, 0.49, 3.39, 0.31, dark, 1);
    box(9.05, 1.56, 70 + 1.91 * s, 2.28, 3.14, 0.17, red, 1);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 6; j++)
        orb(8.31 + i * 0.48, 0.33 + j * 0.48, 70 + 1.81 * s, 0.042, 0.045, 0.054, gold, 3, 5);
    for (const z of [70 + s * 2.4, 70 + s * 5.14]) {
      box(10.47, 2.03, z, 0.32, 4.18, 0.24, pale, 2);
      box(10.5, 0.34, z, 0.64, 0.66, 0.58, stone, 2);
    }
    lantern(11.5, 3.41, 70 + s * 2.73, 0.95);
    for (let j = 0; j <= 6; j++) {
      const x = 12 + (8 * j) / 6,
        dz = 70 + 1.92 * s,
        y = 0.38 * (1 - ((x - 16) / 4) ** 2);
      box(x, 0.61 + y, dz, 0.21, 1.22, 0.21, stone, 2);
      box(x, 1.18 + y, dz, 0.29, 0.14, 0.29, pale, 2);
      orb(x, 1.34 + y, dz, 0.14, 0.19, 0.14, stone, 2, 7);
      if (j < 6) {
        let yy = 0.38 * (1 - ((x + 8 / 6 - 16) / 4) ** 2);
        for (const h of [0.26, 1.02])
          beam([x, y + h, dz], [x + 8 / 6, yy + h, dz], 0.18, 0.17, stone, 2);
      }
    }
  }
  plaque('云隐讲寺', 10.53, 3.93, 70, 3.64, 1.08, PI / 2);
  batch('land');
  for (let i = 0; i < 24; i++) {
    const x = 12 + (i + 0.5) / 3;
    box(
      x,
      0.38 * (1 - ((x - 16) / 4) ** 2) - 0.067,
      70,
      0.335,
      0.153,
      3.95,
      pale,
      2,
      0,
      0,
      -(x - 16) * 0.047
    );
  }
  box(16, 0.013, 70, 7.5, 0.02, 12.1, 0x246561, 28);
  for (let j = 0; j < 7; j++) {
    const z = 33.6 + 4.16 * j,
      x = 14.55;
    for (const [h, r, w, n] of [
      [0.21, 1.09, 0.42, 1],
      [0.52, 0.91, 0.25, 0.85],
      [0.79, 0.78, 0.36, 1.17],
      [1.19, 0.5, 0.56, 0.84],
      [1.57, 0.86, 0.19, 0.81],
      [1.89, 0.52, 0.53, 0.94],
      [2.28, 0.85, 0.28, 0.62],
      [2.5, 0.33, 0.22, 0.79],
      [2.79, 0.19, 0.54, 0.05],
    ])
      cyl(x, h, z, r, w, h > 2.15 ? ash : 0xafa58c, 2, 8, n);
    for (let j = 0; j < 4; j++)
      orb(
        x + 0.48 * sin((j * PI) / 2),
        1.92,
        z + 0.48 * cos((j * PI) / 2),
        0.13,
        0.21,
        0.13,
        dark,
        1,
        6
      );
  }
  // Low cloisters flank the newly opened courts.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const x = s < 0 ? -16.6 : 18.1,
        z = 32 + j * 4.18;
      wall(x, 0, z, 0.43, 4.175);
      cyl(x - s * 2.02, 1.65, z, 0.154, 3.35, red, 1, 8);
      box(x - s * 1.02, 3.62, z, 3.46, 0.24, 4.2, ash, 9);
      if (j % 2 === 0) lantern(x - s * 2.34, 2.6, z, 0.72);
    }
    for (const [z, len] of [
      [-25.4, 13.8],
      [-43.83, 16.25],
      [-66.1, 13.5],
    ]) {
      const x = s < 0 ? -22.42 : 18.63,
        y = terrace(z);
      wall(x, y, z, 0.51, len);
      for (let i = -1; i <= 1; i++) {
        const v = z + i * 4.13;
        box(x - s * 0.287, y + 2.04, v, 0.11, 1.24, 1.84, dark, 1);
        for (let k = -3; k <= 3; k++)
          box(x - s * 0.37, y + 2.04, v + 0.24 * k, 0.06, 1.24, 0.05, stone, 1);
      }
    }
    for (let i = 0; i < 6; i++) {
      const z = -52 - i * 1.5,
        y = terrace(z);
      box(s * 3.96, 0.58 + y, z, 0.39, 1.16, 0.38, pale, 2);
      orb(s * 3.96, y + 1.31, z, 0.18, 0.22, 0.18, stone, 2, 7);
      if (i < 5)
        for (const t of [0.26, 0.98])
          beam([s * 3.96, y + t, z], [s * 3.96, y + t + 0.6, z - 1.5], 0.2, 0.18, stone, 2);
      if (i % 2 === 1) lantern(s * 4.53, y + 1.4, z, 0.76);
    }
  }
  wall(0, 5.4, -75.8, 38, 0.43, 3.7);
  // Tangled old branches, stone enclosure and the little plum court.
  fence(13.5, 1.2, -29, 3.35, 3.35);
  wall(12.7, 1.2, -32.3, 7.8, 0.47, 3.34);
  plaque('隋梅', 10.74, 3.49, -31.97, 2.04, 0.88);
  batch('land');
  for (const [i, [x, z]] of trees4.entries()) {
    const y = terrace(z);
    plant(x, z, i === 8 ? 1.34 : 0.82 + (i % 4) * 0.145, i % 5 === 2 || i === 8 ? 'sakura' : 'pine', y);
  }
  const bamboo = riverside(batch('land'));
  // A bamboo grove, irregularly spaced on the two banks of the rear stair.
  let seed = 4257;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 57; i++) {
      let x = (5.52 + rand() * 10) * s,
        z = -52 - rand() * 8,
        y = terrace(z),
        h = 4.15 + rand() * 6.1;
      const radius = 0.055 + rand() * 0.045;
      // The previous grove used four draws per level. Preserve the
      // same stream for the silhouettes and old pines beyond the stair.
      const angles = Array.from({ length: 5 }, () => {
        const angle = rand() * 6.28;
        rand();
        rand();
        rand();
        return angle;
      });
      bamboo(x, y, z, h, radius, angles);
    }
    for (let j = 0; j < 18; j++) {
      const x = s * (33 + rand() * 6),
        z = 77 - j * 9;
      const y = terrace(z);
      orb(x, y - 1.1, z, 4 + rand() * 4, 3 + rand() * 9, 7, 0x2f5337, 0, 7);
    }
    for (let k = 0; k < 9; k++) {
      const z = k * 17 - 63,
        x = s * (28 + rand() * 17);
      plant(x, z, 1.5 + rand() * 0.96, 'pine', terrace(z));
    }
    for (let j = 0; j < 6; j++) plant(j * 7 - 18, s * 78, 1.38 + rand() * 0.6, 'pine', s < 0 ? 5.4 : 0);
  }
  // Barrel drum suspended in the old east pavilion.
  batch('land');
  for (const s of [-1, 1]) {
    box(14 + s * 1.54, 2.03, 2.5, 0.24, 3.23, 0.42, 0x672518, 1);
    box(14 + s * 1.54, 0.56, 2.5, 0.58, 0.28, 1.93, 0x7f4228, 1);
    cyl(14 + s * 1.54, 3.68, 2.5, 0.21, 0.28, gold, 3);
  }
  box(14, 1.45, 2.5, 3.18, 0.38, 0.43, red, 1);
  const disk = new T.CylinderGeometry(1, 1, 1, 42);
  mesh(
    (a, b) => [
      14 + Math.sin(a * PI * 2) * (1.1 + 0.15 * sin(PI * b)),
      2.58 + cos(a * PI * 2) * (1.1 + 0.15 * sin(PI * b)),
      1.75 + b * 1.5,
    ],
    48,
    12,
    red,
    1
  );
  for (const s of [-1, 1]) {
    put(disk, 14, 2.58, 2.5 + 0.75 * s, 1.11, 0.07, 1.11, 0xd9ae70, 2, PI / 2);
    for (let k = 0; k < 40; k++)
      orb(
        14 + sin((k * PI) / 20) * 1.084,
        2.58 + cos((k * PI) / 20) * 1.084,
        2.5 + 0.797 * s,
        0.047,
        0.047,
        0.045,
        gold,
        3,
        6
      );
  }
  put(disk, 14, 2.58, 3.29, 0.34, 0.026, 0.34, 0xa12818, 1, PI / 2);
  plaque('鼓楼', 14, 4.78, 5.61, 2.03, 0.76);
  batch('land');
  plaque('钟楼', -13, 4.78, 4.31, 2.03, 0.76);
  batch('land');
  halls({ ...api, figure: (id) => (id === 'zen' ? seated(scan) : figure(id)) });
}

// Draw young bamboo, shaded groundcover and mossy stones in the terrain
// batch. No alpha cards, image requests or additional render passes.
// A separate random stream keeps the older tree placements unchanged.
function riverside({ pack, idx }) {
  const { sin, cos, PI } = Math;
  let seed = 48241;
  const R = (a = 0, b = 1) =>
    a + (b - a) * ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const colors = new Map();
  function vertex(x, y, z, nx, ny, nz, color, light = 1) {
    if (!colors.has(color)) colors.set(color, new T.Color(color));
    const c = colors.get(color),
      id = pack.length / 12;
    pack.push(x, y, z, nx, ny, nz, c.r * light, c.g * light, c.b * light, 0, 0, 0);
    return id;
  }
  function join(start, sides) {
    for (let j = 0; j < sides; j++) {
      const a = start + j,
        b = start + ((j + 1) % sides);
      idx.push(a - sides, a, b, b, b - sides, a - sides);
    }
  }
  // Slender folded leaves. The ridge lifts above the blade's two edges,
  // catching light as the leaf curls away from its stalk.
  function blade(x, y, z, a, w, len, h, curl, color, light) {
    const u = cos(a),
      v = sin(a),
      dx = u * len,
      dz = v * len;
    const A = vertex(x, y, z, -h * u, len, -h * v, color, light * 0.42);
    vertex(
      x + 0.4 * dx - w * v,
      y + 0.39 * h + curl,
      z + 0.4 * dz + w * u,
      -0.49 * v,
      0.82,
      0.49 * u,
      color,
      light * 0.8
    );
    vertex(x + 0.4 * dx, y + 0.4 * h + curl + 0.51 * w, z + 0.4 * dz, 0, 1, 0, color, light * 1.43);
    vertex(
      x + 0.4 * dx + w * v,
      y + 0.41 * h + curl,
      z + 0.4 * dz - w * u,
      0.49 * v,
      0.82,
      -0.49 * u,
      color,
      light
    );
    vertex(x + dx, y + h, z + dz, u * (curl - h), len, v * (curl - h), color, light * 0.85);
    idx.push(A, A + 1, A + 2, A, A + 2, A + 3, A + 1, A + 4, A + 2, A + 2, A + 4, A + 3);
  }
  // A tapered twig with sprays pointing alternately left and right.
  function spray(x, y, z, a, length, color, scale) {
    const dx = cos(a) * length,
      dz = sin(a) * length,
      tilt = R(-0.08, 0.34) * scale;
    const V = (t) => y + tilt * t + 0.14 * scale * sin(PI * t);
    for (let j = 0; j <= 2; j++) {
      const t = j * 0.5,
        r = (0.017 - 0.014 * t) * scale;
      for (let k = 0; k < 3; k++) {
        const f = (k * 2 * PI) / 3;
        vertex(
          x + t * dx - sin(a) * r * cos(f),
          V(t) + sin(f) * r,
          z + t * dz + cos(a) * r * cos(f),
          -sin(a) * cos(f),
          sin(f),
          cos(a) * cos(f),
          0x70833e,
          1
        );
      }
      if (j) join(pack.length / 12 - 3, 3);
    }
    for (let i = 0; i < 11; i++) {
      const t = 0.3 + i * 0.07,
        ang = a + R(0.32, 1.09) * (i % 2 ? -1 : 1) * (i === 10 ? 0.2 : 1);
      blade(
        x + t * dx,
        V(t),
        z + t * dz,
        ang,
        R(0.03, 0.063) * scale,
        R(0.39, 0.79) * scale,
        R(-0.49, 0.02) * scale,
        R(0.034, 0.145) * scale,
        color,
        R(0.69, 1.28)
      );
    }
  }
  function bamboo(x, y, z, h, width, angles) {
    const dx = R(-0.72, 0.72),
      dz = R(-0.53, 0.53),
      tone = R() > 0.58 ? 0x798540 : 0x546e39;
    const n = Math.ceil(h / 0.67);
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const X = x + dx * t * t,
        Z = z + dz * t * t,
        Y = y - 0.21 + (h + 0.21) * t;
      const r = width * (1 - t * 0.67);
      for (let j = 0; j < 3; j++) {
        const w = r * (j === 1 ? 1.18 : 1);
        for (let p = 0; p < 5; p++) {
          const a = (p * PI * 2) / 5;
          vertex(
            X + w * cos(a),
            Y + 0.021 * j,
            Z + w * sin(a),
            cos(a),
            0.11,
            sin(a),
            j === 1 ? 0xbfc273 : tone,
            (j === 0 ? 0.54 : 1) * (0.65 + 0.41 * t)
          );
        }
        if (k || j) join(pack.length / 12 - 5, 5);
      }
      if (k > n - angles.length) {
        const a = angles[n - k];
        spray(X, Y, Z, a, R(0.55, 1.45), R() > 0.43 ? 0x6b963a : 0x3a6b39, R(0.81, 1.16));
      }
    }
  }
  function rock(x, y, z, s) {
    const tall = R(0.56, 0.97) * s,
      wide = R(0.53, 1.14) * s,
      lean = R(-0.27, 0.27);
    const tone = R() > 0.45 ? 0x85847a : 0x666c67;
    const rim = Array.from({ length: 7 }, () => R(0.72, 1.16));
    for (let j = 0; j < 4; j++) {
      const r = [0.95, 1, 0.68, 0.25][j],
        b = [-0.39, 0.25, 0.8, 1][j];
      for (let k = 0; k < 7; k++) {
        const a = (k * PI * 2) / 7,
          xn = cos(a),
          zn = sin(a),
          d = r * rim[k];
        vertex(
          x + s * (d * xn + b * lean),
          y + tall * (b + R(-0.09, 0.085)),
          z + wide * d * zn,
          xn * r,
          b,
          zn * r,
          j >= 2 && R() < 0.73 ? 0x728240 : tone,
          R(0.64, 1.15) * (0.43 + (0.63 * j) / 3)
        );
      }
      if (j) join(pack.length / 12 - 7, 7);
    }
    const top = pack.length / 12 - 7;
    for (let k = 2; k < 7; k++) idx.push(top, top + k, top + k - 1);
  }
  function tussock(x, y, z, s) {
    const a = R(0, 6.28),
      tone = [0x437447, 0x67893e, 0x80933c, 0x405f2b][Math.floor(R(0, 4))];
    for (let j = 0; j < 17; j++) {
      const u = j / 17;
      blade(
        x,
        y - 0.04,
        z,
        a + 2.4 * j,
        R(0.024, 0.079) * s,
        (0.15 + u * 0.47) * s,
        (1 - u) * R(0.54, 1.1) * s,
        R(0.11, 0.27) * s,
        tone,
        R(0.65, 1.32)
      );
    }
  }
  function bank(x, y, z, s) {
    rock(x, y, z, s);
    for (let j = 0; j < 4; j++) {
      const a = R(0, 6.28);
      tussock(x + 0.82 * s * cos(a), y, z + 0.77 * s * sin(a), s * R(0.53, 1.12));
    }
  }
  // The banks stop outside the deck, the lanterns and the walking path.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = 10.85 + i * 0.73,
        z = 70 + side * R(3.56, 5.56);
      bank(x, 0.02, z, R(0.48, 1.1));
      if (i % 2 === 0) tussock(x, 0.016, 70 + side * R(2.2, 2.94), R(0.42, 0.82));
    }
    for (let j = 0; j < 10; j++) {
      const x = side * R(4.68, 5.52),
        z = -52 - j * 0.82;
      bank(x, terrace(z), z, R(0.45, 0.91));
    }
    for (const [x, z] of [
      [3, 19.5],
      [4.53, 19.06],
      [6.64, 18.13],
      [4.99, 16],
      [4.07, 11.26],
      [4, 8.81],
      [6, 8.82],
      [9, 16.95],
      [8.4, 12.22],
    ]) {
      // Keep space around the low pond viewpoint.
      bank(x * side, -0.34, z, R(0.57, 1.07));
    }
    for (let j = 0; j < 4; j++) tussock(side * (3.96 + j * 0.45), 0.01, 20.14, R(0.45, 0.74));
  }
  for (const [x, z] of trees4) {
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4;
      tussock(x + 0.59 * cos(a), terrace(z), z + 0.59 * sin(a), R(0.48, 1.02));
    }
  }
  // Backlit culms rise from the edge of the stream along the ochre wall.
  for (let j = 0; j < 18; j++) {
    const x = R(11.3, 19.7),
      z = R(64.26, 65.75);
    bamboo(
      x,
      0,
      z,
      R(3.46, 7.4),
      R(0.039, 0.081),
      Array.from({ length: 5 }, () => R(0, 6.28))
    );
  }
  return bamboo;
}
