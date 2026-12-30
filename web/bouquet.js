import * as T from './three.module.js';

// All dimensions in metres, Y up. Surface colours include folds and inner occlusion.
const V = (...p) => new T.Vector3(...p);
const { sin, cos, pow, PI, abs, min, max } = Math,
  tau = 2 * PI;
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
const paint = (a, k) => new T.Color(a).multiplyScalar(k);
function frame(axis) {
  const n = axis.clone().normalize(),
    a = abs(n.x) > 0.96 ? V(0, 0, 1) : V(1, 0, 0);
  const x = a.addScaledVector(n, -n.dot(a)).normalize(),
    z = x.clone().cross(n);
  return (theta, y, r, s = 0) =>
    x
      .clone()
      .multiplyScalar(r * cos(theta) - s * sin(theta))
      .addScaledVector(z, r * sin(theta) + s * cos(theta))
      .addScaledVector(n, y);
}
function studio() {
  const xyz = [],
    rgb = [],
    idx = [];
  function surface(width, height, fn, wrap = false) {
    const start = xyz.length / 3,
      D = width + (wrap ? 0 : 1);
    for (let j = 0; j <= height; j++) {
      for (let i = 0; i < D; i++) {
        const [p, c] = fn(i / width, j / height, i, j);
        xyz.push(p.x, p.y, p.z);
        rgb.push(c.r, c.g, c.b);
        if (j > 0 && (wrap || i < width)) {
          const k = start + (j - 1) * D,
            l = k + i,
            r = k + ((i + 1) % D);
          idx.push(l, l + D, r, r, l + D, r + D);
        }
      }
    }
  }
  function complete(name) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const obj = new T.Mesh(g, new T.MeshPhongMaterial({ side: T.DoubleSide, vertexColors: true }));
    const group = new T.Group();
    group.name = name;
    group.add(obj);
    return group;
  }
  return { surface, complete };
}

export function vase() {
  const { surface, complete } = studio();
  // The thrown foot, fluted belly, slender neck and gilded rolled rim share one profile.
  const bands = [
    [0, 0.003, 0x163b40],
    [0, 0.07, 0x21444a],
    [0.003, 0.079, 0x876033],
    [0.007, 0.083, 0xf7cd68],
    [0.012, 0.083, 0xc79246],
    [0.014, 0.081, 0x366664],
    [0.017, 0.075, 0x366d70],
    [0.025, 0.075, 0x2a686d],
    [0.028, 0.082, 0xd8ac56],
    [0.031, 0.083, 0xffe298],
    [0.035, 0.084, 0x427779],
    [0.047, 0.095, 0x47828a],
    [0.065, 0.109, 0x72abab],
    [0.09, 0.123, 0x86c3c0],
    [0.117, 0.132, 0x9ad5ce],
    [0.143, 0.135, 0xaee1d8],
    [0.171, 0.132, 0xbce0d6],
    [0.199, 0.123, 0xc1ece2],
    [0.223, 0.109, 0xb3e3d9],
    [0.245, 0.087, 0x9acec9],
    [0.261, 0.068, 0x8bbdb4],
    [0.271, 0.059, 0x7fb6b6],
    [0.274, 0.058, 0x417b84],
    [0.278, 0.056, 0x428a94],
    [0.28, 0.056, 0xc8984c],
    [0.283, 0.056, 0xfed37d],
    [0.285, 0.054, 0x53898c],
    [0.301, 0.05, 0x78bdc2],
    [0.322, 0.051, 0x85c8c3],
    [0.338, 0.055, 0x95d3c6],
    [0.351, 0.064, 0x70aaa9],
    [0.355, 0.067, 0x176476],
    [0.359, 0.069, 0x2d747b],
    [0.361, 0.071, 0xd3ae5f],
    [0.366, 0.071, 0xffd87c],
    [0.37, 0.067, 0xffebae],
    [0.37, 0.058, 0xfed774],
    [0.368, 0.054, 0xd69c40],
    [0.359, 0.052, 0x6c9891],
    [0.323, 0.045, 0x235758],
    [0.301, 0.044, 0x164244],
    [0.294, 0.001, 0x0c2529],
  ];
  function form(a, y, r) {
    const k = pow(max(0, sin((PI * (y - 0.035)) / 0.225)), 1.17);
    return [
      V(sin(a), 0, cos(a))
        .multiplyScalar(r + 0.0026 * k * cos(a * 16))
        .setY(y),
      k,
    ];
  }
  surface(
    64,
    bands.length - 1,
    (u, t, i, j) => {
      const [y, r, c] = bands[j],
        a = u * tau;
      const [pos, k] = form(a, y, r);
      return [
        pos,
        paint(
          c,
          0.968 + 0.032 * cos(3 * a) + 0.093 * k * cos(16 * a) + 0.1 * k * max(0, sin(7 * a)) ** 8
        ),
      ];
    },
    true
  );
  // Painted lotus scroll on each facet follows the exact tessellated body.
  function enamel(a, y) {
    let j = 10;
    while (bands[j + 1][0] < y) j++;
    let [y0, r0] = bands[j],
      [y1, r1] = bands[j + 1],
      t = (y - y0) / (y1 - y0);
    let d = (a * 64) / tau,
      i = Math.floor(d);
    const vertex = (ang) => form(ang, y0, r0)[0].lerp(form(ang, y1, r1)[0], t);
    return vertex((i * tau) / 64)
      .lerp(vertex(((i + 1) * tau) / 64), d - i)
      .add(V(0.0016 * sin(a), 0, 0.0016 * cos(a)));
  }
  for (let k = 0; k < 8; k++) {
    const A = (k * tau) / 8;
    for (let i = -2; i <= 2; i++) {
      surface(2, 6, (u, t) => {
        const edge = abs(u - 0.5) * 2;
        const a = A + 0.141 * i * t + (2 * u - 1) * 0.069 * pow(0.008 + sin(PI * t), 0.72);
        const y = 0.118 + 0.11 * t * (1 - 0.268 * abs(i)) + 0.001 * t;
        return [enamel(a, y), mix(0x52909e, 0x194d6b, edge * 0.68 + t * 0.29)];
      });
    }
    for (let s of [-1, 1]) {
      surface(1, 10, (u, t) => {
        let a = A + s * (0.304 * t + (u - 0.5) * 0.021),
          y = 0.117 - 0.038 * sin(t * PI * 0.87);
        return [enamel(a, y), paint(0x276479, 1 + 0.3 * t)];
      });
      surface(2, 5, (u, t) => {
        let a = A + s * (0.29 - 0.235 * t) + (0.5 - u) * 0.056 * sin(t * PI),
          y = 0.102 - 0.041 * t + 0.018 * sin(PI * t);
        return [enamel(a, y), mix(0x488786, 0x1e5d75, t)];
      });
    }
  }
  return complete('Celadon lotus vase');
}

export function bouquet(seed = 1) {
  const { surface, complete } = studio();
  let state = (seed + 5193) >>> 0;
  const R = (a, b) =>
    a + (b - a) * ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const hand = seed % 2 ? 1 : -1;
  function branch(p, r = 0.005) {
    const a = Math.atan2(p.z, p.x),
      rr = R(0.014, 0.028);
    const foot = V(rr * cos(a), 0.308, rr * sin(a)),
      bend = R(-0.058, 0.058);
    const at = (t) => {
      const f = max(0, t - 0.167) / 0.833;
      const m = pow(f, 1.34);
      return V(
        foot.x + (p.x - foot.x) * m + sin(a) * bend * sin(PI * f),
        t <= 0.167
          ? 0.308 + (0.066 * t) / 0.167
          : 0.374 + (p.y - 0.374) * f * 1.01 - 0.01 * f * f * (p.y - 0.374),
        foot.z + (p.z - foot.z) * m - cos(a) * bend * sin(PI * f)
      );
    };
    const T = [0, 0.089, 0.167, 0.29, 0.5, 0.72, 0.88, 1];
    surface(
      6,
      T.length - 1,
      (u, t, i, j) => {
        const a = u * tau;
        const q = at(T[j]);
        let width = r * (1 - 0.23 * t);
        q.x += width * cos(a);
        q.z += width * sin(a);
        return [q, paint(mix(0x416238, 0xa0ba55, T[j]), 0.78 + 0.2 * sin(a) + 0.1 * t)];
      },
      true
    );
  }
  function leaf(p, axis, r, phase) {
    branch(p);
    const offset = frame(axis);
    const hue = R(0, 0.63),
      fold = R(0.13, 0.31);
    function loc(a, s) {
      const z = (1 + 0.066 * sin(a * 5 + 0.41) + 0.073 * cos(3 * a + 0.2) + 0.028 * sin(9 * a)) * s;
      const h =
        s * s * (fold + 0.13 * sin(4 * a) + 0.056 * cos(6 * a + 0.4)) +
        0.065 * (1 - cos(a * 8)) * s * (1 - s);
      return p.clone().add(offset(a + phase, h * r, z * r));
    }
    surface(
      40,
      6,
      (u, s, i, j) => {
        let a = u * tau;
        let color = mix(mix(0x164c37, 0x22734b, hue), mix(0x6aab47, 0x4b9865, hue), s);
        if (j === 0) color.setHex(0xc2d77d);
        return [
          loc(a, 0.004 + 0.996 * s),
          paint(color, 0.94 + 0.082 * cos(a * 4) + 0.072 * cos(12 * a + 0.4)),
        ];
      },
      true
    );
    for (let k = 0; k < 10; k++) {
      const a = (k * tau) / 10;
      surface(1, 5, (u, s) => {
        let f = 0.014 + s * 0.915;
        let q = loc(a, 0.004 + 0.996 * f),
          w = r * 0.019 * (1 - 0.8 * s);
        q.add(offset(a + phase, 0.0018, 0, (u - 0.5) * w));
        return [q, mix(0xbfd073, 0x649e62, s)];
      });
    }
  }
  // The bowl of each petal curls at its rim while its tip turns outwards.
  function lotus(p, axis, r, layers, cream = false) {
    branch(p, 0.006);
    const offset = frame(axis);
    const base = cream ? 0xffdf8d : 0xffcb9b,
      inner = cream ? 0xfff9d9 : 0xffe4df;
    const edge = cream ? 0xffaf9a : 0xf778a4,
      tip = cream ? 0xeb7f92 : 0xd72163;
    layers.forEach(([count, reach, height, spread], j) => {
      const spin = j * 2.39996 + R(-0.13, 0.13);
      for (let k = 0; k < count; k++) {
        const phi = spin + (tau * k) / count + R(-0.079, 0.079),
          bend = R(-0.15, 0.15);
        const extent = reach * R(0.9, 1.08),
          rise = height * R(0.87, 1.12);
        const warmth = R(0.65, 1),
          scale = R(0.88, 1.04);
        surface(6, 7, (u, t) => {
          const s = u * 2 - 1;
          const width = 0.005 + spread * pow(sin(t * PI * 0.998), 0.72) * (0.8 + 0.44 * t);
          const along = 0.108 + 0.86 * extent * pow(t, 1.12);
          const up =
            0.03 +
            j * 0.04 +
            rise * (t * 1.62 - 0.62 * t * t) +
            0.098 * sin(PI * t) * s * s -
            (j === 0 ? 0.12 : 0.035) * sin(t * PI);
          const cupped = along - 0.089 * s * s * sin(t * PI);
          const pt = p
            .clone()
            .add(offset(phi + bend * t, r * (up + 0.04 * s * t), r * cupped, s * width * r));
          let col = mix(base, inner, min(t * 2.45, 1));
          col.lerp(new T.Color(edge), warmth * (s * s * 0.42 + 0.5 * t * t));
          col.lerp(new T.Color(tip), warmth * t ** 4);
          col.multiplyScalar(scale * (0.4 + 0.7 * min(t * 2.4, 1)) * (1 + 0.055 * cos(s * PI * 3)));
          return [pt, col];
        });
      }
    });
    surface(
      14,
      3,
      (u, t) => {
        const rr = [0.056, 0.151, 0.153, 0.004][Math.round(t * 3)],
          h = [0.108, 0.306, 0.351, 0.375][Math.round(t * 3)];
        return [p.clone().add(offset(tau * u, h * r, rr * r)), mix(0xfc9b1b, 0xffeb62, t)];
      },
      true
    );
    for (let k = 0; k < 26; k++) {
      const phi = (k * tau) / 26,
        hh = R(0.332, 0.428),
        d = R(0.174, 0.243);
      surface(
        4,
        3,
        (u, t, i, j) => {
          const radius = [0.011, 0.012, 0.023, 0.004][j];
          const h = [0.128, hh - 0.044, hh - 0.026, hh][j];
          const rr = [0.112, d, d, d][j];
          return [
            p
              .clone()
              .add(
                offset(
                  phi,
                  (h + radius * 0.3 * cos(tau * u)) * r,
                  (rr + radius * cos(u * tau)) * r,
                  r * radius * sin(u * tau)
                )
              ),
            mix(0xe6890e, 0xffdd42, t),
          ];
        },
        true
      );
    }
  }
  function bud(p, axis, r) {
    branch(p, 0.0043);
    const offset = frame(axis);
    for (let i = 0; i < 8; i++) {
      const side = (i * tau) / 8;
      const green = i % 2 === 0,
        h = green ? 0.98 : 2.39;
      surface(4, 7, (u, t) => {
        const angle = side + (u - 0.5) * (green ? 1.86 : 2.17) + t * 0.45;
        const d = green ? 0.08 + 0.91 * sin(t * 1.84) : 0.08 + 0.9 * pow(sin(t * PI), 0.75);
        const pt = p.clone().add(offset(angle, h * t * r, r * (d - 0.1 * abs(u - 0.5))));
        const c = green ? mix(0x295731, 0xa3c260, t) : mix(0xffd9cf, 0xe3296e, t ** 2);
        return [pt, paint(c, 0.79 + 0.32 * sin(u * PI))];
      });
    }
  }
  function spray(p) {
    branch(p, 0.0025);
    for (let k = 0; k < 4; k++) {
      const a = 2.4 * k,
        r = 0.018 * k;
      const end = p.clone().add(V(r * cos(a), 0.057 - 0.009 * k, r * sin(a)));
      const center = p.clone().lerp(end, 0.89);
      const ray = frame(end.clone().sub(p));
      surface(3, 1, (u, t) => [
        p
          .clone()
          .lerp(center, t)
          .add(ray(u * tau, 0, 0.0017)),
        paint(0x90a654, 1),
      ]);
      surface(
        10,
        2,
        (u, t, i, j) => {
          const q = center
            .clone()
            .add(ray(u * tau, t * 0.012, j === 2 ? 0.001 : j === 0 ? 0.003 : i % 2 ? 0.012 : 0.006));
          return [q, paint(j === 2 ? 0xffbd43 : 0xfffee4, j === 0 ? 0.58 : 1)];
        },
        true
      );
    }
  }
  spray(V(0.044 * hand, 0.637, 0.139));
  spray(V(0.177 * hand, 0.576, 0.072));
  leaf(V(0.005 * hand, 0.835, -0.166), V(-0.27, 0.61, 0.82), 0.167, 1.42);
  leaf(V(-0.211 * hand, 0.745, -0.104), V(-0.23 * hand, 0.7, 0.89), 0.149, 0.84);
  leaf(V(0.22 * hand, 0.635, -0.069), V(0.62 * hand, 0.68, 0.69), 0.158, 2.2);
  leaf(V(-0.134 * hand, 0.517, 0.105), V(-0.25 * hand, 0.94, 0.3), 0.139, -0.91);
  leaf(V(0.136 * hand, 0.506, 0.113), V(0.36 * hand, 1, 0.29), 0.126, 2.4);
  leaf(V(-0.287 * hand, 0.56, -0.011), V(-0.4 * hand, 0.77, 0.81), 0.097, 0.12);
  lotus(V(0.006 * hand, 0.761, 0.115), V(0.079 * hand, 0.68, 0.9), 0.166, [
    [10, 1.07, 0.32, 0.324],
    [9, 0.92, 0.51, 0.314],
    [8, 0.71, 0.69, 0.253],
    [6, 0.439, 0.728, 0.194],
  ]);
  lotus(
    V(-0.217 * hand, 0.643, 0.064),
    V(-0.55 * hand, 0.78, 0.605),
    0.148,
    [
      [9, 1.05, 0.344, 0.315],
      [8, 0.81, 0.592, 0.268],
      [6, 0.5, 0.7, 0.223],
    ],
    true
  );
  lotus(V(0.205 * hand, 0.746, -0.024), V(0.62 * hand, 0.78, 0.575), 0.137, [
    [9, 1.02, 0.37, 0.323],
    [8, 0.74, 0.613, 0.265],
    [6, 0.49, 0.71, 0.21],
  ]);
  bud(V(0.128 * hand, 0.938, -0.055), V(0.27 * hand, 1, 0.2), 0.052);
  bud(V(-0.16 * hand, 0.86, -0.015), V(-0.27 * hand, 1, 0.03), 0.037);
  bud(V(0.241 * hand, 0.563, 0.103), V(0.71 * hand, 0.9, 0.13), 0.029);
  return complete('Water lotus offering');
}
