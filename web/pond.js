import * as T from './three.module.js';

// Analytic garden meshes in metres. No image fetches, canvas or frame callbacks.
const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, pow, sqrt } = Math;
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const dir = (t) => vec(cos(t), 0, sin(t));
const shift = (p, v, d) => p.clone().addScaledVector(v, d);
const polar = (p, t, d, h = 0) => vec(p.x + d * cos(t), p.y + h, p.z + d * sin(t));
const hue = (h) => new T.Color(h);
const mix = (a, b, s) => hue(a).lerp(hue(b), s);
const tone = (a, s) => hue(a).multiplyScalar(s);
const rng = (seed) => {
  let n = ((seed || 0) * 15731 + 5231) >>> 0;
  return (a = 0, b = 1) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return a + ((b - a) * n) / 4294967296;
  };
};
const leafMat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
const bloomMat = new T.MeshPhongMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  specular: 0x554039,
  shininess: 20,
});
const stoneMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const skinMat = new T.MeshPhongMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  specular: 0x88755e,
  shininess: 20,
});
const finMat = new T.MeshPhongMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
  specular: 0x594e38,
  shininess: 12,
});
finMat.forceSinglePass = true;
class Surface {
  constructor() {
    this.xyz = [];
    this.rgb = [];
    this.idx = [];
  }
  pt(p, c) {
    this.xyz.push(p.x, p.y, p.z);
    this.rgb.push(c.r, c.g, c.b);
    return this.xyz.length / 3 - 1;
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
  quad(a, b, c, d) {
    this.idx.push(a, b, d, b, c, d);
  }
  // First parameter runs along the stem, second across it.
  grid(rows, cols, fn, wrap = false) {
    let o = this.xyz.length / 3,
      w = cols + (wrap ? 0 : 1);
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j < w; j++) {
        this.pt(...fn(i / rows, j / cols, i, j));
        if (i) {
          let a = o + (i - 1) * w + j,
            b = o + (i - 1) * w + ((j + 1) % w);
          if (wrap || j < cols) this.quad(a, b, b + w, a + w);
        }
      }
  }
  ball(p, x, y, z, c, n = 6, m = 4) {
    this.grid(
      m,
      n,
      (a, b) => {
        let t = 0.008 + (PI - 0.016) * a,
          s = b * TAU;
        return [
          vec(p.x + x * cos(s) * sin(t), p.y + y * cos(t), p.z + z * sin(s) * sin(t)),
          tone(c, 0.84 + 0.16 * cos(t)),
        ];
      },
      true
    );
  }
  stem(p, q, r1, r2, c1, c2, n = 5) {
    let f = q.clone().sub(p).normalize(),
      h = vec(0, 1, 0);
    if (Math.abs(f.y) > 0.95) h.set(0, 0, 1);
    let a = f.clone().cross(h).normalize(),
      b = f.clone().cross(a);
    this.grid(
      1,
      n,
      (u, v) => {
        const r = u ? r2 : r1;
        return [
          (u ? q : p)
            .clone()
            .addScaledVector(a, r * cos(v * TAU))
            .addScaledVector(b, r * sin(v * TAU)),
          u ? c2 : c1,
        ];
      },
      true
    );
  }
  put(g, mat, name, faceted = 0) {
    if (!this.idx.length) return;
    let geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    geo.setIndex(this.idx);
    geo.computeVertexNormals();
    if (faceted) {
      let ice = geo.toNonIndexed(),
        smooth = ice.attributes.normal.array.slice();
      ice.computeVertexNormals();
      let a = ice.attributes.normal.array;
      for (let i = 0; i < a.length; i++) a[i] = smooth[i] * (1 - faceted) + a[i] * faceted;
      ice.normalizeNormals();
      geo.dispose();
      geo = ice;
    }
    let m = new T.Mesh(geo, mat);
    m.name = name;
    g.add(m);
  }
}
function lily(s, p, h, ang, r, rand, high = false) {
  let base = mix(0x146445, 0x7eaf3d, rand(0.0, 0.8)),
    rim = mix(base, 0xd8e97e, 0.27),
    lobes = rand(5, 8),
    tilt = high ? 0.46 : 0.018,
    open = high ? 0.05 : rand(0.085, 0.27),
    k = rand(0, TAU);
  function at(a, v) {
    const t = ang + open + v * (TAU - 2 * open),
      shape = 1 + 0.045 * sin(3 * t + k) + 0.028 * sin(7 * t + k) + 0.013 * sin(16 * t);
    let height =
      h +
      r *
        (a * a * ((high ? 0.27 : 0.054) + 0.038 * sin(t * lobes + k)) +
          0.018 * a * sin(5 * t + k) +
          tilt * a * cos(t - ang));
    return polar(p, t, a * r * shape, height);
  }
  if (high) s.stem(shift(p, vec(0, 1, 0), -0.08), at(0, 0), 0.01, 0.007, hue(0x174631), hue(0x83af45));
  let center = s.pt(at(0, 0), mix(base, 0xffe291, 0.51)),
    prev = [];
  for (let i = 0; i <= 24; i++) {
    let v = i / 24,
      e = i % 2 ? 0.83 : 1.05;
    const inner = s.pt(at(0.62, v), tone(base, e)),
      outer = s.pt(at(1, v), tone(rim, e * rand(0.9, 1.1)));
    if (i) {
      s.tri(center, inner, prev[0]);
      s.quad(prev[0], inner, outer, prev[1]);
    }
    prev = [inner, outer];
    if (i && i < 24 && !(i % 2)) {
      let vein = mix(base, 0xe6f39b, 0.4),
        up = vec(0, 0.002, 0);
      s.tri(
        s.pt(at(0.065, v).add(up), vein),
        s.pt(at(0.72, v + 0.005).add(up), rim),
        s.pt(at(0.72, v - 0.005).add(up), rim)
      );
    }
  }
}
function blossom(s, p, r, t, rand, bud) {
  const root = hue(0xe66489),
    petal = mix(0xffdee2, 0xfff4e8, rand()),
    edge = hue(0xfc4278);
  const tiers = bud
    ? [
        [6, 0.52, 1.22, 0.36],
        [4, 0.32, 1.32, 0.23],
      ]
    : [
        [8, 1.18, 0.59, 0.46],
        [7, 0.93, 0.84, 0.4],
        [5, 0.62, 1.04, 0.315],
      ];
  for (let layer = 0; layer < tiers.length; layer++) {
    const [count, length, height, width] = tiers[layer];
    for (let i = 0; i < count; i++) {
      const a = t + (i * TAU) / count + layer * 0.43 + rand(-0.06, 0.06),
        f = dir(a),
        side = dir(a + PI / 2),
        el = rand(0.87, 1.09),
        rise = rand(0.9, 1.1),
        curve = rand(-0.09, 0.09);
      s.grid(5, 4, (u, v) => {
        let q = v * 2 - 1,
          bulge = pow(Math.max(0.00008, sin(PI * pow(u, 1.05))), 0.76);
        let d = bud
          ? 0.07 + length * (0.49 * sin(PI * u) + 0.16 * u)
          : 0.075 + length * (0.745 * u + 0.245 * sin(PI * u * 0.69));
        let y =
          height * rise * (0.45 * u + 0.55 * u * u) + (0.105 * q * q - 0.056) * bulge + 0.03 * layer;
        if (bud) y += 0.026 * q * q;
        let pt = shift(p, f, r * (d * el - 0.146 * q * q * bulge)).addScaledVector(
          side,
          r * (q * width * bulge + curve * u)
        );
        pt.y += r * y;
        let c = mix(root, petal, Math.min(1, 3.5 * u)).lerp(
          edge,
          Math.min(1, pow(u, 3.8) * 0.97 + 0.11 * q * q + 0.078 * layer + (bud ? 0.22 : 0))
        );
        return [pt, c];
      });
    }
  }
  if (!bud) {
    let stamen = p.clone();
    stamen.y += r * 0.37;
    s.ball(stamen, r * 0.223, r * 0.102, r * 0.223, hue(0xffcb3f), 8, 3);
    for (let i = 0; i < 13; i++) {
      let a = i * 2.4,
        b = polar(stamen, a, r * 0.29, -r * 0.14),
        tip = polar(stamen, a, r * 0.33, r * rand(0.03, 0.18)),
        j = dir(a + PI / 2);
      s.tri(
        s.pt(shift(b, j, r * 0.06), hue(0xe6841c)),
        s.pt(shift(b, j, -r * 0.06), hue(0xe6841c)),
        s.pt(tip, hue(0xffeb73))
      );
    }
  }
}
export function lotus(seed = 1) {
  const g = new T.Group(),
    rand = rng(seed),
    s = new Surface(),
    f = new Surface(),
    O = vec(),
    theta = rand(0, TAU);
  g.name = 'Lotus raft';
  for (let i = 0; i < 10; i++) {
    const outer = i < 7,
      a = theta + (i * TAU) / (outer ? 7 : 3) + (outer ? 0 : 0.12) + rand(-0.1, 0.1);
    let p = polar(O, a, outer ? rand(0.64, 0.83) : rand(0.22, 0.35));
    lily(
      s,
      p,
      0.014 + 0.004 * i,
      a + rand(-1.1, 1.1),
      outer ? rand(0.19, 0.302) : rand(0.168, 0.249),
      rand
    );
  }
  lily(s, polar(O, theta + 0.82, 0.54), 0.245, theta + 1.21, 0.248, rand, true);
  for (let i = 0; i < 4; i++) {
    const a = theta + [0, 2.68, 4.07, 1.72][i],
      start = polar(O, a, [0.26, 0.47, 0.61, 0.57][i], -0.093),
      tip = polar(
        start,
        a + 0.53,
        rand(0.046, 0.134),
        [0.39, 0.31, 0.475, 0.295][i] + rand(-0.026, 0.026)
      ),
      r = [0.19, 0.158, 0.111, 0.094][i];
    s.stem(start, tip, 0.008, 0.005, hue(0x315b38), hue(0x98b555));
    blossom(f, tip, r, a, rand, i >= 2);
  }
  s.put(g, leafMat, 'Pads and stalks');
  f.put(g, bloomMat, 'Lotus blossoms');
  return g;
}

function rock(m, p, r, height, rot, rand, small = false) {
  const n = small ? 6 : 11,
    rows = small ? 3 : 6;
  let tint = mix(0x627179, 0x9c8f7f, rand(0.05, 0.94)),
    dark = mix(tint, 0x212b2a, 0.84),
    k = rand(0, TAU),
    scale = rand(0.64, 0.89),
    rough = rand(0.08, 0.27),
    moss = mix(0x415c2c, 0x9ba04c, rand(0, 0.38));
  let shifts = Array.from({ length: n }, () => rand(-0.143, 0.145));
  m.grid(
    rows,
    n,
    (u, v, i, j) => {
      let a = v * TAU + k,
        rr = (small ? [0.13, 0.86, 1, 0.55] : [0.12, 0.62, 0.9, 1, 0.98, 0.76, 0.48])[i],
        d = rr * (1 + shifts[j] + rand(-0.052, 0.052) + 0.062 * sin(a * 3));
      let x = d * cos(a),
        z = d * sin(a) * scale,
        y =
          (small ? [1, 0.71, 0.12, -0.35] : [1, 0.91, 0.68, 0.37, 0.11, -0.15, -0.36])[i] +
          x * rough +
          z * 0.09 +
          rand(-0.052, 0.05);
      let point = vec(
        p.x + r * (x * cos(rot) - z * sin(rot)),
        p.y + height * y,
        p.z + r * (z * cos(rot) + x * sin(rot))
      );
      let c = mix(dark, tint, Math.min(1, Math.max(0, (y + 0.25) * 1.25)));
      c.multiplyScalar(rand(0.75, 1.14) + 0.12 * sin(28 * y + x * 4));
      if (sin(rot * 7 + 3 * x + z * 4) + y + rand(-0.3, 0.3) > 1.04) c.lerp(moss, rand(0.3, 0.87));
      if (!small && i === 2 && rand() > 0.68) c.lerp(hue(0xe4d7c1), 0.16);
      return [point, c];
    },
    true
  );
  let u = m.pt(vec(p.x, p.y + height * 1.028, p.z), tint);
  for (let i = 0; i < n; i++) m.tri(u, u - n * (rows + 1) + ((i + 1) % n), u - n * (rows + 1) + i);
}
function tussock(m, p, r, rand, count) {
  let deep = hue(0x193a29);
  for (let i = 0; i < count; i++) {
    let a = i * 2.39996 + rand(-0.33, 0.33),
      v = dir(a),
      side = dir(a + PI / 2),
      t = (i + 0.6) / count,
      root = polar(p, a, r * t * 0.29, -0.04),
      h = r * (1.19 - 0.57 * t) * rand(0.78, 1.3),
      b = r * (0.18 + 0.69 * t) * rand(0.72, 1.05),
      w = r * rand(0.036, 0.084),
      skew = rand(-0.26, 0.26),
      color = mix(0x30733b, 0xacbe53, rand(0.03, 0.91));
    let left, right;
    for (let j = 0; j < 4; j++) {
      const u = j / 3,
        center = shift(root, v, b * (0.17 * u + 0.83 * u * u)).addScaledVector(side, r * skew * u * u);
      center.y += h * sin(u * (1.22 + 1.08 * t));
      let c = mix(deep, color, Math.min(1, u * 1.1)),
        width = w * (1 - u * u);
      if (j === 3) {
        m.tri(left, right, m.pt(center, c));
        continue;
      }
      let l = m.pt(shift(center, side, -width), tone(c, 0.85)),
        rr = m.pt(shift(center, side, width), tone(c, 1.15));
      if (j) m.quad(left, right, rr, l);
      left = l;
      right = rr;
    }
  }
}
function fern(m, p, size, rand) {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + rand(-0.14, 0.14),
      len = size * rand(0.71, 1.22),
      h = size * (0.48 + rand(-0.14, 0.31)),
      side = dir(a + PI / 2),
      green = mix(0x217344, 0x9cb948, rand(0.07, 0.88));
    function pt(u) {
      return polar(p, a, len * (0.27 * u + 0.73 * u * u), h * sin(u * 2.14));
    }
    let l, r;
    for (let j = 0; j <= 8; j++) {
      let u = j / 8,
        c = mix(0x13372c, green, u),
        o = pt(u),
        w = size * (1.1 - u) * 0.018;
      let ll = m.pt(shift(o, side, -w), c),
        rr = m.pt(shift(o, side, w), c);
      if (j) m.quad(l, r, rr, ll);
      l = ll;
      r = rr;
      if (j === 0 || j === 8) continue;
      for (let sign of [-1, 1]) {
        let span = size * rand(0.14, 0.21) * sin(PI * pow(u, 0.76)) * sign,
          tip = shift(pt(u + 0.16 - 0.06 * u), side, span);
        tip.y -= size * 0.039;
        const center = shift(pt(u + 0.065), side, span * 0.58);
        center.y += size * 0.033;
        m.quad(
          m.pt(o, c),
          m.pt(center, tone(c, 0.91)),
          m.pt(tip, tone(green, 1.16)),
          m.pt(pt(u + 0.084), c)
        );
      }
    }
  }
}
function florets(m, p, height, rand) {
  let color = mix(0xffbb7a, 0xffeae8, rand(0.42, 1));
  for (let i = 0; i < 5; i++) {
    let a = i * 2.4,
      tip = polar(p, a, rand(0.03, 0.19), height * rand(0.7, 1.14)),
      size = rand(0.023, 0.046);
    m.stem(p, tip, 0.004, 0.002, hue(0x284a2d), hue(0xabc253), 3);
    let center = m.pt(tip, hue(0xf5ac22));
    for (let j = 0; j < 5; j++) {
      let angle = a + (j * TAU) / 5;
      m.quad(
        center,
        m.pt(polar(tip, angle + 0.55, size * 0.71, size * 0.28), color),
        m.pt(polar(tip, angle, size, size * 0.42), color),
        m.pt(polar(tip, angle - 0.55, size * 0.71, size * 0.31), color)
      );
    }
  }
}
export function bank(seed = 1) {
  const g = new T.Group(),
    rand = rng(seed),
    s = new Surface(),
    f = new Surface(),
    O = vec(),
    a0 = rand(0, TAU);
  g.name = 'Garden bank';
  rock(s, O, 0.72, rand(0.54, 0.86), a0, rand);
  for (let j = 0; j < 6; j++) {
    let a = (j * TAU) / 6 + a0,
      sz = rand(0.36, 0.54);
    rock(s, polar(O, a, rand(0.61, 0.79)), sz, sz * rand(0.46, 1.18), a + PI / 2, rand);
    let root = polar(O, a + 0.49, rand(0.54, 0.72), 0.01);
    tussock(f, root, rand(0.41, 0.69), rand, 16);
    if (j % 2 === 0) fern(f, root, rand(0.56, 0.79), rand);
    if (j % 2 === 1) florets(f, root, rand(0.39, 0.62), rand);
    let outer = polar(O, a - 0.42, rand(0.99, 1.17));
    tussock(f, outer, rand(0.18, 0.36), rand, 12);
    for (let k = 0; k < 2; k++) {
      let r = rand(0.1, 0.242);
      rock(
        s,
        polar(outer, a + PI / 2, k === 0 ? -0.19 : 0.21),
        r,
        r * rand(0.41, 0.9),
        a + rand(),
        rand,
        true
      );
    }
  }
  s.put(g, stoneMat, 'Weathered stones', 0.69);
  f.put(g, leafMat, 'Wood ferns and grasses');
  return g;
}

export function koi(seed = 1) {
  const g = new T.Group(),
    rand = rng(seed),
    body = new Surface(),
    fins = new Surface();
  g.name = 'Koi';
  const red = mix(0xe92d0a, 0xff7212, rand(0.04, 0.65)),
    pearl = mix(0xffefe3, 0xfff7be, rand(0, 0.31)),
    ink = hue(0x282228),
    gold = hue(0xffae28),
    offset = rand(-0.22, 0.22),
    phase = rand(0, TAU),
    pattern = Math.abs(seed | 0) % 5;
  const profile = [
    [0, 0.013, 0.006, -0.008],
    [0.025, 0.031, 0.023, -0.002],
    [0.07, 0.049, 0.046, 0.002],
    [0.15, 0.068, 0.064, 0.002],
    [0.23, 0.077, 0.081, 0],
    [0.38, 0.081, 0.088, -0.005],
    [0.54, 0.072, 0.072, -0.005],
    [0.68, 0.055, 0.055, 0.002],
    [0.83, 0.034, 0.037, 0.003],
    [0.95, 0.019, 0.026, 0.003],
    [1, 0.016, 0.021, 0.002],
  ];
  function ring(t) {
    t = T.MathUtils.clamp(t, 0, 1);
    let j = 1;
    while (profile[j][0] < t) j++;
    let p = profile[j - 1],
      q = profile[j],
      u = (t - p[0]) / (q[0] - p[0]);
    return [p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, p[3] + (q[3] - p[3]) * u];
  }
  function point(t, a, d = 0) {
    let [w, h, o] = ring(t);
    return vec(sin(a) * (w + d), o + cos(a) * (h + d), 0.39 - 0.625 * t);
  }
  function paint(t, a) {
    let v = cos(a),
      s = sin(a),
      x = s + offset + 0.22 * cos(t * 23 + phase),
      j = 0.12 * sin(a * 6 + phase) * sin(58 * t) + 0.09 * cos(a * 11 - 39 * t);
    const window = (u, rad, edge, k) => ((t - u) / rad) ** 2 + ((x - edge) / k) ** 2 + j;
    let p = Math.min(
      window(0.17, 0.104, offset, 0.91),
      window(0.403, 0.131, 0.44, 1.01),
      window(0.603, 0.134, -0.34, 0.89),
      window(0.84, 0.074, 0.19, 0.96)
    );
    let c = hue(pearl);
    if (v > -0.33) {
      if (pattern === 0) p = window(0.158, 0.084, 0.02, 0.73);
      if (pattern === 2) p -= 0.39;
      c.lerp(red, T.MathUtils.clamp((1.1 - p) * 6, 0, 1));
      if (
        (pattern === 3 || pattern === 4) &&
        Math.min(
          window(0.31, 0.061, -0.33, 0.63),
          window(0.59, 0.052, 0.4, 0.57),
          window(0.76, 0.044, -0.51, 0.44)
        ) < 1
      )
        c.copy(ink);
      if (pattern === 1) c.lerp(gold, 0.48);
    }
    return c.multiplyScalar(0.72 + 0.32 * Math.max(0, v) + 0.025 * sin(129 * t + 3 * s));
  }
  body.grid(38, 24, (u, v) => [point(u, TAU * v), paint(u, TAU * v)], true);
  // A faint diagonal scale pattern along the sides and shoulders.
  for (let row = 0; row < 14; row++) {
    let t = 0.238 + row * 0.043;
    for (let col = 0; col < 14; col++) {
      let a = (col - 6.5 + (row % 2) * 0.5) * 0.204,
        u = t + 0.011 * cos(a),
        c = paint(u, a);
      let left = point(u, a - 0.107, 0.00095),
        right = point(u, a + 0.107, 0.00095);
      let tail = point(u + 0.022, a, 0.0012),
        ctr = point(u + 0.013, a, 0.0016);
      let light = c.clone().lerp(hue(0xffeab9), 0.095),
        low = tone(c, 0.85);
      body.quad(body.pt(left, c), body.pt(tail, low), body.pt(right, c), body.pt(ctr, light));
    }
  }
  for (let sign of [-1, 1]) {
    let eye = point(0.123, sign * 1.06, 0.002);
    body.ball(eye, 0.0105, 0.01, 0.012, hue(0xa3853e), 8, 4);
    let pupil = eye.clone().add(vec(0.0039 * sign, 0.003, 0.002));
    body.ball(pupil, 0.008, 0.008, 0.009, hue(0x120e0d), 8, 4);
    body.ball(
      pupil.clone().add(vec(0.004 * sign, 0.006, 0.002)),
      0.0028,
      0.002,
      0.002,
      hue(0xfff9ec),
      5,
      3
    );
    const barbel = vec(0.024 * sign, -0.009, 0.369);
    body.stem(
      barbel,
      vec(0.036 * sign, -0.021, 0.342),
      0.0028,
      0.00065,
      hue(0xffbb9d),
      hue(0xffedbd),
      4
    );
    // Gill cover.
    body.grid(9, 1, (u, v) => {
      let a = sign * (0.6 + 1.32 * u),
        t = 0.188 + 0.042 * sin(u * PI) + v * 0.006;
      return [point(t, a, 0.00095), tone(paint(t, a), 0.64)];
    });
    // Pectoral and pelvic fins taper down into a translucent trailing edge.
    for (let pair = 0; pair < 2; pair++) {
      let scale = pair ? 0.59 : 1,
        base = pair ? 0.585 : 0.25;
      fins.grid(4, 12, (u, v, i, j) => {
        let r = pow(sin(v * PI), 0.57),
          q = u * (0.59 + 0.41 * r),
          x = sign * (pair ? 0.047 : 0.065);
        const p = vec(
          x + sign * scale * q * (0.067 - 0.044 * v),
          -0.025 - 0.02 * u + 0.008 * sin(TAU * v) * u,
          0.39 - 0.625 * base - scale * (0.027 * v + q * (0.056 + 0.09 * v))
        );
        const c = mix(0xf87937, 0xfff8de, Math.min(1, u + 0.36)).multiplyScalar(j % 2 ? 1 : 0.78);
        return [p, c];
      });
    }
  }
  body.ball(vec(0, -0.009, 0.389), 0.016, 0.008, 0.006, hue(0xffb295), 7, 4);
  // Folded dorsal fin.
  fins.grid(3, 16, (u, v, i, j) => {
    let t = 0.302 + 0.453 * v + u * 0.076,
      p = point(t, 0);
    p.y += u * (0.005 + 0.035 * pow(sin(v * PI), 0.53) * (1 - v * 0.69));
    p.x = 0.006 * u * sin(v * PI * 3 + phase);
    return [p, tone(mix(0xd74914, 0xffefcb, u), j % 2 ? 0.75 : 1)];
  });
  // Forked caudal fin. The tips flare in three dimensions to read from above.
  fins.grid(5, 22, (u, v, i, j) => {
    let a = 2 * v - 1,
      b = Math.abs(a),
      w = pow(u, 1.23),
      l = 0.098 + 0.073 * pow(b, 1.23);
    const p = vec(
      0.03 * a * w + 0.007 * w * sin(PI * a),
      0.002 + a * (0.021 + 0.067 * w),
      -0.221 - u * l
    );
    let c = mix(0xeb501d, 0xffe8c6, Math.min(1, 0.13 + u * 0.99));
    if (j % 2 === 0) c.multiplyScalar(0.78);
    return [p, c];
  });
  body.put(g, skinMat, 'Patterned scales');
  fins.put(g, finMat, 'Silk fins');
  return g;
}
