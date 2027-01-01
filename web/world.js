import { mountain } from './mountain.js';
import { architecture } from './architecture.js';
import * as T from './three.module.js';
import { table, burner, lamp as oilLamp, mat } from './altar.js';
import { vase, bouquet } from './bouquet.js';
import { buddha } from './buddha.js';
import { tree } from './trees.js';
import { bank, lotus, koi } from './pond.js';

const { cos, sin, PI, abs, pow, min, max, sqrt } = Math,
  v = (...x) => new T.Vector3(...x),
  TAU = PI * 2;
export { views } from './positions.js';
// Pack straight into GPU-sized arrays. This avoids retaining two copies
// of the scene as double-precision JS arrays during mobile startup.
class Stream {
  constructor(Type, capacity) {
    this.buf = new Type(capacity);
    this.length = 0;
  }
  push(...args) {
    const size = this.length + args.length;
    if (size > this.buf.length) {
      const next = new this.buf.constructor(Math.ceil(Math.max(size, this.buf.length * 1.55)));
      next.set(this.buf);
      this.buf = next;
    }
    for (let k = 0; k < args.length; k++) this.buf[this.length++] = args[k];
  }
  finish() {
    return this.buf.subarray(0, this.length);
  }
}
export function build(bounce, scan) {
  let seed = 31;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const R = (x, y) => x + (y - x) * rand();
  const red = 0xb13b25,
    wine = 0x68231b,
    teal = 0x24615b,
    shade = 0x223431,
    gold = 0xe5ac50,
    edge = 0x855639,
    amber = 0xff9737,
    slate = 0x3a5257,
    pale = 0xd6c7ad,
    rock = 0xb3a690,
    brown = 0x52291f;
  const C = new Map(),
    groups = new Map(),
    glows = [],
    lights = [];
  const rgb = (c) => {
    if (!C.has(c)) C.set(c, new T.Color(c));
    return C.get(c);
  };
  let curr = null;
  function batch(key) {
    if (!groups.has(key)) {
      const image = typeof key !== 'string';
      const [nv, ni] =
        key === 'static'
          ? [637000, 1680000]
          : key === 'courts'
            ? [441000, 1970000]
            : key === 'land'
              ? [175000, 492000]
              : key === 'joinery'
                ? [23200, 44000]
                : key.width === 1024 && key.height === 1024
                  ? [2400, 3600]
                  : key === 'swim'
                    ? [25000, 101000]
                    : key.width === 256
                      ? [160000, 580000]
                      : key.width === 1024 && key.height === 512
                        ? [82500, 123000]
                        : [300, 480];
      groups.set(key, {
        im: image ? key : null,
        pack: new Stream(Float32Array, nv * 12),
        idx: new Stream(Uint32Array, ni),
        key: image ? 'texture' : key,
      });
    }
    return (curr = groups.get(key));
  }
  const all = batch('static');
  const unit = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    cyls = {},
    balls = {};
  const pos = v(),
    nrm = v(),
    clr = new T.Color(),
    normal = new T.Matrix3(),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    up = v(0, 1, 0),
    sz = v(),
    E = new T.Euler();
  function add(g, mat, color, type = 0, vc = false) {
    const { position: a, normal: n, uv: u, color: c } = g.attributes,
      id = g.index && g.index.array;
    let pack = curr.pack,
      idx = curr.idx,
      off = pack.length / 12;
    normal.getNormalMatrix(mat);
    for (let j = 0; j < a.count; j++) {
      pos.fromBufferAttribute(a, j).applyMatrix4(mat);
      if (n) nrm.fromBufferAttribute(n, j).applyNormalMatrix(normal);
      else nrm.set(0, 1, 0);
      clr.copy(color);
      if (vc && c) {
        clr.r *= c.getX(j);
        clr.g *= c.getY(j);
        clr.b *= c.getZ(j);
      }
      pack.push(
        pos.x,
        pos.y,
        pos.z,
        nrm.x,
        nrm.y,
        nrm.z,
        clr.r,
        clr.g,
        clr.b,
        u ? u.getX(j) : 0,
        u ? u.getY(j) : 0,
        type
      );
    }
    if (id) for (let j = 0; j < id.length; j++) idx.push(off + id[j]);
    else for (let j = 0; j < a.count; j++) idx.push(off + j);
  }
  function put(g, x, y, z, w, h, d, c, t = 0, rx = 0, ry = 0, rz = 0) {
    add(
      g,
      m.compose(pos.set(x, y, z), q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), sz.set(w, h, d)),
      rgb(c),
      t
    );
  }
  const box = (...args) => put(unit, ...args);
  function cyl(x, y, z, r, h, c, t = 0, num = 12, ratio = 1) {
    let key = num + '/' + ratio;
    let g = (cyls[key] ??= new T.CylinderGeometry(ratio, 1, 1, num));
    put(g, x, y, z, r, h, r, c, t);
  }
  function orb(x, y, z, r, h, d, c, t, num = 10) {
    let g = (balls[num] ??= new T.SphereGeometry(1, num, Math.ceil(num * 0.6)));
    put(g, x, y, z, r, h, d, c, t);
  }
  function beam(a, b, w, d, c, t = 0) {
    let p = v(...a),
      l = v(...b),
      s = l.clone().sub(p);
    let len = s.length();
    add(
      unit,
      m.compose(p.lerp(l, 0.5), q.setFromUnitVectors(up, s.normalize()), sz.set(w, len, d)),
      rgb(c),
      t
    );
  }
  function mesh(fn, U, V, c, t = 0) {
    const off = curr.pack.length / 12,
      co = rgb(c);
    for (let j = 0; j <= V; j++)
      for (let i = 0; i <= U; i++) {
        let [x, y, z, k = 1] = fn(i / U, j / V);
        curr.pack.push(
          x,
          y,
          z,
          0,
          0,
          0,
          k * co.r,
          k * co.g,
          k * co.b,
          t === 9 ? i * 1.14 : i / U,
          j / V,
          t
        );
        if (i * j) {
          let b = off + j * (U + 1) + i;
          curr.idx.push(b - U - 2, b - U - 1, b, b, b - 1, b - U - 2);
        }
      }
  }
  function prop(group, x, y, z, scale, rot = 0, type = 0) {
    let save = curr;
    group.position.set(x, y, z);
    group.rotation.y = rot;
    group.scale.setScalar(scale);
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      if (!o.isMesh) return;
      const mat = o.material;
      curr = mat.map ? batch(mat.map.image) : save;
      // Reserve distinct tags for cherry crowns and blossoms without moving a vertex.
      const cherry = group.name === 'sakura';
      const surface = mat.alphaTest ? (cherry ? 25 : 6) : cherry && o.name === 'Blooms' ? 26 : type;
      add(o.geometry, o.matrixWorld, mat.color, surface, mat.vertexColors);
    });
    curr = save;
  }
  function halo(x, y, z, s = 1) {
    glows.push([x, y, z, s]);
  }
  function plaque(text, x, y, z, w, h, rotation = 0) {
    const before = curr;
    const face = (d, W, H, D, col, tag) =>
      box(x + d * sin(rotation), y, z + d * cos(rotation), W, H, D, col, tag, 0, rotation);
    face(0, w + 0.2, h + 0.22, 0.18, wine, 1);
    face(0.1, w + 0.1, h + 0.1, 0.07, gold, 3);
    let cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 336;
    let g = cv.getContext('2d');
    g.fillStyle = '#131d25';
    g.fillRect(0, 0, 1024, 336);
    g.strokeStyle = '#d9a851';
    g.lineWidth = 6;
    g.strokeRect(15, 15, 994, 306);
    g.lineWidth = 2;
    g.strokeRect(28, 28, 968, 280);
    g.font = '222px Temple, Plaques, serif';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    for (let i = 0; i < text.length; i++) {
      let a = g.createLinearGradient(0, 60, 0, 290);
      a.addColorStop(0, '#ffe899');
      a.addColorStop(0.5, '#ffcb62');
      a.addColorStop(1, '#c28339');
      g.fillStyle = a;
      g.fillText(text[i], 512 + (i - (text.length - 1) / 2) * 231, 174, 225);
    }
    batch(cv);
    put(
      plane,
      x + 0.15 * sin(rotation),
      y,
      z + 0.15 * cos(rotation),
      w,
      h,
      1,
      0xffffff,
      5,
      0,
      rotation
    );
    curr = before;
  }
  function lantern(x, y, z, s = 1, hang = 1) {
    cyl(x, y + s * 0.61, z, 0.022 * s, s * hang, edge, 1, 5);
    orb(x, y, z, s * 0.36, s * 0.445, s * 0.36, 0xe9280d, 4, 16);
    for (let k = -1; k <= 1; k += 2) {
      cyl(x, y + k * 0.387 * s, z, 0.222 * s, 0.102 * s, brown, 1);
      cyl(x, y + k * 0.355 * s, z, 0.237 * s, 0.036 * s, gold, 3);
      cyl(x, y + k * 0.424 * s, z, 0.204 * s, 0.03 * s, gold, 3);
    }
    for (let i = 0; i < 5; i++)
      cyl(
        x,
        y - 0.65 * s,
        z + (i - 2) * s * 0.024,
        0.018 * s,
        s * (0.42 - abs(i - 2) * 0.025),
        i % 2 ? gold : red,
        5,
        5
      );
    halo(x, y, z, s * 2.2);
  }
  function pole(x, z, base, h, r = 0.32) {
    cyl(x, base + h * 0.5, z, r, h, red, 1, 16, 0.93);
    cyl(x, base + 0.135, z, r * 1.4, 0.27, rock, 2);
    cyl(x, base + 0.29, z, r * 1.25, 0.115, pale, 2);
    for (let [dh, f, col] of [
      [0.43, 1.07, brown],
      [0.52, 1.08, gold],
      [h - 0.86, 1, gold],
      [h - 0.65, 1.03, teal],
      [h - 0.52, 1.08, gold],
    ])
      cyl(x, base + dh, z, r * f, 0.105, col, col === gold ? 3 : 0);
  }
  // Curved hip roofs. The four flaring ridges share the same swept profile as the tiles.
  function roof(cx, cz, y, w, d, h, detail = 1) {
    const peak = max(0, w - d),
      lift = min(1.78, d * 0.23);
    for (let f = 0; f < 4; f++) {
      const side = f % 2,
        sg = f < 2 ? 1 : -1,
        l = side ? d : w,
        N = max(8, Math.ceil(l * 1.55)),
        seg = detail ? 10 : 6;
      const P = (a, b, drop = 0) => {
        const u = a * 2 - 1,
          e = 1 - b,
          ang = abs(u),
          rise = lift * pow(ang, 3.8) * e * e;
        const X = side ? sg * (peak + d * e) : u * (peak + d * e),
          Z = side ? u * d * e : sg * d * e;
        return [cx + X, y + h * (b * 0.35 + b * b * 0.65) + rise + drop, cz + Z, 0.8 + 0.2 * b];
      };
      mesh((a, b) => P(a, b), 2 * N, seg, slate, 9);
      mesh((a, b) => P(a, b, -0.24), N, 5, brown, 1);
      for (let i = 0; i < N; i++) {
        let a = i / N,
          b = (i + 1) / N;
        for (let [dy, w0, col, ct] of [
          [-0.18, 0.24, wine, 1],
          [-0.045, 0.115, gold, 3],
          [-0.29, 0.065, teal, 1],
        ]) {
          beam(P(a, 0, dy).slice(0, 3), P(b, 0, dy).slice(0, 3), w0, w0, col, ct);
        }
      }
      if (detail) {
        for (let i = 0; i < 2 * N; i++) {
          let u = (i + 0.5) / (2 * N);
          let [x0, y0, z0] = P(u, 0);
          orb(x0, y0 - 0.015, z0, 0.095, 0.095, 0.095, 0x94836a, 3, 6);
          if (i % 2 === 0) {
            let [xx, yy, zz] = P(u, 0.26, -0.18);
            beam([x0, y0 - 0.31, z0], [xx, yy - 0.21, zz], 0.082, 0.082, 0x9a532a, 1);
          }
        }
      }
      if (side)
        for (let a of [0, 1]) {
          for (let j = 0; j < seg; j++) {
            let a0 = P(a, j / seg, 0.105).slice(0, 3),
              a1 = P(a, (j + 1) / seg, 0.105).slice(0, 3);
            beam(a0, a1, 0.215, 0.215, 0x384140, 2);
            a0[1] += 0.128;
            a1[1] += 0.128;
            beam(a0, a1, 0.06, 0.06, gold, 3);
          }
          let [xx, yy, zz] = P(a, 0, 0.21);
          let k = a ? 1 : -1;
          for (let j = 0; j < 3; j++) {
            let p = j * 0.19;
            beam(
              [xx + sg * p, yy + p * p * 2, zz + k * p],
              [xx + sg * (p + 0.19), yy + pow(p + 0.19, 2) * 2, zz + k * (p + 0.19)],
              0.19 - j * 0.045,
              0.19 - j * 0.045,
              gold,
              3
            );
          }
          if (detail) {
            for (let j = 1; j <= 5; j++) {
              let [a1, b1, c1] = P(a, j * 0.043, 0.37);
              orb(a1, b1, c1, 0.092, 0.16, 0.09, gold, 3, 7);
            }
            cyl(xx, yy - 0.7, zz, 0.019, 0.64, edge);
            cyl(xx, yy - 1, zz, 0.128, 0.22, gold, 3, 9, 0.5);
            orb(xx, yy - 1.15, zz, 0.05, 0.065, 0.05, gold, 3);
          }
        }
    }
    if (peak > 0.1) {
      box(cx, y + h + 0.12, cz, 2 * peak + 0.8, 0.41, 0.48, shade, 1);
      box(cx, y + h + 0.32, cz, 2 * peak + 1, 0.086, 0.54, gold, 3);
      for (let s of [-1, 1]) {
        let x = cx + s * (peak + 0.28);
        beam([x - s * 0.45, y + h + 0.34, cz], [x + s * 0.5, y + h + 1.03, cz], 0.32, 0.34, shade);
        orb(x, y + h + 0.59, cz, 0.18, 0.23, 0.23, gold, 3);
      }
    }
    cyl(cx, y + h + 0.55, cz, 0.21, 0.9, gold, 3, 8, 0.08);
    orb(cx, y + h + 0.64, cz, 0.19, 0.22, 0.19, gold, 3);
  }
  function bracket(x, y, z, s = 1) {
    for (let k = 0; k < 3; k++) {
      let a = (k * 0.22 - 0.26) * s,
        b = (0.72 + 0.52 * k) * s;
      box(x, y + a, z, b, 0.17 * s, 0.36 * s, k % 2 ? 0x4c8474 : teal, 1);
      box(x, y + a + 0.06 * s, z, 0.31 * s, 0.14 * s, b * 0.92, red, 1);
      for (let d of [-1, 1]) {
        box(x + d * b * 0.42, y + a + 0.13 * s, z, 0.15 * s, 0.15 * s, 0.41 * s, gold, 3);
      }
      box(x, y + a + 0.03 * s, z + b * 0.455, 0.21 * s, 0.16 * s, 0.08, gold, 3);
    }
  }
  function beamset(x, y, z, w) {
    for (let [a, h, d, c] of [
      [-0.41, 0.32, 0.55, red],
      [-0.19, 0.08, 0.6, gold],
      [0.03, 0.37, 0.52, teal],
      [0.22, 0.055, 0.6, gold],
      [0.38, 0.21, 0.64, wine],
    ])
      box(x, y + a, z, w, h, d, c, c === gold ? 3 : 1);
  }
  // Main hall and open central nave
  box(0, 0.7, -7.25, 22.6, 1.4, 15.4, rock, 2);
  box(0, 1.43, -7.25, 23, 0.15, 15.8, pale, 2);
  box(0, 1.53, -7.6, 21, 0.1, 13, 0x814731, 1);
  for (let f of [-1, 1]) {
    box(f * 10.15, 4.9, -7.5, 0.4, 6.8, 12.6, wine, 1);
    for (let z of [-13.6, -9.6, -5.6]) pole(f * 10.24, z, 1.5, 6.87);
  }
  box(0, 5, -13.55, 20.6, 7, 0.4, 0x52211d, 1);
  for (let i = -3; i <= 3; i++) {
    if (i !== 0) {
      let x = i * 3.33;
      for (let z of [-1.2, -12.9]) pole(x, z, 1.52, 6.88, 0.367);
      pole(x, -4.28, 1.52, 6.88, 0.31);
      box(x, 4.86, -4.2, 3.32, 6.58, 0.22, red, 1);
      box(x, 5.32, -4.01, 2.68, 3.88, 0.08, 0xffcc78, 8);
      for (let j = -6; j <= 6; j++)
        box(x + j * 0.214, 5.31, -3.935, j % 3 === 0 ? 0.086 : 0.046, 4.04, 0.09, wine, 1);
      for (let j = -7; j <= 7; j++)
        box(x, 5.32 + j * 0.266, -3.93, 2.84, j % 3 === 0 ? 0.086 : 0.039, 0.1, wine, 1);
      for (let j of [-1, 1]) {
        box(x + j * 0.7, 2.46, -4, 1.21, 1.36, 0.12, wine, 1);
        box(x + j * 0.7, 2.46, -3.915, 0.87, 1.04, 0.08, 0xa2381e, 1);
      }
    }
  }
  for (let i = -8; i <= 8; i++) bracket(i * 1.28, 8.35, -1, 1);
  beamset(0, 7.85, -1.28, 21.3);
  beamset(0, 8.19, -12.65, 21.3);
  box(0, 8.98, -7, 20.5, 0.35, 12.7, brown, 1);
  for (let i = -5; i <= 5; i++) {
    box(i * 1.4, 8.73, -7, 0.31, 0.32, 12, wine, 1);
    box(i * 1.4, 8.55, -7, 0.062, 0.045, 12, gold, 3);
  }
  roof(0, -7.15, 8.92, 12.6, 8.1, 3.18, 1);
  box(0, 11.06, -7.15, 16.7, 2.3, 8.1, wine, 1);
  for (let i = -5; i <= 5; i++) {
    bracket(i * 1.52, 11.79, -3, 0.79);
    box(i * 1.52, 11.08, -3.03, 0.22, 1.36, 0.3, red, 1);
  }
  beamset(0, 11.65, -3, 16.8);
  roof(0, -7.15, 12.21, 10.7, 6.24, 3.86, 1);
  plaque('大雄宝殿', 0, 8, -0.44, 4.4, 1.36);
  for (let s of [-1, 1]) {
    for (let x of [2.8, 5.05, 8.35, 10.3])
      lantern(s * x, 6.76, -0.13, x === 10.3 ? 1.15 : 1.43, 1.96);
    for (let x of [2.8, 5.9, 8.7]) lantern(s * x, 7.24, -7.55, 1.03, 2.13);
    for (let x of [3.55, 7.4]) lantern(s * x, 10.81, -2.05, 0.89, 2);
    for (let x of [4.1, 6.9]) pole(s * x, -9.66, 1.52, 7, 0.4);
    for (let z of [-9, -11.4]) {
      box(s * 6.85, 2.02, z, 5.8, 0.94, 1.87, brown, 1);
      box(s * 6.85, 2.52, z, 5.95, 0.12, 2, red, 1);
      for (let a = 0; a < 9; a++)
        for (let b = 0; b < 3; b++) {
          let x = s * (4.31 + a * 0.63),
            Z = z + b * 0.53 - 0.54;
          cyl(x, 2.72, Z, 0.115, 0.32, gold, 3, 8);
          orb(x, 2.97, Z, 0.048, 0.15, 0.05, amber, 4, 5);
        }
      halo(s * 6.85, 3, z, 4);
    }
  }
  // Keep the central bronze in the same rebakeable batch as the side-hall
  // figures. The historic static shading now covers only the fixed surround.
  batch('courts');
  prop(buddha({ attendants: true }), 0, 1.59, -9.5, 1.085, 0, 3);
  // Gathered saffron curtains frame the triad. Their curved hems stop
  // outside the line of sight from the central cushion to the two disciples.
  for (const side of [-1, 1]) {
    const weft = (u, v) => {
      const h = 8.645 - v * (3.082 + 0.79 * u + 0.23 * sin(PI * u));
      const inner = 1.48 + 1.495 * pow(v, 0.71) + 0.046 * sin(PI * 5 * v);
      const x = inner + u * (4.685 - inner);
      const ripple = sin(37 * u + 3 * v) + 0.41 * sin(65 * u + 2.2 * v) + 0.35 * cos(13 * u + v);
      const roll = sin(27 * u + 1.5 * v);
      return [
        side * x,
        h + 0.081 * roll * v,
        -8.561 + 0.113 * ripple + 0.15 * v,
        0.78 + 0.141 * ripple,
      ];
    };
    mesh(weft, 74, 28, 0xd19337, 29);
    for (let i = 0; i < 37; i++) {
      const [x, y, z] = weft((i + 0.5) / 37, 1);
      cyl(x, y - 0.047, z, 0.011, 0.11, 0xae6e28, 3, 5, 1.33);
    }
  }
  batch('static');
  // Carved altar and kneeler. Offerings use independently animated material groups.
  prop(table(), 0, 1.58, -5.92, 1, 0, 15);
  prop(mat(), 0, 1.583, -3.53, 1, 0, 15);
  prop(burner(), 0, 2.54, -5.69, 1, 0, 13);
  for (let i of [-1, 0, 1]) {
    let x = 0.093 * i;
    cyl(x, 3.202, -5.69, 0.0095, 0.67, 0xae6330, 17, 9);
    cyl(x, 2.951, -5.69, 0.0101, 0.115, 0x9c1c0e, 17, 9);
    cyl(x, 3.525, -5.69, 0.0108, 0.048, 0x4a3832, 17, 9);
    orb(x, 3.552, -5.69, 0.012, 0.014, 0.012, 0xff510b, 18, 8);
  }
  for (let s of [-1, 1]) {
    prop(oilLamp(), s * 0.65, 2.54, -5.76, 1, 0, 13);
    mesh(
      (u, t) => {
        const theta = u * Math.PI * 2,
          rad = 0.038 * Math.sin(Math.PI * Math.pow(t, 0.64)) * (1.11 - 0.52 * t);
        return [
          s * 0.65 + rad * Math.sin(theta) + 0.018 * t * t,
          2.945 + t * 0.186,
          -5.76 + rad * Math.cos(theta),
        ];
      },
      12,
      11,
      0xffb34c,
      19
    );
    prop(vase(), s * 1.24, 2.54, -6.04, 1, 0, 14);
    prop(bouquet(s === -1 ? 1 : 2), s * 1.24, 2.54, -6.04, 1, 0, 20);
    // Gilt-framed silk hangings in the inner sanctuary.
    for (let x of [3.85, 5.63]) {
      let xx = x * s,
        z = -10.6 + (x > 4 ? 0.4 : 0);
      cyl(xx, 7.94, z, 0.019, 1.4, gold, 3, 7);
      box(xx, 5.44, z, 0.695, 4.91, 0.064, 0x6b1311, 1);
      for (let e of [-1, 1]) {
        box(xx + e * 0.315, 5.43, z + 0.04, 0.021, 4.86, 0.017, gold, 3);
        box(xx + e * 0.273, 5.43, z + 0.04, 0.008, 4.86, 0.017, gold, 3);
      }
      for (let y of [3.01, 3.19, 7.68, 7.83]) box(xx, y, z + 0.04, 0.665, 0.055, 0.045, gold, 3);
      for (let i = 0; i < 9; i++) {
        let yy = 3.475 + 0.49 * i;
        box(xx, yy, z + 0.049, 0.279, 0.279, 0.016, 0xbd7b28, 3, 0, 0, 0.785);
        box(xx, yy, z + 0.064, 0.24, 0.24, 0.014, 0x9d311c, 1, 0, 0, 0.785);
        for (let e = 0; e < 6; e++) {
          let ang = e * 1.047;
          put(
            (balls[8] ??= new T.SphereGeometry(1, 8, 5)),
            xx + 0.065 * cos(ang),
            yy + 0.065 * sin(ang),
            z + 0.076,
            0.064,
            0.022,
            0.013,
            gold,
            3,
            0,
            0,
            ang
          );
        }
      }
      for (let t = -3; t <= 3; t++) cyl(xx + t * 0.092, 2.792, z, 0.028, 0.396, 0xbb6a15, 3, 6);
    }
  }
  // One decorative wish token. No writing is ever baked into the room.
  const slip = (x, y, z, w, h, c) => box(x, y, z, w, h, 0.016, c, 21);
  slip(0, 2.41, -5.401, 0.014, 0.27, 0xb92e19);
  slip(0, 2.191, -5.39, 0.205, 0.324, gold);
  slip(0, 2.191, -5.379, 0.176, 0.297, 0xb32419);
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8;
    put(
      balls[8],
      0.035 * sin(a),
      2.2 + 0.035 * cos(a),
      -5.362,
      0.013,
      0.037,
      0.009,
      0xffd774,
      21,
      0,
      0,
      -a
    );
  }
  for (let j = -2; j <= 2; j++) cyl(j * 0.013, 1.947, -5.37, 0.007, 0.18, 0xc62c13, 21, 6);

  for (let k = 0; k < 10; k++) box(0, 0.075 + k * 0.15, 3.72 - k * 0.35, 8, 0.15, 0.36, pale, 2);
  for (let x of [-3.99, 3.99]) beam([x, 0.13, 4.08], [x, 1.7, 0.39], 0.36, 0.36, pale, 2);

  function lamp(x, y, z, s) {
    for (let [a, b, d, col] of [
      [0, 0.16, 0.89, rock],
      [0.13, 0.18, 0.68, pale],
      [0.3, 0.63, 0.39, rock],
      [0.91, 0.14, 0.61, pale],
      [1.06, 0.14, 0.89, rock],
      [1.2, 0.58, 0.51, 0xffbf66],
      [1.79, 0.105, 1.04, slate],
    ])
      box(x, y + (a + b * 0.5) * s, z, d * s, b * s, d * s, col, col === 0xffbf66 ? 4 : 2);
    for (let i of [-1, 1])
      for (let k of [-1, 1])
        box(
          x + i * 0.28 * s,
          y + 1.48 * s,
          z + k * 0.28 * s,
          0.074 * s,
          0.57 * s,
          0.074 * s,
          shade
        );
    for (let j = 0; j < 3; j++)
      box(
        x,
        y + (1.92 + j * 0.098) * s,
        z,
        (0.82 - 0.24 * j) * s,
        s * 0.11,
        (0.82 - 0.24 * j) * s,
        slate,
        2
      );
    orb(x, y + 2.32 * s, z, s * 0.106, s * 0.16, s * 0.106, gold, 3);
    halo(x, y + 1.46 * s, z, 2.45 * s);
    lights.push([x, y + 1.49 * s, z, s]);
  }
  for (let s of [-1, 1]) {
    lamp(4.86 * s, 0, 4.02, 1.11);
    lamp(3.19 * s, 0, 7.4, 1.05);
    lamp(3.19 * s, 0, 20.75, 1.25);
    for (let x = 4.5; x < 11.4; x += 1.62) {
      let xx = s * x;
      box(xx, 1.93, 0.382, 0.25, 0.9, 0.25, pale, 2);
      orb(xx, 2.45, 0.382, 0.168, 0.198, 0.168, pale, 2, 7);
      if (x < 10.3) {
        box(xx + s * 0.81, 1.89, 0.382, 1.6, 0.45, 0.11, rock, 2);
        box(xx + s * 0.81, 2.22, 0.382, 1.6, 0.11, 0.17, pale, 2);
      }
    }
  }
  // Stone bridge with inset panels and pierced parapets
  box(0, -0.66, -11, 62, 1.32, 38, 0xb9ae99, 11);
  box(0, -0.66, 26, 62, 1.32, 12, 0xb9ae99, 11);
  for (let s of [-1, 1]) box(s * 22, -0.66, 14, 18, 1.32, 12, rock, 11);
  box(0, -1.48, 14, 42, 0.24, 22, 0x216963, 0);
  for (let z of [7.95, 20.05]) box(0, -0.24, z, 26, 0.52, 0.28, rock, 2);
  const arch = (z) => max(0, 1 - ((z - 14) / 6) ** 2) * 0.76;
  for (let i = 0; i < 24; i++) {
    let z = 8 + 0.5 * i,
      high = arch(z + 0.25);
    for (let j = -1; j <= 1; j++)
      box(
        j * 1.44,
        high - 0.212,
        z + 0.25,
        1.429,
        0.41,
        0.516,
        [0xbdb098, 0xc8bca8, 0xd1c4ac, 0xb5a995][Math.floor(rand() * 4)],
        2,
        -Math.atan((arch(z + 0.5) - arch(z)) * 2)
      );
    for (let s of [-1, 1]) {
      let x = 2.09 * s;
      box(
        x,
        high - 0.52,
        z + 0.25,
        0.41,
        1.33,
        0.513,
        rock,
        2,
        -Math.atan((arch(z + 0.5) - arch(z)) * 2)
      );
      box(
        x,
        high + 0.13,
        z + 0.25,
        0.41,
        0.16,
        0.513,
        pale,
        2,
        -Math.atan((arch(z + 0.5) - arch(z)) * 2)
      );
    }
  }
  for (let s of [-1, 1]) {
    let x = 2.09 * s;
    for (let i = 0; i <= 8; i++) {
      let z = 8 + i * 1.5,
        h = arch(z);
      box(x, h + 0.62, z, 0.286, 1.24, 0.286, pale, 2);
      for (let y of [0.25, 1.09, 1.25]) box(x, h + y, z, 0.346, 0.085, 0.346, rock, 2);
      cyl(x, h + 1.355, z, 0.139, 0.142, gold, 3, 8, 0.76);
      orb(x, h + 1.493, z, 0.107, 0.14, 0.107, gold, 3, 8);
      if (i < 8) {
        let h2 = arch(z + 1.5),
          rx = -Math.atan((h2 - h) / 1.5),
          mid = (h + h2) * 0.5;
        for (let [u, w, col] of [
          [0.33, 0.175, pale],
          [0.9, 0.15, pale],
          [1, 0.075, rock],
        ])
          box(x, mid + u, z + 0.75, w + 0.056, w, 1.55, col, 2, rx);
        for (let k = 1; k <= 4; k++)
          box(x, h + 0.62 + ((h2 - h) * k) / 5, z + k * 0.3, 0.097, 0.475, 0.098, pale, 2);
      }
    }
  }
  // Pavilions, a bronze bell to the west, and an eastern cloister.
  function pavilion(cx, z, bell) {
    box(cx, 0.21, z, 7.62, 0.42, 7.62, rock, 11);
    for (let i of [-1, 1])
      for (let k of [-1, 1]) {
        pole(cx + i * 2.68, z + k * 2.68, 0.42, 5, 0.284);
        bracket(cx + i * 2.68, 5.15, z + k * 2.68, 0.82);
        lantern(cx + i * 2.7, 4, z + k * 3.36, 1.14, 1.6);
      }
    for (let k of [-1, 1]) {
      beamset(cx, 4.79, z + k * 2.68, 5.83);
      box(cx + k * 2.7, 4.8, z, 0.48, 0.8, 5.57, red, 1);
    }
    roof(cx, z, 5.7, 4.78, 4.78, 2.62);
    cyl(cx, 8.83, z, 0.28, 1.2, gold, 3, 9, 0.08);
    if (bell) {
      box(cx, 5.27, z, 5.82, 0.49, 0.61, brown, 1);
      cyl(cx, 4.86, z, 0.126, 0.77, edge, 3);
      function profile(a, b) {
        let t = a * TAU,
          r = 0.67 + pow(1 - b, 4) * 0.34 - 0.23 * pow(b, 12);
        return [cx + cos(t) * r, 1.54 + 2.88 * b, z + sin(t) * r];
      }
      mesh(profile, 42, 28, 0x5b6958, 3);
      for (let h of [1.54, 1.67, 1.9, 2.75, 3.82, 4.1, 4.36]) {
        let r = profile(0, (h - 1.54) / 2.88)[0] - cx;
        cyl(cx, h, z, r + 0.04, 0.063, gold, 3, 42);
      }
      orb(cx, 4.41, z, 0.5, 0.27, 0.5, 0x706341, 3);
      for (let n = 0; n < 24; n++)
        for (let j = 0; j < 4; j++) {
          let [x, y, Z] = profile(n / 24, 0.5 + j * 0.06);
          orb(x, y, Z, 0.052, 0.057, 0.052, gold, 3, 6);
        }
      for (let t of [0, 1.55, 3.14, 4.71]) {
        let [x, y, Z] = profile(t / TAU, 0.29);
        orb(x, y, Z, 0.182, 0.182, 0.182, edge, 3);
      }
      put(
        new T.CylinderGeometry(0.143, 0.143, 1.56, 14),
        cx + 1.77,
        2.31,
        z,
        0.99,
        1,
        0.99,
        brown,
        1,
        0,
        0,
        PI / 2
      );
      for (let k of [-1, 1]) {
        cyl(cx + 1.77 + k * 0.56, 3.65, z, 0.023, 2.55, edge, 1, 6);
        put(
          new T.CylinderGeometry(0.154, 0.154, 0.07, 16),
          cx + 1.77 + k * 0.56,
          2.31,
          z,
          1,
          1,
          1,
          gold,
          3,
          0,
          0,
          PI / 2
        );
      }
    } else {
      for (let k of [-1, 1]) box(cx + k * 2, 0.71, z, 0.71, 0.57, 4.44, red, 1);
    }
  }
  pavilion(-13, 1.2, true);
  pavilion(14, 2.5, false);
  for (let s of [-1, 1]) {
    for (let z of [-15, -4, 7, 18, 29]) {
      box(s * 21, 1.42, z, 0.55, 3.4, 11.04, 0xeacaa0, 2);
      for (let k of [-1, 1])
        box(s * 21 + k * 0.61, 3.38, z, 1.52, 0.214, 11.07, slate, 9, 0, 0, -k * 0.41);
      for (let a of [-4, 0, 4]) {
        pole(s * 18, z + a, 0, 3.54, 0.158);
        lantern(s * 17.56, 2.5, z + a, 0.89);
      }
      box(s * 19, 3.94, z, 5.78, 0.4, 11.05, slate, 9);
    }
  }
  // South entrance
  for (let x of [-5.4, -2.7, 2.7, 5.4]) {
    pole(x, 28, 0, 5.94, 0.35);
    bracket(x, 5.69, 28);
    lantern(x, 4.56, 27.33, 1.4, 1.7);
  }
  beamset(0, 5.22, 28, 11.8);
  roof(0, 28, 6.12, 7.53, 3.71, 2.89);
  plaque('云隐寺', 0, 5.32, 28.47, 3.55, 1.2);
  for (let s of [-1, 1]) {
    box(13.85 * s, 1.75, 28, 16.6, 3.5, 0.51, 0xeac99c, 2);
    box(13.85 * s, 3.61, 28, 16.6, 0.33, 2.2, slate, 9);
  }
  function tower(x, z, h) {
    for (let i = 0; i < h; i++) {
      let w = 3.82 - i * 0.294,
        b = i * 3.65;
      box(x, b + 1.73, z, w * 1.55, 3.6, w * 1.55, wine, 1);
      for (let n = -1; n <= 1; n++) {
        box(x + n * w * 0.49, b + 2, z + w * 0.785, w * 0.278, 1.8, 0.075, amber, 8);
        box(x + w * 0.785, b + 2, z + n * w * 0.49, 0.075, 1.8, w * 0.278, amber, 8);
      }
      roof(x, z, b + 3.42, w + 1.25, w + 1.25, 1.99, 0);
    }
    cyl(x, h * 3.65 + 3.28, z, 0.38, 4.2, gold, 3, 9, 0.04);
  }
  tower(-19, -23, 6);
  tower(28, -30, 5);
  let enlarged = false;
  let trees = {},
    lilies = [lotus(37), lotus(50), lotus(34)],
    rocks = [bank(4), bank(19), bank(7)];
  function plant(x, z, s, kind = 'pine', y = 0) {
    if (!enlarged && (z < -16 || z > 30)) x = Math.sign(x) * (23.8 + Math.abs(x) * 0.23);
    let i = Math.floor(rand() * 3);
    prop((trees[kind + i] ??= tree(kind, 42 + i * 31)), x, y, z, s, R(0, TAU));
  }
  for (let j of [-1, 1]) {
    plant(j * 8.14, 14.34, 1.22, 'sakura', -0.38);
    plant(j * 9.6, 22.6, 1.25, 'pine');
    plant(j * 5.9, 6.66, 0.75, 'pine');
    plant(j * 14, -7, 1.23, 'sakura');
    plant(j * 10.75, 9.65, 0.83, 'pine', -0.4);
    plant(j * 12, 25, 1.05, 'sakura');
    for (let k = 0; k < 6; k++) plant(j * R(23, 31), -24 + k * 10, R(1.28, 2.14));
    for (let k = 0; k < 6; k++) plant(j * R(9, 29), R(-27, -17), R(1.3, 2.4));
    for (let k = 0; k < 4; k++) plant(j * R(3, 24), R(31, 39), R(1.09, 2.26));
    for (let [x, z, s, y] of [
      [7.7, 14.3, 1.6, -0.22],
      [6.3, 14, 1.18, -0.27],
      [8.2, 15.7, 1, -0.26],
      [7.9, 12.7, 1, -0.21],
      [10.6, 9.7, 2, -0.28],
      [6.1, 6.72, 1.24, 0],
      [5.8, 7.88, 0.85, 0],
      [10.5, 21.33, 1.93, 0],
      [9.2, 22, 1.2, 0],
      [4.5, 20, 0.96, -0.18],
      [13, 15.7, 1.7, 0],
      [12.6, 18.4, 1, -0.2],
      [11.5, 5.9, 1.09, 0],
    ])
      prop(rocks[Math.floor(rand() * 3)], j * x, y, z, s, R(0, TAU));
    for (let i = 0; i < 15; i++) {
      let x = j * (3.36 + (i % 3) * 3.26 + R(-0.36, 0.38)),
        z = 9 + Math.floor(i / 3) * 2.42 + R(-0.49, 0.52);
      if (abs(z - 14) < 2.1 && i % 3 === 1) continue;
      prop(lilies[i % 3], x, -0.328, z, R(0.69, 1.31), R(0, TAU));
    }
  }
  architecture({ batch, put, box, cyl, orb, arch });
  enlarged = true;
  mountain(
    {
      batch,
      box,
      cyl,
      put,
      orb,
      plaque,
      prop,
      mesh,
      roof,
      halo,
      lantern,
      beamset,
      pole,
      bracket,
      beam,
      plant,
    },
    scan
  );
  batch('swim');
  for (let i = 0; i < 10; i++)
    prop(
      koi(i + 4),
      i % 2 === 0 ? -4.12 : 4.12,
      -0.48,
      9.9 + Math.floor(i / 2) * 1.89,
      1.19,
      i % 2 ? 1.4 : -1.6,
      10
    );
  batch('water');
  put(plane, 0, -0.34, 14, 26.02, 12.1, 1, 0x167475, 7, -PI / 2);
  batch('glow');
  for (let [x, y, z, s] of glows) {
    let n = curr.pack.length / 12;
    for (let a = 0; a < 4; a++)
      curr.pack.push(x, y, z, s, 0, 0, 1, 0.43, 0.08, a % 2, Math.floor(a / 2), 12);
    curr.idx.push(n, n + 1, n + 3, n, n + 3, n + 2);
  }
  for (let b of groups.values()) {
    b.pack = b.pack.finish();
    b.idx = b.idx.finish();
  }
  if (bounce && bounce.length * 12 === all.pack.length) {
    for (let k = 0, j = 6; k < bounce.length; k++, j += 12) {
      const q = bounce[k] / 255;
      all.pack[j] *= q;
      all.pack[j + 1] *= q;
      all.pack[j + 2] *= q;
    }
  }
  return Array.from(groups.values());
}
