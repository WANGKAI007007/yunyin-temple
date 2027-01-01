// Measurements use metres. +Z faces the entrance. Leave a continuous passage at
// either side of the altar so a pilgrim may also approach from the upper court.
import { PlaneGeometry } from './three.module.js';

const both = [-1, 1];
const dark = 0x42271b,
  gold = 0xe3b061,
  stone = 0xc2b199,
  tile = 0x414543,
  ink = 0x1f2d32;
const plans = [
  // icon, plaque, X, Y, Z, eave, plaster, columns, frieze
  ['maitreya', '弥勒殿', 0, 0, 56, 5.75, 0xdca83b, 0x9c3826, 0x6e281d],
  ['kings', '雨花殿', 0, 0, 38, 6.1, 0xe3a846, 0x803029, 0x19433d],
  ['medicine', '药师殿', 0, 1.2, -26, 5.98, 0xe6bb6e, 0x7a3529, 0x153959],
  ['guanyin', '观音殿', 0, 2.4, -44, 6.38, 0xe2c686, 0x99422e, 0x296459],
  ['manjusri', '藏经阁', -15, 2.4, -41, 5.84, 0xcd8d3b, 0x733621, 0x63412a],
  ['zen', '后山禅院', 0, 5.4, -66, 5.39, 0xe3c891, 0x653f2b, 0x514630],
];
// Brackets, vine scrolls and raised petals. A local frame maps the same chisel
// strokes to both sides of a bay and to the east-facing gate. Surfaces go
// into the existing court mesh, so no additional textures or draws are needed.
function carvings(mesh, box) {
  const { sin, cos, PI } = Math;
  const gilt = 0xc58c46;
  const sweep = (frame, path, count, width, rise, colour) => {
    // A pitched centre rib with the two edges cut back into the timber.
    mesh(
      (u, v) => {
        const [a, b] = path(u),
          [p, q] = path(u + 0.001);
        const margin = (width * (2 * v - 1) * (0.38 + 0.62 * sin(PI * u))) / Math.hypot(p - a, q - b);
        const crest = 1 - Math.abs(v * 2 - 1);
        return [...frame(a + margin * (q - b), b - margin * (p - a), crest * rise), 0.62 + crest * 0.38];
      },
      count,
      2,
      colour,
      3
    );
  };
  function bracket(frame, wood) {
    // The lobes vary in radius around the mortise. Run the same profile
    // through the return, the bevel and the narrow gold fillet.
    const at = (u, r, depth) => {
      const a = u * PI * 0.5;
      const length = (r * (1 + 0.09 * cos(16 * a) + 0.035 * cos(24 * a))) / (sin(a) + cos(a)) ** 1.8;
      return frame(length * sin(a), length * cos(a), depth);
    };
    const profile = [
      [0.042, -0.165],
      [0.93, -0.165],
      [1, -0.136],
      [1, 0.0],
      [0.938, 0.026],
      [0.042, 0.026],
    ];
    mesh(
      (u, v) => {
        const [r, d] = profile[Math.round(v * 5)];
        return at(u, r, d);
      },
      24,
      5,
      wood,
      1
    );
    mesh((u, v) => at(u, 0.8 + 0.102 * v, 0.027 + v * 0.009), 24, 1, gilt, 3);
    const face = (a, b, d) => frame(a, b, 0.025 + d);
    sweep(
      face,
      (t) => {
        const angle = 2.54 * PI * t - 0.75 * PI,
          radius = 0.192 - 0.168 * t;
        return [0.187 + radius * cos(angle), 0.187 + radius * sin(angle)];
      },
      22,
      0.032,
      0.036,
      0xd59b50
    );
    for (const k of both)
      sweep(
        face,
        (t) => {
          const a = 0.3 + t * 0.37,
            b = 0.069 + sin(t * 1.62 * PI) * 0.037 + t * 0.032;
          return k > 0 ? [a, b] : [b, a];
        },
        8,
        0.028,
        0.029,
        gilt
      );
  }
  function lotus(frame, r) {
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      mesh(
        (u, v) => {
          const h = r * (0.08 + 0.92 * u),
            w = r * (0.022 + 0.288 * sin(u * PI)) * (2 * v - 1);
          const f = 1 - Math.abs(2 * v - 1);
          return [
            ...frame(
              h * cos(a) + w * sin(a),
              h * sin(a) - w * cos(a),
              r * (0.12 + 0.3 * f) * sin(u * PI) + 0.003
            ),
            0.57 + 0.43 * f,
          ];
        },
        6,
        2,
        0xd8a255,
        3
      );
    }
    mesh(
      (u, v) =>
        frame(
          r * 0.2 * (1 - 0.91 * v) * cos(u * PI * 2),
          r * 0.2 * (1 - 0.91 * v) * sin(u * PI * 2),
          r * v * 0.41
        ),
      10,
      2,
      gold,
      3
    );
  }
  function vine(frame) {
    // Branches leave the stem tangentially and turn back into the scroll.
    sweep(frame, (t) => [t, 0.54 * sin(2 * PI * t)], 26, 0.09, 0.067, gilt);
    for (const j of [0, 1])
      sweep(
        frame,
        (t) => {
          const a = PI * (0.5 + 1.9 * t),
            r = 0.456 - 0.376 * t;
          return [0.25 + 0.5 * j + 0.31 * r * cos(a), (1 - 2 * j) * (0.089 + r * sin(a))];
        },
        16,
        0.08,
        0.068,
        0xe0a656
      );
  }
  function entrance() {
    // The original plaque is centred at (10.53, 3.93, 70), facing +X.
    // Both corbels stop above the headroom of the clear central passage.
    box(10.618, 3.16, 70, 0.074, 0.242, 4.58, 0x6f281b, 1);
    for (const s of both) {
      const z = 70 + 1.78 * s;
      bracket((a, b, d) => [10.542 + d, 3.06 - 0.64 * b, 70 + s * (1.684 - 0.81 * a)], 0x793820);
      for (const t of both) {
        box(10.652, 3.16 + 0.126 * t, 70 + 1.15 * s, 0.052, 0.025, 2.3, gilt, 3);
        box(10.551, 1.64, z + 0.119 * t, 0.036, 2.85, 0.028, 0xaf6836, 1);
      }
      for (const y of [0.34, 2.76, 2.96]) {
        box(10.359, y, z, 0.47, 0.084, 0.378, 0x7f3722, 1);
        box(10.36, y + 0.048, z, 0.48, 0.019, 0.387, gilt, 3);
      }
      lotus((a, b, d) => [10.553 + d, 2.856 + b, z + a], 0.088);
      for (const j of [0, 1]) {
        vine((a, b, d) => [10.654 + d, 3.159 + 0.125 * b, 70 + s * (0.135 + 1.064 * j + 1.026 * a)]);
      }
      // Carved end caps on the two projecting transverse beams.
      box(12.288, 4.29, 70 + 2.96 * s, 0.052, 0.274, 0.304, 0x692e1c, 1);
      lotus((a, b, d) => [12.315 + d, 4.29 + b, 70 + 2.96 * s + a], 0.113);
    }
    lotus((a, b, d) => [10.655 + d, 3.158 + b, 70 + a], 0.113);
  }
  return { bracket, vine, lotus, entrance };
}

export function halls({ batch, box, orb, put, cyl, plaque, prop, mesh, roof, halo, figure }) {
  const book = patternBook();
  const relief = carvings(mesh, box);
  batch('courts');
  relief.entrance();
  for (const [id, title, x, y, z, h, plaster, wood, tone] of plans) {
    const kings = id === 'kings',
      zen = id === 'zen',
      library = id === 'manjusri';
    const B = (a, b, d, w, t, l, c, k = 1, ...rot) => box(x + a, y + b, z + d, w, t, l, c, k, ...rot);
    const C = (a, b, d, r, t, c, k = 1, n = 10, s = 1) => cyl(x + a, y + b, z + d, r, t, c, k, n, s);
    const O = (a, b, d, w, t, l, c, k = 3, n = 8) => orb(x + a, y + b, z + d, w, t, l, c, k, n);
    const G = (a, b, d, r) => halo(x + a, y + b, z + d, r);
    batch('courts');
    B(0, 0.02, 0, 13, 0.25, 10, stone, 2);
    B(0, 0.16, 0, 12.56, 0.04, 9.8, zen ? 0xb67645 : 0x865035);
    B(0, h - 0.03, 0, 12.75, 0.22, 9.89, dark);
    for (const s of both) {
      B(s * 6.21, h / 2, 0, 0.36, h, 9.72, plaster, 2);
      B(s * 6.21, 0.48, 0, 0.45, 0.67, 9.82, stone, 2);
      for (const k of both) {
        // Outer bays are closed, the three central bays open in both directions.
        B(s * 5.55, h / 2, k * 4.68, 1.48, h, 0.26, plaster, 2);
        B(s * 5.55, 0.51, k * 4.68, 1.54, 0.72, 0.35, stone, 2);
        for (const u of [2.32, 4.94]) {
          C(s * u, h / 2, k * 4.7, 0.202, h, wood, 1, 12, 0.92);
          C(s * u, 0.345, k * 4.7, 0.292, 0.33, stone, 2, 8, 0.86);
          C(s * u, 0.57, k * 4.7, 0.218, 0.069, gold, 3, 10);
          C(s * u, h - 1.39, k * 4.7, 0.21, 0.067, gold, 3, 10);
          B(s * u, h - 1.11, k * 4.7, 0.54, 0.22, 0.54, tone);
        }
      }
      B(0, h - 0.67, s * 4.76, 13, 0.88, 0.52, wood);
      B(0, h - 1.12, s * 4.76, 13, 0.084, 0.6, gold, 3);
      B(0, h - 0.62, s * 4.76, 13, 0.47, 0.58, tone);
    }

    plaque(title, x, y + h - 0.69, z + 5.15, title.length === 4 ? 3.49 : 3.05, 1.01);
    // plaque() returns to the baked batch. No new building may use its indices.
    batch('courts');
    if (kings) {
      for (const s of both)
        for (const k of both) {
          const n = (s > 0 ? 2 : 0) + (k < 0 ? 1 : 0);
          B(s * 5.05, 0.31, k * 2.25, 1.95, 0.26, 3.17, stone, 2);
          prop(figure('king' + n), x + s * 5.05, y + 0.44, z + k * 2.25, 1, (-s * Math.PI) / 2, 3);
        }
    } else {
      B(0, 2.51, -3.17, 4.13, 4.66, 0.22, tone);
      prop(figure(id), x, y + 0.2, z - 1.8, 1, 0, 3);
      // The renderer locates offerings relative to the mouth and the wicks.
      B(0, 1.12, 0.25, 3.12, 0.12, 0.82, wood);
      B(0, 0.92, 0.25, 2.96, 0.27, 0.68, dark);
      for (const s of both) {
        for (const k of both) B(s * 1.29, 0.54, 0.25 + 0.24 * k, 0.144, 0.765, 0.142, wood);
        C(s * 0.88, 1.223, 0.28, 0.145, 0.086, gold, 3, 12, 0.69);
        C(s * 0.88, 1.321, 0.28, 0.047, 0.13, gold, 3, 12, 0.7);
        C(s * 0.88, 1.423, 0.28, 0.081, 0.106, 0xb66932, 3, 14, 1.97);
        C(s * 0.88, 1.48, 0.28, 0.166, 0.02, gold, 3, 14);
      }
      O(0, 1.335, 0.28, 0.247, 0.131, 0.247, 0x867451, 3, 14);
      C(0, 1.43, 0.28, 0.214, 0.04, gold, 3, 16);
      C(0, 1.45, 0.28, 0.199, 0.004, 0xa39887, 2, 16);
    }
    const index = plans.findIndex((p) => p[0] === id);
    // A cut tile covers each underside of the coffer grid. The darker beams
    // stand proud of the painting, so their edges remain visible when moving.
    const panel = (i, a, b, d, w, t, ry = 0, rx = 0, c = 0xffffff, tag = 23) => {
      batch(book.sheet);
      put(book.tiles[i], x + a, y + b, z + d, w, t, 1, c, tag, rx, ry, 0);
      batch('courts');
    };
    const half = Math.PI / 2;
    const cloth = zen ? 13 : index === 0 ? 14 : index === 2 ? 12 : index === 3 ? 14 : 13;
    const alt = id === 'medicine';
    // Flat gable ends with ceramic verge caps, built from a single swept
    // profile. The plaster stops underneath the tiles. The eave overhang is
    // smaller at the scripture gallery to leave room beside the next hall.
    function gable(base, w, l, rise, lift, baseWidth, clay) {
      const surface = (a, v, side = 1) => {
        const u = (a - 0.5) * 2;
        const curl = lift * u ** 6 * (0.44 + 0.56 * (1 - v) ** 2);
        return [
          x + u * w,
          y + base + rise * (0.41 * v + 0.59 * v * v) + curl,
          z + side * l * (1 - v),
          0.69 + 0.31 * v,
        ];
      };
      const strip = (fn, thickness, c, t = 1, n = 18) =>
        mesh(
          (u, v) => {
            const [a, b, d] = fn(u);
            return [a, b + v * thickness, d, 0.65 + 0.35 * v];
          },
          n,
          1,
          c,
          t
        );
      for (const s of both) {
        mesh((a, v) => surface(a, v, s), 44, 9, clay, 9);
        mesh(
          (a, v) => {
            const [u, b, d] = surface(a, v, s);
            return [u, b - 0.134, d];
          },
          20,
          5,
          dark,
          1
        );
        const edge = (a) => surface(a, 0, s);
        strip(edge, -0.244, wood, 1, 24);
        strip(
          (a) => {
            const [u, b, d] = edge(a);
            return [u, b - 0.023, d + s * 0.007];
          },
          -0.06,
          zen ? stone : gold,
          zen ? 2 : 3,
          24
        );
        mesh(
          (a, v) => {
            const u = 1 - Math.abs(a * 2 - 1);
            const b = surface(0.5 + baseWidth / (2 * w), u)[1];
            return [
              x + s * baseWidth,
              y + base - 0.54 + v * (b - y - base + 0.47),
              z + (a * 2 - 1) * (l - 0.29),
            ];
          },
          24,
          1,
          plaster,
          2
        );
        for (const k of both) {
          const sideAt = (a, t) => surface(0.5 + (s * (baseWidth + t)) / (2 * w), a, k);
          mesh(
            (a, v) => {
              const [u, b, d] = sideAt(a, (v - 0.5) * 0.34);
              return [u, b + 0.101, d];
            },
            12,
            2,
            clay,
            2
          );
          strip(
            (a) => {
              const [u, b, d] = sideAt(a, 0.17);
              return [u, b + 0.102, d];
            },
            -0.311,
            tile,
            2,
            12
          );
        }
        // Fine sawn rafter ends under the soffit and a low plaster ridge.
        for (let i = 0; i <= 32; i++) {
          const [u, b, d] = edge(i / 32);
          box(u, b - 0.237, d - s * 0.482, 0.087, 0.104, 0.922, dark, 1, s * 0.162);
        }
      }
      strip((u) => surface(u, 1), 0.274, tile, 2, 24);
      for (const s of both) {
        const [u, b] = surface(s > 0 ? 1 : 0, 1);
        if (!zen) {
          box(u, b + 0.34, z, 0.185, 0.77, 0.29, tile, 2, 0, 0, -s * 0.52);
          box(u + s * 0.13, b + 0.65, z, 0.18, 0.095, 0.318, gold, 3);
        }
      }
      mesh(
        (u, v) => {
          const [a, b, d] = surface(u, 1);
          return [a, b + 0.207 + 0.1 * Math.sin(v * Math.PI), d + (v - 0.5) * 0.34];
        },
        24,
        5,
        ink,
        2
      );
    }
    if (zen || id === 'maitreya' || alt) {
      const amount = zen ? 0.106 : alt ? 0.52 : 0.34;
      const rise = zen ? 1.83 : alt ? 2.97 : 2.46;
      gable(
        h + 0.19,
        zen ? 7.08 : 7.43,
        zen ? 5.83 : 6.19,
        rise,
        amount,
        6.19,
        alt ? 0x385367 : 0x4e5150
      );
      if (alt) {
        const b = h + rise;
        for (const [offset, r] of [
          [0.54, 0.36],
          [0.69, 0.23],
          [1.31, 0.13],
        ])
          C(0, b + offset, 0, r, 0.117, gold, 3, 12);
        O(0, b + 1, 0, 0.257, 0.288, 0.257, 0x3ba8ad, 3, 12);
        C(0, b + 1.55, 0, 0.124, 0.48, gold, 3, 10, 0.03);
      }
    } else if (kings) {
      roof(x, z, y + h + 0.27, 7.36, 6, 2.49, 0);
    } else if (library) {
      roof(x, z, y + h + 0.26, 7.02, 5.95, 1.94, 0);
      B(0, h + 2.51, 0, 10.5, 2.75, 7.92, wood);
      for (const s of both) {
        B(0, h + 1.51, s * 4.16, 11.8, 0.31, 1.63, dark);
        B(0, h + 1.785, s * 4.68, 11.3, 0.11, 0.16, tone);
        B(0, h + 2.36, s * 4.68, 11.3, 0.11, 0.16, wood);
        for (let j = -18; j <= 18; j++)
          B(j * 0.303, h + 2.049, s * 4.68, j % 3 === 0 ? 0.115 : 0.068, 0.717, 0.098, wood);
        for (let j = -3; j <= 3; j++)
          panel(8, j * 1.45, h + 2.789, s * 3.973, 1.22, 1.68, s === 1 ? 0 : Math.PI, 0, 0xffffff, 5);
        for (let j = -2; j <= 2; j++)
          panel(8, s * 5.257, h + 2.789, j * 1.44, 1.23, 1.68, s * half, 0, 0xffffff, 5);
        for (let k of both) B(s * 5.24, h + 2.71, k * 4, 0.22, 2.65, 0.22, wood);
      }
      gable(h + 4.05, 6.19, 4.96, 2.53, 0.48, 5.1, 0x464b54);
    } else {
      roof(x, z, y + h + 0.25, 6.95, 5.9, 2.24, 0);
      B(0, h + 2.11, 0, 7.58, 1.95, 5.53, wood);
      for (const s of both) {
        for (let j = -3; j <= 3; j++)
          panel(9, j, h + 2.38, s * 2.78, 0.84, 0.82, s < 0 ? Math.PI : 0, 0, 0xffffff, 5);
        for (let j = -2; j <= 2; j++)
          panel(9, s * 3.804, h + 2.38, j, 0.84, 0.82, s * half, 0, 0xffffff, 5);
        B(0, h + 2.93, s * 2.89, 8.19, 0.24, 0.55, tone);
      }
      roof(x, z, y + h + 3.37, 4.79, 4.27, 2.67, 0);
      C(0, h + 6.99, 0, 0.06, 1.15, gold, 3, 8, 0.11);
      for (let j = 0; j < 5; j++)
        C(0, h + 6.77 + 0.139 * j, 0, 0.196 - 0.024 * j, 0.092, gold, 3, 10, 0.86);
    }
    const light = alt ? 0xb3dfed : id === 'guanyin' ? 0xffddab : zen ? 0xffdfa3 : 0xe65424;
    function hanging(a, b, d, r) {
      const long = library || zen || alt;
      const t = r * (long ? 1.58 : 1.12);
      const top = h - 0.61;
      C(a, (b + top) / 2, d, r * 0.047, top - b, wood, 1, 5);
      if (long) {
        C(a, b, d, r * 0.79, t * 1.78, light, 4, 8, 0.86);
      } else {
        O(a, b, d, r, t, r, light, 4, 12);
      }
      for (const q of both) {
        C(a, b + t * 0.82 * q, d, 0.68 * r, r * 0.2, dark, 1, 8);
        C(a, b + t * 0.89 * q, d, 0.58 * r, r * 0.076, gold, 3, 8);
      }
      C(a, b - t * 1.31, d, r * 0.125, t * 0.56, 0xc17934, 5, 6, 1.6);
      G(a, b, d, r * 4.7);
    }
    function cornice(a, b, d) {
      for (let j = 0; j < 3; j++) {
        const k = j * 0.153 - 0.13;
        B(a, b + k, d, 0.58 + 0.36 * j, 0.14, 0.31, j === 1 ? wood : tone);
        B(a, b + k + 0.08, d, 0.19, 0.1, 0.52 + 0.24 * j, wood);
        for (const s of both) B(a + s * (0.21 + 0.18 * j), b + k + 0.09, d, 0.109, 0.072, 0.36, gold, 3);
      }
    }
    function wing(s, b, d) {
      const X = 5.59 * s;
      panel(index % 2 ? 9 : 8, X, b, d * 4.82, 0.97, 2.28, d === -1 ? Math.PI : 0, 0, 0xffffff, 5);
      for (const j of both) {
        B(X + j * 0.535, b, d * 4.846, 0.097, 2.42, 0.133, wood);
        B(X, b + j * 1.17, d * 4.846, 1.14, 0.096, 0.145, wood);
      }
      panel(index, X, 1.06, d * 4.833, 0.84, 0.71, d === -1 ? Math.PI : 0);
    }
    for (let i = -2; i <= 2; i++) {
      B(i * 2.38, h - 0.275, 0, 0.144, 0.32, 9.38, wood);
      for (let j = -1; j <= 1; j++) {
        panel(index, i * 2.38, h - 0.151, j * 2.87, 2.374, 2.87, 0, half);
      }
    }
    for (const s of both) {
      B(0, h - 0.31, s * 1.43, 12.23, 0.26, 0.21, dark);
      B(s * 5.95, h - 0.89, 0, 0.33, 0.48, 9.52, tone);
      B(s * 5.95, h - 1.16, 0, 0.35, 0.06, 9.53, gold, 3);
      B(s * 5.81, 0.68, 0, 0.45, 0.99, 9.15, dark);
      B(s * 5.74, 1.18, 0, 0.76, 0.105, 9.29, wood);
      for (let j = -1; j <= 1; j++) {
        const a = 2.89 * j;
        B(s * 5.845, 2.56, a, 0.19, 3.17, 2.8, dark);
        if (!kings)
          for (const k of both) {
            B(s * 5.61, 2.71, a + k * 1.37, 0.34, 3.19, 0.107, wood);
          }
        if (!kings && (library || alt)) {
          panel(library ? 7 : 6, s * 5.581, 2.74, a, 2.68, 2.89, -s * half);
          const count = library ? 3 : 5;
          for (let k = 0; k <= count; k++)
            B(s * 5.54, 1.31 + (k * 2.85) / count, a, 0.19, 0.078, 2.86, wood);
          for (let k = -1; k <= 1; k++) B(s * 5.57, 2.7, a + 0.657 * k, 0.096, 2.81, 0.046, dark);
        } else {
          panel(
            kings ? 10 : j === 0 ? cloth : 8,
            s * 5.723,
            2.72,
            a,
            2.65,
            2.84,
            -s * half,
            0,
            0xffffff,
            kings || j === 0 ? 23 : 5
          );
        }
        // Plain vermilion-edged ribbon windows on both exterior walls.
        panel(8, s * 6.404, 2.825, a, 2.36, 1.87, s * half, 0, 0xffffff, 5);
        for (let k of both) B(s * 6.43, 2.825 + k * 0.98, a, 0.15, 0.106, 2.53, wood);
      }
      for (const k of both) {
        wing(s, 2.88, k);
        for (const j of [2.32, 4.94]) cornice(s * j, h - 0.88, k * 4.92);
        B(s * 5.12, 2.3, k * 4.46, 0.13, 4.32, 0.122, dark);
        // Narrow pierced frets run across the top of the two side doors.
        B(s * 3.61, h - 1.47, k * 4.73, 2.49, 0.65, 0.15, wood);
        for (let j = 0; j < 4; j++)
          panel(index, s * (2.75 + 0.57 * j), h - 1.474, k * 4.816, 0.55, 0.56, k === 1 ? 0 : Math.PI);
        for (const j of both) {
          B(s * 3.61, h - 1.5 + 0.324 * j, k * 4.73, 2.49, 0.051, 0.22, gold, 3);
        }
        // Folded concertina leaves stop well short of the clear walking lane.
        B(s * 2.53, 1.92, k * 4.645, 0.33, 3.48, 0.37, dark);
        panel(9, s * 2.707, 2.19, k * 4.645, 0.32, 2.35, s * half, 0, 0xffffff, 5);
      }
      // Front brackets turn in below the plaque. The rear pair faces the
      // inside of the hall, above the two open aisles beside the reredos.
      for (const k of both) {
        const depth = k === 1 ? 4.84 : -4.57;
        relief.bracket(
          (a, b, d) => [x + s * (2.21 - k * 0.93 * a), y + h - 1.12 - 0.88 * b, z + depth + d],
          wood
        );
      }
      hanging(s * 2.36, h - 2.04, 5.41, zen ? 0.266 : 0.39);
      if (!kings) hanging(s * 1.78, 3.89, -0.77, 0.26);
      if (kings) {
        hanging(s * 4.92, 4.35, 0, 0.42);
        B(s * 4.99, 0.32, 0, 1.62, 0.25, 1.32, wood);
        for (const k of both) {
          B(s * 5.05, 0.44, k * 2.25, 1.97, 0.026, 3.17, gold, 3);
          panel(index, s * 4.064, 0.302, k * 2.25, 2.96, 0.213, -s * half);
          B(s * 5.65, 2.69, k * 2.25, 0.14, 4.53, 3.22, tone);
          panel(11, s * 5.57, 2.69, k * 2.25, 3.1, 4.44, -s * half, 0, 0xffc48e);
        }
      }
      for (const k of both) {
        B(s * 4.3, 0.185, k * 3.1, 2.97, 0.007, 3.54, 0x694435);
        B(s * 2.773, 0.187, k * 3.1, 0.046, 0.009, 3.54, 0xbb7838, 3);
      }
    }
    if (!kings) {
      // A carved reredos, painted on both sides, shields the back of the image.
      panel(cloth, 0, 2.51, -3.296, 3.87, 4.37, Math.PI);
      panel(
        index === 2 ? 12 : 11,
        0,
        2.51,
        -3.048,
        3.89,
        4.49,
        0,
        0,
        id === 'medicine' ? 0xc1efff : 0xc98b68
      );
      for (let q of both) {
        B(0, 2.52 + q * 2.235, -3.17, 4.21, 0.108, 0.31, gold, 3);
        B(q * 2.017, 2.51, -3.17, 0.067, 4.6, 0.3, gold, 3);
        B(q * 1.815, 2.47, -3.017, 0.153, 4.39, 0.125, dark);
        for (let j = -2; j <= 2; j++) panel(index, q * 1.819, 2.48 + 0.84 * j, -2.944, 0.16, 0.75);
        B(q * 1.056, 0.85, 0.596, 0.754, 0.16, 0.116, wood);
        relief.vine((a, b, d) => [x + q * (0.699 + 0.713 * a), y + 0.843 + 0.094 * b, z + 0.654 + d]);
        // Foliate spandrels at the upper corners of the shrine surround.
        relief.bracket(
          (a, b, d) => [x + q * (1.81 - 0.57 * a), y + 4.7 - 0.62 * b, z - 2.949 + d],
          dark
        );
        relief.lotus((a, b, d) => [x + q * 1.813 + a, y + 4.64 + b, z - 2.918 + d], 0.11);
        B(q * 1.29, 0.281, 0.49, 0.192, 0.126, 0.18, gold, 3);
        C(q * 0.88, 1.34, 0.28, 0.065, 0.046, 0xd3a246, 3, 10);
        // Bronze handles and feet on the central incense burner.
        C(q * 0.123, 1.229, 0.31, 0.035, 0.106, 0x87764d, 3, 7, 0.89);
        O(q * 0.233, 1.405, 0.28, 0.061, 0.057, 0.025, gold, 3);
        if (zen)
          for (let k = 0; k < 3; k++) {
            O(q * 4.64, 0.269, 2.57 - 2.3 * k, 0.48, 0.112, 0.38, 0x493128, 15, 12);
            O(q * 4.64, 0.315, 2.57 - 2.3 * k, 0.462, 0.078, 0.362, 0xb78243, 15, 12);
          }
      }
      B(0, 1.038, 0.25, 3.14, 0.032, 0.85, gold, 3);
      B(0, 0.94, 0.618, 2.93, 0.182, 0.043, tone);
      for (const j of [-3, -2, -1, 1, 2, 3]) panel(index, j * 0.388, 0.937, 0.642, 0.34, 0.169);
      B(0, 0.773, 0.679, 0.656, 0.826, 0.025, wood);
      panel(15, 0, 0.775, 0.699, 0.651, 0.814);
      B(0, 0.354, 0.684, 0.664, 0.055, 0.035, gold, 3);
      for (let j = -6; j <= 6; j++) B(j * 0.049, 0.31, 0.685, 0.026, 0.081, 0.023, gold, 3);
      O(0, 0.21, 2.32, 0.728, 0.073, 0.509, 0x54211a, 15, 16);
      O(
        0,
        0.253,
        2.32,
        0.681,
        0.074,
        0.473,
        zen ? 0xd19143 : id === 'guanyin' ? 0xb69d68 : 0xb73923,
        15,
        16
      );
      O(0, 0.289, 2.32, 0.586, 0.046, 0.385, zen ? 0xc0904c : 0xcd8b42, 15, 16);
    }
  }
}

// All the screens, painted coffers, brocade and casework share a material.
// This is also used by the panorama exporter, which has no external assets.
function patternBook() {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 1024;
  const ctx = sheet.getContext('2d');
  const tan = '#dfb16b',
    charcoal = '#301c19';
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const border = (m, c, w = 2) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.strokeRect(m, m, 256 - m * 2, 256 - m * 2);
  };
  const path = (arr, c, w = 2, fill) => {
    ctx.beginPath();
    ctx.moveTo(...arr[0]);
    for (let j = 1; j < arr.length; j++) ctx.lineTo(...arr[j]);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  };
  const disk = (x, y, r, c) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = c;
    ctx.fill();
  };
  function lotus(x, y, r, c, d) {
    for (const [n, t] of [
      [12, 1],
      [8, 0.58],
    ]) {
      const at = (a, f) => [x + Math.cos(a) * f * r * t, y + Math.sin(a) * f * r * t];
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * 2 * Math.PI) / n;
        const dA = 2.8 / n;
        path(
          [
            at(a, 0.98),
            at(a - dA * 0.87, 0.77),
            at(a - dA, 0.58),
            at(a, 0.2),
            at(a + dA, 0.58),
            at(a + dA * 0.87, 0.77),
            at(a, 0.98),
          ],
          tan,
          r * 0.018,
          t === 1 ? d : c
        );
        path([at(a, 0.83), at(a, 0.5)], tan, r * 0.014);
      }
    }
    disk(x, y, r * 0.27, tan);
    disk(x, y, r * 0.19, c);
    disk(x, y, r * 0.08, tan);
  }
  const tiles = [];
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 256,
      y = (i >> 2) * 256;
    const tile = new PlaneGeometry(1, 1);
    const uv = tile.attributes.uv;
    for (let j = 0; j < 4; j++)
      uv.setXY(j, (x + 3 + 250 * uv.getX(j)) / 1024, 1 - (y + 3 + 250 * (1 - uv.getY(j))) / 1024);
    tiles.push(tile);
    ctx.save();
    ctx.translate(x, y);
    rect(0, 0, 256, 256, charcoal);
    if (i <= 5) {
      const c = ['#912d19', '#204346', '#163554', '#24534e', '#673d1c', '#554432'][i];
      const d = ['#24615b', '#974524', '#347f90', '#8c3930', '#8c5326', '#395453'][i];
      rect(7, 7, 242, 242, c);
      border(11, tan, 3);
      border(22, d, 8);
      border(28, tan, 1);
      for (let a of both)
        for (let b of both) {
          const at = (p, q) => [128 + a * p, 128 + b * q];
          path(
            [
              at(22, 93),
              at(93, 93),
              at(93, 22),
              at(81, 45),
              at(81, 81),
              at(65, 81),
              at(65, 68),
              at(76, 68),
            ],
            tan,
            3
          );
          disk(...at(90, 90), 4, tan);
        }
      disk(128, 128, 85, tan);
      disk(128, 128, 82, charcoal);
      disk(128, 128, 72, d);
      disk(128, 128, 68, c);
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI) / 12;
        disk(128 + Math.cos(a) * 77, 128 + Math.sin(a) * 77, 2.4, tan);
      }
      lotus(128, 128, 67, charcoal, d);
    } else if (i === 6) {
      // Apothecary drawers with a brass pull and paper inventory label.
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 4; k++) {
          const a = 7 + 61 * k,
            b = 7 + 49 * j;
          rect(a, b, 58, 45, '#a45331');
          rect(a + 2, b + 2, 54, 41, (j + k) % 3 ? '#74361e' : '#602d1c');
          rect(a + 14, b + 6, 30, 11, '#e5ca95');
          for (let h = 0; h < 8; h++) rect(a + 17 + h * 3, b + 8, 1.5, 4 + (h % 3), charcoal);
          disk(a + 29, b + 29, 9, '#391913');
          disk(a + 29, b + 28, 7, '#c28437');
          disk(a + 29, b + 29, 4, '#673628');
          disk(a + 28, b + 24, 2, '#ffe4a7');
        }
    } else if (i === 7) {
      // Boxes of bound sutras, with their folded cream leaves facing the aisle.
      const boards = ['#37444e', '#645432', '#463b2b', '#584138', '#223744'];
      for (let k = 0; k < 4; k++) {
        let a = 6 + k * 62;
        rect(a, 6, 3, 245, '#855637');
        for (let j = 0; j < 3; j++) {
          let b = 6 + j * 82;
          rect(4, b + 73, 247, 5, '#8b5635');
          for (let l = 0; l < 5 - ((k + j) % 2); l++) {
            const top = b + 57 - l * 13 + ((k + l) % 2);
            rect(a + 8, top, 48, 12, boards[(l + k + j) % 5]);
            rect(a + 9, top + 2, 46, 6 + (j % 2), '#d5b888');
            rect(a + 10, top + 5, 44, 1, '#966f43');
            rect(a + 46, top, 5, 10, '#71512f');
            rect(a + 14, top, 3, 10, '#a46132');
          }
        }
      }
    } else if (i === 8 || i === 9) {
      // Joinery grids for the upper gallery and the court windows.
      const g = ctx.createLinearGradient(0, 10, 0, 246);
      g.addColorStop(0, '#bc7b45');
      g.addColorStop(0.53, i === 8 ? '#ffe2ac' : '#c39046');
      g.addColorStop(1, '#883e22');
      rect(0, 0, 256, 256, g);
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 5; k++) {
          const a = 8 + j * 48,
            b = 8 + k * 48;
          rect(a, b, 5, 48, charcoal);
          rect(a, b, 48, 4, charcoal);
          if (i === 8) {
            rect(a + 24, b, 2, 48, charcoal);
            rect(a, b + 24, 48, 2, charcoal);
          } else {
            path(
              [
                [a + 24, b],
                [a, b + 24],
                [a + 24, b + 48],
                [a + 48, b + 24],
                [a + 24, b],
              ],
              charcoal,
              5
            );
            disk(a + 23, b + 23, 5, charcoal);
          }
        }
      border(6, charcoal, 10);
      border(4, '#995629');
    } else if (i === 10 || i === 11) {
      const c = i === 10 ? '#732819' : '#0b4341';
      rect(0, 0, 256, 256, c);
      border(6, tan, 4);
      border(15, tan, 2);
      for (let j = 0; j < 3; j++) {
        const y = j * 78 + 50;
        for (let k = 0; k < 3; k++) lotus(k * 78 + 50, y, 37, '#9b562f', '#492016');
      }
    } else if (i === 12 || i === 13 || i === 14) {
      // Original ink landscape, the rain clouds and the plum branches.
      rect(0, 0, 256, 256, i === 12 ? '#213e4c' : i === 13 ? '#b8a37c' : '#514130');
      disk(160, 69, 39, i === 13 ? '#eee1bf' : '#b48352');
      for (let j = 0; j < 4; j++) {
        const ridge = [];
        for (let k = 0; k < 128; k++) {
          const t = k / 127;
          const a =
            87 +
            j * 43 +
            (18 + 4 * j) * Math.sin(9 * t + 2 * j) +
            7 * Math.cos(32 * t) +
            Math.cos(k * 3.29) * 2;
          ridge.push([3 + t * 250, a]);
        }
        path(
          [...ridge, [253, 255], [3, 255]],
          i === 13 ? '#beb390' : tan,
          1,
          ['#697670', '#425c5e', '#274445', '#182e33'][j]
        );
      }
      for (let k = 0; k < 9; k++) {
        const x = 19 + k * 24,
          y = 20 + ((k * 91) % 130);
        path(
          [
            [x, y],
            [x + 22, y],
            [x + 17, y - 2.6],
            [x + 28, y - 2.6],
          ],
          '#e2d0a0',
          1.4
        );
      }
      if (i === 14) {
        for (let k = 0; k < 26; k++) {
          const a = 6 + k * 6.5,
            b = 142 - 77 * Math.sin(0.07 * k);
          disk(a, b, 5 - k / 8, charcoal);
          const dx = a + 7 * Math.cos(k * 2.24),
            dy = b + 21 * Math.sin(k * 0.86);
          path(
            [
              [a, b],
              [dx, dy],
            ],
            charcoal,
            1.5
          );
          for (let j = 0; j < 5; j++)
            disk(
              dx + 4 * Math.sin(j * 1.257),
              dy + 4 * Math.cos(j * 1.257),
              3.9,
              k % 2 ? '#eaa7a4' : '#efdbc6'
            );
          disk(dx, dy, 1.9, tan);
        }
      }
      border(6, tan, 3);
      border(11, charcoal, 2);
    } else {
      // Threadwork on a hanging altar cloth.
      rect(0, 0, 256, 256, '#852415');
      for (let k = 0; k < 15; k++)
        for (let j = 0; j < 15; j++) disk(16 + k * 16, 16 + j * 16, 2.3, '#ba6537');
      border(6, tan, 3);
      border(14, tan, 2);
      disk(128, 128, 99, tan);
      disk(128, 128, 95, '#621715');
      lotus(128, 128, 91, '#933e21', '#c78230');
    }
    ctx.restore();
  }
  return { sheet, tiles };
}
