// Repoussé crown leaves attached to the head frame. The inner fillet is
// continuous around the temples. Each lobe has a raised rib and turned edge.
const { sin, cos, PI, abs, pow, max } = Math;
const tau = 2 * PI;
const leaf = 0xdbac5a,
  wire = 0xe5c487,
  umber = 0x8c5227,
  bronze = 0xb67e3e;
export function diadem(st, point, width, id, aspect) {
  const high = st.study,
    guardian = id === 'guardian',
    veil = id === 'guanyin';
  const spacing = guardian ? [0.445, 0.494, 0.511, 0.456][aspect] : veil ? 0.477 : 0.49;
  const jewel = guardian ? [0x752d21, 0x25544a, 0x244156, 0x9d5827][aspect] : 0x802719;
  const taper = (t) => width * (0.003 + 0.013 * pow(max(0, sin(PI * t)), 0.48));
  const mount = (x, y, z) => point([sin(x) * z, y, cos(x) * z - 0.022]);
  // The fillet and upper rim follow the forehead at its angle of inclination.
  st.surface(bronze, high ? 132 : 26, high ? 12 : 3, (u, v) => {
    const a = u * tau,
      scallop = 0.5 + 0.5 * cos((5 * tau * a) / (5 * spacing));
    const radius = 1.008 + 0.045 * sin(PI * v) + 0.006 * cos(10 * PI * v);
    return [...mount(a, 0.496 + 0.16 * v + 0.025 * scallop, radius), 0.5 + 0.36 * abs(cos(2 * PI * v))];
  });
  if (high)
    for (let i = -22; i <= 22; ++i) {
      const a = (i * spacing) / 8,
        r = i % 4 === 0 ? 0.017 : 0.011;
      st.oval(
        i % 4 ? leaf : wire,
        ...mount(a, 0.555 + 0.024 * cos((i * PI) / 4), 1.054),
        width * r,
        width * r,
        width * r,
        5,
        4
      );
    }
  for (let j = -2; j <= 2; j++) {
    const a = spacing * j,
      mid = !j,
      side = abs(j);
    const ht =
      (guardian ? [0.829, 0.881, 0.752, 0.818][aspect] : veil ? 0.814 : 0.802) -
      side * (veil ? 0.143 : 0.107);
    const scale = mid ? 1.06 : 1 - 0.032 * side;
    // Off-centre leaves lean outwards. Work along the circle so the edge
    // remains readable in profile and does not float in front of the temple.
    const at = (x, v, h = 0) =>
      mount(a + x * scale + 0.092 * j * (v - 0.22), 0.574 + ht * v, 1.043 + 0.062 * v + h);
    const span = (v) =>
      0.246 *
      pow(max(0, sin(PI * v)), 0.6) *
      (1 + 0.109 * cos(7 * PI * v + 0.33) + 0.22 * cos(PI * v) - 0.17 * v);
    const cap = (v, d) => 0.013 + 0.022 * sin(v * PI) + 0.052 * (1 - d * d) + 0.009 * cos(4 * PI * d);
    st.surface(leaf, high ? 44 : 12, high ? 40 : 8, (u, v) => {
      const angle = tau * u,
        d = sin(angle),
        bend = cos(angle);
      const metal = bend >= 0 ? cap(v, d) * bend : -0.064 * bend * bend;
      return [
        ...at(span(v) * d, v, metal),
        0.54 + 0.16 * bend + 0.19 * cos(d * 4 * PI) + 0.085 * sin(13 * v),
        bend < 0 ? umber : bronze,
      ];
    });
    for (const s of [-1, 1]) {
      const edge = Array.from({ length: 15 }, (_, i) => {
        const v = 0.036 + (0.953 * i) / 14;
        return at(s * span(v) * 0.95, v, 0.026);
      });
      st.pipe(leaf, edge, taper, high ? 22 : 7, high ? 5 : 3);
      if (high) {
        // Counter-scrolling wire, volutes, small granules and a flame tip.
        for (const [row, coords] of [
          [
            0,
            [
              [0.01, 0.94],
              [0.035, 0.81],
              [0.105, 0.663],
              [0.152, 0.58],
              [0.2, 0.52],
              [0.228, 0.56],
              [0.209, 0.63],
              [0.167, 0.618],
              [0.187, 0.592],
            ],
          ],
          [
            1,
            [
              [0.015, 0.66],
              [0.097, 0.56],
              [0.165, 0.386],
              [0.214, 0.311],
              [0.273, 0.352],
              [0.272, 0.436],
              [0.242, 0.47],
              [0.21, 0.43],
              [0.24, 0.395],
            ],
          ],
          [
            2,
            [
              [0.012, 0.045],
              [0.14, 0.099],
              [0.221, 0.177],
              [0.192, 0.25],
              [0.144, 0.23],
              [0.162, 0.18],
            ],
          ],
        ])
          st.pipe(
            row === 1 ? wire : leaf,
            coords.map(([x, v]) => at(x * s, v, 0.088 - 0.109 * x)),
            taper,
            22,
            5
          );
        for (let i = 0; i < 7; ++i) {
          const t = ((i + 1) * PI) / 8;
          st.oval(
            i % 2 ? leaf : wire,
            ...at(s * 0.129 * sin(t), 0.355 + 0.249 * cos(t), 0.096),
            0.01 * width,
            0.012 * width,
            0.014 * width,
            5,
            3
          );
        }
      }
    }
    const base = veil && mid ? 0.143 : 0.109;
    const bezel = (u, v, lift) =>
      at(base * sin(tau * u) * v * (1 - 0.14 * cos(tau * u)), 0.351 + 0.222 * cos(tau * u) * v, lift);
    // A domed cabochon in a two-step gold collet.
    const stone = mid
      ? veil
        ? 0x481e18
        : jewel
      : id === 'manjusri'
        ? 0x21464e
        : side === 2
          ? 0x5f271c
          : 0x1f443a;
    st.surface(stone, high ? 42 : 10, high ? 12 : 5, (u, v) => {
      const q = sin(v * PI);
      return [
        ...bezel(u, q, 0.104 - 0.063 * cos(v * PI)),
        0.65 + 0.28 * cos(u * tau) * q + 0.097 * sin(4 * PI * u) * q,
      ];
    });
    const rim = Array.from({ length: 21 }, (_, i) => bezel(i / 20, 1.04, 0.112));
    st.pipe(wire, rim, width * 0.0135, high ? 25 : 11, high ? 6 : 3);
    if (mid && veil) {
      // The small seated figure in the front niche of Guanyin's crown.
      const dot = (v, x, y, z) =>
        st.oval(leaf, ...at(0, v, 0.173), width * x, width * y, width * z, high ? 11 : 6, high ? 7 : 4);
      dot(0.453, 0.033, 0.04, 0.026);
      dot(0.337, 0.052, 0.066, 0.031);
      dot(0.239, 0.087, 0.026, 0.031);
      if (high)
        for (const s of [-1, 1])
          st.pipe(
            wire,
            [at(s * 0.047, 0.376, 0.189), at(s * 0.065, 0.293, 0.185), at(0, 0.275, 0.217)],
            0.011 * width,
            10,
            4
          );
    }
    if (high) {
      st.oval(leaf, ...at(0, 0.996, 0.014), 0.023 * width, 0.042 * width, 0.023 * width);
      const arc = Array.from({ length: 11 }, (_, i) =>
        at(0.11 * sin((i * PI) / 5), 0.053 + 0.062 * cos((i * PI) / 5), 0.089)
      );
      st.pipe(bronze, arc, 0.009 * width, 14, 5);
    }
  }
}
