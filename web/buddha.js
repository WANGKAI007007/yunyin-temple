// Yunyin | A seated figure in dhyana. Coordinates run from the lotus base upward.
import * as T from './three.module.js';

export function buddha() {
  const group = new T.Group();
  group.name = 'Sakyamuni';
  const pi = Math.PI,
    tau = 2 * pi,
    { sin, cos, pow, sqrt, abs, max } = Math;
  const V = T.Vector3,
    parts = [],
    sides = [-1, 1];
  function bronze(specular, shine, light) {
    const mat = new T.MeshPhongMaterial({
      color: 0xffffff,
      vertexColors: true,
      shininess: shine,
      specular,
      emissive: light,
      side: T.DoubleSide,
    });
    const piece = { pos: [], col: [], idx: [], mat };
    parts.push(piece);
    return piece;
  }
  const metal = bronze(0x65472b, 24, 0x422306);
  const skin = bronze(0x5e4122, 33, 0x4f2c0a);
  const gold = bronze(0xb29756, 44, 0x764008);
  const patina = bronze(0x563d19, 16, 0x1f1005);
  const dark = bronze(0x2a2620, 19, 0x0d0806);
  const light = bronze(0xd6bc86, 32, 0xb7741e);
  const S = [skin, 0xf3bd61],
    G = [gold, 0xffcf69],
    D = [dark, 0x17171e],
    B = [patina, 0x875024],
    R = [metal, 0xd99439],
    A = [metal, 0xb9641a],
    GH = [light, 0xffe9aa],
    TINT = [patina, 0x622d18];

  // Indexed parametric patches are combined by finish, including the decorative metalwork.
  function surface([piece, c], n, m, at, wrap = true) {
    const offset = piece.pos.length / 3,
      pitch = wrap ? n : n + 1,
      color = new T.Color(c);
    for (let j = 0; j <= m; ++j)
      for (let i = 0; i < pitch; ++i) {
        const [x, y, z, a = 1] = at(i / n, j / m);
        piece.pos.push(x, y, z);
        piece.col.push(color.r * a, color.g * a, color.b * a);
        if (j && i < n) {
          const k = offset + j * pitch + i,
            l = i + 1 === pitch ? k + 1 - pitch : k + 1;
          piece.idx.push(k - pitch, l - pitch, k, k, l - pitch, l);
        }
      }
  }
  // Shape a body from a sequence of elliptical sections [y, halfWidth, depth, z, light, x].
  function body(mat, profile, n = 32, refine = 2, change) {
    const lines = profile.map(([y, w, d, z = 0, a = 1, x = 0]) => [y, w, d, z, a, x]);
    const rows = [];
    for (let i = 0; i < lines.length - 1; i++) {
      const p = lines[max(i - 1, 0)],
        q = lines[i],
        r = lines[i + 1],
        s = lines[Math.min(lines.length - 1, i + 2)];
      for (let j = 0; j < refine; j++) {
        const t = j / refine;
        rows.push(
          q.map(
            (b, k) =>
              b +
              0.5 *
                t *
                (r[k] -
                  p[k] +
                  t * (2 * p[k] - 5 * b + 4 * r[k] - s[k] + t * (-p[k] + 3 * b - 3 * r[k] + s[k])))
          )
        );
      }
    }
    rows.push(lines[lines.length - 1]);
    surface(mat, n, rows.length - 1, (u, v) => {
      const ang = u * tau,
        [y, w, d, z, a, x] = rows[Math.round(v * (rows.length - 1))];
      const pos = [x + w * sin(ang), y, z + d * cos(ang), a];
      return change ? change(pos, ang, v) : pos;
    });
  }
  function oval(mat, x, y, z, rx, ry, rz, n = 14, m = 8, lean = 0, tilt = 0) {
    surface(mat, n, m, (u, v) => {
      const p = (v - 0.5) * pi,
        r = cos(p),
        a = u * tau;
      const X = rx * sin(a) * r,
        Y = ry * sin(p),
        Z = rz * cos(a) * r;
      return [
        x + X * cos(lean) - Y * sin(lean),
        y + Y * cos(lean) + X * sin(lean) + Z * sin(tilt),
        z + Z * cos(tilt),
        0.86 + 0.14 * sin(p),
      ];
    });
  }
  // Circular sweep with a transported normal, for ridges, robes, brows and limbs.
  function pipe(mat, points, r, n = 16, m = 6, flat = 1, guide = [0, 0, 1]) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
    const bases = [];
    let b = new V(...guide);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        p = curve.getPoint(t),
        tangent = curve.getTangent(t);
      const x = new V().crossVectors(tangent, b).normalize();
      b = new V().crossVectors(x, tangent).normalize();
      bases.push([p, x, b, typeof r === 'function' ? r(t) : r]);
    }
    surface(mat, m, n, (u, v) => {
      const [p, x, b, R] = bases[Math.round(v * n)];
      const h = sin(u * tau) * R,
        k = cos(u * tau) * R * flat;
      return [
        p.x + h * x.x + k * b.x,
        p.y + h * x.y + k * b.y,
        p.z + h * x.z + k * b.z,
        0.9 + 0.1 * cos(u * tau),
      ];
    });
  }
  function circ(mat, y, w, d, r, n = 56, z = 0) {
    surface(mat, n, 6, (u, v) => [
      sin(tau * u) * (w + r * cos(tau * v)),
      y + r * sin(tau * v),
      z + cos(tau * u) * (d + r * cos(tau * v)),
    ]);
  }
  const taper =
    (w, n = 0.55) =>
    (t) =>
      w * pow(max(0.0001, sin(pi * t)), n);
  const mirror = (s, pts) => pts.map(([x, y, z]) => [s * x, y, z]);

  // Lotus throne with chased rims and two rows of cupped petals.
  body(
    B,
    [
      [0, 0, 0],
      [0, 1.92, 1.5],
      [0.055, 2.06, 1.6],
      [0.14, 2.07, 1.61],
      [0.19, 1.96, 1.53],
      [0.28, 1.92, 1.51],
      [0.37, 1.98, 1.56],
      [0.47, 1.89, 1.46],
      [0.7, 1.76, 1.42],
      [0.93, 1.83, 1.43],
      [1.025, 1.85, 1.46],
      [1.05, 0, 0],
    ],
    52,
    1
  );
  for (const [y, w, d, r] of [
    [0.076, 2.06, 1.61, 0.025],
    [0.19, 1.96, 1.54, 0.018],
    [0.34, 1.98, 1.56, 0.027],
    [0.415, 1.95, 1.51, 0.035],
    [0.99, 1.88, 1.47, 0.035],
  ])
    circ(G, y, w, d, r);
  for (let k = 0; k < 54; k++) {
    const a = (tau * k) / 54;
    oval(R, 1.94 * sin(a), 0.26, 1.53 * cos(a), 0.069, 0.056, 0.064, 6, 4);
  }
  for (let row = 0; row < 2; row++) {
    const N = row ? 20 : 22;
    for (let i = 0; i < N; i++) {
      const a = ((i + row * 0.5) * tau) / N;
      const petal = (u, v) => {
        const b = u * 2 - 1,
          swell = pow(sin(pi * v), 0.76),
          ang = a + 0.194 * swell * b;
        const radius =
          (row ? 1.78 : 1.86) +
          0.25 * swell -
          0.083 * b * b * swell +
          0.105 * swell * (1 - abs(b)) ** 3 +
          0.115 * v;
        return [
          sin(ang) * radius,
          (row ? 0.37 : 0.8) + (row ? 0.655 : -0.42) * v,
          cos(ang) * radius * 0.798,
          0.5 + 0.58 * (1 - b * b) * swell + 0.16 * v,
        ];
      };
      surface(row ? R : A, 10, 8, petal, false);
      for (const f of row ? [0, 0.5, 1] : [0.5]) {
        const pts = Array.from({ length: 7 }, (_, j) => petal(f, j / 6).slice(0, 3));
        pipe(row ? G : R, pts, f === 0.5 ? 0.011 : 0.016, 8, 4);
      }
    }
  }
  circ(B, 0.51, 1.952, 1.544, 0.097, 54);
  circ(B, 0.786, 1.858, 1.485, 0.103, 54);
  // Crossed legs and cascading silk over the front of the seat.
  body(
    R,
    [
      [0.99, 0.4, 0.4],
      [1, 1.48, 1.13, 0, 0.45],
      [1.095, 1.81, 1.38, 0, 0.7],
      [1.24, 1.955, 1.4, 0, 0.95],
      [1.45, 1.95, 1.29, -0.02, 1],
      [1.64, 1.69, 1.17, -0.035, 1.05],
      [1.79, 1.4, 1.0, -0.045, 0.95],
      [1.91, 1.08, 0.84, -0.12, 0.83],
      [2.0, 0.68, 0.58, -0.13, 0.55],
    ],
    48,
    2,
    ([x, y, z, c], a, v) => {
      const f = sin(v * pi),
        t = sin(5 * abs(sin(a)) + 11 * v) * 0.006 * f;
      return [x + t * sin(a), y + 0.085 * f * Math.abs(sin(a)), z + t * cos(a), c + t * 5];
    }
  );
  for (const s of sides) {
    oval(R, s * 1.4, 1.47, 0.245, 0.563, 0.363, 0.67, 20, 10, -s * 0.12);
    const folds = [
      [
        [0, 1.127, 1.4],
        [0.38, 1.095, 1.345],
        [0.79, 1.121, 1.21],
        [1.189, 1.16, 1.063],
        [1.5, 1.278, 0.916],
        [1.77, 1.384, 0.679],
        [1.91, 1.519, 0.464],
      ],
      [
        [0, 1.24, 1.405],
        [0.36, 1.19, 1.38],
        [0.83, 1.212, 1.266],
        [1.19, 1.248, 1.125],
        [1.59, 1.358, 0.833],
        [1.8, 1.496, 0.716],
        [1.888, 1.607, 0.497],
      ],
      [
        [0.015, 1.355, 1.334],
        [0.36, 1.31, 1.334],
        [0.77, 1.291, 1.28],
        [1.2, 1.339, 1.122],
        [1.46, 1.401, 0.955],
        [1.74, 1.55, 0.717],
        [1.82, 1.652, 0.521],
      ],
    ];
    folds.forEach((p, i) =>
      pipe(
        i === 0 ? G : R,
        mirror(s, p),
        (t) => (i === 0 ? 0.028 * (1 - t ** 5) : 0.036 * (1 - t ** 5)),
        22,
        6
      )
    );
  }
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1,
      h = i * 0.095;
    pipe(
      R,
      mirror(s, [
        [-1.64, 1.51, 0.76],
        [-1.12, 1.546, 1.084],
        [-0.41, 1.592 + h * 0.35, 1.136 + h * 0.7],
        [0.17, 1.678 + h, 0.987 + h * 1.3],
        [0.87, 1.825, 0.57],
        [1.35, 1.75, 0.32],
      ]),
      (t) => 0.043 + 0.194 * pow(sin(t * pi), 0.44),
      24,
      12,
      0.85
    );
    for (let k = -1; k < 2; k++) {
      pipe(
        k === 1 ? G : R,
        mirror(s, [
          [-1.61, 1.47, 0.71],
          [-1.13, 1.555 + k * 0.072, 1.258],
          [-0.53, 1.58 + k * 0.085 + h * 0.31, 1.343 + h * 0.56],
          [-0.19, 1.62 + k * 0.082 + h * 0.61, 1.312 + 0.98 * h],
          [0.22, 1.695 + k * 0.074 + h, 1.16 + h * 1.41],
          [0.76, 1.82 + k * 0.065, 0.923],
          [1.28, 1.79, 0.6],
        ]),
        taper(0.024),
        24,
        5
      );
    }
  }
  // Torso, neck and robe.
  body(
    S,
    [
      [1.66, 0.92, 0.59, -0.13, 0.67],
      [2.14, 0.846, 0.66, -0.102, 0.83],
      [2.42, 0.858, 0.686, -0.104, 1],
      [2.7, 0.875, 0.63, -0.126, 0.9],
      [3.05, 0.921, 0.67, -0.139, 0.88],
      [3.28, 0.975, 0.654, -0.131, 1],
      [3.48, 0.977, 0.562, -0.16, 0.99],
      [3.595, 0.886, 0.49, -0.16, 0.961],
      [3.694, 0.597, 0.429, -0.13, 0.845],
      [3.772, 0.374, 0.347, -0.041, 0.8],
      [3.99, 0.337, 0.329, 0.012, 0.64],
      [4.24, 0.376, 0.31, 0.012, 0.5],
    ],
    36
  );
  for (let j = 0; j < 3; j++) {
    const y = 3.81 + j * 0.071;
    pipe(
      S,
      [
        [-0.337, y + 0.067, 0.02],
        [-0.234, y + 0.002, 0.236],
        [0, y - 0.027, 0.308 + 0.012 * j],
        [0.234, y + 0.002, 0.236],
        [0.337, y + 0.067, 0.02],
      ],
      taper(0.022, 0.24),
      18,
      6
    );
  }
  body(
    A,
    [
      [1.57, 1.24, 0.807, -0.1, 0.63],
      [2.04, 0.975, 0.771, -0.068, 0.99],
      [2.33, 0.988, 0.777, -0.086, 1],
      [2.622, 0.96, 0.757, -0.103, 0.96],
      [2.825, 0.969, 0.739, -0.111, 1],
      [2.93, 0.963, 0.72, -0.113, 0.74],
      [3.01, 0.925, 0.684, -0.148, 0.94],
      [3.027, 0.892, 0.656, -0.147, 0.82],
    ],
    36,
    2,
    ([x, y, z, a], theta, v) => [x, y + pow(v, 3) * (0.173 * sin(theta) - 0.109 * cos(theta)), z, a]
  );
  for (let i = 0; i < 5; i++) {
    const y = 2.24 + i * 0.15;
    pipe(
      i === 4 ? G : R,
      [
        [-0.92, y + 0.075, 0.115],
        [-0.656, y, 0.482],
        [-0.261, y - 0.011, 0.659 - 0.013 * i],
        [0.19, y + 0.042, 0.687 - 0.019 * i],
        [0.593, y + 0.175, 0.49],
        [0.915, y + 0.306, 0.054],
      ],
      taper(0.038),
      22,
      6
    );
  }
  for (const s of sides) {
    const mp = (pts) => mirror(s, pts);
    // Sleeves sag naturally from the elbows.
    const armPath = mp([
      [0.698, 3.474, -0.14],
      [0.986, 3.318, -0.126],
      [1.118, 2.97, -0.094],
      [1.197, 2.576, 0.01],
      [1.238, 2.257, 0.14],
      [1.126, 2.04, 0.415],
      [0.883, 1.967, 0.659],
      [0.567, 1.973, 0.86],
    ]);
    pipe(R, armPath, (t) => 0.228 + 0.174 * sin(t * pi) + 0.062 * cos(t * pi), 32, 18, 1.04);
    oval(R, 0.866 * s, 3.347, -0.135, 0.426, 0.345, 0.494, 18, 10, -s * 0.427);
    body(
      R,
      [
        [1.48, 0.034, 0.034, 0.513, 0.59, s * 1.23],
        [1.58, 0.252, 0.364, 0.43, 0.86, s * 1.186],
        [1.8, 0.404, 0.502, 0.347, 0.94, s * 1.133],
        [2.033, 0.433, 0.54, 0.259, 1, s * 1.129],
        [2.33, 0.387, 0.49, 0.13, 0.945, s * 1.22],
        [2.58, 0.354, 0.436, 0.01, 0.9, s * 1.195],
        [2.86, 0.276, 0.36, -0.098, 0.95, s * 1.14],
      ],
      20,
      2
    );
    // Folded kasaya draped over both shoulders.
    const cape = (u, t) => {
      const inner = 0.375 + 0.31 * sin(t * pi * 0.93) - 0.096 * t,
        w = 0.52 + 0.21 * sin(t * pi);
      const x = inner + w * u,
        y = 3.742 - 1.878 * t - 0.143 * u * u;
      const r = 0.32 + 0.438 * sin(pow(t, 0.68) * pi * 0.824);
      const z =
        r -
        0.331 * u +
        0.137 * sin(u * pi) +
        0.032 * sin(6 * pi * u + 0.7 * sin(pi * t)) -
        0.51 * pow(1 - t, 27);
      return [x * s, y, z, 0.874 + 0.148 * sin(6 * pi * u + 0.7 * sin(pi * t)) - 0.13 * u];
    };
    surface(R, 16, 21, cape, false);
    for (const e of [0, 0.105, 0.753]) {
      const b = Array.from({ length: 22 }, (_, i) => cape(e, i / 21).slice(0, 3));
      pipe(e === 0.105 ? A : G, b, e === 0 ? 0.042 : 0.018, 25, 6);
    }
    for (let j = 0; j < 4; j++) {
      const h = 0.164 * j;
      pipe(
        j === 0 ? G : R,
        mp([
          [1.372, 2.618 - h, 0.06],
          [1.545, 2.513 - h, 0.242 + h * 0.39],
          [1.515, 2.42 - h, 0.381 + h * 0.34],
          [1.36, 2.37 - h, 0.557 + h * 0.5],
          [1.047, 2.41 - h, 0.587 + h * 0.49],
          [0.74, 2.64 - h, 0.471],
        ]),
        taper(0.045, 0.86),
        20,
        6
      );
    }
    for (let j = 0; j < 3; j++) {
      const t = j * 0.097;
      pipe(
        j === 0 ? G : A,
        mp([
          [0.702 + t, 2.22, 0.623],
          [0.689 + t, 2.143, 0.865 - t * 0.42],
          [0.712 + t, 1.97, 1.037 - t * 0.55],
          [0.745 + t, 1.74, 0.939 - t * 0.21],
          [0.727 + t, 1.592, 0.848],
          [0.65 + t, 1.54, 0.684],
        ]),
        taper(0.04),
        16,
        6
      );
    }
  }
  // Nested hands, palms up. Thumbs touch over the centre.
  for (const s of sides) {
    const mp = (pts) => mirror(s, pts),
      y = s === 1 ? 1.999 : 2.152;
    pipe(
      S,
      mp([
        [0.799, 1.979, 0.76],
        [0.618, 2.005, 0.906],
        [0.434, y, 1.017],
        [0.292, y, 1.062],
        [0.103, y + 0.012, 1.089],
      ]),
      (t) => 0.136 - 0.06 * t + 0.016 * cos(t * 2 * pi),
      16,
      10,
      1.1
    );
    oval(S, s * 0.304, y, 1.093, 0.259, 0.089, 0.166, 18, 9, -s * 0.065);
    for (let i = 0; i < 4; i++) {
      const z = 1.224 - i * 0.082,
        h = i * 0.01;
      pipe(
        S,
        mp([
          [0.301, y - 0.01 + h, z - 0.024],
          [0.141, y - 0.017 + h, z],
          [0.019, y - 0.022 + h, z + 0.018],
          [-0.093, y - 0.014 + h, z + 0.033],
          [-0.203 - i * 0.015, y + 0.007 + h, z + 0.021],
          [-0.24 - i * 0.012, y + 0.014 + h, z + 0.014],
        ]),
        (t) => 0.046 * pow(1 - t ** 8, 0.45),
        14,
        7
      );
    }
    pipe(
      S,
      mp([
        [0.405, y + 0.034, 1.043],
        [0.29, y + 0.093, 1.096],
        [0.192, 2.266, 1.139],
        [0.094, 2.303, 1.145],
        [0.041, 2.316, 1.147],
        [-0.005, 2.31, 1.148],
      ]),
      (t) => (0.06 + 0.014 * cos(pi * t)) * pow(1 - t ** 8, 0.4),
      14,
      8
    );
  }
  // A quiet, rounded face. The orbital sockets, cheeks, chin and nose are a single
  // continuous surface so the gilding follows the facial anatomy in raking light.
  const skull = [
    [4.001, 0.005, 0.006, 0.286],
    [4.032, 0.166, 0.228, 0.257],
    [4.093, 0.279, 0.338, 0.198],
    [4.17, 0.37, 0.407, 0.156],
    [4.26, 0.446, 0.466, 0.123],
    [4.37, 0.504, 0.511, 0.102],
    [4.48, 0.54, 0.531, 0.082],
    [4.57, 0.557, 0.548, 0.067],
    [4.675, 0.563, 0.568, 0.057],
    [4.8, 0.56, 0.579, 0.048],
    [4.95, 0.554, 0.569, 0.043],
    [5.09, 0.52, 0.547, 0.039],
    [5.24, 0.427, 0.466, 0.037],
    [5.373, 0.253, 0.273, 0.033],
    [5.421, 0.01, 0.01, 0.03],
  ];
  function onHead(y) {
    let i = 0;
    while (i < skull.length - 2 && skull[i + 1][0] < y) i++;
    const a = skull[max(i - 1, 0)],
      b = skull[i],
      c = skull[i + 1],
      d = skull[Math.min(skull.length - 1, i + 2)],
      t = (y - b[0]) / (c[0] - b[0]);
    const s = t * t * (3 - 2 * t);
    return b.map(
      (v, k) =>
        v +
        (c[k] - v) * s +
        (1 - t) *
          t *
          (c[0] - b[0]) *
          (((1 - t) * (c[k] - a[k])) / (c[0] - a[0]) - (t * (d[k] - b[k])) / (d[0] - b[0]))
    );
  }
  function sculpt(x, y) {
    const w = abs(x);
    const bulge = (a, b, c, d) => Math.exp(-(((w - a) / c) ** 2 + ((y - b) / d) ** 2));
    return (
      0.051 * bulge(0.288, 4.416, 0.153, 0.124) +
      0.047 * bulge(0, 4.255, 0.25, 0.155) +
      0.057 * bulge(0, 4.087, 0.172, 0.071) -
      0.011 * bulge(0, 4.156, 0.12, 0.026) -
      0.027 * bulge(0.21, 4.586, 0.157, 0.103) +
      0.037 * bulge(0.198, 4.688, 0.197, 0.065) +
      0.115 * bulge(0, 4.512, 0.071, 0.196) +
      0.114 * bulge(0, 4.386, 0.073, 0.051) +
      0.076 * bulge(0.079, 4.364, 0.047, 0.043) +
      0.014 * bulge(0.031, 4.307, 0.019, 0.045)
    );
  }
  function front(x, y) {
    const [, w, d, z] = onHead(y);
    return z + d * sqrt(max(0, 1 - (x / w) ** 2)) + sculpt(x, y);
  }
  surface(S, 88, 64, (u, v) => {
    const y = 4.001 + v * 1.42,
      [, w, d, z] = onHead(y);
    const a = tau * u,
      x = w * sin(a);
    const q = z + d * cos(a) + (cos(a) > 0 ? sculpt(x, y) : 0);
    const shade =
      cos(a) > 0
        ? 0.99 -
          0.128 * Math.exp(-(((abs(x) - 0.216) / 0.174) ** 2 + ((y - 4.58) / 0.044) ** 2)) -
          0.28 * Math.exp(-(((y - 4.329) / 0.019) ** 2 + (x / 0.126) ** 2))
        : 0.91;
    return [x, y, q, shade - 0.23 * Math.exp(-(((y - 4.0) / 0.058) ** 2))];
  });
  for (const s of sides) {
    const mp = (pts) => mirror(s, pts);
    // Ears and elongated lobes.
    body(
      S,
      [
        [3.907, 0.008, 0.01, 0.084, 0.85, s * 0.545],
        [3.946, 0.077, 0.06, 0.085, 0.91, s * 0.542],
        [4.058, 0.089, 0.081, 0.091, 1, s * 0.559],
        [4.202, 0.067, 0.073, 0.081, 0.91, s * 0.574],
        [4.34, 0.086, 0.087, 0.041, 0.98, s * 0.598],
        [4.474, 0.107, 0.079, 0.022, 0.95, s * 0.619],
        [4.59, 0.088, 0.069, 0.009, 0.88, s * 0.617],
        [4.632, 0.014, 0.018, 0.017, 0.97, s * 0.61],
      ],
      14,
      2
    );
    oval(B, 0.607 * s, 4.42, 0.096, 0.068, 0.137, 0.021, 12, 8, -s * 0.18);
    pipe(
      S,
      mp([
        [0.535, 4.544, 0.111],
        [0.619, 4.599, 0.081],
        [0.701, 4.552, 0.074],
        [0.695, 4.452, 0.088],
        [0.637, 4.315, 0.126],
        [0.6, 4.205, 0.148],
        [0.569, 4.031, 0.164],
        [0.533, 4.001, 0.157],
        [0.512, 4.059, 0.151],
      ]),
      taper(0.028, 0.25),
      24,
      6
    );
    pipe(
      S,
      mp([
        [0.631, 4.528, 0.113],
        [0.597, 4.451, 0.119],
        [0.618, 4.405, 0.121],
        [0.569, 4.312, 0.134],
        [0.571, 4.232, 0.145],
      ]),
      taper(0.024),
      16,
      6
    );

    // Closed eyelids and the calligraphic bronze inlay of the eyebrows.
    const eye = (t, h = 0) => {
      const x = 0.085 + 0.312 * t,
        y = 4.548 + 0.029 * t - 0.027 * sin(pi * t) + h;
      return [s * x, y, front(x, y)];
    };
    surface(
      S,
      22,
      7,
      (t, v) => {
        const p = eye(t, (v - 0.205) * 0.112 * pow(sin(t * pi), 0.59));
        return [
          p[0],
          p[1],
          p[2] + 0.039 * pow(sin(pi * t), 0.74) * sin(pi * (0.165 + 0.83 * v)),
          0.85 + 0.19 * v,
        ];
      },
      false
    );
    function traced(mat, fn, size, flat = 1) {
      const pts = Array.from({ length: 15 }, (_, j) => fn(j / 14));
      pipe(mat, pts, taper(size, 0.48), 22, 6, flat);
    }
    traced(
      [dark, 0x502b1c],
      (t) => {
        const [x, y, z] = eye(t);
        return [x, y, z + 0.038 * pow(sin(t * pi), 0.74) + 0.002];
      },
      0.0098,
      0.75
    );
    traced(
      S,
      (t) => {
        const [x, y, z] = eye(t, -0.026 * pow(sin(pi * t), 0.76));
        return [x, y, z + 0.007];
      },
      0.011
    );
    traced(
      [patina, 0x965022],
      (t) => {
        const [x, y, z] = eye(t, 0.077 * pow(sin(pi * t), 0.61));
        return [x, y, z + 0.003];
      },
      0.0055
    );
    traced(
      [dark, 0x412717],
      (t) => {
        const x = 0.052 + 0.397 * t,
          y = 4.662 + 0.071 * sin(t * pi * 0.98) + 0.009 * t;
        return [s * x, y, front(x, y) + 0.003];
      },
      0.017,
      0.42
    );
    traced(
      [patina, 0x64321c],
      (t) => {
        const x = 0.034 + 0.069 * t,
          y = 4.338 + 0.009 * sin(t * pi) + 0.001 * t;
        return [s * x, y, front(x, y) + 0.005];
      },
      0.0085,
      0.56
    );
  }
  const mouth = (t, v) => {
    const x = 0.149 * (t * 2 - 1),
      h = abs(t * 2 - 1),
      arc = sin(pi * t);
    const y =
      4.233 +
      0.025 * h * h +
      0.002 * cos(4 * t * pi) +
      v * arc * (v < 0 ? 0.035 : 0.025 + 0.013 * sin(h * 5));
    return [x, y, front(x, y) + arc * (0.027 + 0.014 * sin(pi * abs(v)) - 0.025 * v * v) + 0.002];
  };
  surface([metal, 0xd47d42], 26, 8, (t, v) => mouth(t, 2 * v - 1), false);
  pipe(
    [patina, 0x6b2d1e],
    Array.from({ length: 17 }, (_, i) => mouth(i / 16, 0)),
    taper(0.0068, 0.33),
    24,
    6
  );
  oval(G, 0, 4.766, front(0, 4.766), 0.041, 0.041, 0.018);
  oval(GH, 0, 4.766, front(0, 4.766) + 0.01, 0.029, 0.029, 0.018);
  // Dark bronze snail curls and ushnisha.
  function cap(t, a) {
    const f = t * pi * 0.5,
      x = 0.59 * cos(f) * sin(a),
      z = 0.046 + 0.603 * cos(f) * cos(a);
    const h = 4.765 + 0.206 * cos(a) - 0.041 * pow(max(0, cos(a)), 48);
    return [x, h + (5.504 - h) * sin(f), z];
  }
  surface(D, 32, 10, (u, v) => cap(v, tau * u));
  for (let j = 0; j < 7; j++) {
    const t = j / 7,
      n = Math.round(26 * cos(t * pi * 0.5)),
      r = 0.078 - j * 0.001;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * (j % 2)) / n) * tau;
      const [x, y, z] = cap(t, a);
      const tuft = [dark, (j + i) % 3 === 0 ? 0x34323a : 0x29272c];
      oval(tuft, x, y, z, r, 0.079, r, 7, 5);
    }
  }
  oval(D, 0, 5.468, -0.003, 0.285, 0.257, 0.279, 18, 10);
  for (let j = 0; j < 3; j++) {
    const n = [13, 10, 6][j],
      r = [0.233, 0.167, 0.09][j];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * j) / n) * tau;
      oval([dark, 0x2c2825], r * sin(a), 5.531 + 0.079 * j, r * cos(a), 0.071, 0.077, 0.071, 7, 5);
    }
  }
  oval(G, 0, 5.727, 0, 0.073, 0.07, 0.073, 14, 8);
  // The openwork aureole is a separate shallow relief, with a second rose
  // containing the radial rays of the head nimbus.
  function ring(mat, y, z, w, h, r, n = 64, m = 5) {
    surface(mat, n, m, (u, v) => [
      sin(tau * u) * (w + r * cos(tau * v)),
      y + cos(tau * u) * (h + r * cos(tau * v)),
      z + r * sin(tau * v),
    ]);
  }
  ring(B, 3.02, -1.03, 2.123, 2.31, 0.111);
  ring(G, 3.02, -0.953, 2.07, 2.265, 0.037);
  ring(GH, 3.02, -0.972, 2.208, 2.38, 0.023);
  ring(G, 3.02, -1.038, 1.909, 2.133, 0.034);
  for (let j = 0; j < 36; j++) {
    const a = (tau * j) / 36;
    const scale = j % 2 === 0 ? 0.319 : 0.218;
    surface(
      G,
      4,
      8,
      (u, t) => {
        const b = 2 * u - 1,
          l = sin(pi * t),
          f = pow(l, 0.71) * (1.14 - 0.52 * t);
        const d = a + 0.079 * b * f + 0.027 * sin(2 * pi * t) * l;
        const r = (0.169 + scale) * t;
        return [
          (2.034 + r) * sin(d),
          3.02 + (2.219 + r) * cos(d),
          -1.025 + 0.223 * (1 - abs(b)) * f,
          0.48 + 0.65 * f * (1 - abs(b)) + 0.57 * t,
        ];
      },
      false
    );
    surface(
      R,
      4,
      4,
      (u, t) => {
        const d = a + tau / 72 + 0.088 * sin(t * pi) * (2 * u - 1);
        return [
          (1.905 + 0.19 * t) * sin(d),
          3.02 + (2.126 + 0.164 * t) * cos(d),
          -1.042 + 0.092 * sin(pi * t) * sin(pi * u),
        ];
      },
      false
    );
    oval(GH, 2.126 * sin(a), 3.02 + 2.314 * cos(a), -0.923, 0.048, 0.048, 0.048, 6, 4);
  }
  oval([patina, 0x8e4821], 0, 4.428, -0.745, 1.087, 1.087, 0.077, 48, 8);
  for (const [r, w, mat] of [
    [0.781, 0.024, G],
    [1.059, 0.039, GH],
    [1.129, 0.018, G],
    [1.263, 0.031, G],
  ]) {
    ring(mat, 4.428, -0.692, r, r, w, 48);
  }
  for (let i = 0; i < 44; i++) {
    const a = (i * tau) / 44;
    surface(
      i % 2 ? R : G,
      4,
      3,
      (u, t) => {
        const b = u * 2 - 1,
          d = a + b * 0.066 * (1.01 - 0.5 * t),
          r = 0.648 + 0.425 * t;
        return [
          r * sin(d),
          4.428 + r * cos(d),
          -0.663 + 0.048 * (1 - abs(b)),
          0.41 + 0.54 * t + 0.259 * (1 - abs(b)),
        ];
      },
      false
    );
    surface(
      i % 2 ? G : GH,
      4,
      4,
      (u, t) => {
        const d = a + 0.071 * (2 * u - 1) * sin(pi * t),
          r = 1.112 + 0.161 * t;
        return [
          r * sin(d),
          4.428 + r * cos(d),
          -0.691 + 0.061 * sin(pi * t) * sin(pi * u),
          0.63 + 0.46 * sin(u * pi),
        ];
      },
      false
    );
  }
  for (const { mat, pos, col, idx } of parts) {
    if (!idx.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
    // Baked colour values approximate the warm bounce of the gilded surface and
    // reduce reflected light in the deeper folds. No shadow texture is needed.
    const pixels = geometry.attributes.color;
    const normals = geometry.attributes.normal;
    const falloff = (d, r) => Math.exp(-((d / r) ** 2));
    for (let i = 0; i < pixels.count; i++) {
      const x = abs(pos[3 * i]),
        y = pos[3 * i + 1],
        z = pos[3 * i + 2];
      const ny = normals.getY(i),
        nz = normals.getZ(i);

      let a = 1;
      if (mat === skin.mat) {
        if (y > 3.68) {
          a -= 0.29 * falloff(y - 3.973, 0.169);
          a -= 0.26 * falloff(y - (4.95 - 0.18 * (x / 0.56) ** 4), 0.083);
          a -= 0.18 * falloff(x - 0.5, 0.098) * falloff(y - 4.35, 0.61);
          a -= 0.11 * falloff(x - 0.206, 0.183) * falloff(y - 4.56, 0.043);
        } else {
          a -= 0.31 * falloff(y - 2.97 - 0.16 * x, 0.17) * falloff(x, 0.69);
          a -= 0.31 * falloff(y - 2.07, 0.32) * falloff(x - 0.595, 0.156);
          a -= 0.27 * falloff(x - 0.579, 0.155) * falloff(y - 3.315, 0.358);
        }
      }
      if (mat === metal.mat && y > 1.01) {
        a -= 0.43 * falloff(y - 1.835, 0.091) * falloff(x, 0.99);
        a -= 0.34 * falloff(y - 1.067, 0.114);
        a -= 0.22 * falloff(y - 2.059, 0.176) * falloff(x, 0.77);
        a -= 0.23 * falloff(x - 0.648, 0.064) * falloff(y - 2.755, 0.54);
        a -= 0.27 * falloff(x - 1.067, 0.122) * falloff(y - 2.79, 0.67);
      }
      if (z < -0.7) a -= 0.26 * falloff(x, 0.98) * falloff(y - 3.55, 1.86);
      if (mat !== dark.mat) {
        a *= 0.81 + 0.24 * max(0, ny) + 0.19 * max(0, nz) - 0.27 * max(0, -ny);
        a *= 0.95 + 0.05 * cos(6 * ny + 2 * nz);
      }
      pixels.setXYZ(
        i,
        pixels.getX(i) * a,
        pixels.getY(i) * a * (0.81 + 0.19 * a),
        pixels.getZ(i) * a * (0.67 + 0.33 * a)
      );
    }
    group.add(new T.Mesh(geometry, mat));
  }
  return group;
}
