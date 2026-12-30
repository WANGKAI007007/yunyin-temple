// Original hand-modelled accessories in metres. Front is local +Z.
import * as T from './three.module.js';
const { PI, sin, cos, pow, abs, sqrt, exp, max, min } = Math,
  TAU = PI * 2;
const wood = 0x66291f,
  lacquer = 0x903a26,
  shadow = 0x301914,
  bead = 0xd6a34a,
  gold = 0xf2bf5a,
  light = 0xffdf86,
  old = 0x986023;
const red = 0xba2530,
  ruby = 0x8b1422,
  rasp = 0x701024;
const rim = 0xa8783c,
  brass = 0xd49841,
  bronze = 0x6f4e2d,
  deep = 0x43301e;
const v = (x, y, z) => new T.Vector3(x, y, z);
function model(name) {
  const group = new T.Group(),
    pos = [],
    rgb = [],
    idx = [];
  group.name = name;
  let seed = 197,
    rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const cache = new Map();
  function point(x, y, z, c, f = 1) {
    let C = cache.get(c);
    if (!C) {
      C = new T.Color(c);
      cache.set(c, C);
    }
    pos.push(x, y, z);
    rgb.push(C.r * f, C.g * f, C.b * f);
  }
  function patch(n, m, at, wrap = false) {
    const off = pos.length / 3,
      pitch = wrap ? n : n + 1;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < pitch; i++) {
        point(...at(i / n, j / m, i, j));
        if (j && i < n) {
          const a = off + j * pitch + i,
            b = i + 1 === pitch ? a + 1 - pitch : a + 1;
          idx.push(a - pitch, b - pitch, a, a, b - pitch, b);
        }
      }
  }
  // [height, radius, colour, ambient occlusion, x shift, z shift].
  function turned(rows, n = 32, x = 0, z = 0, finish = null) {
    patch(
      n,
      rows.length - 1,
      (u, t, i, j) => {
        const [y, r, c, f = 1, a = 0, b = 0] = rows[j],
          ang = u * TAU,
          p = [x + a + r * sin(ang), y, z + b + r * cos(ang), c, f];
        return finish ? finish(p, ang, t, i, j) : p;
      },
      true
    );
  }
  function oval(x, y, z, w, h, d, c, n = 9, m = 5) {
    patch(
      n,
      m,
      (u, t) => {
        let a = TAU * u,
          b = PI * (t - 0.5),
          r = cos(b);
        return [x + w * r * sin(a), y + h * sin(b), z + d * r * cos(a), c, 0.81 + 0.19 * t];
      },
      true
    );
  }
  function box(x, y, z, w, h, d, c) {
    const p = v(x, y, z),
      X = v(w * 0.5, 0, 0),
      Y = v(0, h * 0.5, 0),
      Z = v(0, 0, d * 0.5);
    for (let s of [-1, 1])
      for (let [a, b, n, f] of [
        [X, Y, Z, 1],
        [Z, X, Y, s > 0 ? 1 : 0.65],
        [Y, Z, X, 0.88],
      ]) {
        patch(1, 1, (u, t) => [
          ...p
            .clone()
            .addScaledVector(n, s)
            .addScaledVector(a, s * (2 * u - 1))
            .addScaledVector(b, 2 * t - 1)
            .toArray(),
          c,
          f,
        ]);
      }
  }
  // Raised chasing or silk thread laid along a contour.
  function tube(path, r, c, n = 5) {
    const points = path.map((p) => v(...p));
    let base = v(0, 0, 1);
    const parts = points.map((p, j) => {
      const t = points[min(j + 1, points.length - 1)]
        .clone()
        .sub(points[max(0, j - 1)])
        .normalize();
      if (abs(base.dot(t)) > 0.99) base = abs(t.x) > 0.9 ? v(0, 1, 0) : v(1, 0, 0);
      const a = t.clone().cross(base).normalize();
      base = a.clone().cross(t).normalize();
      return [p, base, a];
    });
    patch(
      n,
      parts.length - 1,
      (u, t, i, j) => {
        let [p, x, z] = parts[j],
          a = u * TAU,
          d = typeof r === 'number' ? r : r(t);
        return [
          ...p
            .clone()
            .addScaledVector(x, d * cos(a))
            .addScaledVector(z, d * sin(a))
            .toArray(),
          c,
          0.76 + 0.24 * cos(a),
        ];
      },
      true
    );
  }
  // Ring of pointed lotus petals assembled as two-tone embroidery.
  function rosette(project, r) {
    const xy = (x, y, h, c, f = 1) => [...project(x * r, y * r, h), c, f];
    const at = (a, d, h, c, f) => xy(d * sin(a), d * cos(a), h, c, f);
    for (const [d, w, col] of [
      [1, 0.028, gold],
      [0.937, 0.012, bead],
      [0.868, 0.012, light],
      [0.25, 0.042, bead],
      [0.177, 0.116, gold],
      [0.068, 0.067, old],
    ]) {
      patch(56, 1, (u, t) => at(u * TAU, d - w * t, 0.0018, col, 0.87 + 0.13 * sin(u * 16 * PI)), true);
    }
    for (let i = 0; i < 28; i++) {
      let a = (i * TAU) / 28;
      patch(2, 1, (u, t) =>
        at(a + 0.1 * (u - 0.5), 0.897 + (1 - abs(2 * u - 1)) * (2 * t - 1) * 0.032, 0.002, gold)
      );
    }
    for (let i = 0; i < 12; i++) {
      for (let k of [0, 1]) {
        const a = (TAU * (i + k * 0.5)) / 12,
          sz = k ? 0.57 : 0.835;
        patch(4, 6, (u, t) => {
          const d = (0.21 + 0.79 * t) * sz,
            q = (2 * u - 1) * sin(PI * t) * sz * 0.148;
          return xy(
            d * sin(a) + q * cos(a),
            d * cos(a) - q * sin(a),
            0.0025 + k * 0.00075,
            u === 0.5 ? old : u < 0.5 ? light : bead,
            0.6 + 0.5 * t
          );
        });
      }
    }
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    group.add(new T.Mesh(geo, new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide })));
    return group;
  }
  return { patch, turned, box, tube, oval, rand, rosette, finish };
}

export function table() {
  const { patch, turned, box, tube, oval, rosette, finish } = model('Rosewood altar');
  for (let s of [-1, 1])
    for (let k of [-1, 1]) {
      let x = 1.57 * s,
        z = 0.33 * k;
      const foot = [
        [0, 0.064, shadow, 0.69, 0.042],
        [0.019, 0.075, lacquer, 1, 0.042],
        [0.034, 0.079, bead, 1, 0.041],
        [0.047, 0.072, wood, 0.85, 0.04],
        [0.082, 0.084, lacquer, 1, 0.044],
        [0.115, 0.065, wood, 0.75, 0.034],
        [0.139, 0.058, bead, 1, 0.021],
        [0.155, 0.053, shadow, 1, 0.016],
        [0.243, 0.055, wood, 0.85, -0.008],
        [0.354, 0.057, lacquer, 1, -0.022],
        [0.489, 0.061, lacquer, 1, -0.014],
        [0.58, 0.072, wood, 1, 0],
        [0.607, 0.076, bead, 1, 0.01],
        [0.63, 0.097, wood, 1, 0.017],
        [0.698, 0.113, lacquer, 0.93, 0.015],
        [0.775, 0.106, wood, 0.79, 0.003],
        [0.84, 0.091, shadow, 0.58, 0],
      ];
      turned(
        foot.map(([y, r, c, a, d]) => [y, r, c, a, s * d, k * d * 0.63]),
        10,
        x,
        z
      );
      const rail = [
        [0.05, 0.281],
        [0.1, 0.303],
        [0.132, 0.382],
        [0.111, 0.475],
        [0.093, 0.533],
        [0.099, 0.583],
        [0.124, 0.607],
        [0.137, 0.594],
        [0.127, 0.574],
      ];
      const cloud = [
        [0.813, 1.57],
        [0.68, 1.485],
        [0.599, 1.43],
        [0.541, 1.36],
        [0.54, 1.308],
        [0.575, 1.273],
        [0.625, 1.285],
        [0.636, 1.322],
        [0.615, 1.34],
        [0.591, 1.326],
      ];
      tube(
        rail.map(([o, y]) => [x - s * o, y, z + k * 0.002]),
        0.012,
        bead,
        4
      );
      tube(
        cloud.map(([y, x]) => [x * s, y, 0.364 * k]),
        0.044,
        wood,
        7
      );
      tube(
        cloud.map(([y, x]) => [x * s, y, 0.402 * k]),
        0.009,
        gold
      );
      tube(
        [
          [1.571 * s, 0.82, z + 0.04 * k],
          [1.37 * s, 0.716, z + 0.04 * k],
          [1.08 * s, 0.6, z + 0.04 * k],
          [0.995 * s, 0.615, z + 0.04 * k],
          [1.007 * s, 0.66, z + 0.04 * k],
          [1.043 * s, 0.645, z + 0.04 * k],
        ],
        0.027,
        lacquer
      );
    }
  for (let s of [-1, 1]) {
    box(1.55 * s, 0.233, 0, 0.079, 0.081, 0.694, wood);
    box(1.57 * s, 0.743, 0, 0.106, 0.157, 0.67, wood);
    box(1.628 * s, 0.715, 0, 0.012, 0.01, 0.632, bead);
  }
  for (let [y, w, h, d, c] of [
    [0.745, 3.174, 0.141, 0.744, wood],
    [0.814, 3.39, 0.049, 0.86, shadow],
    [0.837, 3.48, 0.021, 0.885, lacquer],
    [0.862, 3.443, 0.04, 0.86, wood],
    [0.889, 3.52, 0.025, 0.93, bead],
    [0.913, 3.6, 0.044, 1, lacquer],
    [0.941, 3.571, 0.015, 0.971, wood],
    [0.95, 3.551, 0.007, 0.954, 0x8d4730],
  ]) {
    box(0, y, 0, w, h, d, c);
  }
  for (let y of [0.687, 0.795, 0.852, 0.869, 0.932])
    box(
      0,
      y,
      y < 0.813 ? 0.375 : y < 0.89 ? 0.432 : 0.501,
      y < 0.813 ? 3.1 : y < 0.89 ? 3.44 : 3.576,
      0.007,
      0.004,
      bead
    );
  // Linked key fret across both sides of the apron.
  for (let k of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const x = k * (0.548 + j * 0.133);
      const path = [
        [0, 0],
        [0.72, 0],
        [0.72, 0.65],
        [0.38, 0.65],
        [0.38, 0.4],
        [0.515, 0.4],
      ];
      for (let f of [0, 1])
        tube(
          path.map(([a, b]) => [x + k * 0.13 * (f ? 1 - a : a), 0.701 + 0.079 * (f ? 1 - b : b), 0.379]),
          0.0053,
          brass,
          4
        );
    }
  // A continuous silk runner with narrow double brocade selvages.
  const width = 0.494;
  const pleat = (x, y) => 0.516 + (0.954 - y) * (0.012 * sin(43 * x) + 0.007 * sin(23 * x));
  function silk(x0, x1, c, lift = 0) {
    const rows = [
      [0.959, -0.489],
      [0.959, 0.476],
      [0.956, 0.497],
      [0.941, 0.511],
      [0.92, 0.516],
      [0.896, 0.517],
      [0.776, 0.517],
      [0.601, 0.517],
      [0.463, 0.517],
      [0.402, 0.517],
    ];
    patch(c === red ? 42 : 8, rows.length - 1, (u, t, i, j) => {
      const [y, z] = rows[j],
        x = x0 + u * (x1 - x0);
      const fade = 1 - 0.18 * pow(sin(x * 24), 2) * t;
      return [
        x,
        y + (j < 3 ? lift : 0),
        j < 5 ? z + lift : pleat(x, y) + lift,
        c,
        fade * (j < 3 ? 0.94 : 1),
      ];
    });
  }
  silk(-width, width, red);
  // Narrow top strips are flush with the highest surface of the cloth.
  for (let s of [-1, 1])
    for (let [x, d, c] of [
      [0.49, 0.009, bead],
      [0.467, 0.012, old],
      [0.445, 0.018, gold],
      [0.413, 0.004, gold],
    ])
      silk(s * x - d / 2, s * x + d / 2, c, 0.001);
  for (let [y, h, c] of [
    [0.412, 0.016, bead],
    [0.447, 0.007, gold],
    [0.469, 0.004, light],
  ])
    patch(42, 1, (u, t) => {
      let x = width * (2 * u - 1);
      return [x, y + t * h, pleat(x, y) + 0.002, c];
    });
  rosette((x, y, l) => [x, 0.674 + y, pleat(x, 0.674 + y) + l + 0.002], 0.19);
  for (let k = 0; k < 48; k++) {
    const x = (k - 23.5) * 0.0205,
      y = 0.409,
      z = pleat(x, y);
    tube(
      [
        [x, y, z],
        [x, y - 0.031, z + 0.005],
        [x + 0.003 * sin(k), y - 0.087 - 0.009 * cos(2 * k), z + 0.008],
      ],
      (t) => 0.0048 + 0.0035 * t,
      k % 3 ? bead : light,
      4
    );
  }
  for (let s of [-1, 1]) {
    for (let y of [0.528, 0.808]) {
      const X = s * 0.311;
      oval(X, y, pleat(X, y) + 0.001, 0.023, 0.023, 0.006, bead, 7, 4);
      for (let i = 0; i < 4; i++)
        oval(
          X + 0.044 * sin((i * PI) / 2),
          y + 0.044 * cos((i * PI) / 2),
          pleat(X, y) + 0.003,
          0.014,
          0.016,
          0.004,
          gold,
          6,
          3
        );
    }
  }
  const altar = finish();
  altar.children[0].geometry.scale(1, 1, 0.958);
  return altar;
}

export function burner() {
  const { patch, turned, tube, oval, rand, finish } = model('Twin dragon bronze censer');
  // Broad-bellied tripod with a rolled lip and darker oxidized recesses.
  const profile = [
    [0.072, 0.003, deep, 0.55],
    [0.073, 0.118, deep, 0.53],
    [0.084, 0.141, bronze, 0.74],
    [0.093, 0.154, old, 0.86],
    [0.102, 0.161, rim],
    [0.11, 0.166, deep],
    [0.115, 0.169, bronze],
    [0.133, 0.192, bronze],
    [0.158, 0.21, rim, 0.93],
    [0.187, 0.223, bronze],
    [0.195, 0.227, gold],
    [0.202, 0.227, brass],
    [0.207, 0.224, deep],
    [0.21, 0.224, bronze],
    [0.239, 0.222, 0x89623d],
    [0.253, 0.219, bronze],
    [0.26, 0.217, deep],
    [0.263, 0.218, brass],
    [0.269, 0.217, gold],
    [0.274, 0.212, bronze],
    [0.286, 0.197, bronze],
    [0.298, 0.185, deep],
    [0.304, 0.183, rim],
    [0.318, 0.184, bronze],
    [0.323, 0.195, brass],
    [0.33, 0.197, deep],
    [0.336, 0.193, 0x694524],
    [0.341, 0.211, rim],
    [0.35, 0.216, brass],
    [0.356, 0.216, light],
    [0.365, 0.21, brass],
    [0.369, 0.19, gold],
    [0.364, 0.181, rim],
    [0.354, 0.18, deep],
    [0.322, 0.161, shadow],
  ];
  turned(profile, 52, 0, 0, (p, a, t, i, j) => {
    const lightness = 0.85 + 0.12 * cos(8 * a + 2 * t) + 0.11 * rand();
    p[4] = (p[4] || 1) * lightness;
    if (
      [4, 7, 8, 9, 13, 14, 15, 19, 20, 21, 22, 23].includes(j) &&
      sin(13 * a + 4 * t) * 0.4 + rand() > 0.97
    )
      p[3] = 0x4a6b58;
    return p;
  });
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3;
    turned(
      [
        [0, 0.0002, deep],
        [0, 0.027, deep],
        [0.008, 0.028, rim],
        [0.018, 0.024, old],
        [0.046, 0.021, bronze],
        [0.076, 0.032, rim],
        [0.09, 0.039, old],
        [0.11, 0.038, gold],
        [0.135, 0.035, bronze],
        [0.15, 0.016, deep],
      ],
      12,
      0,
      0,
      ([x, y, z, c, f]) => {
        const d = 0.144 + 0.012 * cos(y * 38);
        return [x + d * sin(a), y, z + d * cos(a), c, f];
      }
    );
  }
  // Hammered pale ash in the mouth. Its central bed receives the three sticks.
  patch(
    50,
    12,
    (u, t) => {
      let a = u * TAU,
        r = 0.182 * t,
        h = 0.355 + 0.0021 * (rand() - 0.5) - pow(t, 5) * 0.002;
      return [
        r * sin(a),
        h,
        r * cos(a),
        rand() > 0.75 ? 0xb8a38a : 0xe2d4bb,
        (0.64 + 0.49 * rand()) * (1 - 0.42 * t ** 4),
      ];
    },
    true
  );
  for (let i = 0; i < 44; i++) {
    let a = rand() * TAU,
      d = 0.161 * sqrt(rand());
    oval(
      sin(a) * d,
      0.355,
      cos(a) * d,
      0.0015 + rand() * 0.002,
      0.0014,
      0.0012,
      rand() > 0.5 ? 0x785541 : 0xc5b8a1,
      5,
      2
    );
  }
  // A band of chased lotus petals at the lower belly.
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    patch(4, 5, (u, t) => {
      const h = 0.116 + 0.074 * t,
        q = 2 * u - 1,
        s = a + 0.121 * q * pow(sin(PI * t), 0.78);
      const r = 0.173 + 0.091 * t - 0.039 * t * t + 0.006 * (1 - abs(q)) * sin(PI * t);
      return [
        r * sin(s),
        h,
        r * cos(s),
        u === 0.5 ? light : u === 0 || u === 1 ? deep : rim,
        0.72 + 0.33 * t,
      ];
    });
  }
  // Repeating diamond fret, raised gilt bosses and studs.
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    const edge = (j, h, w) => [w * sin(a + j), h, w * cos(a + j)];
    const mid = edge(0, 0.235, 0.2225);
    oval(...mid, 0.0074, 0.0074, 0.0074, light, 6, 3);
    tube(
      [
        edge(-0.13, 0.235, 0.226),
        edge(0, 0.255, 0.222),
        edge(0.13, 0.235, 0.226),
        edge(0, 0.214, 0.227),
        edge(-0.13, 0.235, 0.226),
      ],
      0.0028,
      bead,
      4
    );
    oval(...edge(0, 0.31, 0.185), 0.004, 0.004, 0.004, brass, 5, 3);
  }
  // The two handles curl back into sculpted side lugs.
  for (let s of [-1, 1]) {
    let handle = [
      [0.196, 0.274],
      [0.22, 0.292],
      [0.239, 0.321],
      [0.249, 0.37],
      [0.267, 0.395],
      [0.295, 0.406],
      [0.317, 0.403],
      [0.325, 0.384],
      [0.321, 0.366],
      [0.307, 0.343],
      [0.293, 0.323],
      [0.282, 0.294],
      [0.277, 0.268],
      [0.257, 0.24],
      [0.212, 0.226],
    ];
    tube(
      handle.map(([x, y]) => [x * s, y, 0]),
      (t) => 0.0135 + 0.01 * pow(cos(PI * t), 6),
      rim,
      9
    );
    for (let k of [-1, 1])
      tube(
        handle.map(([x, y]) => [x * s, y, 0.013 * k]),
        0.0038,
        gold,
        4
      );
    oval(0.225 * s, 0.244, 0, 0.034, 0.037, 0.046, rim);
    oval(0.236 * s, 0.25, 0.037, 0.017, 0.017, 0.014, old);
    oval(0.236 * s, 0.25, 0.047, 0.009, 0.009, 0.008, gold);
    tube(
      [
        [0.277, 0.269],
        [0.304, 0.296],
        [0.318, 0.302],
        [0.328, 0.291],
        [0.324, 0.278],
        [0.315, 0.276],
        [0.309, 0.282],
      ].map(([x, y]) => [s * x, y, 0]),
      0.0078,
      brass,
      7
    );
  }
  return finish();
}

export function lamp() {
  const { patch, turned, tube, oval, finish } = model('Lotus lamp');
  const stand = [
    [0, 0.001, deep],
    [0, 0.082, deep],
    [0.008, 0.088, rim],
    [0.014, 0.09, gold],
    [0.02, 0.086, brass],
    [0.023, 0.078, deep],
    [0.03, 0.075, bead],
    [0.043, 0.065, brass],
    [0.052, 0.041, rim],
    [0.059, 0.037, deep],
    [0.066, 0.043, gold],
    [0.076, 0.034, brass],
    [0.097, 0.022, old],
    [0.116, 0.019, bead],
    [0.122, 0.021, rim],
    [0.126, 0.027, gold],
    [0.136, 0.032, brass],
    [0.149, 0.035, 0xecaf43],
    [0.16, 0.032, gold],
    [0.168, 0.023, rim],
    [0.174, 0.019, deep],
    [0.179, 0.023, gold],
    [0.187, 0.026, rim],
    [0.2, 0.041, brass],
    [0.212, 0.065, bead],
    [0.218, 0.075, gold],
    [0.228, 0.077, bronze],
    [0.232, 0.071, rim],
    [0.244, 0.038, old],
    [0.248, 0.003, rim],
  ];
  turned(stand, 26);
  for (let layer = 0; layer < 2; layer++) {
    const petals = layer ? 8 : 10;
    for (let i = 0; i < petals; i++) {
      const a = ((i + (layer ? 0.5 : 0)) / petals) * TAU;
      function petal(u, t) {
        const w = 2 * u - 1;
        let q = a + w * (layer ? 0.54 : 0.44) * pow(max(0, sin(PI * t)), 0.63);
        const dist = 0.045 + (layer ? 0.076 : 0.122) * pow(t, 0.8) + 0.016 * sin(PI * t) * (1 - w * w);
        let y = 0.225 + (layer ? 0.154 : 0.115) * pow(t, 1.25) + 0.02 * w * w * sin(PI * t);
        const col =
          t > 0.86
            ? 0xff8c32
            : t > 0.66
              ? 0xff5318
              : t > 0.37
                ? 0xf02b14
                : t > 0.18
                  ? 0xc42029
                  : 0x8d0e28;
        return [dist * sin(q), y, dist * cos(q), col, (1.31 - 0.56 * abs(w)) * (0.42 + 0.76 * t)];
      }
      patch(6, 7, petal);
      for (let u of [0, 1])
        tube(
          Array.from({ length: 8 }, (_, i) => petal(u, i / 7).slice(0, 3)),
          0.00265,
          light,
          4
        );
      tube(
        Array.from({ length: 8 }, (_, i) => petal(0.5, i / 7).slice(0, 3)),
        0.00125,
        brass,
        3
      );
    }
  }
  turned(
    [
      [0.244, 0.019, deep],
      [0.322, 0.073, brass],
      [0.36, 0.08, rim],
      [0.372, 0.082, light],
      [0.38, 0.078, gold],
      [0.38, 0.07, old],
      [0.373, 0.068, 0x944c16],
      [0.373, 0.0001, 0xed8621],
    ],
    32
  );
  turned(
    [
      [0.373, 0.015, old],
      [0.379, 0.012, gold],
      [0.386, 0.009, old],
      [0.39, 0.006, 0x231915],
      [0.408, 0.005, 0x292125],
      [0.418, 0.002, 0x42332f],
      [0.418, 0, 0x31221f],
    ],
    8
  );
  return finish();
}

export function mat() {
  const { patch, turned, tube, oval, rosette, finish } = model('Lotus meditation cushion');
  // Edge gathering and central compression of the silk.
  const shape = [
    [0, 0.015, rasp, 0.44],
    [0, 0.429, rasp, 0.55],
    [0.012, 0.487, rasp, 0.56],
    [0.025, 0.524, red, 0.73],
    [0.031, 0.532, bead],
    [0.036, 0.534, light],
    [0.044, 0.539, ruby],
    [0.078, 0.547, red],
    [0.096, 0.544, ruby],
    [0.112, 0.536, red],
    [0.116, 0.538, gold],
    [0.122, 0.529, bead],
    [0.131, 0.516, red],
    [0.144, 0.489, ruby],
    [0.151, 0.46, gold],
    [0.153, 0.451, old],
    [0.155, 0.44, red],
    [0.156, 0.421, ruby],
    [0.157, 0.415, light],
    [0.157, 0.41, gold],
    [0.157, 0.4, red],
    [0.154, 0.34, red],
    [0.15, 0.275, ruby],
    [0.142, 0.209, red],
    [0.139, 0.167, red],
    [0.137, 0.071, ruby],
    [0.136, 0.001, rasp],
  ];
  turned(shape, 86, 0, 0, (p, a, t, i, j) => {
    const crease = 0.76 + 0.24 * cos(28 * a + 5 * t) ** 2,
      w = j >= 7 && j < 15 ? 0.005 : 0.001;
    const dr = w * sin(14 * a);
    return [
      p[0] - abs(dr) * sin(a),
      p[1],
      p[2] - abs(dr) * cos(a),
      p[3],
      (p[4] || 1) * (j > 5 && j < 14 ? crease : 1),
    ];
  });
  rosette((x, z, h) => [x, min(0.157, 0.137 + (0.023 * (x * x + z * z)) / 0.148) + h, z], 0.376);
  for (let i = 0; i < 28; i++) {
    const a = (i * TAU) / 28;
    const project = (t, h) => [0.546 * sin(a + t), h, 0.546 * cos(a + t)];
    tube(
      [
        project(-0.111, 0.072),
        project(-0.055, 0.091),
        project(0, 0.096),
        project(0.055, 0.091),
        project(0.111, 0.072),
      ],
      0.0026,
      bead,
      4
    );
    oval(...project(0, 0.067), 0.004, 0.01, 0.004, light, 5, 3);
  }
  // Four gold thread bundles rest on the edge without exceeding the cushion radius.
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2;
    for (let k = -4; k <= 4; k++) {
      let q = a + 0.0078 * k;
      tube(
        [
          [0.484, 0.146],
          [0.52, 0.134],
          [0.544, 0.114],
          [0.545, 0.076],
          [0.543, 0.033 + 0.007 * cos(k)],
        ].map(([r, y]) => [r * sin(q), y, r * cos(q)]),
        0.0028,
        k % 2 ? bead : light,
        4
      );
    }
    oval(0.517 * sin(a), 0.133, 0.517 * cos(a), 0.014, 0.013, 0.014, brass);
  }
  return finish();
}
