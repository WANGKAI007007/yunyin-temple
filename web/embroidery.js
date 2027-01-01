// Local repoussé and inlay for the smaller halls. Work in the same coordinates
// as the object being chased, then apply its parent drapery's stretch once.
const { sin, cos, sqrt, PI, abs, max, min } = Math;
const tau = PI * 2,
  sides = [-1, 1];
const gold = 0xe1ae59,
  light = 0xf0cd87,
  bronze = 0x8c5227,
  jade = 0x24544d;
const cord = 0x982f1c,
  cinnabar = 0xb24927;
const cap = (v) => max(0.012, sin(PI * v));
const taper = (r) => (v) => r * (0.04 + 0.96 * sqrt(cap(v)));

// Sixteen chased lotus petals wrap the bowl. The kundika carries a finer
// celadon frieze and a second set of descending sepals below the neck.
function vessel(st, vase) {
  const { study, surface, hoop } = st;
  const x = vase ? 0.24 : 0,
    z = vase ? 0.721 : 0.863;
  function frieze(number, shoulder) {
    for (let j = 0; j < number; j++) {
      surface(
        vase ? jade : gold,
        study ? 10 : 4,
        study ? 11 : 4,
        (u, v) => {
          const f = shoulder ? 1 - v : v;
          const h = cap(f) ** 0.68,
            w = 2 * u - 1;
          const a = (tau * (j + (shoulder ? 0.5 : 0) + 0.46 * w * h)) / number;
          const y = shoulder ? 2.229 + 0.066 * v : vase ? 2.048 + 0.118 * v : 1.766 + 0.12 * v;
          const t = (y - 1.775) / 0.143;
          const rx = shoulder
            ? 0.134 - (0.07 * (y - 2.227)) / 0.075
            : vase
              ? 0.143 + (0.014 * (y - 2.044)) / 0.116
              : 0.334 + 0.003 * t;
          const rz = vase ? rx : 0.314 + 0.02 * t;
          // Sink the outer bevel through the wall. Leave a polished middle rib.
          const raise = (1 - w * w) * h;
          const lip = (vase ? 0.011 : 0.017) * (raise + 0.23 * (1 - abs(w)) - 0.25);
          const metal = abs(w) < 0.12 || abs(w) > 0.72;
          return [
            x + (rx + lip) * sin(a),
            y,
            z + (rz + lip) * cos(a),
            0.7 + 0.3 * raise + 0.18 * f,
            metal ? (vase ? gold : light) : vase ? 0x54877a : 0x97592e,
          ];
        },
        false
      );
    }
  }
  frieze(vase ? 12 : 16, false);
  if (study && vase) {
    frieze(12, true);
    hoop(gold, x, 2.225, z, 0.135, 0.135, 0.0045, 40);
    hoop(jade, x, 2.318, z, 0.063, 0.063, 0.005, 40);
    hoop(gold, x, 2.405, z, 0.057, 0.057, 0.004, 40);
  }
}

// A double-loop silk knot at the meeting point of the two bead strands.
// The tassel sweeps outwards with the rise of the belly.
function knot(st) {
  const { study, pipe, oval } = st;
  for (const s of sides) {
    pipe(
      cord,
      [
        [0, 1.969, 1.036],
        [s * 0.067, 1.943, 1.062],
        [s * 0.081, 1.894, 1.101],
        [s * 0.038, 1.888, 1.117],
        [0, 1.94, 1.081],
      ],
      0.015,
      study ? 30 : 8,
      study ? 8 : 5
    );
  }
  oval(gold, 0, 1.934, 1.079, 0.036, 0.047, 0.029, study ? 18 : 7, study ? 11 : 5);
  oval(jade, 0, 1.927, 1.1, 0.022, 0.027, 0.019, study ? 16 : 6, study ? 10 : 4);
  const count = study ? 8 : 3;
  for (let j = -count; j <= count; j++) {
    const d = j / count;
    pipe(
      j % 2 ? cord : cinnabar,
      [
        [0, 1.909, 1.091],
        [0.008 * d, 1.879, 1.108],
        [0.029 * d, 1.816, 1.145],
        [0.053 * d + 0.011, 1.741 + 0.015 * d * d, 1.19],
      ],
      (t) => (study ? 0.0049 : 0.012) * (0.66 + 0.34 * t),
      study ? 16 : 4,
      study ? 5 : 4
    );
  }
  if (study) {
    for (const s of sides) {
      pipe(
        gold,
        [
          [-0.022, 1.889 + s * 0.005, 1.104],
          [0, 1.889 + s * 0.005, 1.118],
          [0.022, 1.889 + s * 0.005, 1.104],
        ],
        0.004,
        10,
        6
      );
    }
  }
}

// The curved guard carries a lotus clasp. Inlay lies on the two planes of
// the diamond section, without projecting past either edge of the blade.
function sword(st, prince) {
  const { study, surface, pipe } = st;
  const [x, y, z, h, slope] = prince
    ? [-1.067, 1.947, 0.844, 1.641, -0.207]
    : [0.824, 1.674, 0.842, 1.495, 0.168];
  const q = (u, v, d) => [x + (0.225 + v) * slope + u, y + 0.225 + v, z + d];
  for (const s of sides) {
    pipe(
      gold,
      [
        [0.055, 0.02],
        [0.119, 0.061],
        [0.181, 0.105],
        [0.221, 0.077],
        [0.193, 0.051],
      ].map(([a, b]) => q(s * a, b, 0.017)),
      taper(0.018),
      study ? 23 : 7,
      study ? 8 : 4
    );
    for (let j = 0; j < (study ? 7 : 3); j++) {
      surface(
        gold,
        study ? 6 : 2,
        study ? 12 : 5,
        (u, v) => {
          if (s < 0) u = 1 - u;
          const dy = (0.069 + (j + v * 0.96) * 0.099) * h;
          const depth = 0.031 - (0.004 * dy) / (0.85 * h);
          const width = 0.093 - (0.031 * dy) / (0.85 * h);
          const l = 0.29 + 0.255 * cap(v) ** 2 + (2 * u - 1) * 0.154 * cap(v);
          return [
            ...q(s * l * width, dy, depth * (1 - l) + 0.005 * cap(u) * cap(v) - 0.0006),
            0.79 + 0.29 * v,
            u < 0.25 ? bronze : prince ? gold : 0x49756d,
          ];
        },
        false
      );
    }
  }
  if (study) {
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      st.oval(
        i % 3 ? light : jade,
        ...q(0.051 * sin(a), 0.018 + 0.046 * cos(a), 0.061),
        0.008,
        0.009,
        0.011,
        8,
        6
      );
    }
    for (let i = 0; i < 7; i++) {
      const b = -0.161 + 0.012 * i;
      pipe(
        i % 2 ? bronze : gold,
        [q(-0.039, b, 0), q(0, b + 0.013, 0.042), q(0.039, b + 0.02, 0)],
        0.008,
        10,
        6
      );
    }
  }
}

// Inlaid crescents follow the pipa's slanted soundboard, below the strings.
function pipa(st) {
  const { study, surface } = st;
  function board(x, y, z) {
    const t = sqrt(max(0, 1 - (x / 0.319) ** 2 - ((y - 0.04) / 0.482) ** 2));
    return [-0.174 + 0.78 * x + 0.625 * y, 1.548 - 0.625 * x + 0.78 * y, 0.874 + 0.111 * t + z];
  }
  for (const s of sides) {
    surface(
      bronze,
      study ? 10 : 4,
      study ? 28 : 9,
      (u, v) => {
        if (s < 0) u = 1 - u;
        const x = 0.107 + cap(v) ** 0.81 * (0.056 + u * 0.054);
        const y = -0.114 + 0.284 * v;
        return [...board(s * x, y, 0.004 * cap(u) - 0.0015), 0.8, abs(u - 0.5) < 0.34 ? 0x392117 : gold];
      },
      false
    );
  }
  if (!study) return;
  for (const [inset, pigment] of [
    [0.875, bronze],
    [0.836, gold],
  ]) {
    const pts = Array.from({ length: 65 }, (_, i) => {
      const a = (tau * i) / 64;
      return board(0.319 * inset * sin(a), 0.04 + 0.482 * inset * cos(a), -0.003);
    });
    st.pipe(pigment, pts, 0.0055, 92, 6);
  }
  for (let j = -3; j <= 3; j++) {
    surface(
      gold,
      6,
      12,
      (u, v) => {
        const r = 0.019 + 0.113 * v;
        const a = 0.43 * j + 0.198 * (2 * u - 1) * cap(v);
        return [
          ...board(-r * sin(a), -0.245 - r * cos(a), 0.006 * cap(u) * cap(v) - 0.002),
          0.9,
          abs(u - 0.5) < 0.18 ? gold : j % 2 ? jade : cord,
        ];
      },
      false
    );
  }
}

// Pick out the guardian's dragon eye, curling whiskers and the jawline.
function dragon(st) {
  const { study, oval, pipe } = st;
  oval(0x21191a, -0.546, 2.655, 0.968, 0.014, 0.018, 0.009, study ? 14 : 6, study ? 8 : 4);
  oval(light, -0.54, 2.663, 0.975, 0.005, 0.005, 0.004, study ? 10 : 4, study ? 6 : 3);
  pipe(
    gold,
    [
      [-0.643, 2.688, 0.902],
      [-0.585, 2.68, 0.951],
      [-0.536, 2.682, 0.948],
      [-0.51, 2.67, 0.927],
    ],
    taper(0.015),
    study ? 23 : 8,
    study ? 8 : 4
  );
  pipe(
    bronze,
    [
      [-0.552, 2.533, 0.922],
      [-0.469, 2.536, 0.961],
      [-0.398, 2.553, 0.921],
    ],
    taper(0.009),
    study ? 18 : 8,
    study ? 6 : 4
  );
  for (const s of sides) {
    pipe(
      gold,
      [
        [-0.441, 2.57, 0.831 + s * 0.107],
        [-0.381, 2.599, 0.836 + s * 0.131],
        [-0.338, 2.569, 0.845 + s * 0.149],
        [-0.347, 2.506, 0.846 + s * 0.151],
        [-0.403, 2.426, 0.854 + s * 0.162],
        [-0.394, 2.384, 0.856 + s * 0.168],
      ],
      (v) => 0.014 * (1 - 0.9 * v),
      study ? 30 : 10,
      study ? 7 : 4
    );
    if (study) {
      oval(0x32241b, -0.442, 2.579, 0.831 + s * 0.104, 0.016, 0.007, 0.013, 12, 7);
      for (let j = 0; j < 5; j++) {
        const x = -0.554 - 0.033 * j;
        const d = 0.117 * sqrt(1 - ((x + 0.588) / 0.197) ** 2);
        pipe(
          j % 2 ? gold : 0x648a57,
          [
            [x - 0.007, 2.554, 0.833 + s * d * 0.84],
            [x - 0.02, 2.598, 0.833 + s * d],
            [x - 0.014, 2.632, 0.833 + s * d],
          ],
          taper(0.008),
          10,
          5
        );
      }
    }
  }
}

// A ten-lobed embroidered valance drops from the hoop between its tassels.
function canopy(st) {
  const { study, surface } = st;
  for (let j = 0; j < 10; j++) {
    surface(
      cord,
      study ? 20 : 6,
      study ? 9 : 4,
      (u, v) => {
        const a = (tau * (j + u)) / 10;
        const t = cap(u) ** 0.75;
        const hem = 0.015 + t * 0.092;
        const r = 0.009 * t - 0.011 * v + 0.003 * cos(4 * PI * u);
        return [
          0.825 + (0.447 + r) * sin(a),
          2.967 - hem * (1 - v),
          0.749 + (0.387 + r) * cos(a),
          0.72 + 0.21 * t + 0.1 * sin(3 * PI * u) ** 2,
          v < 0.2 || abs(v - 0.55) < 0.08 ? gold : cord,
        ];
      },
      false
    );
    if (!study) continue;
    const a = (tau * (j + 0.5)) / 10;
    st.oval(light, 0.825 + 0.449 * sin(a), 2.923, 0.749 + 0.395 * cos(a), 0.017, 0.019, 0.017, 10, 7);
    const b = (tau * j) / 10;
    // The original struts sink into the rim before meeting the hoop.
    // Recess their ends in a gilt shoe at each junction.
    const corner = (y, rx, rz) => [0.825 + rx * sin(b), y, 0.749 + rz * cos(b)];
    st.pipe(
      gold,
      [
        corner(2.969, 0.448, 0.392),
        corner(3.013, 0.431, 0.386),
        corner(3.053, 0.378, 0.334),
        corner(3.105, 0.313, 0.27),
      ],
      (v) => 0.004 + 0.016 * cap(v),
      15,
      8
    );
    for (let k = 0; k < 3; k++) {
      st.oval(
        k % 2 ? jade : gold,
        0.825 + 0.447 * sin(b),
        2.879 + 0.027 * k,
        0.749 + 0.381 * cos(b),
        0.026,
        0.017,
        0.026,
        10,
        6
      );
    }
  }
}

// The apron and stole are irregular pleated sheets. Interpolate the actual
// triangles (the slanted seam flips on the opposite side) instead of spanning
// a low point between pleats with a straight length of gold thread.
function weavePoint(at, n, m, reverse) {
  return (u, v) => {
    const S = (reverse ? 1 - u : u) * n,
      T = v * m;
    const i = min(n - 1, Math.floor(S)),
      j = min(m - 1, Math.floor(T));
    const a = S - i,
      b = T - j;
    const p = (x, y) => at(reverse ? 1 - x / n : x / n, y / m);
    const l = p(i + 1, j),
      r = p(i, j + 1),
      lower = a + b < 1;
    const c = lower ? p(i, j) : p(i + 1, j + 1);
    return c.map(
      (value, k) => (lower ? a : 1 - b) * l[k] + (lower ? b : 1 - a) * r[k] + abs(1 - a - b) * value
    );
  };
}

// Small, paired gold and coloured lancets climb out of the turned hem. The
// width of each repeat compensates for the narrowing folds on the far knee.
function brocade(st, id) {
  const laugh = id === 'maitreya';
  const ink = laugh ? 0xb75c32 : id === 'medicine' ? 0x5a938c : 0x8ba677;
  for (const s of sides) {
    const point = weavePoint(
      (u, v) => {
        const a = u * 1.47,
          fold = sin((v * 3.2 + 0.19 * u + 0.057 * sin(u * 7)) * tau);
        return [
          s * 1.49 * sin(a),
          0.801 +
            (laugh ? 0.483 : 0.462) * v +
            0.299 * u * u +
            0.103 * (u - 0.54) ** 2 +
            0.032 * sin(6 * u + 2 * v) +
            0.085 * sin(2 * a),
          (0.426 + 0.695 * cos(a) + 0.12 * sin(2 * a)) * (1 + 0.027 * fold) -
            0.035 * v +
            (laugh ? 0.046 : 0),
        ];
      },
      25,
      22,
      s < 0
    );
    for (let i = 0; i < 12; i++) {
      const u0 = 0.034 + i * 0.061 + 0.0017 * i * i;
      for (const t of sides) {
        st.surface(
          gold,
          6,
          12,
          (u, v) => {
            if (s < 0) u = 1 - u;
            const h = cap(v),
              edge = 2 * u - 1;
            const a = u0 + (1 + i * 0.049) * (0.015 * t * Math.sqrt(h) + 0.011 * edge * h ** 0.6);
            const b = 0.104 + (i % 2 ? 0.142 : 0.187) * v;
            const p = point(a, b);
            const rise = 0.009 * cap(u) * h - 0.0015;
            return [
              p[0] + s * rise * sin(a * 1.47),
              p[1],
              p[2] + rise * cos(a * 1.47),
              0.73 + 0.27 * h,
              abs(edge) < 0.4 ? ink : gold,
            ];
          },
          false
        );
      }
      const p = point(u0, 0.102);
      st.oval(i % 2 ? bronze : light, ...p, 0.012, 0.012, 0.012, 9, 6);
    }
    const strand = Array.from({ length: 61 }, (_, i) => point(0.01 + (0.975 * i) / 60, 0.137));
    st.pipe(gold, strand, 0.0047, 130, 6);
  }
}

function stole(st) {
  // The inner lining lies under the pendant and bridges the straight seam
  // where the ivory neckline meets the white bodice.
  const collar = (u, v) => {
    const x = (0.5 - u) * 2;
    return [
      0.267 * x,
      2.699 + 0.106 * x * x - 0.279 * v,
      0.328 - 0.135 * x * x + 0.019 * sin(PI * v) - 0.02 * v + 0.005 * cos(10 * x + 2 * v),
    ];
  };
  st.surface(
    0xe2d7bd,
    48,
    24,
    (u, v) => [...collar(u, v), 0.94 - 0.09 * cos(14 * u + 2 * v), v < 0.099 ? 0x779586 : 0xe2d7bd],
    false
  );
  for (const v of [0, 0.095]) {
    const path = Array.from({ length: 37 }, (_, i) => collar(i / 36, v));
    st.pipe(v === 0 ? gold : light, path, 0.005, 48, 6);
  }
  st.oval(gold, 0, 1.937, 0.378, 0.057, 0.051, 0.021, 18, 9);
  st.oval(jade, 0, 1.937, 0.392, 0.037, 0.039, 0.018, 18, 9);
  for (const s of sides) {
    const point = weavePoint(
      (u, v) => [
        s * (0.205 + 0.228 * u - 0.189 * v + 0.106 * sin(PI * v)),
        2.979 - 0.733 * v - 0.173 * u,
        0.03 + 0.394 * sin(v * 1.89 + 0.32) - u * 0.081 + 0.022 * cos(12 * u + 5.4 * v),
      ],
      16,
      15,
      s < 0
    );
    for (const edge of [0.168, 0.473]) {
      const path = Array.from({ length: 46 }, (_, i) => point(edge, 0.065 + (i * 0.9) / 45));
      st.pipe(gold, path, 0.0044, 90, 6);
    }
    for (let i = 0; i < 9; i++) {
      st.surface(
        jade,
        6,
        13,
        (u, v) => {
          if (s > 0) u = 1 - u;
          const t = 0.073 + (i + v * 0.96) * 0.097;
          const w = 2 * u - 1,
            h = cap(v);
          const a = 0.315 + (v - 0.5) * (i % 2 ? 0.172 : -0.172) + 0.11 * w * h ** 0.72;
          const p = point(a, t);
          return [
            p[0],
            p[1],
            p[2] + 0.007 * h * cap(u) - 0.001,
            0.8 + 0.2 * h,
            abs(w) < 0.2 ? gold : 0x779586,
          ];
        },
        false
      );
    }
  }
}

// Layered pink petals under Manjushri's scripture, rolled at the margins.
function lotus(st) {
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.336;
    st.surface(
      cinnabar,
      12,
      17,
      (u, v) => {
        const w = 2 * u - 1,
          h = cap(v);
        const x = 0.107 * w * h ** 0.82,
          y = 0.37 * v;
        return [
          1.272 + x * cos(a) + y * sin(a),
          2.528 + y * cos(a) - x * sin(a),
          0.75 + 0.177 * h ** 0.59 + 0.008 * cap(u) - 0.029 * w * w,
          0.58 + 0.38 * v + 0.12 * cap(u),
          abs(w) < 0.13 || abs(w) > 0.83 ? 0xe8b58e : j % 2 ? 0xce8574 : 0xac5147,
        ];
      },
      false
    );
  }
  for (const side of sides) {
    const x = 1.272 + 0.231 * side;
    st.pipe(
      gold,
      [
        [x, 2.906, 0.866],
        [x, 2.934, 0.908],
        [x, 2.981, 0.912],
        [x, 3.023, 0.908],
        [x, 3.059, 0.87],
      ],
      0.0125,
      18,
      7
    );
  }
}

// The belt sits above the woven fall. Its ring is held in the jaws of
// a chased bronze beast with a separate brow, eyes and paired teeth.
function armour(st) {
  const black = 0x251c17;
  const { pipe, oval } = st;
  for (const s of sides) {
    const belt = st.start();
    // Small cloud scrolls sit within the plate on either side of the girdle.
    // The brows meet over a short nose and a pendant ring.
    const side = (pts) => pts.map(([a, b, c]) => [s * a, b, c]);
    pipe(
      bronze,
      side([
        [0.012, 1.669, 0.499],
        [0.059, 1.631, 0.541],
        [0.137, 1.64, 0.526],
        [0.161, 1.592, 0.501],
        [0.119, 1.566, 0.532],
        [0.101, 1.604, 0.54],
      ]),
      taper(0.021),
      24,
      7
    );
    oval(black, s * 0.066, 1.593, 0.533, 0.041, 0.022, 0.014, 10, 7, s * 0.34);
    oval(gold, s * 0.069, 1.594, 0.544, 0.012, 0.011, 0.009, 9, 6);
    pipe(
      gold,
      side([
        [0.021, 1.608, 0.546],
        [0.096, 1.628, 0.549],
        [0.151, 1.677, 0.515],
        [0.161, 1.676, 0.475],
      ]),
      taper(0.014),
      16,
      7
    );
    pipe(
      black,
      side([
        [0.006, 1.512, 0.552],
        [0.054, 1.509, 0.543],
        [0.119, 1.529, 0.527],
      ]),
      taper(0.012),
      12,
      6
    );
    pipe(
      gold,
      side([
        [0.084, 1.542, 0.539],
        [0.081, 1.508, 0.544],
        [0.063, 1.471, 0.532],
      ]),
      (v) => 0.014 * (1 - v * v),
      12,
      8
    );
    for (let j = 0; j < 3; j++) {
      const a = 0.49 + j * 0.249;
      oval(bronze, s * 0.564 * sin(a), 1.582, 0.458 * cos(a), 0.038, 0.038, 0.025, 10, 7);
      oval(gold, s * 0.571 * sin(a), 1.582, 0.472 * cos(a), 0.019, 0.021, 0.019, 10, 7);
    }
    for (let r = 0; r < 3; r++) {
      const h = 1.523 + 0.022 * r;
      pipe(
        r === 0 ? gold : bronze,
        side([
          [0.073, h, 0.544],
          [0.121, h + 0.003, 0.525],
          [0.148, h - 0.007, 0.519],
          [0.176, h + 0.01, 0.5],
        ]),
        taper(0.008),
        14,
        5
      );
    }
    st.stretch(belt, 0.234, 1.144);
  }
  const buckle = st.start();
  oval(bronze, 0, 1.563, 0.542, 0.042, 0.034, 0.024, 13, 8);
  st.ring(gold, 0, 1.457, 0.565, 0.068, 0.009, 28, 1.15);
  st.stretch(buckle, 0.234, 1.144);
}

export function embroider(st, id) {
  const base = st.start();
  switch (id) {
    case 'maitreya':
      knot(st);
      break;
    case 'medicine':
      vessel(st, false);
      break;
    case 'guanyin':
      vessel(st, true);
      break;
    case 'manjusri':
      sword(st, true);
      break;
    case 'king0':
      pipa(st);
      break;
    case 'king1':
      sword(st, false);
      break;
    case 'king2':
      dragon(st);
      break;
    case 'king3':
      canopy(st);
      break;
  }
  if (st.study) {
    if (id.startsWith('king')) {
      st.section('waist');
      armour(st);
    } else if (id === 'guanyin') stole(st);
    else {
      brocade(st, id);
      if (id === 'manjusri') lotus(st);
    }
  }
  if (id === 'guanyin') st.stretch(base, 0.5, 1.003, 0.89);
  else if (id === 'maitreya') st.stretch(base, 0.5, 1.058, 0.972);
  else if (id === 'medicine' || id === 'manjusri') st.stretch(base, 0.5, 1.092, 0.915);
}
