// Yunyin | A seated figure in dhyana. Coordinates run from the lotus base upward.
import * as T from './three.module.js';

// One fixed pose for the statue in the nave, the close study and the exported
// casting. These are model parameters, not survey measurements of Guoqing.
export const mainHeadPose = Object.freeze({
  width: 0.909,
  height: 0.938,
  depth: 0.865,
  tilt: (19.5 * Math.PI) / 180,
  pivotY: 4.156,
  pivotZ: 0.059,
});
const nod = Math.sin(mainHeadPose.tilt),
  upright = Math.cos(mainHeadPose.tilt);

// Work in the upright sculpting frame first so the iris, eyelids, earlobes
// and hair follow the same turn. Preserve the soft length below the cheeks.
export function headPoint(x, y, z) {
  const p = mainHeadPose,
    h = (y - 4.18) * p.height,
    d = (z - 0.012) * p.depth;
  const t = Math.min(1, Math.max(0, (4.59 - y) / 0.592));
  const jaw = 0.028 * t * t * (3 - 2 * t);
  return [
    x * p.width,
    p.pivotY + upright * h - nod * d - jaw,
    p.pivotZ + nod * h + upright * d - 0.08 * jaw,
  ];
}

export function buddha(options = {}) {
  return castGroup(options);
}

// The two studies use the very same local surfaces as the hall. Increase
// tessellation before the final placement, never build the central image.
export function disciple(side, { study = true } = {}) {
  if (side !== 1 && side !== -1) throw RangeError('Disciple side must be -1 or 1');
  return castGroup({ study }, side);
}

function castGroup({ attendants = false, backdrop = true, study = false, inspectFace }, solo = 0) {
  const group = new T.Group();
  group.name = solo ? (solo === 1 ? 'Elder disciple' : 'Young disciple') : 'Sakyamuni';
  const pi = Math.PI,
    tau = 2 * pi,
    { sin, cos, pow, sqrt, abs, min, max } = Math;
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
    const piece = { pos: [], col: [], idx: [], mat, standing: [] };
    parts.push(piece);
    return piece;
  }
  // A field in cast coordinates follows the figure through every camera
  // and lighting change. Export the large areas in vertex colour as well.
  const hash = (n) => {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const hermite = (t) => t * t * (3 - 2 * t);
  function patinaField(x, y, z) {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z);
    const a = hermite(x - i),
      b = hermite(y - j),
      c = hermite(z - k);
    const seed = i + 409 * j + 11527 * k;
    const line = (n) => hash(n) * (1 - a) + hash(n + 1) * a;
    const plane = (n) => line(n) * (1 - b) + line(n + 409) * b;
    return plane(seed) * (1 - c) + plane(seed + 11527) * c;
  }
  function wearAt(x, y, z, base, skin, ny, nz) {
    // Keep the centre of the countenance clear. Break up the margins
    // beneath the curls, under the ears and inside the folds of the robe.
    // Fade the protection at the collar to avoid a horizontal cut through
    // the underside of the jaw when the head inclines.
    const face = skin && y > 3.68 && abs(x) < 0.65;
    const margin = face
      ? clamp01(
          1 - gauss(x, 0.425) * gauss(y - 4.223, 0.548) * 1.78 * hermite(clamp01((y - 3.68) / 0.097))
        )
      : 1;
    const recess = clamp01((1 - base) * 1.43 - 0.23 * ny - 0.15 * nz);
    const disciple = abs(x) > 1.78 && y > 3;
    const cloth = disciple ? 0.28 : skin ? 0.81 : 0.91;
    const f = patinaField(5 * x + 19, 6 * y, 5 * z);
    const g = patinaField(21 * x, 23 * y + 3, 21 * z);
    const h = patinaField(66 * x, 64 * y, 52 * z);
    const layer = 0.39 * f + 0.35 * g + 0.26 * h + 0.129 * recess;
    const bronze = hermite(clamp01((layer - 0.61) * 5.7));
    const mottling = 0.032 + 0.17 * g + 0.07 * h + 0.1 * recess;
    const abrade = 0.89 + 0.11 * gauss(y - 3.6, 0.31);
    const scale = (0.249 + 0.751 * margin) * cloth * abrade;
    const protect = skin && y < 3.61 ? 1 - 0.83 * gauss(x, 0.153) * gauss(y - 3.388, 0.16) : 1;
    return clamp01((mottling + 0.618 * bronze) * scale * protect);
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
    R = [metal, 0xedb853],
    A = [metal, 0xd1953e],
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

  // The cheek, brow, upper and lower lids, nose and lips are one relief.
  // Concentrate samples on the face, with coarser rings behind the ears.
  const skull = [
    [3.964, 0.095, 0.127, 0.213],
    [3.978, 0.202, 0.274, 0.209],
    [4.007, 0.292, 0.384, 0.189],
    [4.062, 0.397, 0.468, 0.146],
    [4.161, 0.491, 0.525, 0.096],
    [4.296, 0.542, 0.567, 0.05],
    [4.418, 0.573, 0.587, 0.028],
    [4.557, 0.578, 0.592, 0.023],
    [4.736, 0.573, 0.599, 0.016],
    [4.886, 0.565, 0.592, 0.012],
    [4.96, 0.548, 0.573, 0.015],
    [5.08, 0.485, 0.493, 0.01],
    [5.21, 0.3, 0.29, 0.007],
    [5.28, 0.004, 0.004, 0.003],
  ];
  // The disciples keep the earlier, squarer lower jaw in both the
  // shared hall mesh and the individual studio exports.
  const discipleSkull = skull.slice();
  discipleSkull[2] = [4.007, 0.308, 0.384, 0.189];
  discipleSkull[3] = [4.062, 0.409, 0.468, 0.146];
  discipleSkull[4] = [4.161, 0.493, 0.525, 0.096];
  function onHead(y, rings = skull) {
    let i = 0;
    while (i < rings.length - 2 && rings[i + 1][0] < y) i++;
    const a = rings[max(i - 1, 0)],
      b = rings[i],
      c = rings[i + 1],
      d = rings[Math.min(rings.length - 1, i + 2)],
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
  const gauss = (x, d) => Math.exp(-((x / d) ** 2));
  const clamp01 = (x) => max(0, min(1, x));
  // Ease the transition to the surrounding bronze at both corners of a
  // feature. The cubic is tangent to zero at the boundary and to x at k.
  const easeEdge = (x, k) => (x < k ? (x * x * (2 * k - x)) / (k * k) : x);
  // The central bronze has its own eyelid, alar and mouth landmarks.
  // All distances are local to the upright casting, before inclination.
  const eyeStart = 0.098,
    eyeEnd = 0.407;
  const eyeAt = (w) => clamp01((w - eyeStart) / (eyeEnd - eyeStart));
  const aperture = (t) => max(0, sin(pi * t ** 0.905)) ** 1.31;
  const eyeLine = (t, side) =>
    4.575 - 0.031 * sin(pi * t) - 0.0022 * sin(tau * t) - 0.002 * t + 0.0015 * side * sin(pi * t);
  const browLine = (t) => 4.657 + 0.066 * sin(0.94 * pi * t) - 0.014 * t - 0.018 * t ** 3;
  const browAt = (w) => clamp01((w - 0.047) / 0.423);
  const lipAt = (w) => clamp01((sqrt(w * w + 0.000225) - 0.015) / 0.202);
  const seam = (t, x) =>
    4.197 + 0.0027 * gauss(t - 0.38, 0.25) - 0.0016 * gauss(t, 0.215) + 0.022 * hermite(t) + 0.006 * x;
  const cheekTurn = (y) => 0.158 + 0.414 * (4.342 - y) + 0.009 * gauss(y - 4.27, 0.083);
  // Let the underside of the ala turn inwards toward the columella.
  // The recess and its darker finish share a tapered, oblique footprint.
  const naris = (w, y) => {
    const u = (w - 0.094) / 0.041;
    const v = (y - 4.323 - 0.006 * u + 0.008 * u * u) / (0.012 + 0.002 * gauss(u - 0.37, 0.48));
    return Math.exp(-u * u - v * v);
  };
  function sculpt(x, y) {
    const w = abs(x),
      mid = sqrt(x * x + 0.000121);
    const g = (a, b, c, d) => gauss((a === 0 ? w : mid) - a, c) * gauss(y - b, d);
    const t = eyeAt(w),
      fold = y - eyeLine(t, Math.sign(x));
    const arch = browLine(browAt(mid));
    const almond = easeEdge(max(0, sin(pi * t)), 0.52);
    const q = lipAt(w),
      lip = y - seam(q, x);
    const bow = gauss(q - 0.34, 0.21);
    const rim = easeEdge(max(0, 1 - q * q), 0.52);
    // Blend the malar pad into the corner of the mouth. Keep the shallow
    // alar furrow above the corner and roll the lower lip into the chin.
    const jaw =
      0.078 * g(0, 4.058, 0.249, 0.109) +
      0.049 * g(0, 4.207, 0.253, 0.138) -
      0.01 * g(0, 4.111, 0.138, 0.044) +
      0.062 * g(0.322, 4.35 + 0.037 * (mid - 0.28), 0.219, 0.194) +
      0.033 * g(0.307, 4.432 + 0.081 * (mid - 0.23), 0.176, 0.12) +
      0.013 * g(0.155, 4.406, 0.104, 0.094) +
      0.039 * g(0.29, 4.228, 0.189, 0.149) +
      0.019 * g(0.236, 4.129, 0.157, 0.108) -
      0.008 * g(0.445, 4.267, 0.131, 0.121) -
      0.006 * g(0.209, 4.213 + 0.009 * x, 0.044, 0.048) -
      0.006 * g(cheekTurn(y), 4.3, 0.065, 0.08) +
      0.01 * g(cheekTurn(y) + 0.075, 4.31, 0.112, 0.125);
    // A broad orbital roof continues into the root of the nose. The upper
    // lid rolls down across the iris. Its return fades before the canthi.
    const eyes =
      0.051 * g(0.23, 4.735 - 0.21 * (mid - 0.22) ** 2, 0.269, 0.125) +
      0.027 * g(0.222, arch + 0.003, 0.208, 0.044) +
      0.024 * g(0.064, 4.669, 0.123, 0.149) -
      0.115 * g(0.24, 4.613, 0.219, 0.122) -
      0.017 * g(0.115, 4.589, 0.067, 0.083) -
      0.011 * g(0.42, 4.588, 0.079, 0.081) +
      0.101 * g(0.245, 4.573, 0.176, 0.101) +
      almond *
        (0.011 * gauss(fold + 0.049, 0.043) +
          0.046 * gauss(fold - 0.043, 0.053) -
          0.017 * gauss(fold - 0.006, 0.019) +
          0.005 * gauss(fold - 0.024 * almond, 0.011) -
          0.003 * gauss(fold + 0.012, 0.011) -
          0.009 * gauss(fold - 0.03 * almond - 0.042, 0.022) +
          0.009 * gauss(fold + 0.026, 0.022) -
          0.003 * gauss(fold + 0.07, 0.042));
    // A soft keel and two lateral planes support the rounded tip. The
    // wings broaden below, then tuck back under the lobe in the low view.
    const width = 0.114 + 0.048 * gauss(y - 4.67, 0.122) + 0.012 * gauss(y - 4.377, 0.066);
    const nosePlane =
      (0.122 * gauss(y - 4.514, 0.191) + 0.048 * gauss(y - 4.401, 0.108)) * gauss(x, width) +
      0.009 * g(0, 4.5, 0.079, 0.164) +
      0.065 * g(0, 4.368, 0.097, 0.065) +
      0.073 * g(0.121 - 0.18 * (y - 4.35), 4.355, 0.059, 0.049) -
      0.009 * g(0.084, 4.379, 0.035, 0.046) -
      0.012 * g(0.102, 4.32, 0.042, 0.027) -
      0.007 * naris(mid, y) +
      0.022 * g(0, 4.321, 0.045, 0.038) -
      0.008 * g(0.18 - 0.27 * (y - 4.36), 4.36, 0.046, 0.047) -
      0.012 * g(0, 4.289, 0.136, 0.034) +
      0.005 * g(0.043, 4.267, 0.033, 0.042) -
      0.0045 * g(0, 4.264, 0.034, 0.038);
    // Model the tubercle, turned corners and lower vermilion as one
    // envelope, narrowing both lips progressively toward each commissure.
    const upper = 0.024 + 0.005 * bow - 0.011 * q * q;
    const lips =
      rim ** 1.16 *
      ((0.039 + 0.004 * bow) * gauss(lip - upper, 0.036 - 0.008 * q * q) +
        0.043 * gauss(lip + 0.036 - 0.012 * q * q, 0.038 - 0.009 * q * q) +
        0.006 * gauss(q, 0.24) * gauss(lip - 0.016, 0.024) -
        0.017 * gauss(lip, 0.014));
    // Very small left-right differences follow the large planes and do
    // not move the centreline of the nose or change the cranial outline.
    const hand =
      x *
      (0.009 * g(0.27, 4.411, 0.15, 0.159) -
        0.007 * g(0.241, 4.19, 0.154, 0.132) +
        0.007 * g(0.188, 4.739, 0.152, 0.092));
    return jaw + eyes + nosePlane + lips + hand;
  }
  function front(x, y) {
    const [, w, d, z] = onHead(y);
    return z + d * sqrt(max(0, 1 - (x / w) ** 2)) + sculpt(x, y);
  }
  if (solo) {
    standing(solo);
    return finish();
  }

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
  // Crossed legs. The drapery is cast directly into the outer surface.
  // A hanging fold has a narrow hollow beneath a broad, rolled upper lip.
  const hollow = (x, w) => Math.exp(-((x / w) ** 2));
  const pleat = (x, w) => hollow(x, w) - 0.88 * hollow(x + 0.92 * w, 0.49 * w);
  const blend = (a, b, t) => a + (b - a) * t;
  const ease = (p) => {
    const t = min(1, max(0, p));
    return t * t * (3 - 2 * t);
  };
  // Interpolate the hand-shaped profiles with a single Catmull–Rom basis.
  // The same profile guides the cloth and relief, including at the folded edges.
  function section(rows, t) {
    const last = rows.length - 1;
    const f = min(last, max(0, t * last));
    const j = min(last - 1, Math.floor(f));
    const u = f - j;
    return rows[j].map((b, i) => {
      const a = rows[max(0, j - 1)][i],
        c = rows[j + 1][i],
        d = rows[min(last, j + 2)][i];
      return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    });
  }
  // surface() walks along each ring before it advances down the fabric.
  function fabricRings(rows) {
    let previous, ring;
    return (t) => {
      if (t !== previous) {
        previous = t;
        ring = section(rows, t);
      }
      return ring;
    };
  }
  const wristRise = 0.088;
  const skirt = fabricRings([
    [0.985, 1.42, 1.1, 0.45],
    [1.05, 1.8, 1.352, 0.78],
    [1.16, 1.939, 1.404, 0.93],
    [1.33, 1.98, 1.42, 1],
    [1.48, 1.921, 1.376, 1],
    [1.624, 1.797, 1.322, 0.96],
    [1.763, 1.642, 1.202, 0.84],
    [1.837, 1.394, 1.034, 0.69],
    [1.87, 1.214, 0.65, 0.71],
    [1.89, 0.79, 0.34, 0.54],
  ]);
  // The upper shin descends from the tucked ankle on the viewer's left.
  // The lower leg returns underneath. Their hems turn down at the crossing.
  const hemLevel = (q) => {
    const k = abs(q);
    return (
      (q < 0 ? 0.317 : 0.211) +
      (q < 0 ? 0.548 : 0.63) * (k - 0.531) ** 2 +
      (q < 0 ? 0.197 : 0.218) * hollow(k - 0.027, 0.227) +
      0.063 * k
    );
  };
  function lap(a, t) {
    const q = sin(a),
      k = abs(q),
      f = max(0, cos(a));
    const [y, r, d, l] = skirt(t);
    const s = ease(t * 7) * ease(6 * (1 - t));
    const face = ease(f * 1.8);
    const rise = 0.602 - 0.154 * q - 0.038 * hollow(q - 0.4, 0.244);
    const lower = 0.307 + 0.13 * q + 0.081 * q * q;
    const knee = hollow(k - 0.926, 0.203) * hollow(t - 0.564, 0.306);
    const shin = hollow(t - rise, 0.162) * hollow(q - 0.208, 0.656);
    const ankle = hollow(t - 0.671, 0.116) * hollow(q + 0.524, 0.214);
    const returnLeg = hollow(t - lower, 0.127) * ease((0.38 - q) * 2.96);
    const saddle = hollow(k - 0.607, 0.173) * hollow(t - 0.698, 0.209);
    const crossing = hollow(t - 0.413 + 0.146 * q, 0.068) * hollow(q + 0.036, 0.525);
    // A pair of suspended arcs under the knees, independent of the shins.
    // The higher edge on the left overlaps the lower, longer fall on the right.
    const edge = t - hemLevel(q);
    const over = ease((k - 0.042) * 4.7) * ease((1.02 - k) * 6.3);
    const turn = 0.012 + 0.046 * k;
    const swags =
      over *
      (0.054 * pleat(edge, 0.063) +
        0.038 * pleat(edge + 0.117 - 0.047 * k, 0.043) +
        0.029 * pleat(edge - 0.133 + turn, 0.062) * ease(1.48 - 1.6 * k) +
        0.023 * pleat(edge - 0.256 + turn, 0.055) * hollow(k - 0.29, 0.232));
    // Fold the free cloth outwards from beneath the ankle. Unequal pleats
    // gather at the wrist, then flare and settle onto the lotus rim.
    const fan = (q + 0.032 - 0.055 * t) / (0.31 - 0.346 * min(t, 0.71));
    const fall =
      ease((0.617 - t) * 4.3) *
      (0.069 * pleat(fan - 0.114, 0.202) +
        0.064 * pleat(fan + 0.464, 0.219) +
        0.054 * pleat(0.632 - fan, 0.185) +
        0.053 * pleat(fan + 0.938, 0.202));
    const lip = 0.018 * pleat(t - 0.122 - 0.035 * q * q - 0.025 * cos(12 * q), 0.042);
    const bones = 0.112 * shin + 0.086 * ankle + 0.083 * returnLeg - 0.059 * crossing;
    const cloth =
      swags +
      fall +
      lip +
      0.068 * pleat(t - rise - 0.022, 0.067) * hollow(q - 0.157, 0.512) +
      0.041 * pleat(t - 0.72 + 0.189 * q, 0.065) * hollow(q - 0.549, 0.361);
    const width = 0.071 * knee - 0.025 * saddle;
    const bump = s * (width + face * (cloth + bones));
    const bed = hollow(t - 0.742, 0.151) * hollow(q, 0.289);
    const forward =
      cos(a) * (d - 0.053 + 0.282 * q * q + width) + 0.08 * s + 0.065 * f * hollow(t - 0.646, 0.113);
    const support = ease((t - 0.544) * 7.5) * hollow(q, 0.216);
    const reach =
      forward +
      s *
        face *
        ((0.36 + 0.64 * ease((k - 0.024) * 5.5)) * bones + cloth + 0.164 * knee - 0.09 * saddle) *
        (1 - support);
    const palmSeat =
      0.121 * hollow(q * r, 0.346) * hollow(reach - 0.971, 0.161) * ease((t - 0.539) * 4.6);
    // Match the loaded front of the palm without lifting its fingertips.
    const rest = 0.019 * hollow(reach - 1.182, 0.063) * hollow(q, 0.145) * ease((t - 0.579) * 8);
    const lift =
      s *
      (0.175 * knee -
        0.063 * saddle -
        0.019 * q +
        0.018 * f +
        (1 - support) * face * (0.12 * ankle + 0.067 * shin + 0.164 * cloth));
    return [
      q * (r + s * width),
      y + lift + rest + 0.065 * bed + 0.127 * ease((t - 0.529) * 3.27) * hollow(q, 0.592) - palmSeat,
      reach,
      max(
        0.29,
        l *
          (0.938 +
            1.95 * bump -
            0.19 * crossing * face -
            0.16 * hollow(t - 0.676, 0.096) * f -
            0.31 * bed)
      ),
    ];
  }
  // Concentrate samples on the front, retaining the small hall index buffer.
  surface(R, study ? 176 : 112, study ? 74 : 65, (u, t) => lap(tau * u - 0.427 * sin(tau * u), t));

  // Rolled borders are sampled directly on the draped surface. The line
  // disappears into the cloth at the ankle and at the outside of each knee.
  for (const side of sides) {
    const border = (u, v, offset) => {
      const h = side === 1 ? u : 1 - u;
      const q = side * (0.129 + 0.832 * h);
      const a = Math.asin(q);
      const fade = ease(h * 7.5) * ease((1 - h) * 6.4);
      const t = hemLevel(q) + 0.033 + (v - 0.5) * 0.047 * fade;
      const [x, y, z, l] = lap(a, t);
      const r = fade * offset - (1 - fade) * 0.023;
      return [x + q * r, y, z + cos(a) * r, l * (0.83 + 0.24 * sin(pi * v))];
    };
    surface(A, study ? 100 : 46, 6, (u, v) => border(u, v, -0.003 + 0.019 * sin(pi * v) ** 0.46), false);
    if (study) {
      for (const at of [0.04, 0.96]) {
        surface(
          G,
          90,
          3,
          (u, v) => border(u, at + 0.15 * (v - 0.5), 0.004 + 0.009 * sin(pi * v)),
          false
        );
      }
      surface(
        G,
        186,
        2,
        (u, v) =>
          border(u, 0.5 + 0.196 * sin(30 * pi * u) + 0.087 * (v - 0.5), 0.014 + 0.005 * sin(pi * v)),
        false
      );
    }
  }

  const chestStart = skin.pos.length,
    chestRings = 68,
    chestSteps = 7;
  // A broad ribcage takes the collar and settles into a full abdomen.
  // Lower the shoulder roots, leaving room for three soft neck rings
  // below the inclined jaw. Preserve the face and wrist reference frames.
  body(
    S,
    [
      [1.66, 0.93, 0.67, -0.13, 0.67],
      [2.3, 0.947, 0.786, -0.102, 0.82],
      [2.755, 0.967, 0.749, -0.123, 0.93],
      [3.024, 1.033, 0.724, -0.144, 0.946],
      [3.245, 1.063, 0.697, -0.149, 1],
      [3.425, 1.03, 0.604, -0.152, 0.985],
      [3.547, 0.915, 0.506, -0.149, 0.946],
      [3.61, 0.641, 0.417, -0.117, 0.883],
      [3.667, 0.463, 0.364, -0.062, 0.904],
      [3.704, 0.408, 0.354, -0.025, 0.955],
      [3.784, 0.396, 0.35, 0.003, 0.912],
      [3.867, 0.392, 0.343, 0.022, 0.876],
      [3.963, 0.38, 0.337, 0.029, 0.58],
      [4.24, 0.376, 0.31, 0.012, 0.5],
    ],
    chestRings,
    chestSteps,
    ([x, y, z, a], ang) => {
      const f = max(0, cos(ang)),
        k = abs(x);
      const h = y - 0.098 * (1 - f);
      let cut = 0,
        roll = 0;
      for (const centre of [3.695, 3.767, 3.842]) {
        cut += hollow(h - centre, 0.015);
        roll += hollow(h - centre - 0.03, 0.031);
      }
      const clavicle =
        0.012 * pleat(y - 3.494 - 0.066 * k, 0.069) * hollow(k - 0.297, 0.27) -
        0.016 * hollow(k, 0.132) * hollow(y - 3.544, 0.071) +
        0.035 * hollow(k - 0.35, 0.24) * hollow(y - 3.178, 0.248) -
        0.007 * hollow(k, 0.157) * hollow(y - 3.164, 0.204);
      const rings = 0.004 * roll - 0.006 * cut;
      return [
        x + sin(ang) * rings,
        y,
        z + f * (clavicle + rings),
        a * (1 - 0.172 * f * cut + 0.026 * f * roll),
      ];
    }
  );

  // The raised Buddhist wan follows the actual chest sections. Each arm
  // turns left as seen from the nave. Keep the return strokes in relief.
  const chestDepth = (x, y) => {
    const row = (k) => {
      const i = chestStart + k * chestRings * 3;
      const a = skin.pos[i + 3],
        b = skin.pos[i + 6];
      const j = i + (abs(x) > b ? 6 : abs(x) > a ? 3 : 0);
      const t = (abs(x) - skin.pos[j]) / (skin.pos[j + 3] - skin.pos[j]);
      return [skin.pos[i + 1], blend(skin.pos[j + 2], skin.pos[j + 5], t)];
    };
    let i = 4 * chestSteps,
      p = row(i);
    while (i < 7 * chestSteps) {
      const q = row(++i);
      if (y <= q[0]) return blend(p[1], q[1], (y - p[0]) / (q[0] - p[0]));
      p = q;
    }
    return p[1];
  };
  for (let j = 0; j < 4; j++) {
    const a = (j * pi) / 2;
    for (const leg of [false, true]) {
      surface(
        [patina, 0xd99339],
        7,
        5,
        (u, v) => {
          const w = (u - 0.5) * 0.024,
            r = 0.092;
          const p = leg ? -v * (r + 0.012) : w,
            q = leg ? r + w : v * r;
          const x = p * cos(a) - q * sin(a),
            y = 3.388 + p * sin(a) + q * cos(a);
          const bevel = Math.min(1, 4 * u, 4 * (1 - u), leg ? 6 * (1 - v) : 1);
          return [x, y, chestDepth(x, y) + 0.0018 + 0.0035 * bevel, 0.95 + 0.28 * bevel];
        },
        false
      );
    }
  }

  // A shallow rolled seam spans the waist. Below it, fabric held by the
  // sash opens in a fan over the abdomen. Fold depth fades at both ends.
  const wrapChest = (u, t) => {
    const a = (u - 0.5) * 2.84,
      q = sin(a),
      f = cos(a);
    const top = 2.656 + 0.087 * q + 0.134 * q * q + 0.101 * hollow(q - 0.012, 0.269);
    const y = blend(1.822, top, t);
    const fan = (q - 0.034 + 0.058 * t) / (0.35 + 0.725 * t);
    const pleats =
      0.061 * pleat(fan - 0.091, 0.1) +
      0.064 * pleat(fan + 0.262, 0.108) +
      0.058 * pleat(0.394 - fan, 0.096) +
      0.034 * pleat(fan + 0.495, 0.084) +
      0.031 * pleat(0.672 - fan, 0.13);
    const waist = y - 0.124 * q * q - 0.017 * q;
    const sash =
      0.057 * hollow(waist - 2.331, 0.068) +
      0.016 * pleat(waist - 2.271, 0.032) +
      0.024 * pleat(waist - 2.402, 0.034);
    const fold =
      pleats * ease((waist - 2.29) * 6.9) * ease((1 - t) * 7.2) +
      0.027 * pleat(waist - 2.141, 0.097) +
      sash;
    const rim =
      0.041 * hollow(t - 0.954, 0.032) -
      0.158 * ease((t - 0.971) * 36) -
      0.023 * hollow(t - 0.905, 0.024);
    const volume = 0.85 - 0.067 * t + 0.127 * sin(pi * t);
    return [
      1.001 * q,
      y,
      -0.095 + (volume + fold + rim) * f,
      max(0.28, 0.852 + 4.13 * fold + 3.61 * rim) *
        (1 - 0.323 * q * q - 0.207 * ease((abs(q) - 0.419) * 6)),
    ];
  };
  surface([metal, 0xe3a545], 72, 56, wrapChest, false);

  for (const s of sides) {
    // Continuous shoulder, upper sleeve and elbow. Cross sections start
    // on the nape, pass over the shoulder and fold in behind the wrists.
    // y, inner x, inner z, widest x, front z, side z, back z
    const mantle = fabricRings([
      [3.55, 0.302, -0.413, 0.882, -0.398, -0.419, -0.502],
      [3.693, 0.374, -0.015, 0.879, -0.043, -0.181, -0.579],
      [3.558, 0.446, 0.318, 1.089, 0.317, -0.122, -0.659],
      [3.354, 0.483, 0.473, 1.206, 0.441, -0.088, -0.684],
      [3.053, 0.543, 0.551, 1.263, 0.493, -0.021, -0.703],
      [2.778, 0.553, 0.636, 1.307, 0.561, 0.064, -0.691],
      [2.515, 0.537, 0.742, 1.34, 0.69, 0.187, -0.669],
      [2.242, 0.469, 0.816, 1.342, 0.769, 0.236, -0.641],
      [1.911, 0.306, 0.71, 1.288, 0.818, 0.242, -0.586],
      [1.616, 0.127, 0.498, 1.179, 0.524, 0.179, -0.479],
    ]);
    const cape = (p, t) => {
      const [y, x0, z0, x1, z1, z2, z3] = mantle(t);
      const dip = sin(pi * t),
        drape = ease(8 * t) * ease((1 - t) * 6);
      const skew = s * (0.026 * sin(t * 5.18) + 0.013 * cos(8.1 * t)) * dip;
      const start = x0 + skew;
      const u = max(0, p);
      const [x, z] = section(
        [
          [start, z0],
          [blend(start, x1, 0.367), blend(z0, z1, 0.52) + 0.034 * drape],
          [blend(start, x1, 0.674), z1],
          [blend(start, x1, 0.911), blend(z1, z2, 0.228)],
          [x1, z2],
          [blend(start, x1, 0.774), blend(z2, z3, 0.865)],
          [0.073, z3],
        ],
        u
      );
      const under = ease((u - 0.42) * 3.3);
      const bend =
        (0.054 * u + 0.223 * u * u) * hollow(t - 0.204, 0.281) +
        0.036 * dip * sin(2.7 * pi * u) -
        0.015 * s * dip;
      const p1 = 0.124 + 0.036 * sin(t * 6.4 + 0.59 * s) + 0.044 * t;
      const p2 = 0.194 + 0.218 * t - 0.064 * t * t + 0.023 * s * sin(9 * t);
      const p3 = 0.349 + 0.128 * t - 0.037 * sin(t * 6.3 + 0.12 * s);
      const fold =
        0.065 * pleat(u - p1, 0.056) +
        0.029 * pleat(u - p1 - 0.032 - 0.076 * t, 0.036) * hollow(t - 0.397, 0.176) +
        0.075 * pleat(u - p2, 0.083) * (1 - ease((t - 0.461) * 4.1)) +
        0.055 * pleat(u - p3, 0.093) * (1 - ease((t - 0.339) * 4.9)) +
        0.054 * pleat(u - 0.54 + 0.234 * t - 0.023 * s, 0.056) * hollow(t - 0.287, 0.165);
      // Compression sweeps back round the elbow as the arm turns toward the lap.
      const k = u - 0.434;
      const sling = t + 2.37 * k * k - 0.019 * s;
      // A slanting hollow gathers below the deltoid, continuing
      // into the long folds that bear the weight of the hanging sleeve.
      const tension = t - 0.503 + 0.341 * (u - 0.303) + 0.86 * (u - 0.388) ** 2 + 0.018 * s;
      const weight =
        hollow(u - 0.397, 0.206) *
        (0.078 * pleat(-tension, 0.058) +
          0.047 * pleat(-tension - 0.105, 0.047) * hollow(u - 0.409, 0.162));
      const elbow =
        0.046 * pleat(0.491 + 0.69 * k - sling, 0.054) * hollow(k - 0.142, 0.165) +
        0.073 * pleat(0.607 + 0.557 * k - sling, 0.072) * hollow(k - 0.061, 0.178) +
        0.086 * pleat(0.709 + 0.375 * k - sling, 0.061) * hollow(k + 0.007, 0.19) +
        0.072 * pleat(0.824 - 0.147 * k - sling, 0.069) * hollow(k - 0.097, 0.232);
      // The rear panel stays in tension above the elbow and opens below.
      const fall =
        0.052 * pleat(u - 0.765 - 0.059 * dip, 0.062) + 0.047 * pleat(u - 0.816 - 0.045 * dip, 0.042);
      const lip = 0.032 * hollow(p - 0.007, 0.0097) + 0.021 * pleat(0.064 - p, 0.011);
      const n = (fold * ease(23 * u) + weight + elbow + lip + fall) * drape;
      const inset = ease(-p * 18);
      return [
        s * (x + under * n * (1 - ease((u - 0.712) * 4)) + 0.124 * inset * inset),
        y - bend - 0.122 * inset * hollow(t - 0.094, 0.145) + 0.173 * n * hollow(t - 0.136, 0.095),
        z + n * (1 - 1.242 * under - 0.66 * ease((u - 0.689) * 4.9)) - 0.287 * inset,
        max(
          0.23,
          0.828 +
            4.435 * n -
            0.52 * inset -
            0.35 * hollow(p - 0.036, 0.021) -
            0.22 * hollow(t - 0.732, 0.108)
        ) *
          (1 - 0.17 * under),
      ];
    };
    // Allocate more samples to the small return and the two beads on the border.
    const castCape = (u, t) => {
      const a = s > 0 ? 1 - u : u;
      return cape(a <= 0.28 ? a * 0.535 - 0.06 : 0.0898 + ((a - 0.28) * 0.9102) / 0.72, t);
    };
    surface(R, 108, 88, castCape, false);
    // One volute of the alternating vine. The last two columns give the
    // half-width along and across the band as the gold curls into a bud.
    const scroll = [
      [0.018, 0.046, -0.005, 0.02],
      [0.167, -0.507, 0.064, 0.104],
      [0.48, -0.655, 0.015, 0.218],
      [0.717, -0.364, -0.106, 0.153],
      [0.659, 0.046, -0.133, -0.129],
      [0.458, 0.066, 0.037, -0.175],
      [0.412, -0.224, 0.098, 0.028],
      [0.53, -0.298, 0.006, 0.012],
    ];
    const chasing = (turns, ground, sign, closed = false) => {
      // Share the stem vertices at every join, including the cuff seam.
      surface(
        G,
        18 * turns,
        4,
        (u, v) => {
          const roll = sin(pi * v);
          return ground(
            u,
            0.64 * sin(tau * turns * u) + sign * 0.177 * (2 * v - 1),
            0.009 * roll - 0.0015,
            0.62 + 0.38 * roll
          );
        },
        closed
      );
      for (let j = 0; j < turns; j++) {
        for (let h = 0; h < 2; h++) {
          const dir = 1 - 2 * h;
          surface(
            G,
            13,
            4,
            (u, v) => {
              const [along, across, dx, dy] = section(scroll, u);
              const f = (2 * v - 1) * sign;
              const tip = sin(pi * v);
              return ground(
                (j + 0.5 * (h + along + dir * f * dx)) / turns,
                dir * across + f * dy,
                (0.5 + 0.5 * sin(pi * u)) * (0.013 * tip - 0.003),
                0.62 + 0.35 * tip
              );
            },
            false
          );
        }
      }
    };
    chasing(
      9,
      (a, b, r, l) => {
        const t = 0.135 + 0.629 * a;
        const [x, y, z] = cape(0.036 + 0.021 * b, t);
        const angle = 0.87 * hollow(t - 0.151, 0.083) + 0.22 * hollow(t - 0.258, 0.22);
        return [x, y + r * sin(angle), z + r * cos(angle), l];
      },
      s
    );

    // The loose trumpet cuff has a turned-under inner wall. The outer
    // silk curves from the elbow over the wrist before pooling in the lap.
    const sleeve = fabricRings([
      [1.161, 2.147, 0.32, 0.215, 0.184, 0.65],
      [1.153, 2.052, 0.446, 0.258, 0.312, 0.92],
      [1.067, 1.965, 0.651, 0.309, 0.348, 1],
      [0.913, 1.958, 0.768, 0.339, 0.354, 0.98],
      [0.771, 1.913, 0.802, 0.347, 0.331, 0.95],
      [0.663, 1.916, 0.841, 0.336, 0.324, 0.92],
      [0.567, 1.927, 0.87, 0.334, 0.301, 1.05],
      [0.563, 1.929, 0.869, 0.301, 0.273, 0.84],
      [0.646, 1.946, 0.844, 0.297, 0.224, 0.36],
      [0.857, 1.998, 0.728, 0.141, 0.129, 0.24],
      [0.974, 2.001, 0.63, 0.001, 0.001, 0.23],
    ]);
    const cuff = (u, t) => {
      const [x, y, z, h, d, l] = sleeve(t);
      const b = u * tau * s,
        a = sin(b),
        c = cos(b);
      const over = ease((0.77 - t) * 7);
      // The raised wrist pulls the lip inwards. Excess cloth hangs outside
      // it, widening at the lap and pinching along the crook of the arm.
      const hang = sin(pi * t);
      const gather = t + 0.152 * a + 0.038 * c * c - 0.024 * s;
      const wave =
        ((0.067 * pleat(gather - 0.373, 0.088) + 0.061 * pleat(gather - 0.201, 0.087)) *
          ease((0.501 - t) * 7) +
          0.018 * pleat(t - 0.491, 0.022) +
          0.012 * pleat(0.61 - t, 0.018)) *
        over;
      return [
        s * (x + c * d * 0.255 + (0.116 - 0.235 * a + 0.017 * c * c) * hang),
        y + wristRise + a * (h + wave) + (s < 0 ? 0.039 : 0) * sin(pi * t),
        z + c * (d + wave - 0.027 * a * hang),
        l *
          (0.89 +
            0.096 * a +
            4.29 * wave -
            0.455 * hollow(t - 0.545, 0.038) -
            0.38 * ease((t - 0.7) * 9)),
      ];
    };
    surface(R, 56, 70, cuff);
    chasing(
      12,
      (a, b, r, l) => {
        const [x, y, z] = cuff(a, 0.546 + 0.036 * b);
        return [x, y + r * sin(a * tau * s), z + r * cos(a * tau), l];
      },
      1,
      true
    );
  }

  const handsStart = parts.map((p) => p.pos.length);
  // Nested hands in dhyana. The right palm rests in the left. Their slight
  // supination and staggered fingertips keep the two layers legible from below.
  for (const s of sides) {
    const upper = s < 0,
      y = upper ? 2.1 : 2.019,
      z = upper ? 1.102 : 1.096;

    // Sections run inwards from the sleeve. The elliptical profiles share a
    // coordinate frame so the nail beds can be cast directly on each fingertip.
    const cup = (x) => 0.049 * ease((0.64 - abs(x)) / 0.35) + 0.031 * hollow(x, 0.274);
    function cast(rows, around, roll, nail, isThumb = false) {
      const density = nail ? 2 : 3,
        steps = (rows.length - 1) * density;
      const sample = (t) => section(rows, t / (rows.length - 1));
      const rings = Array.from({ length: steps + 1 }, (_, j) => sample(j / density));
      function point(row, a, offset = 0) {
        const [x, h, d, r, w, shade] = row,
          Y = (r + offset) * sin(a),
          Z = (w + offset) * cos(a);
        const height = h + Y * cos(roll) + Z * sin(roll),
          depth = d + Z * cos(roll) - Y * sin(roll),
          // Both palms cup the lap. The thumb arc is already in its own frame.
          drop = isThumb ? 0.044 : cup(x);
        return [s * x, height - drop, depth, shade];
      }
      surface(S, around, steps, (u, v) => {
        const a = s * u * tau,
          p = point(rings[Math.round(v * steps)], a);
        const x = abs(p[0]),
          front = cos(a),
          up = sin(a);
        if (!nail) {
          // Thenar pad and the shallow depression supporting the other hand.
          const pad = hollow(x - 0.343, 0.153) * max(0, cos(a - 0.47)) ** 5;
          p[1] += pad * (upper ? 0.01 : 0.037);
          p[2] += pad * 0.019;
          const hollowPalm = upper ? 0.025 * max(0, -up) : -0.042 * max(0, up);
          p[1] += hollowPalm * hollow(x - 0.164, 0.138) * hollow(p[2] - 1.123, 0.165);
          // Carry the second metacarpal ridge smoothly into the index knuckle.
          const ridge =
            ease((0.312 - x) / 0.155) * ease((front - 0.58) / 0.33) * ease((x - 0.061) / 0.06);
          const angle = 1.75 * up + 0.37;
          p[1] += ridge * (y - cup(x) + 0.046 + 0.052 * sin(angle) - p[1]);
          p[2] += ridge * (z + 0.134 + 0.053 * cos(angle) - 0.093 * abs(x - 0.154) - p[2]);
        }
        const shadow = upper ? 0.41 * max(0, -up) : 0.51 * max(0, up);
        p[3] *=
          (0.769 + 0.231 * front) * (1 - shadow * ease((0.3 - x) / 0.13) * ease((2.18 - p[1]) / 0.08));
        return p;
      });
      if (!nail) return;
      // A shallow arched plate with a recessed cuticle and gently bevelled edge.
      const [angle, width, start, stop] = nail;
      surface(
        S,
        10,
        9,
        (u, v) => {
          const a = 2 * u - 1,
            t = start + (stop - start) * v + (0.42 - 0.73 * v) * a ** 4,
            inset = min(1 - abs(a), 2 * min(v, 1 - v)),
            edge = min(1, 4 * inset),
            p = point(sample(t), angle + s * width * a, 0.0005 + 0.0015 * edge + 0.0009 * inset);
          p[3] *= 0.76 + 0.23 * edge + 0.1 * v;
          return p;
        },
        false
      );
    }

    const wrist = upper ? 2.05 : 2;
    cast(
      [
        [0.99, 1.975, 0.5, 0.129, 0.153, 0.6],
        [0.82, 1.99, 0.687, 0.167, 0.191, 0.48],
        [0.705, wrist - 0.012, 0.815, 0.158, 0.17, 0.51],
        [0.65, wrist, 0.85, 0.15, 0.16, 0.7],
        [0.59, wrist + 0.019, 0.919, 0.124, 0.154, 0.88],
        [0.522, y - 0.014, z - 0.104, 0.1, 0.151, 0.97],
        [0.445, y - 0.002, z - 0.044, 0.102, 0.175, 0.98],
        [0.352, y + 0.012, z - 0.018, 0.11, 0.188, 0.98],
        [0.267, y + 0.006, z - 0.005, 0.084, 0.193, 1],
        [0.183, y + 0.002, z, 0.067, 0.189, 0.99],
        [0.138, y, z, 0.055, 0.174, 0.93],
        [0.096, y, z + 0.01, 0.051, 0.147, 0.75],
        [0.061, y, z + 0.014, 0.016, 0.105, 0.61],
        [0.053, y, z, 0, 0, 0.6],
      ],
      32,
      0.294
    );

    for (let i = 0; i < 4; i++) {
      const root = [0.142, 0.135, 0.149, 0.174][i],
        tip = [-0.244, -0.266, -0.236, -0.171][i] + (upper ? 0.009 : 0),
        length = root - tip,
        radius = [0.05, 0.049, 0.047, 0.042][i],
        h = y + [0.046, 0.015, -0.015, -0.046][i],
        d = z + [0.134, 0.053, -0.028, -0.104][i];
      // Proximal and distal joints, convex pads and a rounded fingertip.
      const stations = [
        [-0.31, 0.52, 0.87],
        [-0.14, 0.953, 0.98],
        [0, 1.043, 0.99],
        [0.16, 0.966, 1],
        [0.32, 0.934, 0.99],
        [0.394, 0.995, 1],
        [0.429, 0.97, 0.952],
        [0.474, 0.957, 1],
        [0.583, 0.897, 1],
        [0.675, 0.884, 1],
        [0.705, 0.854, 0.952],
        [0.75, 0.897, 1],
        [0.84, 0.858, 0.99],
        [0.909, 0.782, 1],
        [0.96, 0.655, 1],
        [0.99, 0.353, 0.94],
        [1, 0, 0.85],
      ];
      cast(
        stations.map(([t, r, light]) => {
          const f = max(0, t),
            bend = f * (f * (upper ? 0.045 : 0.035) - (upper ? 0.034 : 0.04)),
            arc = 0.017 * sin(pi * f) + (i * 0.003 - 0.002) * f - max(-t, 0) * 0.019;
          return [
            root - t * length,
            h + bend + f * (1.5 - i) * 0.005,
            d + arc - (upper ? 0.024 : 0.033) * f ** 3,
            r * radius * 0.95,
            r * radius,
            light * (1 - 0.042 * i),
          ];
        }),
        18,
        0.294,
        [-1.25, 0.748, 11.32, 14.24]
      );
    }

    // The thumbs describe a shallow arch above the cupped fingers.
    // The metacarpals rise from different heights into a common plane.
    const thumb = upper
      ? [
          [0.49, 2.105, 1.014, 0.021, 0.037, 0.79],
          [0.432, 2.128, 1.077, 0.072, 0.089, 0.96],
          [0.371, 2.155, 1.123, 0.083, 0.091, 0.99],
          [0.316, 2.159, 1.145, 0.069, 0.079, 1],
          [0.261, 2.192, 1.186, 0.057, 0.065, 0.99],
          [0.21, 2.212, 1.22, 0.054, 0.054, 1],
        ]
      : [
          [0.485, 2.04, 1.01, 0.032, 0.043, 0.93],
          [0.423, 2.071, 1.047, 0.081, 0.095, 0.94],
          [0.373, 2.116, 1.099, 0.092, 0.104, 0.98],
          [0.329, 2.141, 1.126, 0.092, 0.092, 1],
          [0.287, 2.187, 1.172, 0.079, 0.073, 1],
          [0.249, 2.215, 1.216, 0.06, 0.062, 1],
          [0.208, 2.225, 1.239, 0.052, 0.055, 1],
        ];
    cast(
      [
        ...thumb,
        [0.16, 2.227, 1.251, 0.05, 0.051, 1],
        [0.131, 2.23, 1.261, 0.052, 0.052, 1],
        [0.108, 2.231, 1.266, 0.047, 0.049, 0.97],
        [0.085, 2.232, 1.269, 0.046, 0.048, 1],
        [0.052, 2.233, 1.273, 0.047, 0.048, 1],
        [0.025, 2.23, 1.274, 0.042, 0.042, 1],
        [0.006, 2.226, 1.274, 0.032, 0.03, 0.91],
        [-0.001, 2.224, 1.274, 0.014, 0.014, 0.68],
      ],
      24,
      0,
      [0.665, 0.7, thumb.length + 2.32, thumb.length + 5.6],
      true
    );
  }
  // The wrists follow the raised inner cuffs. Move both nested palms
  // together to keep the thumb tips and each layer of fingers in contact.
  parts.forEach(({ pos }, k) => {
    for (let i = handsStart[k] + 1; i < pos.length; i += 3) pos[i] += wristRise;
  });
  // The central bronze is designed for the oblique view from the cushion.
  // Model the orbital rim, medial canthus, alae and jaw in a single casting.
  // The frame stays in local coordinates until the eye, ears and cap are set.
  const headStart = parts.map((p) => p.pos.length);
  // Refine the lips and orbits without subdividing the hidden underside.
  const latitudes = [
    [0, 3.964],
    [0.105, 4.141],
    [0.272, 4.29],
    [0.403, 4.39],
    [0.487, 4.485],
    [0.698, 4.615],
    [0.809, 4.825],
    [1, 5.28],
  ];
  const faceStart = skin.pos.length;
  const firstFaceIndex = skin.idx.length;
  // Sample the analytic relief directly on the dense study mesh. The
  // walk retains 16-bit indices and the same six material batches.
  const meridians = study ? 474 : 196,
    parallels = study ? 376 : 170;
  surface([skin, 0xeeb457], meridians, parallels, (u, v) => {
    let j = 1;
    while (v > latitudes[j][0]) j++;
    const [l, lo] = latitudes[j - 1],
      [r, hi] = latitudes[j],
      y = lo + ((hi - lo) * (v - l)) / (r - l);
    const [, w, d, z] = onHead(y),
      a = tau * u - 0.713 * sin(tau * u),
      x = w * sin(a),
      X = abs(x);
    const t = eyeAt(X),
      e = eyeLine(t, Math.sign(x)),
      h = sin(t * pi);
    const shade =
      1.02 -
      0.315 * gauss(X - 0.232, 0.205) * gauss(y - 4.632, 0.081) -
      0.031 * gauss(X - cheekTurn(y), 0.047) * gauss(y - 4.276, 0.082) -
      0.112 * gauss(X - 0.236, 0.154) * gauss(y - browLine(browAt(X)), 0.021) -
      0.242 * gauss(y - 4.309, 0.025) * gauss(x, 0.133) -
      0.102 * gauss(y - 4.118, 0.029) * gauss(x, 0.141) -
      0.197 * gauss(y - 3.98, 0.069) -
      0.258 * h * gauss(y - e, 0.024) -
      0.13 * h * gauss(y - e - 0.032 * h - 0.042, 0.024) -
      0.197 * gauss(y - seam(lipAt(X), x), 0.03) * gauss(x, 0.154);
    return [x, y, z + d * cos(a) + sculpt(x, y) * hermite(clamp01(cos(a) * 3)), shade];
  });
  // Offline metrology works in the original head frame, before inclination
  // and before pigment inlays. Only the optional inspector pays for copies.
  if (inspectFace) {
    inspectFace({
      relief(x, y) {
        const [, w, d, z] = onHead(y);
        const cosine = sqrt(max(0, 1 - (x / w) ** 2));
        return z + d * cosine + sculpt(x, y) * hermite(clamp01(cosine * 3));
      },
      points: skin.pos.slice(faceStart),
      triangles: skin.idx.slice(firstFaceIndex).map((k) => k - faceStart / 3),
    });
  }
  // Pigment lives on the same triangles as the bronze. There are no
  // separate strokes across the brow, nostril or mouth to catch a rim light.
  for (let j = faceStart; j < skin.pos.length; j += 3) {
    const x = skin.pos[j],
      w = abs(x),
      y = skin.pos[j + 1],
      z = skin.pos[j + 2];
    if (z < 0.28 || y < 4.1 || y > 4.82) continue;
    const b = browAt(w),
      breadth = max(0, sin(pi * b ** 0.83));
    const brow = 0.92 * breadth ** 0.52 * gauss(y - browLine(b), 0.009 + 0.007 * breadth);
    const t = lipAt(w),
      h = y - seam(t, x);
    const r = max(0, 1 - t * t) ** 0.8;
    const hue = 0.72 * r * gauss(h, h < 0 ? 0.053 : 0.048 + 0.007 * gauss(t - 0.35, 0.23));
    const line = 0.68 * r ** 0.64 * gauss(h, 0.0063);
    const shade = (1 - 0.976 * brow) * (1 - 0.79 * naris(w, y)) * (1 - line);
    skin.col[j] *= shade * (1 - 0.14 * hue);
    skin.col[j + 1] *= shade * (1 - 0.29 * brow) * (1 - 0.88 * hue);
    skin.col[j + 2] *= shade * (1 - 0.25 * brow) * (1 - 0.79 * hue);
    // Feathers at each canthus. A warm, narrow crescent remains visible
    // under the iris. The top arc disappears behind the lowered lid.
    const u = eyeAt(w);
    if (u > 0 && u < 1) {
      const a = aperture(u),
        mid = eyeLine(u, Math.sign(x)),
        f = y - mid;
      const edge = 0.023 * a;
      const inside =
        hermite(clamp01(0.5 + (f + 0.013 * a) / 0.014)) * hermite(clamp01(0.5 + (edge - f) / 0.011));
      // Set the gaze just below the centre of the slit, toward the
      // nave. There is no eye-tracking or camera-dependent pigment.
      const irisY = eyeLine(0.447, Math.sign(x)) + 0.004;
      const dist = Math.hypot((u - 0.447) / 0.15, (y - irisY) / 0.024);
      const iris = hermite(clamp01((1.15 - dist) * 3.3));
      const pupil = hermite(clamp01((0.74 - dist) * 3.8));
      const depth = hermite(clamp01(a * 3.1));
      const lid = gauss(f - edge, 0.0065) * a ** 0.53;
      const tint =
        (1 - 0.49 * inside * depth) *
        (1 - 0.84 * inside * iris) *
        (1 - 0.91 * pupil * inside) *
        (1 - 0.77 * lid);
      skin.col[j] *= tint;
      skin.col[j + 1] *= tint * (1 - 0.25 * lid);
      skin.col[j + 2] *= tint * (1 - 0.16 * lid);
    }
  }
  for (const s of sides) {
    // Flared auricle and long lobe. Model the helix, concha, tragus and fork
    // of the inner ridge as a relief instead of laying wires over the ear.
    body(
      S,
      [
        [3.947, 0.005, 0.005, 0.112, 0.82, s * 0.535],
        [3.967, 0.051, 0.053, 0.102, 0.87, s * 0.539],
        [4.011, 0.065, 0.072, 0.11, 0.97, s * 0.55],
        [4.084, 0.065, 0.08, 0.085, 0.99, s * 0.566],
        [4.189, 0.061, 0.063, 0.063, 0.98, s * 0.577],
        [4.277, 0.079, 0.079, 0.047, 0.96, s * 0.589],
        [4.348, 0.088, 0.087, 0.026, 0.96, s * 0.6],
        [4.435, 0.105, 0.09, 0.012, 0.98, s * 0.624],
        [4.514, 0.104, 0.082, 0.013, 0.96, s * 0.629],
        [4.592, 0.089, 0.064, 0.014, 0.92, s * 0.615],
        [4.633, 0.039, 0.034, 0.021, 0.89, s * 0.604],
        [4.638, 0.006, 0.007, 0.024, 0.87, s * 0.603],
      ],
      study ? 76 : 40,
      study ? 9 : 5,
      ([x, y, z], a) => {
        const w = abs(x),
          q = w - 0.621,
          k = y - 4.48;
        const dist = sqrt(((q - 0.22 * k) / 0.099) ** 2 + (k / 0.14) ** 2);
        const outer = gauss(dist - 0.926, 0.155);
        const hollow = gauss(dist, 0.763);
        const ridge =
          gauss(q + 0.012 + 0.008 * sin(k * 45), 0.016) * gauss(k + 0.019, 0.071) +
          0.77 * gauss(q - 0.005 - 0.43 * k, 0.015) * gauss(k - 0.04, 0.042);
        const tip = gauss(w - 0.565, 0.029) * gauss(y - 4.369, 0.045);
        const line = gauss(w - 0.586 - 0.235 * (y - 4.205), 0.019) * gauss(y - 4.19, 0.158);
        const blend = clamp01(cos(a) * 2.8);
        return [
          s * (w - 0.032 - 0.063 * gauss(y - 4.13, 0.163)),
          4.02 + (y - 4.02) * 0.981 + 0.058,
          z +
            0.045 +
            0.18 * q +
            blend * (0.022 * outer - 0.065 * hollow + 0.032 * ridge + 0.032 * tip - 0.061 * line),
          0.97 + blend * (0.085 * outer - 0.87 * hollow + 0.27 * ridge + 0.08 * tip - 0.873 * line),
        ];
      }
    );
  }
  oval(G, 0, 4.756, front(0, 4.756), 0.028, 0.028, 0.012, 32, 12);
  oval(GH, 0, 4.756, front(0, 4.756) + 0.006, 0.019, 0.019, 0.009, 24, 12);
  // A low indigo cap with a level forehead, turning down at the temples.
  const curlBase = [dark, 0x111824];
  const hairline = (a) => {
    const c = cos(a),
      corner = clamp01((0.82 - c) * 1.2);
    return (
      4.98 - 0.018 * pow(max(0, c), 30) - 0.345 * corner * corner * (3 - 2 * corner) + 0.24 * min(c, 0)
    );
  };
  function cap(f, a) {
    const r = cos(max(0, f)),
      y = 4.85 + 0.444 * (sin(max(0, f)) + min(0, f));
    const [, width, depth, z] = onHead(min(y, 4.96));
    const t = clamp01((4.85 - y) / 0.15);
    return [
      ((1 - t) * 0.585 * r + t * (width + 0.015)) * sin(a),
      y,
      0.014 + t * (z - 0.014) + ((1 - t) * 0.613 * r + t * (depth + 0.015)) * cos(a),
    ];
  }
  surface(curlBase, 72, 21, (u, v) => {
    const a = tau * u,
      f = (hairline(a) - 4.867) / 0.444;
    return cap(f + (pi * 0.5 - f) * v, a);
  });
  // Stagger the locks and wind a groove into each low dome.
  for (let j = -11; j < 13; j++) {
    const f = 0.299 + j * 0.105,
      r = cos(max(0, f)),
      n = Math.round(57 * r);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * (j % 2)) * tau) / n;
      const dip = 0.037 * pow(max(0, cos(a)), 30) * gauss(j, 3);
      curl(f - dip, a, i, j);
    }
  }
  // Keep even spacing as the first row turns down behind the ears.
  for (let a = 0; a < pi;) {
    const f = (hairline(a) - 4.85) / 0.444;
    curl(f, a, a * 10, -12);
    if (a) curl(f, -a, a * 10, -12);
    const slope = (hairline(a + 0.045) - hairline(a)) / 0.045;
    a += 0.065 / Math.hypot(0.59, slope);
  }
  function curl(f, a, i, j) {
    const r = cos(max(0, f)),
      [x, y, z] = cap(f, a),
      ca = cos(a),
      sa = sin(a);
    if (j > -12 && y < hairline(a) + 0.041) return;
    const seat = z > 0 ? clamp01((Math.hypot(x / 0.121, (y - 5.152) / 0.078) - 0.85) * 2.8) : 1;
    const roll = Math.atan2(0.6 * sin(max(0, f)), 0.444 * r),
      cr = cos(roll),
      sr = sin(roll),
      near = ca > -0.15 && j < 6,
      radius = 0.036 + 0.0015 * sin(i * 7.4 + j),
      turn = 0.45 * sin(i * 2.3 + j) + a * 2;
    surface([dark, 0x182131], near ? (study ? 18 : 11) : 5, near ? (study ? 13 : 8) : 3, (u, v) => {
      const ang = tau * u + turn + v * 3.4,
        groove = (0.5 + 0.5 * cos(ang - turn - v * 9.65)) ** 4,
        radial = 1 - v ** 1.11,
        p = radius * radial * cos(ang),
        q = radius * radial * sin(ang) * (0.84 + 0.16 * sr),
        d = radius * (seat * (0.875 * sqrt(v) - 0.34 * groove * sin(pi * v)) - 0.028),
        along = d * cr - q * sr;
      return [
        x + p * ca + along * sa,
        y + q * cr + d * sr,
        z - p * sa + along * ca,
        0.35 + 0.76 * v - 0.5 * groove * sin(pi * v),
      ];
    });
  }
  oval(curlBase, 0, 5.293, 0.014, 0.055, 0.019, 0.055, 10, 6);
  // Red jewel between the rows of indigo curls.
  const cabochon = [patina, 0x5d2114];
  oval(cabochon, 0, 5.152, 0.444, 0.113, 0.064, 0.07, 32, 14, 0, -0.6);
  // Conceal the back of the neck, allowing the chin to incline towards
  // the nave. Do not rotate the throne or the frame with the head.
  parts.forEach(({ pos }, k) => {
    for (let i = headStart[k]; i < pos.length; i += 3) {
      [pos[i], pos[i + 1], pos[i + 2]] = headPoint(pos[i], pos[i + 1], pos[i + 2]);
    }
  });
  if (backdrop) {
    // A pointed mandorla. The vermilion ground carries overlapping rows
    // of flames in relief. Their roots and tips follow the curvature of the rim.
    const crimson = [patina, 0x972d18],
      verdigris = [patina, 0x34635c];
    const widthAt = (t) => (1.62 + 1.19 * t) * pow(max(0, 1 - t ** 3.35), 0.808);
    const position = (t, q, s = 1, raise = 0) => {
      let y = 0.615 + 5.693 * t;
      return [s * widthAt(t) * q, y, -1.075 + 0.386 * t - 0.043 * q * q + raise];
    };
    surface(crimson, 28, 43, (u, t) => position(t, 2 * u - 1), false);
    surface(B, 18, 23, (u, t) => position(t, 1 - 2 * u, 1, -0.094), false);
    for (const s of sides) {
      for (const [q, h, r, finish] of [
        [0.996, -0.04, 0.062, B],
        [0.982, 0.015, 0.019, G],
        [0.722, 0.024, 0.042, B],
        [0.685, 0.055, 0.028, G],
        [0.657, 0.056, 0.012, GH],
      ]) {
        pipe(
          finish,
          Array.from({ length: 26 }, (_, i) => position(i / 25, q, s, h)),
          r,
          42,
          6
        );
      }
      for (let i = 0; i < 43; i++) {
        const t = 0.064 + i * 0.0196;
        const [x, y, z] = position(t, 0.72, s, 0.075);
        oval(i % 2 ? G : verdigris, x, y, z, 0.036, 0.055, 0.029, 6, 4, 0.12 * s);
      }
      // Each tongue has a concave waist, bevelled centre and swept point.
      function flame(t0, q0, l, w, k, dir, mat) {
        surface(
          mat,
          5,
          9,
          (u, v) => {
            let a = u * 2 - 1;
            let wave = sin(pi * v),
              curl = wave * (0.057 * sin(tau * v + 0.6) * k + 0.021);
            let across = pow(wave, 0.73) * (1.2 - 0.61 * v) * a;
            let t = t0 + l * v - 0.013 * across,
              q = q0 + dir * (curl + 0.027 * v) + w * across;
            let height = (0.045 + wave * (0.036 + 0.042 * pow(1 - abs(a), 2) + 0.021 * cos(a * 6))) * k;
            const xyz = position(t, q, s, height);
            return [...xyz, 0.61 + 0.38 * sin(pi * u) + 0.2 * v];
          },
          false
        );
      }
      for (let i = 0; i < 12; i++) {
        const t = 0.088 + i * 0.069;
        flame(t, 0.805, 0.106, 0.079, 1, 1, G);
        flame(t + 0.024, 0.888, 0.088, 0.054, 0.74, 1, R);
        flame(t + 0.032, 0.775, 0.069, 0.032, 0.81, -1, R);
      }
      for (let i = 0; i < 4; i++) {
        flame(0.793 + i * 0.042, 0.34 + 0.075 * i, 0.086, 0.118, 1.04, 1, G);
        flame(0.806 + i * 0.042, 0.46 + 0.092 * i, 0.056, 0.074, 0.76, 1, R);
      }
    }
    // Seven small seated reliefs sit in recessed niches on the flame screen.
    // Use the existing metal batches. None are attached to the detached study.
    function niche(x, y) {
      const z = -0.54;
      oval(B, x, y, z - 0.065, 0.179, 0.243, 0.111, 16, 10);
      surface(G, 30, 5, (u, v) => {
        const a = u * tau,
          b = v * tau,
          r = 0.018 * cos(b);
        return [x + (0.164 + r) * sin(a), y + (0.216 + r) * cos(a), z + 0.018 * sin(b)];
      });
      oval(G, x, y + 0.065, z + 0.024, 0.088, 0.098, 0.048, 12, 7);
      oval(B, x, y + 0.075, z + 0.044, 0.07, 0.077, 0.038, 12, 7);
      oval(G, x, y + 0.071, z + 0.075, 0.048, 0.059, 0.043, 12, 8);
      oval(A, x, y + 0.118, z + 0.072, 0.042, 0.028, 0.031, 10, 5);
      oval(G, x, y + 0.142, z + 0.071, 0.019, 0.016, 0.022, 8, 4);
      body(
        G,
        [
          [y - 0.115, 0.069, 0.038, z + 0.073, 0.71, x],
          [y - 0.056, 0.063, 0.054, z + 0.07, 0.91, x],
          [y - 0.008, 0.082, 0.049, z + 0.067, 1, x],
          [y + 0.009, 0.071, 0.048, z + 0.071, 1, x],
          [y + 0.026, 0.023, 0.029, z + 0.071, 0.87, x],
        ],
        12
      );
      for (const s of sides) {
        oval(R, x + s * 0.08, y - 0.035, z + 0.074, 0.027, 0.055, 0.033, 9, 5, s * 0.31);
        oval(G, x + s * 0.052, y - 0.092, z + 0.086, 0.069, 0.034, 0.046, 10, 6, s * 0.09);
        oval(G, x + s * 0.046, y - 0.063, z + 0.117, 0.055, 0.016, 0.019, 9, 5, s * 0.2);
      }
      oval(A, x, y - 0.134, z + 0.064, 0.141, 0.022, 0.067, 12, 5);
      for (let i = -2; i <= 2; i++)
        oval(
          G,
          x + i * 0.044,
          y - 0.146 + 0.006 * i * i,
          z + 0.107 - 0.008 * i * i,
          0.022,
          0.038,
          0.018,
          8,
          4,
          0.34 * i
        );
    }
    niche(0, 5.991);
    for (const s of sides) {
      niche(s * 0.493, 5.813);
      niche(s * 0.952, 5.437);
      niche(s * 1.229, 4.895);
    }
    // Set the head disk behind the crown, with alternating chased lotus leaves.
    function rim(y, r, z, depth, finish) {
      surface(finish, 78, 6, (u, v) => [
        sin(tau * u) * (r + depth * cos(v * tau)),
        y + cos(tau * u) * (r + depth * cos(v * tau)),
        z + depth * sin(v * tau),
      ]);
    }
    const cy = 4.77;
    oval([patina, 0x223945], 0, cy, -0.632, 1.043, 1.043, 0.093, 64, 9);
    for (const [r, z, d, mat] of [
      [0.872, -0.54, 0.013, G],
      [0.934, -0.579, 0.035, B],
      [0.985, -0.562, 0.017, G],
      [1.031, -0.58, 0.021, G],
    ])
      rim(cy, r, z, d, mat);
    for (let i = 0; i < 42; i++) {
      const a = (i * tau) / 42;
      surface(
        i % 2 ? G : R,
        8,
        9,
        (u, v) => {
          const w = pow(sin(pi * v), 0.77),
            b = (2 * u - 1) * 0.082 * w + a;
          const r = 0.886 + 0.105 * v;
          const leaf = sin(pi * u) * w;
          const vein = gauss(u - 0.5, 0.117);
          return [
            r * sin(b),
            cy + r * cos(b),
            -0.538 + leaf * (0.027 - 0.012 * vein),
            0.73 + 0.27 * leaf - 0.32 * vein * w,
          ];
        },
        false
      );
    }
    // Fine fillets and open scallops between the green lacquer and the leaves.
    rim(cy, 0.842, -0.548, 0.005, G);
    rim(cy, 0.854, -0.547, 0.0035, A);
    for (let i = 0; i < 24; i++) {
      surface(
        [patina, 0xaa7439],
        16,
        2,
        (u, v) => {
          const b = ((i + u) * tau) / 24;
          const r = 0.832 - 0.049 * sin(u * pi) ** 0.86 - 0.006 * v;
          return [r * sin(b), cy + r * cos(b), -0.552, 0.8 + 0.19 * v];
        },
        false
      );
    }
  }
  // Two standing disciples flank the seated figure. Keep the offering table
  // and all walkable space in front of them unobstructed. Their head, hands,
  // drapery and pedestals share the existing bronze material batches.
  if (attendants) for (const side of sides) standing(side);
  return finish();

  function standing(side) {
    for (const part of parts) part.standing.push([part.pos.length / 3, side]);
    const aged = side === 1,
      height = aged ? 3.485 : 3.426;
    body(
      B,
      [
        [0, 0.69, 0.57],
        [0.06, 0.719, 0.59],
        [0.24, 0.685, 0.56],
        [0.28, 0.636, 0.54],
        [0.317, 0.599, 0.482],
        [0.365, 0, 0],
      ],
      study ? 72 : 30,
      1
    );
    for (let j = 0; j < 3; j++)
      circ(j === 1 ? R : G, 0.069 + j * 0.104, 0.722 - 0.026 * j, 0.592 - 0.024 * j, 0.016, 36);
    for (const s of sides) oval(G, s * 0.192, 0.385, 0.038, 0.156, 0.088, 0.365, 14, 7);
    // Narrow-waisted inner robe with flutes softening toward the hem.
    body(
      R,
      [
        [0.415, 0.47, 0.31],
        [0.462, 0.507, 0.305],
        [0.74, 0.48, 0.307],
        [1.23, 0.453, 0.297],
        [1.82, 0.415, 0.282],
        [2.29, 0.431, 0.25],
        [2.681, 0.434, 0.268],
        [2.93, 0.445, 0.271],
        [3.046, 0.334, 0.194],
        [3.138, 0.198, 0.145],
        [3.146, 0.121, 0.112],
      ],
      study ? 152 : 42,
      study ? 18 : 8,
      ([x, y, z], a) => {
        // Carve the sweeping kasaya folds into the cloth. Let the hems
        // dissolve around the sides rather than end in detached rods.
        const front = hermite(clamp01(1.64 * cos(a))),
          pleat = sin(14 * a + 0.65 * sin(y * 2 + a * 3) + 0.41 * side),
          w = sin(a),
          v = y - 0.139 * side * w - 0.188 * w * w;
        let lap = 0;
        for (let i = 0; i < 6; i++) {
          const t = v - 0.624 - 0.233 * i - 0.018 * sin(3 * a + i * 0.85);
          lap += 0.036 * gauss(t, 0.074) - 0.024 * gauss(t + 0.08, 0.05);
        }
        const drape =
            pleat * 0.026 * (1 - 0.24 * y) * (1 - 0.66 * front) +
            0.012 * sin(6 * a - side * y - 1.12) * gauss(y - 1.71, 0.77) +
            front * lap,
          sway = -0.095 * side * max(0, y - 1.27);
        return [
          x + sway + w * drape,
          y + 0.055 * cos(2 * a + y) - 0.06 * gauss(y - 3.124, 0.219),
          z + cos(a) * drape,
          0.88 + drape * 3.5,
        ];
      }
    );
    const lean = (y) => -0.095 * side * max(0, y - 1.27);
    for (const s of sides) {
      const points = [
        [0.197, 3.021, -0.028],
        [0.422, 2.873, -0.012],
        [0.486, 2.55, 0.01],
        [0.465, 2.264, 0.093],
        [0.342, 2.24, 0.29],
        [0.175, 2.428, 0.448],
        [0.078, 2.547, 0.47],
      ];
      const align = (pts) => pts.map(([x, y, z]) => [lean(y) + s * x, y, z]);
      pipe(
        R,
        align(points),
        (t) =>
          0.115 +
          0.092 * sin(t * pi) +
          0.014 * sin(33 * t) * gauss(t - 0.72, 0.25) +
          0.007 * gauss(t - 0.962, 0.019),
        study ? 80 : 30,
        study ? 32 : 12,
        1.11
      );
      // A turned-back cuff closes each sleeve and conceals the wrist joint.
      const aligned = align(points),
        tip = new V(...aligned[aligned.length - 1]),
        axis = tip
          .clone()
          .sub(new V(...aligned[aligned.length - 2]))
          .normalize(),
        across = new V().crossVectors(axis, new V(0, 0, 1)).normalize(),
        depth = new V().crossVectors(across, axis).normalize();
      surface(aged ? A : G, study ? 32 : 12, study ? 12 : 4, (u, v) => {
        const r = 0.117 - 0.062 * v,
          a = -sin(tau * u) * r,
          b = cos(tau * u) * r * 1.11,
          q = 0.011 * sin(tau * v) - 0.019 * v;
        return [
          tip.x + across.x * a + depth.x * b + axis.x * q,
          tip.y + across.y * a + depth.y * b + axis.y * q,
          tip.z + across.z * a + depth.z * b + axis.z * q,
          1 - 0.64 * v,
        ];
      });
      // Soft triangular sleeve suspended from the wrists.
      const sleeve = (u, v) => {
        const top = 2.532 - 0.296 * u;
        const x = 0.095 + 0.479 * u + 0.051 * sin(pi * v) - 0.052 * v;
        const y = top - v * (0.291 + 0.879 * sin(pi * 0.76 * u) + 0.032 * cos(u * pi * 5));
        const phase = 19 * u + v * 1.62 + 0.44 * sin(pi * v) * s;
        const roll =
          0.042 * sin(phase) -
          0.012 * cos(2 * phase) +
          0.012 * sin(3 * v + 7 * u) +
          0.01 * gauss(v - 0.93, 0.037);
        const z = 0.529 - 0.313 * u + roll - 0.138 * v;
        return [s * x + lean(y), y, z, 0.88 + 3.1 * roll - 0.13 * gauss(v - 0.88, 0.024)];
      };
      surface(R, study ? 84 : 28, study ? 48 : 12, (u, v) => sleeve(s === 1 ? 1 - u : u, v), false);
      pipe(
        G,
        Array.from({ length: 17 }, (_, j) => sleeve(j / 16, 1).slice(0, 3)),
        0.013,
        study ? 72 : 21,
        study ? 10 : 5
      );
      pipe(
        S,
        align([
          [0.132, 2.421, 0.452],
          [0.083, 2.518, 0.487],
          [0.046, 2.618, 0.469],
        ]),
        (t) => 0.061 - 0.024 * t,
        study ? 20 : 10,
        study ? 18 : 6
      );
      oval(
        S,
        lean(2.672) + s * 0.042,
        2.641,
        0.465,
        0.046,
        0.109,
        0.083,
        study ? 34 : 11,
        study ? 21 : 7,
        s * 0.117
      );
      for (let j = 0; j < 4; j++) {
        const z = 0.402 + 0.039 * j,
          y = 2.841 - [0.011, 0, 0.012, 0.038][j];
        pipe(
          S,
          align([
            [0.037, 2.674, z],
            [0.022, 2.737, z - 0.012],
            [0.0166, y - 0.03, z - 0.026],
            [0.013, y, z - 0.032],
          ]),
          (t) => (0.0197 - 0.0034 * t + 0.0011 * gauss(t - 0.596, 0.091)) * sqrt(max(0, 1 - t ** 12)),
          study ? 26 : 7,
          study ? 14 : 5
        );
      }
      pipe(
        S,
        align([
          [0.064, 2.602, 0.442],
          [0.041, 2.64, 0.37],
          [0.022, 2.688, 0.366],
        ]),
        taper(0.027, 0.26),
        study ? 21 : 9,
        study ? 14 : 5
      );
      const collar = [
        [0.142, 3.067, -0.087],
        [0.178, 3.035, 0.053],
        [0.172, 3.008, 0.149],
        [0.136, 2.918, 0.228],
        [0.051, 2.814, 0.272],
        [-0.101, 2.685, 0.258],
        [-0.239, 2.529, 0.177],
      ];
      // Two overlapping strips bend into the neck. A flat rolled border
      // follows the diagonal overlap down to the joined hands.
      const strip = new T.CatmullRomCurve3(align(collar).map((p) => new V(...p)));
      surface(
        aged ? A : R,
        study ? 60 : 22,
        study ? 24 : 9,
        (u, v) => {
          const t = s < 0 ? 1 - u : u,
            at = strip.getPoint(t),
            edge = sin(pi * t) ** 0.72,
            q = 2 * v - 1,
            x = at.x + s * 0.061 * edge * q,
            y = at.y - 0.056 * edge * q,
            crease = gauss(q + 0.704, 0.153),
            roll = 0.026 * (1 - q * q) + 0.012 * gauss(q + 0.49, 0.134);
          return [
            x,
            y,
            at.z + edge * (roll + 0.005 * s - 0.013 * q - 0.021 * q * q),
            0.842 + 0.16 * (1 - q * q) - 0.42 * crease,
          ];
        },
        false
      );
    }
    // Distinct facial planes share the same relief basis as the principal
    // image. The elder has hollow temples, higher cheekbones and a narrow
    // chin. Keep the youth's full cheeks and a softer brow.
    const h = height,
      f = aged ? 0.425 : 0.46;
    body(
      S,
      [
        [2.97, 0.119, 0.124, 0.01, 0.8, lean(2.97)],
        [3.17, 0.155, 0.14, 0.046, 0.65, lean(h)],
        [3.361, 0.14, 0.147, 0.058, 0.72, lean(h)],
      ],
      study ? 38 : 16,
      study ? 8 : 3
    );
    const mapHead = (x, y, z) => [
      lean(h) + x * f * (1 + (aged ? -0.069 : 0.022) * gauss(y - 4.221, 0.16)),
      h + (y - 4.62) * 0.522 - z * 0.139,
      0.061 + z * 0.48 + (y - 4.62) * 0.123,
    ];
    // Keep the disciples' established casting independent of the seated figure.
    const eyeStart = 0.087,
      eyeEnd = 0.428;
    const eyeAt = (w) => clamp01((w - eyeStart) / (eyeEnd - eyeStart));
    // Long, level inner canthi. The foreshortened outer corner already
    // rises in the nave view, so let the lid turn back down at the temple.
    const eyeLine = (t) =>
      4.577 - 0.001 * t - 0.025 * sin(pi * t) - 0.0035 * sin(tau * t) - 0.0041 * gauss(t - 1, 0.117);
    const browLine = (t) => 4.678 + 0.073 * sin(0.89 * pi * t) - 0.028 * t - 0.024 * t ** 4;
    const browAt = (w) => clamp01((w - 0.054) / 0.409);
    const seam = (t) =>
      4.197 + 0.0034 * gauss(t - 0.315, 0.249) - 0.002 * gauss(t, 0.195) + 0.024 * t ** 2;
    const lipAt = (w) => clamp01((sqrt(w * w + 0.000064) - 0.008) / 0.211);
    // The same arc guides the cheek plane and the tint where it turns
    // under the alar wing. Let its lower end dissolve before the jaw.
    const cheekTurn = (y) => 0.158 + 0.465 * (4.344 - y) + 0.011 * gauss(y - 4.265, 0.073);
    function sculpt(x, y) {
      const w = abs(x),
        mid = w < 0.03 ? 0.015 + (w * w) / 0.06 : w;
      // Reflect paired landmarks smoothly through the midsagittal plane.
      const g = (a, b, c, d) => gauss((a === 0 ? w : mid) - a, c) * gauss(y - b, d);
      const t = eyeAt(w),
        e = eyeLine(t),
        fold = y - e,
        arch = browLine(browAt(0.022 + 0.979 * mid)),
        orbit = gauss(mid - 0.223, 0.162),
        almond = easeEdge(max(0, sin(t * pi)), 0.48);
      const q = lipAt(w),
        lip = y - seam(q),
        border = easeEdge(max(0, 1 - q * q), 0.31),
        bow = gauss(q - 0.345, 0.224),
        h = 0.026 + 0.004 * bow - 0.009 * q;
      // Put the weight in the chin, under the corners of the mouth and over
      // the cheekbone. The submalar hollow turns gently out towards the ear.
      const jaw =
        0.078 * g(0, 4.058, 0.252, 0.097) +
        0.043 * g(0, 4.213, 0.277, 0.121) -
        0.015 * g(0, 4.119, 0.146, 0.031) +
        0.052 * g(0.324, 4.355, 0.212, 0.183) +
        0.032 * g(0.313, 4.452, 0.155, 0.105) +
        0.021 * g(0.144, 4.425, 0.108, 0.081) +
        0.046 * g(0.304, 4.221, 0.187, 0.145) +
        0.017 * g(0.241, 4.119, 0.164, 0.099) -
        0.012 * g(0.431, 4.289, 0.117, 0.114) -
        0.011 * g(0.222, 4.215, 0.039, 0.034) -
        0.0084 * g(cheekTurn(y), 4.301, 0.059, 0.092) +
        0.008 * g(cheekTurn(y) + 0.045, 4.318, 0.093, 0.111);
      // The orbital roof projects over the gaze. Use a broad upper lid,
      // a narrow turned edge and a softer return onto the infraorbital rim.
      const eyes =
        0.056 * g(0.233, arch + 0.034, 0.271, 0.111) +
        0.016 * g(0.235, arch + 0.001, 0.227, 0.044) +
        0.027 * g(0.057, 4.696, 0.131, 0.145) -
        0.127 * g(0.235, 4.622, 0.215, 0.119) -
        0.014 * g(0.122, 4.596, 0.072, 0.078) -
        0.011 * g(0.424, 4.604, 0.091, 0.091) +
        0.122 * g(0.246, 4.596, 0.168, 0.094) +
        almond *
          (0.015 * orbit * gauss(fold + 0.049, 0.046) +
            0.039 * gauss(fold - 0.047, 0.062) -
            0.019 * gauss(fold - 0.002, 0.016) -
            0.007 * gauss(fold - 0.029 * almond - 0.046, 0.019) +
            0.009 * gauss(fold + 0.029, 0.017) -
            0.005 * gauss(fold + 0.068, 0.032));
      // The long dorsal plane merges into the inner brows. Broader alae
      // conceal the nostrils from the front but show their turn from below.
      const width = 0.118 + 0.044 * gauss(y - 4.681, 0.093) + 0.015 * gauss(y - 4.371, 0.055);
      const nosePlane =
        (0.132 * gauss(y - 4.509, 0.19) + 0.049 * gauss(y - 4.402, 0.113)) * gauss(x, width) +
        0.012 * g(0, 4.49, 0.072, 0.155) +
        0.059 * g(0, 4.371, 0.094, 0.059) +
        0.075 * g(0.118, 4.358, 0.059, 0.054) -
        0.01 * g(0.081, 4.367, 0.029, 0.042) -
        0.023 * g(0.096, 4.326, 0.039, 0.025) +
        0.027 * g(0, 4.321, 0.057, 0.035) -
        0.009 * g(0.176, 4.364, 0.037, 0.049) -
        0.009 * g(0, 4.294, 0.151, 0.029) +
        0.007 * g(0.039, 4.268, 0.029, 0.033) -
        0.004 * g(0, 4.265, 0.027, 0.038);
      const lips =
        border *
        (0.043 * gauss(lip - h, 0.036) +
          0.049 * gauss(lip + 0.032, 0.036) +
          0.006 * bow * gauss(lip - 0.031, 0.022) -
          0.017 * gauss(lip, 0.014));
      return jaw + eyes + nosePlane + lips;
    }
    const eye = (t) => eyeLine(t) + (aged ? -0.019 * t * t : 0.001 * sin(pi * t));
    const arc = (t) => browLine(t) + (aged ? 0.02 - 0.037 * t : -0.009 * sin(pi * t));
    const lip = (t) => seam(t) + (aged ? -0.015 : 0.004) * t * t;
    const faceDepth = (x, y) => {
      const w = abs(x),
        t = eyeAt(w),
        fold = y - eye(t),
        shape = easeEdge(max(0, sin(t * pi)), 0.55),
        q = lipAt(w);
      const bed = sculpt(
        x,
        y -
          (eye(t) - eyeLine(t)) * shape * gauss(fold, 0.078) -
          (lip(q) - seam(q)) * gauss(y - 4.222, 0.057) * gauss(x, 0.19)
      );
      const lid =
        shape *
        (0.011 * gauss(fold - 0.027, 0.027) -
          0.005 * gauss(fold + 0.005, 0.018) +
          0.004 * gauss(fold + 0.036, 0.018));
      if (!aged)
        return (
          bed +
          lid +
          0.021 * gauss(w - 0.311, 0.166) * gauss(y - 4.326, 0.163) -
          0.018 * gauss(w, 0.105) * gauss(y - 4.433, 0.154) +
          0.013 * gauss(w, 0.22) * gauss(y - 4.119, 0.08)
        );
      const jowl = 0.121 + 0.45 * (4.375 - y);
      const crease = (v) => gauss(y - v + 0.23 * x * x, 0.0125);
      return (
        bed +
        lid -
        0.0041 * gauss(x, 0.312) * (crease(4.838) + 0.79 * crease(4.895) + 0.43 * crease(4.951)) -
        0.034 * gauss(w - 0.359, 0.143) * gauss(y - 4.262, 0.121) +
        0.012 * gauss(w - 0.347, 0.138) * gauss(y - 4.394, 0.085) +
        0.021 * gauss(x, 0.092) * gauss(y - 4.44, 0.161) -
        0.012 * gauss(w - jowl, 0.03) * gauss(y - 4.269, 0.084) +
        0.009 * gauss(w - jowl - 0.041, 0.04) * gauss(y - 4.278, 0.102) +
        0.017 * gauss(w - 0.207, 0.165) * gauss(y - 4.729, 0.073) -
        0.012 * gauss(w - 0.222, 0.118) * gauss(fold + 0.07, 0.025) -
        0.011 * gauss(w, 0.14) * gauss(y - 4.218, 0.041)
      );
    };
    const relief = (x, y) => {
      const [, w, d, z] = onHead(y, discipleSkull);
      return z + d * sqrt(max(0, 1 - (x / w) ** 2)) + faceDepth(x, y);
    };
    const lipTint = [];
    // Concentrate the walk mesh around the mouth and the eye slits. Use
    // a round, closed crown and under-chin even when viewed from the rear.
    surface(S, study ? 280 : 68, study ? 228 : 54, (u, v) => {
      const a = u * tau - 0.722 * sin(u * tau),
        level = 4.001 + (v < 0.64 ? 1.01 * v : 0.6464 + (0.6326 * (v - 0.64)) / 0.36),
        t0 = clamp01((level - 5.08) / 0.2),
        t1 = t0 + t0 * t0 * (1 - t0),
        y = t0 ? 5.08 + 0.2 * t1 : level,
        [, radius, deep, z] = onHead(y, discipleSkull),
        w = t0 ? 0.485 * sqrt(max(0, (1 - t1) * (1 + 0.214 * t1))) : radius,
        d = t0 ? 0.493 * sqrt(max(0, (1 - t1) * (1 + 0.163 * t1))) : deep,
        c = cos(a),
        pole = min(1, v * 54),
        x = w * sin(a) * pole,
        X = abs(x),
        t = eyeAt(X),
        q = lipAt(X),
        front = hermite(clamp01(2.8 * c)) * pole,
        depth = z + d * c * pole + faceDepth(x, y) * front;
      const shade =
        0.99 -
        0.24 * gauss(y - 4.01, 0.066) -
        front *
          (0.39 * gauss(y - 4.61, 0.084) * gauss(X - 0.221, 0.147) +
            0.31 * gauss(y - eye(t), 0.022) * sin(pi * t) +
            0.43 * gauss(y - 4.33, 0.024) * gauss(x, 0.13) +
            0.21 * gauss(y - lip(q), 0.031) * gauss(x, 0.148) +
            0.19 * gauss(y - 4.154, 0.029) * gauss(x, 0.126));
      const p = skin.col.length;
      if (q < 1 && front && abs(y - 4.22) < 0.145)
        lipTint.push([
          p,
          front * (aged ? 0.48 : 0.65) * (1 - q * q) * gauss(y - lip(q), aged ? 0.036 : 0.048),
        ]);
      return [...mapHead(x, y, depth), shade];
    });
    for (const [p, tint] of lipTint) {
      skin.col[p + 1] *= 1 - 0.74 * tint;
      skin.col[p + 2] *= 1 - 0.51 * tint;
    }
    for (const s of sides) {
      // Lobule, outer rim, concha and forked inner ridge, in one surface.
      surface(S, study ? 62 : 16, study ? 52 : 14, (u, v) => {
        const t = pi * (v - 0.5),
          a = tau * u,
          q = s * cos(t) * sin(a),
          b = sin(t),
          k = Math.hypot(q, (b - 0.21) / 0.85),
          hollow = gauss(k, 0.58),
          rim = gauss(k - 0.837, 0.158),
          fork = gauss(q - 0.31 * b, 0.19) * gauss(b - 0.27, 0.36),
          turn = hermite(clamp01(cos(a) * 2.6)) * cos(t),
          x = s * (0.562 + q * (0.108 + 0.017 * b) + 0.029 * b),
          y = 4.423 + b * (aged ? 0.243 : 0.224),
          z =
            0.063 +
            cos(t) * 0.082 * cos(a) +
            0.031 * q +
            turn * (0.032 * rim - 0.085 * hollow + 0.037 * fork);
        return [...mapHead(x, y, z), 0.92 + turn * (0.114 * rim - 0.62 * hollow + 0.19 * fork)];
      });
      // Enamel and kohl follow the carving even at the two canthi.
      const inlay = (mat, a, b, n, m, at) => {
        surface(
          mat,
          study ? 3 * n : n,
          study ? 3 * m : m,
          (u, v) => {
            const t = s < 0 ? 1 - u : u,
              x = a + t * (b - a),
              [y, bump, tint] = at(t, v);
            return [...mapHead(s * x, y, relief(x, y) + bump), tint];
          },
          false
        );
      };
      const aperture = (t) => max(0, sin(pi * t)) ** 0.81;
      const opening = aged ? 0.021 : 0.026;
      const raise = study ? 0.0037 : 0.0081;
      inlay([patina, 0xac7d47], eyeStart, eyeEnd, 26, 5, (t, v) => {
        const e = aperture(t),
          y = eye(t) + opening * (v - 0.41) * e,
          r = Math.hypot((t - 0.447) / 0.139, (y - eye(0.447) - 0.013) / 0.032),
          iris = clamp01((1.085 - r) * 6),
          pupil = clamp01((0.69 - r) * 8);
        return [
          y,
          raise + 0.0019 * e * sin(pi * v),
          (0.93 - 0.46 * v) * (1 - 0.79 * iris) * (1 - 0.75 * pupil),
        ];
      });
      inlay([dark, 0x45240e], eyeStart, eyeEnd, 26, 2, (t, v) => [
        eye(t) + (0.59 * opening + 0.007 * v - 0.0012) * aperture(t),
        raise + 0.002,
        0.57 + 0.33 * v,
      ]);
      inlay([patina, aged ? 0x81572a : 0x684220], 0.05, 0.431, 23, 3, (t, v) => [
        arc(t) + (v - 0.5) * (aged ? 0.028 : 0.022) * sin(pi * t ** 0.78),
        raise + 0.0021 * sin(pi * v),
        0.55 + 0.28 * v + 0.32 * t * t + 1.08 * (2 * v - 1) ** 2,
      ]);
      inlay([patina, 0x74401c], 0.045, 0.114, 11, 2, (t, v) => [
        4.333 + 0.012 * sin(pi * t) + 0.004 * t + 0.009 * (v - 0.5) * sin(pi * t),
        raise,
        0.53 + 0.32 * v,
      ]);
    }
    surface(
      [patina, 0x71371c],
      study ? 82 : 26,
      study ? 6 : 2,
      (u, v) => {
        const x = 0.193 * (2 * u - 1),
          y = lip(lipAt(x)) + 0.0064 * sin(pi * u) ** 0.78 * (v - 0.5);
        return [...mapHead(x, y, relief(x, y) + (study ? 0.0048 : 0.009)), 0.57 + 0.34 * v];
      },
      false
    );
  }

  function finish() {
    for (const { mat, pos, col, idx, standing: ranges } of parts) {
      if (!idx.length) continue;
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      // No texture atlas is needed for the bronze. Store the finish in the
      // spare UV channel so shading does not depend on the colour of a shadow.
      const uv = new Float32Array((pos.length / 3) * 2);
      const finish =
        mat === skin.mat ? 2 : mat === dark.mat ? 3 : mat === metal.mat ? 4 : mat === patina.mat ? 5 : 6;
      for (let j = 0; j < uv.length; j += 2) uv[j] = finish;
      geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geometry.setIndex(idx);
      geometry.computeVertexNormals();
      // Baked colour values approximate the warm bounce of the gilded surface and
      // reduce reflected light in the deeper folds. No shadow texture is needed.
      const pixels = geometry.attributes.color;
      const normals = geometry.attributes.normal;
      const falloff = (d, r) => Math.exp(-((d / r) ** 2));
      let next = 0,
        flank = 0;
      for (let i = 0; i < pixels.count; i++) {
        while (next < ranges.length && i >= ranges[next][0]) flank = ranges[next++][1];
        const x = abs(pos[3 * i]),
          y = pos[3 * i + 1],
          z = pos[3 * i + 2];
        const ny = normals.getY(i),
          nz = normals.getZ(i);

        let a = 1;
        if (flank) {
          // Shade under the collar, palms and sleeve folds in the disciple's
          // own frame. Preserve the same cast wear when it is turned inward.
          a -= 0.21 * falloff(y - 3.093, 0.079) * falloff(z - 0.134, 0.125);
          if (mat === metal.mat) {
            a -= 0.24 * falloff(y - 2.588, 0.316) * falloff(x, 0.302);
            a -= 0.15 * falloff(y - 0.504, 0.078);
          }
        } else if (mat === skin.mat) {
          if (y > 3.68) {
            a -= 0.35 * falloff(y - 3.858, 0.085);
            a -= 0.28 * falloff(y - (4.657 - 0.17 * (x / 0.56) ** 4), 0.083);
            a -= 0.18 * falloff(x - 0.5, 0.098) * falloff(y - 4.35, 0.61);
            a -= 0.12 * falloff(x - 0.212, 0.183) * falloff(y - 4.378, 0.045);
          } else {
            a -= 0.31 * falloff(y - 2.97 - 0.16 * x, 0.17) * falloff(x, 0.69);
            a -= 0.31 * falloff(y - 2.07, 0.32) * falloff(x - 0.595, 0.156);
            a -= 0.27 * falloff(x - 0.579, 0.155) * falloff(y - 3.315, 0.358);
          }
        }
        if (!flank && mat === metal.mat && y > 1.01) {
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
        let worn =
          mat === skin.mat || mat === metal.mat || mat === gold.mat
            ? wearAt(pos[i * 3], y, z, pixels.getX(i), mat === skin.mat, ny, nz)
            : 0;
        if (flank) {
          const local = pos[3 * i];
          if (mat === skin.mat) {
            const exposed =
              falloff(local + 0.207 * flank, 0.212) * falloff(y - (flank === 1 ? 3.362 : 3.303), 0.184);
            worn *= 0.87 - 0.69 * exposed;
          } else if (mat === metal.mat) {
            worn = clamp01(worn * (flank === 1 ? 1.18 : 0.92));
          }
          if (!solo) {
            const c = cos(0.34),
              s = -flank * sin(0.34);
            geometry.attributes.position.setXYZ(
              i,
              2.754 * flank + c * local + s * z,
              y,
              -0.052 - s * local + c * z
            );
            const nx = normals.getX(i);
            normals.setXYZ(i, c * nx + s * nz, ny, -s * nx + c * nz);
          }
        }
        uv[i * 2 + 1] = worn;
        pixels.setXYZ(
          i,
          pixels.getX(i) * a * (1 - 0.58 * worn),
          pixels.getY(i) * a * (0.81 + 0.19 * a) * (1 - 0.77 * worn),
          pixels.getZ(i) * a * (0.67 + 0.33 * a) * (1 - 0.82 * worn)
        );
      }
      group.add(new T.Mesh(geometry, mat));
    }
    return group;
  }
}
