import { poseGuardian } from './guardian-stance.js';
import { diadem } from './diadem.js';
// Original polychrome sculptures. The local +Z axis points out of the shrine.
// Vertices carry pigment in linear light. Index contours are shared around each
// section so highlights stay continuous at the seam of a robe or lotus petal.
import { embroider } from './embroidery.js';
import { applyFinish } from './metal.js';
import * as T from './three.module.js';
const { PI, sin, cos, abs, pow, min, max, sqrt, exp } = Math;
const tau = 2 * PI,
  V = T.Vector3;
const gold = 0xdbac5a,
  gilt = 0xb67e3e,
  amber = 0x74371f,
  earth = 0x622c1b,
  cream = 0xe5c487,
  skin = 0xf4be77,
  red = 0x752d21,
  jade = 0x28594f,
  blue = 0x354460,
  hair = 0x211b19,
  pearl = 0xfff5da,
  ink = 0x352127,
  ruby = 0x81231d;
const sides = [-1, 1];
const colors = new Map();
function color(c) {
  if (!colors.has(c)) colors.set(c, new T.Color(c));
  return colors.get(c);
}

function studio(study) {
  let fine = study;
  // Each knot oval shares its two poles. Use the saved vertices in the
  // eyelids and lips, and avoid zero-area triangles at the end of a strand.
  const pos = [],
    rgb = [],
    tri = [],
    labels = [];
  function surface(c, n, m, at, loop = true) {
    const cols = loop ? n : n + 1;
    let prev = 0,
      singular = false;
    for (let j = 0; j <= m; j++) {
      const start = pos.length / 3;
      let pole = false;
      for (let i = 0; i < cols; i++) {
        const [x, y, z, l = 1, t = c] = at(i / n, j / m);
        const col = color(t);
        pos.push(x, y, z);
        rgb.push(col.r * l, col.g * l, col.b * l);
        labels.push(t);
      }
      if (loop && (!j || j === m)) {
        pole = true;
        const first = start * 3;
        for (let k = first + 3; k < pos.length; k++)
          if (abs(pos[k] - pos[first + ((k - first) % 3)]) > 1e-8) {
            pole = false;
            break;
          }
        if (pole) {
          pos.length = rgb.length = first + 3;
          labels.length = start + 1;
        }
      }
      if (j)
        for (let i = 0; i < n; i++) {
          const q = (i + 1) % cols;
          if (!singular) tri.push(prev + i, prev + q, start + (pole ? 0 : i));
          if (!pole) tri.push(start + i, prev + (singular ? 0 : q), start + q);
        }
      prev = start;
      singular = pole;
    }
  }
  function oval(c, x, y, z, w, h = w, d = w, n = 8, m = 5, lean = 0, tilt = 0) {
    if (fine) {
      n = Math.ceil(1.6 * n);
      m = Math.ceil(1.5 * m);
    }
    surface(c, n, m, (u, v) => {
      const t = (v - 0.5) * PI,
        r = cos(t),
        X = sin(u * tau) * w * r,
        Y = sin(t) * h,
        Z = cos(u * tau) * d * r,
        s = Y * cos(tilt) + Z * sin(tilt);
      return [
        x + X * cos(lean) - s * sin(lean),
        y + X * sin(lean) + s * cos(lean),
        z + Z * cos(tilt) - Y * sin(tilt),
        0.82 + 0.18 * sin(t),
      ];
    });
  }
  // Profiles are [height, width radius, depth radius, centre z, centre x, local light].
  function form(c, profile, n = 24, shift) {
    if (fine && n !== 4) n = Math.ceil(n * 1.6);
    surface(c, n, profile.length - 1, (u, v) => {
      const [y, w, d = w, z = 0, x = 0, l = 1] = profile[Math.round(v * (profile.length - 1))];
      const a = u * tau,
        p = [x + w * sin(a), y, z + d * cos(a), l];
      return shift ? shift(p, a, v) : p;
    });
  }
  function pipe(c, list, r, n = 8, m = 6, flat = 1, folds = 0) {
    if (fine) {
      m = Math.ceil(1.6 * m);
      if (n > 1) n = Math.ceil(1.5 * n);
    }
    const points = list.map((p) => new V(...p));
    const curve = new T.CatmullRomCurve3(points);
    const frames = [];
    let b = new V(0, 0, 1);
    for (let i = 0; i <= n; i++) {
      const v = i / n,
        t = curve.getTangent(v);
      if (abs(t.dot(b)) > 0.998) b.set(0, 1, 0);
      const a = new V().crossVectors(b, t).normalize();
      b = new V().crossVectors(t, a).normalize();
      frames.push([curve.getPoint(v), a, b, typeof r === 'function' ? r(v) : r]);
    }
    surface(c, m, n, (u, v) => {
      const [p, a, b, R] = frames[Math.round(v * n)],
        // Cloth twists partway around the arm and gathers at the elbow.
        wave = folds ? sin(folds * tau * u + 2.13 * sin(3.21 * v) + v * 1.9) : 0,
        pinch = folds ? sin(tau * (v * 3.96 + 0.39 * cos(tau * u))) * sin(PI * v) ** 2 : 0,
        radius = R * (1 + 0.088 * wave + 0.059 * pinch),
        h = -sin(tau * u) * radius,
        k = cos(tau * u) * radius * flat;
      return [
        p.x + a.x * h + b.x * k,
        p.y + a.y * h + b.y * k,
        p.z + a.z * h + b.z * k,
        (0.91 + 0.09 * cos(tau * u)) * (folds ? 0.84 + 0.199 * wave + 0.065 * pinch : 1),
      ];
    });
  }
  function hoop(c, x, y, z, w, d, r, n = 19) {
    surface(c, fine ? 2 * n : n, fine ? 8 : 3, (u, v) => [
      x + (w + r * cos(tau * v)) * sin(tau * u),
      y + r * sin(tau * v),
      z + (d + r * cos(tau * v)) * cos(tau * u),
    ]);
  }
  function ring(c, x, y, z, r, w, n = 36, stretch = 1) {
    surface(c, fine ? 2 * n : n, fine ? 8 : 3, (u, v) => [
      x + (r + w * cos(tau * v)) * sin(tau * u),
      y + (r + w * cos(tau * v)) * cos(tau * u) * stretch,
      z + w * sin(tau * v),
    ]);
  }
  // Record anatomical boundaries while the components are made. Apply the
  // pose once, before computing normals and wear, in both mesh resolutions.
  const sections = [];
  function section(name) {
    sections.push([pos.length, name]);
  }
  function finish(id) {
    if (sections.length) {
      const pose = poseGuardian(Number(id[4]));
      for (const [part, [first, name]] of sections.entries()) {
        const end = sections[part + 1]?.[0] ?? pos.length;
        const transform = pose[name];
        for (let i = first; i < end; i += 3) {
          const point = transform(pos[i], pos[i + 1], pos[i + 2]);
          pos[i] = point[0];
          pos[i + 1] = point[1];
          pos[i + 2] = point[2];
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    // Tiny index ranges let validation measure the pauldron without
    // including ribbons, hands or weapons that cross the same plane.
    if (sections.length)
      geo.userData.parts = sections.map(([first, name], i) => ({
        name,
        first: first / 3,
        end: (sections[i + 1]?.[0] ?? pos.length) / 3,
      }));
    geo.setIndex(tri);
    geo.computeVertexNormals();
    const normals = geo.getAttribute('normal'),
      col = geo.getAttribute('color');
    for (let i = 0; i < col.count; i++) {
      const shade = 0.89 + 0.16 * normals.getY(i) + 0.085 * normals.getZ(i);
      col.setXYZ(i, col.getX(i) * shade, col.getY(i) * shade, col.getZ(i) * shade);
    }
    applyFinish(geo, labels, id);
    const object = new T.Group();
    object.name = id;
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    mesh.name = 'Polychrome ' + id;
    object.add(mesh);
    return object;
  }
  // Return a boundary so that a change of proportion affects a continuous
  // assembly, including both hands and the objects they support.
  const start = () => pos.length;
  function stretch(begin, base, sy, sx = 1) {
    for (let i = begin; i < pos.length; i += 3) {
      pos[i] *= sx;
      pos[i + 1] = base + sy * (pos[i + 1] - base);
    }
  }
  return {
    study,
    surface,
    oval,
    form,
    pipe,
    hoop,
    ring,
    finish,
    section,
    start,
    stretch,
    handwork() {
      fine = false;
    },
  };
}
const taper = (r) => (t) => r * pow(max(0.0001, sin(t * PI)), 0.42);
const reflect = (s, list) => list.map(([x, y, z]) => [s * x, y, z]);

function pedestal(st, w, d, king) {
  const { form, hoop, surface } = st;
  const h = king ? 0.235 : 0.505;
  form(king ? 0x544a3e : amber, [
    [0, 0, 0],
    [0, w * 0.94, d * 0.94],
    [h * 0.17, w, d],
    [h * 0.36, 0.9 * w, 0.9 * d],
    [h * 0.82, w * 0.88, d * 0.88],
    [h, w * 0.91, d * 0.91],
    [h, 0, 0],
  ]);
  hoop(gilt, 0, h * 0.17, 0, w, d, 0.023);
  hoop(gold, 0, h * 0.86, 0, w * 0.91, d * 0.91, 0.027);
  const count = king ? 12 : 19;
  for (let i = 0; i < count; i++) {
    surface(
      king ? 0xa09984 : gilt,
      7,
      6,
      (u, v) => {
        const a = (tau * (i + (u - 0.5) * 1.053 * sin(PI * v) ** 0.93)) / count;
        const b = 1 - Math.abs(2 * u - 1),
          l = 0.903 + 0.17 * sin(v * PI) * (0.37 + b * 0.73);
        return [
          sin(a) * w * l,
          (0.22 + 0.74 * v) * h,
          cos(a) * d * l,
          0.32 + b * 0.32 + v * 0.67,
          v > 0.86 ? gold : undefined,
        ];
      },
      false
    );
  }
}
export function figure(id, { study = false } = {}) {
  const st = studio(study);
  const king = /^king[0-3]$/.test(id);
  if (!king && !['maitreya', 'medicine', 'guanyin', 'manjusri'].includes(id))
    throw Error('Unknown sculpture');
  const small = king || id === 'guanyin';
  pedestal(st, small ? 1.02 : 1.55, small ? 0.76 : 1.14, king);
  if (king) guardian(st, Number(id[4]));
  else if (id === 'guanyin') whiteRobe(st);
  else seated(st, id);
  st.handwork();
  embroider(st, id);
  return st.finish(id);
}
// Local face coordinates use the temple width as a unit. The profile follows
// the jaw, cheeks, lower eyelid, brow and skull. Each figure has a different
// facial proportion and expression.
function head(st, id, x, y, z, w, h, d, paint, aspect = 0) {
  const { oval, pipe, ring, hoop } = st;
  const laugh = id === 'maitreya',
    serene = id === 'guanyin',
    fierce = id === 'guardian';
  const tone = paint || (serene ? 0xdbbb90 : skin);
  const study = st.study,
    prince = id === 'manjusri',
    mid = fierce
      ? [0.993, 0.951, 1.041, 0.976][aspect]
      : serene
        ? 0.923
        : laugh
          ? 1.035
          : prince
            ? 0.948
            : 1.008;
  // Give the head a slight inclination towards the seated visitor. Pivot about
  // the ears, keeping the jewelled crown and the base of the neck aligned.
  const inclination = fierce
    ? [0.169, 0.108, 0.187, 0.147][aspect]
    : laugh
      ? 0.148
      : serene
        ? 0.216
        : 0.214;
  // Raise one cheek into the eye and draw the opposing brow down. The
  // same small shift carries the pigment, eyelids and the roots of the
  // whiskers with the clay, fading out before it reaches the ears.
  const strain = [0.82, -1.17, 1, -0.72][aspect];
  const p = ([a, b, c]) => {
    if (fierce && c > 0.34) {
      const side = strain * a * ease(clamp((c - 0.34) * 1.93)),
        cheek = bell((abs(a) - 0.379) / 0.361, (b + 0.255) / 0.248),
        brow = bell((abs(a) - 0.309) / 0.324, (b - 0.172) / 0.194);
      b += side * (0.045 * cheek - 0.058 * brow + 0.039 * bell(a / 0.42, (b + 0.559) / 0.186));
      c += side * (0.068 * cheek + 0.044 * brow);
    }
    return [x + w * a, y + h * b - inclination * c * d, z + c * d + inclination * b * h];
  };
  function dot(c, a, b, f, i, j, k, theta = 0, n = 10, m = 6) {
    oval(c, ...p([a, b, f]), i * w, j * h, k * d, n, m, theta);
  }
  const prof = [
    [-0.96, 0.05, 0.08, 0.27],
    [-0.926, laugh ? 0.354 : prince || serene ? 0.291 : 0.322, 0.465, 0.278],
    [-0.81, (fierce ? [0.672, 0.575, 0.692, 0.634][aspect] : serene ? 0.589 : 0.62) * mid, 0.694, 0.213],
    [-0.602, (fierce ? [0.875, 0.809, 0.892, 0.844][aspect] : 0.828) * mid, 0.827, 0.135],
    [-0.392, 0.936 * mid, 0.914, 0.066],
    [-0.147, mid, 0.953, 0.01],
    [0.032, 0.968 + (mid - 0.963) * 0.63, 0.991],
    [0.232, 0.952 + (mid - 0.963) * 0.44, 0.99],
    [0.39, 0.979, 0.99, -0.03],
    [0.62, 0.9, 0.9, -0.05],
    [0.8, 0.73, 0.74, -0.09],
    [0.948, 0.46, 0.46, -0.09],
    [1.04, 0, 0, -0.12],
  ];
  // Use smooth interpolated sections, then carve the planes of the face in a
  // common depth field. The inked creases follow that same relief, including
  // when viewed in three-quarter profile.
  const rows = prof.map(([a, b, c, e = 0]) => [a, b, c, e]);
  function section(py) {
    let j = 0;
    while (j < rows.length - 2 && rows[j + 1][0] < py) j++;
    const a = rows[max(0, j - 1)],
      b = rows[j],
      c = rows[j + 1],
      d = rows[min(j + 2, rows.length - 1)];
    const dt = c[0] - b[0],
      t = min(1, max(0, (py - b[0]) / dt));
    const coord = (k) =>
      b[k] +
      (c[k] - b[k]) * t * t * (3 - 2 * t) +
      dt *
        t *
        (1 - t) *
        (((1 - t) * (c[k] - a[k])) / (c[0] - a[0]) - (t * (d[k] - b[k])) / (d[0] - b[0]));
    return [coord(1), coord(2), coord(3)];
  }
  const bell = (x, y) => exp(-x * x - y * y);
  const clamp = (a) => min(1, max(0, a));
  const ease = (a) => a * a * (3 - 2 * a);
  // Level off the derivative at the seam of two mirrored forms. A hard
  // absolute value leaves an oblique highlight down the centre of the nose.
  const rounded = (a) => (a >= 0.05 ? a : 0.025 + 10 * a * a);
  // Canthus and the sloping orbital rim are independent of the iris.
  // Keep the arch broad, with a small descending return at the temple.
  const slope = [0.038, 0.069, 0.031, 0.025][aspect],
    span = [0.129, 0.14, 0.154, 0.109][aspect],
    lidA = fierce ? [0.179, 0.199, 0.173, 0.184][aspect] : laugh ? 0.148 : 0.169,
    lidB = fierce
      ? [0.642, 0.629, 0.618, 0.658][aspect]
      : laugh
        ? 0.703
        : serene
          ? 0.663
          : prince
            ? 0.672
            : 0.686,
    opening = serene ? 0.026 : prince ? 0.034 : 0.03;
  // A short descending tear duct gives way to a rounded outer canthus.
  const axis = (u) =>
    -0.048 +
    u * slope +
    0.012 * sin(PI * u) -
    0.003 * sin(2 * PI * u) -
    0.019 * (1 - u) ** 6 -
    0.009 * u ** 5;
  const arc = (u) => pow(max(0, sin(PI * u)), [0.69, 0.72, 0.62, 0.77][aspect]);
  const lid = (u) => axis(u) + (0.477 + 0.068 * cos(PI * u)) * span * arc(u);
  const lowerLid = (u) => axis(u) - (0.523 + 0.098 * sin(PI * 2 * u)) * span * arc(u);
  const lash = (px) => {
    const u = clamp((px - lidA) / (lidB - lidA));
    if (fierce) return lid(u);
    if (laugh) return -0.021 + 0.032 * u + 0.038 * sin(u * PI) + 0.004 * sin(2 * PI * u);
    return (
      -0.039 +
      (serene ? 0.031 : prince ? 0.038 : 0.022) * u -
      (prince ? 0.023 : 0.027) * sin(u * PI) +
      0.006 * sin(2 * PI * u)
    );
  };
  const brow = (u) => {
    if (fierce)
      return (
        [0.051, 0.034, 0.041, 0.073][aspect] +
        [0.141, 0.192, 0.152, 0.105][aspect] * u +
        [0.091, 0.089, 0.099, 0.046][aspect] * sin(PI * u) -
        0.015 * sin(2 * PI * u) +
        [0.046, 0.081, 0.007, 0.074][aspect] * u ** 5
      );
    return (
      (laugh ? 0.137 : prince ? 0.151 : 0.141) +
      (serene ? 0.071 : laugh ? 0.046 : 0.074) * sin(u * PI) +
      (laugh ? 0.035 : 0.059) * u -
      (serene ? 0.073 : 0.061) * u ** 3
    );
  };
  const extent = fierce
    ? [0.342, 0.291, 0.369, 0.357][aspect]
    : serene
      ? 0.289
      : prince
        ? 0.299
        : laugh
          ? 0.401
          : 0.318;
  const crease = (a) => {
    const t = min(1, abs(a) / extent);
    if (laugh) return -0.52 + 0.087 * t ** 2 + 0.006 * sin(PI * t) ** 2;
    if (fierce)
      return (
        [-0.568, -0.575, -0.563, -0.558][aspect] -
        [0.027, 0.061, 0.016, 0.047][aspect] * t * t +
        0.009 * sin(PI * t) ** 2
      );
    return (
      (prince ? -0.514 : serene ? -0.521 : -0.538) +
      (serene ? 0.021 : prince ? 0.016 : 0.012) * t ** 2 +
      0.0035 * bell((t - 0.347) / 0.248, 0) -
      0.003 * bell(t / 0.276, 0)
    );
  };
  const noseWidth = laugh
    ? 1.123
    : fierce
      ? [1.114, 0.965, 1.225, 1.055][aspect]
      : serene
        ? 0.883
        : prince
          ? 0.912
          : 1.014;
  function model(px, py) {
    const a = rounded(px),
      g = (cx, cy, sx, sy) => bell(((cx ? a : px) - cx) / sx, (py - cy) / sy),
      t = clamp((px - lidA) / (lidB - lidA)),
      almond = ease(clamp(sin(PI * t) * 1.44)),
      eye = py - lash(px),
      arch = brow(clamp((a - 0.092) / 0.74));
    // A single brow ridge shades the orbit. The lid rolls over the eyeball
    // into a tapered crease. The smiling cheek raises the inferior margin.
    const socket = g(0.412, 0.042, 0.349, 0.184),
      archPlane = g(0.39, arch + 0.019, 0.389, 0.136),
      rim = py - (fierce ? lowerLid(t) : lash(px) - opening * sin(t * PI)),
      lidRoll = almond * bell((eye - 0.042) / 0.061, 0),
      incised = almond * bell((eye - 0.094 - 0.019 * sin(PI * t)) / 0.026, 0),
      bag = almond * bell((rim + 0.039) / 0.04, 0),
      valley = g(0.416, -0.161 + 0.79 * (a - 0.384) ** 2, 0.278, 0.039),
      glabella = g(0.103 + 0.24 * (py - 0.141), 0.172, 0.053, 0.141),
      furrow = g(0.044 + 0.164 * (py - 0.11), 0.201, 0.028, 0.099),
      temple = g(0.79, 0.022, 0.139, 0.138),
      eyes =
        (fierce ? 0.216 : laugh ? 0.093 : 0.085) * archPlane +
        (fierce ? 0.039 : 0.016) * g(0.362, arch, 0.311, 0.068) +
        0.041 * g(0, 0.216, 0.192, 0.214) -
        (fierce ? 0.235 : 0.133) * socket -
        0.026 * g(0.162, 0.032, 0.081, 0.129) +
        (fierce ? 0.233 : laugh ? 0.117 : 0.149) * g(0.412, 0.012, 0.241, 0.157) +
        (laugh ? 0.02 : fierce ? 0.061 : 0.031) * lidRoll -
        (fierce ? 0.042 : 0.009) * incised +
        (fierce ? 0.026 : laugh ? 0.034 : 0.009) * bag -
        (fierce ? 0.015 : laugh ? 0.013 : 0.004) * valley -
        (fierce ? 0.049 : 0.013) * temple -
        (laugh ? 0.038 : 0.012) * almond * bell(eye / 0.028, 0) +
        (fierce ? 0.099 * glabella - 0.035 * furrow : 0);
    // Zygomatic arch, hollow beneath it, jaw angle and the plane from
    // the wing of the nose to the mouth are built into the same skin.
    const cheek = g(0.516, laugh ? -0.179 : -0.242, 0.358, laugh ? 0.222 : 0.258),
      malar = g(0.633, -0.217 + (a - 0.55) * 0.263, 0.235, 0.132),
      foldX =
        (laugh ? 0.252 : fierce ? 0.268 : 0.223) -
        (laugh ? 0.99 : fierce ? 0.717 : 0.592) * (py + 0.303) -
        0.78 * (py + 0.388) ** 2,
      fold = g(foldX, -0.425, 0.043, 0.158),
      pad = g(foldX + 0.095, -0.419, 0.108, 0.18),
      dimple = g(extent, crease(extent), 0.064, 0.055),
      jaw =
        (laugh ? 0.163 : fierce ? [0.147, 0.134, 0.17, 0.119][aspect] : serene ? 0.088 : 0.114) * cheek +
        (fierce ? [0.139, 0.178, 0.119, 0.164][aspect] : 0.021) * malar +
        (laugh ? 0.086 : fierce ? 0.016 : 0.059) * g(0.545, -0.483, 0.296, 0.212) +
        (fierce ? 0.091 * g(0.711, -0.589, 0.209, 0.163) - 0.038 * g(0.659, -0.414, 0.18, 0.138) : 0) +
        (laugh ? 0.076 : fierce ? 0.124 : 0.093) * g(0, -0.498, 0.419, 0.209) +
        (serene ? 0.095 : fierce ? 0.126 : 0.111) * g(0, -0.777, 0.357, 0.134) -
        (laugh || fierce ? 0.027 : 0.012) * dimple -
        (laugh ? 0.03 : fierce ? 0.031 : 0.007) * fold +
        (fierce ? 0.052 : laugh ? 0.024 : 0.01) * pad;
    // Broaden the bridge towards the brow and soften the undercut of the
    // tip. Set the nares between the alae and the turned-out columella.
    const nx = px / noseWidth,
      bridge = bell(
        nx / (0.15 + 0.087 * g(0, 0.18, 1, 0.197) + 0.045 * g(0, -0.257, 1, 0.09)),
        (py + 0.077) / 0.316
      ),
      naris = bell(
        (a / noseWidth - 0.128) / 0.052,
        (py + 0.338 - 0.18 * (a / noseWidth - 0.128)) / 0.029
      ),
      nose =
        (laugh ? 0.148 : fierce ? [0.246, 0.279, 0.216, 0.269][aspect] : 0.163) * bridge +
        0.042 * g(0, -0.154, 0.113, 0.206) +
        (fierce ? [0.231, 0.274, 0.216, 0.238][aspect] : 0.126) *
          bell(nx / 0.147, (py + 0.262) / 0.105) +
        0.038 * g(0, -0.329, 0.075, 0.057) +
        (fierce ? 0.191 : 0.088) * g(0.162 * noseWidth, -0.293, 0.089 * noseWidth, 0.084) -
        (fierce ? 0.057 : 0.031) * naris -
        0.023 * g(0.245 * noseWidth, -0.298, 0.048, 0.068) +
        0.013 * g(0.063, -0.418, 0.041, 0.069) -
        0.011 * g(0, -0.378, 0.179, 0.041);
    const q = clamp(px / extent),
      line = py - crease(px),
      bow = bell((q - 0.324) / 0.235, 0),
      roll = ease(clamp((1 - q * q) * 1.47)),
      lower = g(0, laugh ? -0.669 : fierce ? -0.669 : -0.636, 0.199, 0.053),
      lips =
        roll *
          (0.038 * bell((line - 0.034 - 0.008 * bow) / 0.048, 0) +
            0.05 * bell((line + (laugh ? 0.071 * (1 - q * q) : 0.036)) / 0.049, 0) -
            (laugh ? 0.028 : 0.019) * bell((line + (laugh ? 0.021 : 0)) / 0.027, 0)) -
        0.018 * lower;
    // Two fine ripples below each socket continue in the direction
    // of the zygoma. At the temple the folds split around the bony rim.
    const tail = a - lidB;
    const lines =
      fierce || laugh
        ? g(0.707, lash(lidB) + 0.024 + 0.23 * tail, 0.108, 0.017) +
          g(0.698, lash(lidB) - 0.025 - 0.24 * tail, 0.111, 0.015)
        : 0;
    let relief = 0,
      patina = 0;
    if (fierce) {
      // Split the pressure at the root of the nose into two oblique
      // ridges. Short transverse folds break against the raised brow.
      const corrugator = 0.137 + 0.47 * (py - 0.193),
        forehead = 0.338 + 0.152 * a + 0.012 * sin(a * 19 + aspect),
        split = g(corrugator, 0.289, 0.027, 0.121),
        pinch = g(0, 0.097 - 1.41 * a * a, 0.095, 0.021),
        wrinkle = g(0, forehead, 0.311, 0.018) + 0.76 * g(0, forehead + 0.064, 0.258, 0.016);
      relief +=
        0.066 * g(corrugator + 0.073, 0.249, 0.083, 0.123) -
        0.033 * split -
        0.023 * pinch -
        0.012 * wrinkle +
        0.022 * g(0, forehead - 0.034, 0.302, 0.032) +
        0.032 * g(0.221, arch - 0.041, 0.099, 0.072);
      // Lower orbital roll flows over the malar plane. The flared wing
      // of the nose pushes into a wedge above the clenched jaw.
      const sweep = -0.205 + 0.97 * (a - 0.369) ** 2,
        trough = g(0.409, sweep - 0.031, 0.239, 0.021),
        ala = g(0.216 * noseWidth - 0.51 * (py + 0.266), -0.251, 0.032, 0.085),
        bite = [0.102, 0.073, 0.136, 0.087][aspect],
        jawLine = 0.733 + 0.244 * (py + 0.445);
      relief +=
        0.013 * g(0.383, sweep, 0.232, 0.038) -
        0.008 * trough +
        0.043 * g(0.326, -0.262 + 0.325 * (a - 0.28), 0.158, 0.146) -
        0.023 * ala +
        0.029 * pad -
        0.013 * fold +
        bite * g(jawLine, -0.449, 0.143, 0.177) -
        0.021 * g(jawLine - 0.15, -0.434, 0.074, 0.148) +
        0.041 * g(0.293, -0.535 + (a - 0.219) * 0.224, 0.11, 0.127) +
        0.029 * g(0, crease(px) - 0.034, 0.202, 0.036) -
        0.022 * roll * bell(line / 0.018, 0) -
        0.028 * lower;
      // Plane the nasal root into the forehead and soften the round tip.
      // The curved ridge below the eye terminates in the upper cheek.
      const tearLine = -0.177 + 0.41 * (a - 0.46) ** 2 - 0.041 * sin(t * PI);
      const muzzle = -0.421 - 0.43 * a;
      relief +=
        0.069 * g(0, -0.034, 0.171, 0.201) +
        0.034 * g(0, -0.269, 0.139, 0.134) -
        0.035 * g(0.212 * noseWidth, -0.172, 0.061, 0.146) +
        0.031 * g(0.157 * noseWidth, -0.316, 0.092, 0.073) -
        0.022 * g(0, -0.372, 0.154, 0.043) +
        0.028 * g(0.567, tearLine + 0.053, 0.17, 0.081) -
        0.011 * g(0.54, tearLine, 0.176, 0.023) +
        0.028 * g(0.174, muzzle, 0.206, 0.121) +
        0.022 * g(0.099, -0.267, 0.094, 0.089) +
        0.014 * g(0.61, -0.501, 0.185, 0.112) -
        0.011 * g(0.57, -0.355 + 0.227 * (0.57 - a), 0.213, 0.026) -
        0.018 * g(0.02, -0.432, 0.044, 0.064);
      patina =
        0.068 * (split + wrinkle + pinch + trough) +
        0.11 * g(0.419, lash(a) + 0.022, 0.274, 0.054) +
        0.082 * (ala + fold) +
        0.048 * furrow;
    }
    const shade =
      0.967 -
      (fierce ? 0.539 : 0.207) * socket -
      0.107 * lines -
      0.155 * incised -
      0.069 * valley -
      0.084 * temple +
      0.052 * malar -
      0.122 * dimple +
      0.033 * archPlane +
      0.038 * cheek -
      0.329 * naris -
      0.13 * g(0, -0.359, 0.196, 0.042) -
      0.088 * lower -
      0.145 * px * px -
      (laugh || fierce ? 0.108 : 0.032) * fold;
    const tint = study && fierce && aspect === 2 ? max(0.455, shade - patina) : shade - patina;
    return [eyes + jaw + nose + lips + relief - 0.011 * lines, tint];
  }
  function front(px, py) {
    const [r, d, z] = section(py),
      f = sqrt(max(0, 1 - (px / r) ** 2));
    return z + f * (d + model(abs(px), py)[0]);
  }
  // More azimuth samples at the nose and cheeks, wider spacing at the nape.
  st.surface(tone, study ? 312 : fierce ? 72 : 100, study ? 248 : fierce ? 48 : 70, (u, v) => {
    let a = PI * (2 * u - 1);
    a -= 0.749 * sin(a) - 0.051 * sin(2 * a);
    const py = -0.96 + 2 * v + 0.107 * sin(2 * PI * v + 0.72) - 0.107 * sin(0.72);
    const [r, depth, z0] = section(py),
      px = sin(a) * r,
      f = max(0, cos(a));
    const [offset, tint] = model(abs(px), py);
    let pos = p([px, py, z0 + depth * cos(a) + offset * f]);
    return [...pos, 0.68 + (tint - 0.68) * f];
  });
  // Contours use an arched cross section with tapered ends to avoid a
  // cylindrical or floating line at either corner of the eye.
  function stroke(s, col, from, to, ordinate, width, height = 0.018, lift = 0.012, n = 22) {
    st.surface(
      col,
      study ? 3 * n : n,
      study ? 7 : 3,
      (u, v) => {
        if (s < 0) u = 1 - u;
        const a = from + (to - from) * u,
          taper = pow(max(0, sin(PI * u)), 0.65);
        const b =
          ordinate(u, a) + (v - 0.5) * 2 * width * taper * (ordinate === brow ? 1.35 - 0.86 * u : 1);
        const f = front(a, b) + (study ? 0.26 : 1) * lift + height * sin(PI * v) * taper;
        return [...p([s * a, b, f]), 0.72 + 0.28 * v];
      },
      false
    );
  }
  for (const s of sides) {
    // The rolled helix, bowl of the concha and lengthened lobe share a skin.
    // In the last quarter the cartilage gives way to a rounded fleshy pad.
    st.surface(tone, study ? 88 : 23, study ? 72 : 20, (u, v) => {
      const az = s * tau * u,
        t = (v - 0.5) * PI,
        q = sin(t),
        a = sin(az),
        r = cos(t),
        f = max(0, cos(az)),
        fold = bell((a - 0.46 + 0.17 * q) / 0.207, (q - 0.297) / 0.395),
        recess = bell((a - 0.127) / 0.43, (q - 0.26) / 0.438),
        helix = bell((sqrt(a * a + q * q) - 0.868) / 0.164, (q - 0.27) / 0.835),
        pad = bell((a - 0.19) / 0.64, (q + 0.692) / 0.38),
        tragus = bell((a + 0.31) / 0.242, (q - 0.046) / 0.206);
      const X = 0.944 + 0.096 * q + (0.172 + 0.014 * q + 0.019 * pad) * a * r,
        Y = -0.284 + 0.466 * q + 0.043 * a * r,
        Z =
          -0.027 +
          0.141 * cos(az) * r +
          r * f * (0.093 * helix + 0.052 * fold + 0.063 * tragus - 0.094 * recess + 0.044 * pad);
      return [
        ...p([s * X, Y, Z]),
        0.798 + r * f * (0.165 * helix + 0.174 * fold + 0.129 * pad - 0.533 * recess),
      ];
    });
    if (serene || fierce || id === 'manjusri') {
      ring(gold, x + s * 0.91 * w, y - 0.736 * h, z + 0.134 * d, 0.149 * w, 0.024 * w, 19, 1.43);
      ring(gilt, x + s * 0.91 * w, y - 0.733 * h, z + 0.129 * d, 0.12 * w, 0.019 * w, 16, 1.42);
      dot(ruby, s * 0.902, -0.573, 0.149, 0.059, 0.068, 0.048);
      oval(jade, x + s * 0.91 * w, y - 0.954 * h, z + 0.134 * d, 0.044 * w, 0.071 * h, 0.044 * d, 6, 4);
    }
    if (fierce) {
      // A shadow from the upper lid traverses both sclera and iris.
      // Clip the iris on both sides instead of showing a complete disc.
      st.surface(
        0xffdda5,
        study ? 78 : 26,
        study ? 31 : 10,
        (u, v) => {
          if (s < 0) u = 1 - u;
          const a = lidA + (lidB - lidA) * u,
            b = lowerLid(u) * (1 - v) + lid(u) * v;
          const bulge = arc(u) * sin(PI * v);
          const gaze = [0.494, 0.517, 0.477, 0.484][aspect] + s * [0.037, -0.059, 0.053, -0.036][aspect],
            dx = (s * (u - gaze)) / 0.232,
            dy = (b - axis(0.5) + [0.006, -0.006, 0.002, 0.009][aspect]) / 0.088,
            distance = dx * dx + dy * dy,
            glint = study ? bell((dx + 0.262) / 0.112, (dy - 0.137) / 0.102) : 0;
          const iris =
            distance < 0.41 || (distance > 0.79 && distance < 1)
              ? 0x241919
              : distance < 1
                ? 0x583427
                : undefined;
          const glass = iris
            ? 0.587 - 0.336 * v + 0.108 * cos(12 * distance) + 0.046 * sin(23 * dx + 17 * dy)
            : (0.127 - 0.086 * v + 0.063 * bulge) * (0.44 + 0.56 * arc(u));
          return [
            ...p([s * a, b, front(a, b) + (study ? 0.004 : 0.014) + 0.013 * bulge]),
            glass + 0.25 * glint,
            glint > 0.255 ? 0xc59e69 : iris,
          ];
        },
        false
      );
      stroke(s, 0x34231d, lidA, lidB, lid, 0.013, 0.009, 0.019, 18);
      stroke(s, earth, lidA, lidB, lowerLid, 0.005, 0.004, 0.014, 15);
      if (study) {
        // Expose the rolled skin edge against the enamel and tuck it
        // back into the socket at the corners and in the upper sulcus.
        for (const dir of [1, -1]) {
          st.surface(
            tone,
            78,
            12,
            (u, v) => {
              if (s < 0) u = 1 - u;
              if (dir < 0) v = 1 - v;
              const a = lidA + (lidB - lidA) * u,
                t = arc(u),
                b = (dir > 0 ? lid(u) : lowerLid(u)) + dir * t * (dir > 0 ? 0.072 : 0.049) * (v - 0.028),
                f =
                  front(a, b) +
                  t * (0.022 * (1 - v) ** 2 + (dir > 0 ? 0.026 : 0.016) * sin(PI * v) * (1 - v) ** 0.4) -
                  0.003;
              // Retain enough blue in the red clay for the cheek wash below the lid.
              const tint = 0.217 + 0.481 * v + 0.172 * sin(PI * v);
              return [...p([s * a, b, f]), aspect === 2 ? max(0.455, tint) : tint];
            },
            false
          );
        }
      }
      // Taper each stroke into the forehead and upper lip. The brow fans
      // towards the temple, while the moustache turns down into the cheeks.
      for (const lip of [false, true]) {
        const turn = [0.145, 0.23, 0.119, 0.252][aspect];
        const hue = [0x40302a, 0x322b26, 0x3a2820, 0x38312a][aspect];
        function filament(u, t, lift) {
          const v = (t + 1) / 2,
            bow = sin(PI * u),
            rim = pow(max(0, sin(PI * v)), 0.61),
            // The graver lifts at different points along the edge. Avoid
            // an unnaturally straight line across the roots of the hairs.
            fan = t + 0.21 * u + (lip ? 0.22 : -0.22) * sin(PI * u) + 0.086 * sin(7 * u + 3 * t + s),
            group = sin(PI * 3.7 * fan + 0.73 * cos(10 * fan + s)),
            line = sin(PI * 10.8 * fan + 0.53 * sin(13 * fan + 4 * u)),
            crest = study ? 0.53 * group + 0.47 * line : 0.16 * group,
            blend = pow(max(0, bow), 0.443) * (1.38 - 0.91 * u),
            a = lip
              ? 0.011 + (0.693 + 0.047 * s * turn) * u + 0.058 * t * u + 0.034 * sin(PI * u)
              : 0.049 + ([0.718, 0.753, 0.742, 0.708][aspect] + 0.009 * s) * u + 0.033 * t * u * bow,
            arc = lip
              ? -0.454 -
                0.107 * u -
                turn * u ** 2 +
                (0.017 + 0.007 * s) * sin(2 * PI * u) +
                [0.108, 0.069, 0.123, 0.083][aspect] * u ** 4
              : brow(u) + 0.011 * s * bow + 0.009 * sin(12 * u + s) * bow + 0.016 * u ** 5,
            b =
              arc +
              (t + 0.031 * crest + 0.051 * sin(23 * u + 1.3 * t + s)) *
                blend *
                (lip ? 0.045 + 0.096 * u : [0.066, 0.081, 0.074, 0.091][aspect]),
            tuft = (lip ? 0.058 : 0.042) * blend * rim * (1 + 0.124 * crest),
            roots = clamp(1 - u / 0.209) ** 1.7,
            depth =
              front(a, b) +
              (study ? 0.002 : 0.016) +
              (1 - 0.76 * roots) * tuft +
              (lip ? 0.146 * u ** 2 * rim * blend : 0),
            tint = (1.21 + 0.631 * crest + 0.166 * t) * (1 + 0.45 * roots + 0.348 * (1 - rim)),
            dye =
              study && !lift && roots + 0.211 * crest > 0.48
                ? [0x745745, 0x45403a, 0x603b2c, 0x524934][aspect]
                : hue;
          return [...p([s * a, b, depth + lift]), tint, dye];
        }
        st.surface(
          hue,
          study ? 84 : 17,
          study ? 49 : 5,
          (u, v) => filament(s < 0 ? 1 - u : u, 2 * v - 1, 0),
          false
        );
        if (study) {
          // Overlapping wisps at the outer margin join the incisions in
          // the relief. They run diagonally across the grain at the root.
          for (let i = 0; i < 29; i++) {
            const r = i < 24 ? (i + 1) / 25 : 0.026 * (i - 24) + 0.003,
              dir = i % 3 ? 1 : -1,
              base = max(0, r * 0.683 + 0.019 * sin(i * 1.2)),
              offset = 0.14 + 0.168 * sin(i * 1.87 + s) ** 2,
              high = 1.157 + 0.182 * cos(5.36 * i + s),
              fade = 0.61 + 0.27 * sin(i * 1.51);
            st.surface(
              i % 4 ? hue : 0x544335,
              22,
              3,
              (u, v) => {
                if (s < 0) u = 1 - u;
                const rise = sin(PI * u),
                  q = lip ? 1 - u : u,
                  inner = i < 24 ? fade : 0.032 * (i - 23),
                  t = dir * (inner + q * (high - inner)) + (2 * v - 1) * 0.081 * rise ** 0.54,
                  c = filament(base + offset * u, t, 0.0004 + 0.005 * rise * sin(PI * v));
                c.pop();
                c[3] = 0.66 + 0.63 * sin(PI * v) + 0.175 * sin(i * 2.2);
                return c;
              },
              false
            );
          }
        }
      }
      // Wrap the sideburn around the changing radius of the skull. This
      // also tucks the side of the beard underneath the tip of the hair.
      st.surface(
        0x312825,
        study ? 29 : 5,
        study ? 42 : 8,
        (u, v) => {
          if (s < 0) u = 1 - u;
          const py = -0.694 + 1.082 * v,
            [r] = section(py),
            arc =
              1.094 +
              0.258 * v +
              0.046 * sin(v * PI) +
              (u - 0.5) * (0.411 - 0.115 * v + 0.034 * cos(5 * v)) +
              0.021 * sin(8 * v + s),
            px = r * sin(arc),
            stripe = 0.64 * sin(tau * 6 * u + 3 * v) + 0.29 * sin(2 * tau * 5 * u + 2 * v),
            swell = sin(PI * v) ** 0.55 * sin(PI * u) ** 0.62 * (0.047 + 0.009 * stripe);
          return [
            ...p([s * (px + 0.76 * swell), py, front(px, py) + 0.003 + swell]),
            0.97 + 0.37 * stripe,
          ];
        },
        false
      );
    } else {
      // A lowered gaze. An almond-shaped field of warm enamel surrounds
      // a clipped dark iris. Both follow the surface as it turns away.
      if (!laugh) {
        st.surface(
          0xe9c797,
          study ? 86 : 34,
          study ? 22 : 7,
          (u, v) => {
            if (s < 0) u = 1 - u;
            const a = lidA + (lidB - lidA) * u,
              edge = sin(PI * u),
              b = lash(a) - opening * (1 - v) * edge;
            const gaze = prince ? 0.482 : serene ? 0.464 : 0.471;
            const t = (u - gaze) * (serene ? 5.05 : 4.86);
            const center = lash(lidA + (lidB - lidA) * gaze) + 0.033;
            const iris = t * t + ((b - center) / 0.078) ** 2;
            const pigment = iris < 0.501 ? 0x221819 : iris < 1 ? 0x573329 : undefined;
            return [
              ...p([s * a, b, front(a, b) + (study ? 0.003 : 0.01) + 0.006 * edge * sin(v * PI)]),
              pigment ? 0.67 - 0.238 * v : 0.301 - 0.147 * v,
              pigment,
            ];
          },
          false
        );
      }
      // Let the metallic relief describe the eyelids. Keep only a fine
      // painted edge against the iris, without concentric raised outlines.
      stroke(
        s,
        laugh ? 0x5d3826 : 0x513830,
        lidA,
        lidB,
        (u, a) => lash(a),
        laugh ? 0.011 : 0.0055,
        0.006,
        0.013
      );
      stroke(
        s,
        laugh ? 0x765237 : 0x573b2b,
        0.094,
        0.822,
        brow,
        serene ? 0.014 : prince ? 0.016 : laugh ? 0.018 : 0.019,
        0.006,
        0.009,
        28
      );
    }
    stroke(
      s,
      earth,
      0.061 * noseWidth,
      0.174 * noseWidth,
      (u) => -0.351 + 0.022 * u + 0.007 * sin(PI * u),
      0.007,
      0.002,
      0.009,
      10
    );
  }
  if (fierce) {
    // The upper boundary travels from the groove below the lip towards
    // the ear. Carve the mantle and its hanging ends in one common field.
    const tone = [0x3d3029, 0x302927, 0x35271f, 0x40352b][aspect],
      length = [0.182, 0.381, 0.119, 0.314][aspect],
      drift = [0.019, -0.06, 0.027, -0.039][aspect],
      width = [0.895, 0.837, 1.058, 0.696][aspect];
    function fall(a, v) {
      const q = abs(a),
        arch = sin(v * PI),
        phase = a * 6.9 + aspect * 1.09,
        throat =
          -0.772 +
          0.108 * bell(q / 0.151, 0) -
          0.031 * bell((q - 0.231) / 0.127, 0) +
          0.592 * q * q +
          0.303 * q ** 6.3 +
          0.012 * sin(24 * a + aspect) +
          0.007 * sin(64 * a + aspect) -
          [0.023, 0.003, 0.051, 0.026][aspect] * (1 - q),
        start = 0.967 * sin(1.342 * a),
        root = p([start, throat, front(start, throat)]),
        spread = 1 - (1 - width) * v - 0.276 * v * v,
        sweep = drift * v * v + (0.005 + 0.036 * length) * sin(phase + 6 * v) * arch,
        curl = v ** 4 * (0.008 * sin(phase * 1.45) + 0.012 * cos(phase)),
        X = root[0] * spread + sweep + curl,
        Y =
          root[1] * (1 - v) ** 2 +
          (2.588 + 0.082 * q) * v * (1 - v) +
          (2.607 - length + (0.075 + 0.39 * length) * q ** 2.18 + 0.009 * sin(phase * 1.91)) * v,
        Z =
          root[2] * (1 - v) ** 2 +
          (0.377 + 0.486 * length - 0.219 * q * q) * (1 - (1 - v) ** 2) +
          0.019 * sin(phase + 8 * v) * v * v +
          0.021 * v ** 4;
      return [X, Y, Z];
    }
    function locks(a, v, layer) {
      // Cut irregular channels along the flowing locks. Secondary incisions
      // follow their parent curve and disappear into the shadow at the ends.
      const [X, Y, Z] = fall(a, v),
        flow = a + 0.049 * sin(6 * a + 5.2 * v + aspect) + 0.022 * cos(9 * v + 3 * a),
        wave = cos(PI * 9.7 * flow),
        rib = sin(PI * 26 * flow + 1.28 * cos(19 * flow - 1.3 * v)),
        strand = cos(PI * 62 * flow + 0.87 * sin(29 * flow + 2.7 * v)),
        tint = (0.91 + 0.298 * wave + 0.224 * rib + 0.309 * strand) * (1 + 0.21 * clamp(1 - v * 8)),
        edge = pow(max(0, 1 - a * a), 0.32),
        crest = edge * min(1, 0.012 + 6.8 * v) * (1 - v ** 3.81) ** 0.74,
        depth = (0.044 + 0.012 * wave + 0.004 * rib + 0.0027 * strand) * crest;
      return [
        X,
        Y,
        Z + depth * layer,
        tint,
        study && v < 0.018 + 0.017 * strand ? [0x674e39, 0x474038, 0x623e31, 0x524835][aspect] : tone,
      ];
    }
    st.surface(tone, study ? 344 : 24, study ? 52 : 13, (u, v) => locks(1 - 2 * u, v, 1), false);
    st.surface(tone, study ? 104 : 16, study ? 25 : 8, (u, v) => locks(2 * u - 1, v, -1.37), false);
    // A few smaller locks break away from the mass at the chin and
    // along the turn of the jaw, then curl back towards the breastplate.
    const n = [13, 11, 15, 12][aspect];
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.49 + 0.195 * sin(7 * j + aspect)) / n) * 2 - 1,
        wave = 1.72 * j + aspect,
        sweep = sin(wave) * 0.018 + drift * 0.34,
        start = 0.018 + 0.095 * (1 + cos(4.3 * j)),
        tail = 0.014 + (0.039 + length * 0.19) * (1 - a * a) * (0.5 + 0.5 * sin(wave * 3)),
        finish = 0.018 + 0.026 * cos(wave);
      surfaceLock(a, wave, sweep, start, tail, finish);
    }
    function surfaceLock(a, phase, sweep, root, tail, finish) {
      st.surface(tone, study ? 31 : 5, study ? 42 : 7, (u, v) => {
        const v0 = v * (1 - root) + root,
          t = -tau * u + 2.8 * v + phase,
          [x, y, z] = fall(a + 0.006 * sin(phase + 8 * v), v0),
          groove = sin(5 * t + 8 * v) + 0.71 * cos(9 * t + 7 * v),
          width =
            (0.025 + 0.005 * sin(phase)) *
            sin(v * PI) ** 0.63 *
            (1.27 - 0.62 * v) *
            (1 + 0.109 * groove),
          drift = sweep * v ** 3 + 0.007 * sin(9 * v + phase) * sin(v * PI);
        return [
          x + drift + width * sin(t),
          y - tail * v ** 3 + 0.016 * v ** 9,
          z + 0.045 * sin(PI * v) + 0.923 * width * cos(t) + finish * v ** 3,
          0.96 + 0.426 * groove + 0.115 * sin(phase),
        ];
      });
    }
  }
  if (!laugh && !fierce) {
    dot(gold, 0, 0.284, front(0, 0.284), 0.04, 0.041, 0.022);
    dot(id === 'medicine' ? cream : ruby, 0, 0.284, front(0, 0.284) + 0.019, 0.029, 0.03, 0.016);
  }
  if (laugh) {
    const smile = (col, half, bottom, top, rise) => {
      st.surface(
        col,
        study ? 92 : 32,
        study ? 12 : 5,
        (u, v) => {
          const ax = u * 2 - 1,
            a = half * ax;
          const b = crease(a) + ((1 - v) * bottom + v * top) * (1 - ax * ax);
          return [
            ...p([a, b, front(a, b) + (study ? 0.003 : 0.011) + rise * sin(PI * v) * (1 - ax * ax)]),
            (0.78 + 0.22 * sin(PI * v)) * (1 - 0.59 * ax * ax),
          ];
        },
        false
      );
    };
    smile(0x532015, extent, -0.049, 0.012, 0.003);
    smile(0xcba469, 0.296, -0.014, 0.009, 0.008);
    smile(0xb67850, extent, -0.091, -0.048, 0.006);
    smile(0xa06039, extent, 0.009, 0.048, 0.006);
  } else {
    for (const [col, dir] of [
      [serene ? 0x9d6652 : fierce ? 0x6f4330 : 0x955431, 1],
      [serene ? 0xbd856a : fierce ? 0x895537 : 0xad7048, -1],
    ]) {
      st.surface(
        col,
        study ? 92 : 32,
        study ? 14 : 6,
        (u, v) => {
          if (dir < 0) v = 1 - v;
          const a = extent * (u * 2 - 1),
            q = abs(2 * u - 1),
            c = crease(a);
          const depth = dir > 0 ? 0.034 + 0.011 * bell((q - 0.292) / 0.264, 0) : 0.05;
          const b = c + dir * depth * v * (1 - q * q);
          return [
            ...p([a, b, front(a, b) + (study ? 0.003 : 0.009) + 0.006 * sin(v * PI) * (1 - q * q)]),
            0.747 + 0.173 * sin(v * PI) + v * 0.069 - dir * 0.041,
          ];
        },
        false
      );
    }
    stroke(1, 0x582e1a, -extent, extent, (u, a) => crease(a), 0.0055, 0.004, 0.013);
  }
  if (id === 'medicine') {
    // A fitted cap under staggered rows of hand-carved spiral locks.
    // The local disc tilts to the scalp, so the uppermost curls face up.
    const locks = [
      [0.443, 1.012, 33, 0.07, 0],
      [0.615, 0.987, 32, 0.274, 0.5],
      [0.769, 0.92, 29, 0.55, 0],
      [0.917, 0.791, 25, 0.806, 0.5],
      [1.025, 0.632, 21, 1.02, 0],
      [1.092, 0.467, 16, 1.13, 0.5],
      [1.171, 0.322, 12, 0.864, 0],
      [1.265, 0.18, 8, 1.249, 0.5],
    ];
    const hairline = (py, a) => py - (1.31 - py) * (0.245 * (1 - cos(a)) + 0.057 * sin(a) ** 2 - 0.114);
    const lining = [[0.359, 1.018], ...locks, [1.305, 0]];
    st.surface(0x16191e, 34, lining.length - 1, (u, v) => {
      const [py, r] = lining[Math.round(v * (lining.length - 1))],
        a = u * tau;
      return p([r * sin(a), hairline(py, a), -0.006 + r * cos(a)]);
    });
    for (const [py, r, n, tilt, phase] of locks) {
      for (let j = 0; j < n; j++) {
        const a = (tau * (j + phase)) / n;
        const rr = ((PI * r) / n) * 1.17;
        st.surface(0x202532, study ? 21 : 7, study ? 14 : 4, (u, v) => {
          const turn = tau * u,
            radial = 1 - v;
          const spiral = cos(turn + radial * 10.1);
          const side = rr * radial * cos(turn),
            rise = rr * radial * sin(turn);
          const crown =
            rr * (0.907 * sqrt(max(0, 1 - radial ** 2)) - 0.142 + 0.174 * spiral * sin(PI * v));
          const out = r + cos(tilt) * crown - sin(tilt) * rise;
          return [
            ...p([
              sin(a) * out + cos(a) * side,
              hairline(py, a) + sin(tilt) * crown + cos(tilt) * rise,
              -0.006 + cos(a) * out - sin(a) * side,
            ]),
            0.36 + 0.79 * v + 0.52 * spiral * sin(PI * v),
          ];
        });
      }
    }
    dot(gilt, 0, 1.315, -0.08, 0.089, 0.071, 0.089);
  } else if (!laugh) {
    dot(hair, 0, 0.702, -0.11, 0.978, 0.528, 0.991, 0, 17, 8);
    for (const s of sides) dot(hair, 0.893 * s, 0.303, -0.077, 0.141, 0.378, 0.442, -s * 0.123);
    diadem(st, p, w, id, aspect);
  }
}
export const guardianGrips = [
  [
    [-0.493, 1.659, 0.997],
    [0.534, 2.308, 0.785],
  ],
  [
    [-0.348, 1.772, 0.726],
    [0.87, 1.654, 0.683],
  ],
  [
    [-0.783, 1.928, 0.596],
    [0.544, 1.627, 0.62],
  ],
  [
    [-0.412, 1.654, 0.722],
    [0.887, 1.896, 0.589],
  ],
];
function guardian(st, k) {
  const { oval, form, pipe, hoop, surface, study } = st;
  const cloth = [0x374643, 0x383a4a, 0x643b30, 0x344237][k];
  const paint = [0xd4ad7d, 0x546873, 0x995238, 0x56705b][k];
  const enamel = [0x632d23, 0x2b524e, 0x424557, 0x693825][k];
  const s = k % 2 ? -1 : 1;
  const iron = [0x635445, 0x455357, 0x514742, 0x524d39][k],
    binding = 0x8c5227,
    dark = 0x33261e,
    leather = 0x673e2d,
    lacquer = [0x823e2b, 0x3d564e, 0x424c5f, 0x843e27][k];
  // A dished lamella sinks into the dark backing at the outer bevel. The
  // small holes in the binding carry a pair of dull, punched bronze heads.
  function scale(row, col, at, tone) {
    const l = 0.85 + 0.145 * cos(row * 27.11 + col * 19.217 + k);
    surface(
      tone,
      6,
      9,
      (u, v) => {
        // Folded lower lip with two chamfers. The upper end of the plate
        // disappears below the adjacent course so that the rawhide only shows
        // through at the clipped corners.
        const t = 2 * u - 1,
          r = abs(t),
          w = t * (0.499 - 0.146 * (1 - v) ** 3),
          y = 0.072 + 0.994 * v + 0.156 * r * r * (1 - v) ** 3,
          edge = r > 0.99,
          roll = exp(-((v - 0.164) ** 2) / 0.006),
          bevel = exp(-((v - 0.273) ** 2) / 0.002),
          lift =
            0.016 * (1 - r ** 3) * (1 - v ** 2) +
            0.009 * (1 - v) +
            0.003 * cos(t * PI * 2) +
            0.006 * roll -
            0.002 * bevel,
          lit = l * (0.76 + 0.22 * sin(PI * u) - 0.217 * v + 0.115 * roll - 0.22 * bevel);
        return [...at(w, y, lift), lit, edge || v === 0 ? dark : roll > 0.5 ? 0x88704c : tone];
      },
      false
    );
    if (col % 2 === row % 2) {
      for (const bo of sides) {
        const [a, b, c] = at(bo * 0.214, 0.409, 0.024);
        surface(gilt, 5, 3, (u, v) => [
          a + 0.0064 * cos(tau * u) * sin(PI * v),
          b + 0.0062 * cos(PI * v),
          c + 0.0064 * sin(tau * u) * sin(PI * v),
          0.86,
        ]);
      }
      // A short hide thong pulls the two eyelets together.
      surface(
        leather,
        3,
        4,
        (u, v) => {
          const turn = sin(PI * v),
            w = 0.382 * (0.5 - v);
          return [
            ...at(
              w,
              0.409 + 0.049 * (u * 2 - 1) - 0.041 * turn,
              0.024 + 0.009 * turn + 0.003 * sin(PI * u)
            ),
            0.78 + 0.18 * turn,
            u === 0 ? dark : u === 1 ? binding : leather,
          ];
        },
        false
      );
    }
  }
  const legs = st.start();
  // Greaves and overlapping rows of lamellar armour. Each hanging skirt
  // follows the knee beneath it, with a shorter hem over the forward leg.
  for (const j of sides) {
    st.section('leg');
    const x = j * (s === j ? 0.458 : 0.336),
      z = j === s ? 0.219 : -0.16;
    // A load-bearing sole, flush with the top of the stone and rising only
    // as it approaches the curled toe. Keep the heel planted on both feet.
    form(
      dark,
      [
        [0.233, 0, 0, z + 0.071, x],
        [0.233, 0.199, 0.304, z + 0.093, x],
        [0.247, 0.219, 0.333, z + 0.099, x],
        [0.278, 0.222, 0.342, z + 0.108, x],
        [0.293, 0.218, 0.34, z + 0.108, x],
        [0.312, 0.216, 0.335, z + 0.105, x],
        [0.387, 0.208, 0.311, z + 0.087, x],
        [0.455, 0.17, 0.21, z + 0.024, x],
        [0.491, 0.151, 0.164, z, x],
        [0.49, 0, 0, z, x],
      ],
      study ? 24 : 12,
      ([a, b, c], t, v) => {
        const toe = max(0, cos(t)) ** 4;
        return [
          a + j * 0.06 * toe,
          b + 0.034 * toe,
          c,
          0.894 + 0.049 * sin(6 * t + v),
          v < 0.19 ? dark : v < 0.39 ? binding : v < 0.55 ? leather : dark,
        ];
      }
    );
    form(
      dark,
      [
        [0.285, 0, 0, z + 0.32, x + j * 0.047],
        [0.314, 0.168, 0.193, z + 0.278, x + j * 0.067],
        [0.352, 0.171, 0.202, z + 0.283, x + j * 0.071],
        [0.424, 0.139, 0.155, z + 0.3, x + j * 0.094],
        [0.46, 0.082, 0.075, z + 0.389, x + j * 0.117],
        [0.529, 0, 0, z + 0.458, x + j * 0.168],
      ],
      12,
      ([a, b, c], t, v) => [a, b, c, 0.82, v === 0.2 || v > 0.75 ? binding : dark]
    );
    form(
      cloth,
      [
        [0.374, 0.143, 0.154, z, x],
        [0.562, 0.174, 0.181, z, x],
        [0.761, 0.187, 0.183, z, x * 0.962],
        [0.961, 0.218, 0.184, z + 0.019, x * 0.866],
        [1.123, 0.212, 0.183, z * 0.59, x * 0.76],
        [1.472, 0.248, 0.231, 0.035, x * 0.75],
      ],
      14,
      ([a, b, c], t, v) => [
        a + 0.013 * sin(t * 6 + 11 * v),
        b,
        c + 0.014 * cos(7 * t + 8 * v),
        0.87 + 0.13 * cos(6 * t + 11 * v),
      ]
    );
    for (const y of [0.48, 0.746])
      hoop(binding, x, y, z, y === 0.48 ? 0.181 : 0.212, y === 0.48 ? 0.184 : 0.216, 0.014, 12);
    oval(binding, x * 0.926, 0.848, z + 0.177, 0.192, 0.17, 0.086, 10, 5);
    oval(iron, x * 0.926, 0.85, z + 0.208, 0.162, 0.148, 0.079, 8, 6);
    for (let m = 0; m < 3; m++) {
      const h = 0.488 + 0.084 * m;
      surface(m === 1 ? iron : dark, study ? 44 : 12, study ? 8 : 3, (u, v) => {
        const a = u * tau,
          fc = 0.185 + 0.014 * m + 0.008 * sin(v * PI);
        return [
          x + sin(a) * fc,
          h + 0.084 * v + 0.012 * cos(a),
          z + cos(a) * fc,
          0.876 + 0.12 * cos(a * 8),
          v === 0 ? binding : v === 1 ? dark : iron,
        ];
      });
    }

    if (study) {
      // Chase a raised leaf into each knee boss and turn a fine copper lip
      // around the edge. Seat the details on the same ellipsoid as the iron.
      const boss = (u, v, r = 0) => [
        x * 0.926 + u * 0.162,
        0.85 + v * 0.148,
        z + 0.208 + 0.079 * sqrt(max(0, 1 - u * u - v * v)) + r,
      ];
      for (const [r, c] of [
        [0.85, binding],
        [0.72, gilt],
      ]) {
        const rim = Array.from({ length: 33 }, (_, i) =>
          boss(r * sin((i * PI) / 16), r * cos((i * PI) / 16), -0.002)
        );
        pipe(c, rim, r > 0.8 ? 0.009 : 0.0045, 36, 4);
      }
      for (const flank of sides) {
        for (let leaf = 0; leaf < 3; leaf++) {
          const vine = Array.from({ length: 12 }, (_, i) => {
            const t = i / 11;
            return boss(flank * (0.49 - 0.052 * leaf) * sin(t * PI), -0.59 + 0.293 * leaf + 0.52 * t);
          });
          pipe(leaf === 1 ? gilt : binding, vine, taper(0.012), 14, 4);
        }
      }
      for (let b = 0; b < 3; b++) {
        const y = 0.53 + 0.084 * b,
          rad = 0.195 + 0.014 * b;
        for (let n = 0; n < 9; n++) {
          const a = (n - 4) * 0.36;
          oval(
            binding,
            x + rad * sin(a),
            y + 0.012 * cos(a),
            z + rad * cos(a),
            0.009,
            0.009,
            0.009,
            6,
            4
          );
        }
      }
    }

    // Split tassets flare past each knee. Harness under the rows of
    // interlocking iron scales also provides the distant silhouette.
    st.section('skirt');
    const tasset = (a, h, r = 0) => {
      const f = 1 - h / 1.17,
        t = sin(a),
        c = cos(a);
      return [
        x * (0.62 + 0.22 * f) + t * (0.244 + 0.121 * f + r),
        0.86 + 0.867 * h + (j === s ? 0.054 : -0.069) * f + 0.115 * f * j * t - 0.051 * c,
        0.035 + f * z * 0.34 + (0.291 + 0.123 * f + r) * c,
      ];
    };
    surface(dark, study ? 66 : 22, study ? 16 : 10, (u, h) => {
      const a = u * tau,
        r = 0.012 * cos(a * 11) * (study ? 0.16 : 1),
        edge = h < 0.08 || h > 0.94;
      return [
        ...tasset(a, h, r + (edge ? 0.014 : 0)),
        0.84 + 0.12 * cos(a * 11),
        h === 0 ? binding : edge ? leather : study ? dark : iron,
      ];
    });
    if (study)
      for (let i = 0; i < 7; i++) {
        for (let n = 0; n < 22; n++)
          scale(
            i,
            n,
            (w, v, lift) => tasset(((n + i * 0.5 + w) * tau) / 22, 0.05 + 0.129 * (i + v), lift + 0.005),
            i === 0 ? lacquer : iron
          );
      }
  }
  st.stretch(legs, 0.234, 1.158, 0.993);
  st.section('chest');
  const plate = st.start();

  // A ribbed jack below the two raised circular breast guards. The leading
  // edge of each plate slopes with the shoulder as the arm comes forward.
  const chest = (a, h, r = 0) => {
    const t = sin(a),
      c = cos(a);
    return [
      (0.474 + 0.163 * sin(PI * h * 0.86) + r) * (1 - 0.398 * h ** 6) * t,
      1.671 + 0.794 * h + 0.096 * (1 - h) * t * t - 0.045 * h * max(0, c) ** 8,
      (0.411 + 0.077 * sin(PI * h) - 0.178 * h ** 5 + r) * c,
    ];
  };
  surface(iron, study ? 80 : 28, study ? 18 : 9, (u, h) => {
    const a = tau * u,
      r = 0.008 * cos(14 * a) * (study ? 0.1 : 1);
    return [...chest(a, h, r), 0.84 + 0.16 * cos(14 * a), study ? dark : iron];
  });
  if (study)
    for (let i = 0; i < 7; i++) {
      for (let n = 0; n < 32; n++)
        scale(
          i,
          n,
          (w, v, lift) => chest(((n + i * 0.5 + w) * tau) / 32, 0.008 + 0.132 * (i + v), lift + 0.005),
          iron
        );
    }
  st.stretch(plate, 2.512, 0.76);
  st.section('waist');
  const waist = st.start();
  // Broad leather waist strap, scalloped central lappet and chased buckle.
  form(
    dark,
    [
      [1.502, 0.54, 0.432],
      [1.546, 0.57, 0.455],
      [1.675, 0.56, 0.458],
      [1.72, 0.541, 0.442],
    ],
    22,
    ([x, y, z], a, v) => [x, y - 0.031 * cos(a), z, 0.95, v < 0.2 || v > 0.8 ? gilt : dark]
  );

  // Pendant woven panel cinched behind the buckle, with a turned hem and
  // mirrored gilt tendrils along its raised silk fold.
  const apron = (w, h, d = 0) => {
    const f = h * 0.96,
      y = 0.627 + 0.957 * f + 0.142 * w * w + s * 0.065 * w * (1 - f);
    const ripple = 0.014 * cos(w * 3 * PI + 0.83 * sin(h * 6)) + 0.006 * cos(w * 6 * PI + h);
    return [
      w * (0.258 - 0.079 * f) + s * 0.026 * sin(f * PI),
      y,
      0.569 - 0.103 * w * w - 0.086 * f + ripple + d,
    ];
  };
  surface(
    lacquer,
    study ? 54 : 14,
    study ? 50 : 10,
    (u, h) => {
      const w = u * 2 - 1,
        rim = min(1 - abs(w), h * 3.35);
      return [
        ...apron(w, h, 0.012 * cos(rim * 33) * max(0, 1 - rim / 0.24)),
        0.89 + 0.135 * cos(w * 3 * PI + 0.83 * sin(h * 6)),
        rim < 0.032 ? binding : rim < 0.091 ? leather : rim < 0.13 ? gilt : rim < 0.18 ? dark : lacquer,
      ];
    },
    false
  );
  if (study) {
    for (const j of sides) {
      for (let i = 0; i < 4; i++) {
        const sign = i % 2 ? 1 : -1;
        const curve = Array.from({ length: 25 }, (_, m) => {
          const t = m / 24,
            a = t * 2.19 * PI - i * 0.47;
          return apron(
            j * (0.466 + (0.33 - 0.296 * t) * cos(a)),
            0.166 + i * 0.191 + sign * (0.108 - 0.077 * t) * sin(a),
            0.004
          );
        });
        pipe(i % 2 ? gilt : binding, curve, taper(0.0073), 28, 4);
      }
      const vine = Array.from({ length: 32 }, (_, m) => {
        const h = m / 31;
        return apron(j * (0.343 + 0.212 * cos(PI * 5.1 * h)), 0.092 + 0.721 * h, 0.004);
      });
      pipe(binding, vine, taper(0.0062), 38, 4);
      for (let i = 0; i < 5; i++) {
        const h = 0.12 + 0.126 * i;
        surface(
          gilt,
          6,
          14,
          (u, v) => {
            const rise = 0.088 * v,
              width = 0.122 * (0.05 + 0.95 * sin(PI * v)) * (u * 2 - 1),
              bend = j * (0.017 + 0.386 * v * v + 0.046 * sin(PI * v)) + width;
            return [
              ...apron(bend, h + rise, 0.005 + 0.006 * sin(PI * u)),
              0.74 + 0.26 * sin(PI * u),
              u < 0.3 ? leather : binding,
            ];
          },
          false
        );
      }
      const trim = Array.from({ length: 32 }, (_, m) =>
        apron(j * 0.806, 0.06 + (0.918 * m) / 31, 0.002)
      );
      pipe(binding, trim, 0.006, 40, 4);
    }
  }
  form(
    binding,
    [
      [1.43, 0.016, 0.043, 0.475],
      [1.482, 0.181, 0.081, 0.461],
      [1.599, 0.214, 0.078, 0.452],
      [1.691, 0.139, 0.063, 0.447],
      [1.706, 0, 0, 0.433],
    ],
    14
  );
  st.stretch(waist, 0.234, 1.144);

  st.section('chest');
  // The neck extends into the skull and the collar, even on the raised
  // shoulder. The last two rings are the turned edge of the lining.
  form(
    paint,
    [
      [2.457, 0.257, 0.231, 0.015],
      [2.568, 0.226, 0.195, 0.023],
      [2.648, 0.199, 0.18, 0.033],
      [2.713, 0.203, 0.197, 0.042],
      [2.813, 0.224, 0.21, 0.045],
    ],
    study ? 32 : 14,
    ([x, y, z], a, v) => [x, y, z, 0.79 + 0.08 * cos(a * 6), v < 0.6 ? dark : paint]
  );
  hoop(binding, 0, 2.581, 0, 0.275, 0.242, 0.012, 16);
  hoop(iron, 0, 2.599, 0, 0.256, 0.231, 0.014, 16);
  // Raised collar and twin bossed breast guards. The bronze rings and
  // radiating ribs are formed on the same convex surface as the lacquer.
  form(
    lacquer,
    [
      [2.193, 0.423, 0.465],
      [2.233, 0.464, 0.453],
      [2.38, 0.531, 0.382],
      [2.438, 0.461, 0.336],
      [2.499, 0.356, 0.281],
      [2.531, 0.308, 0.261],
      [2.551, 0.288, 0.246],
      [2.641, 0.218, 0.214],
    ],
    study ? 46 : 24,
    ([x, y, z], a, v) => [
      x,
      y + 0.164 * sin(a) ** 2 * (1 - v) ** 0.83,
      z,
      0.91 + 0.08 * sin(24 * v),
      v === 0 || abs(v - 5 / 7) < 0.01 ? binding : v > 0.62 ? dark : v > 0.5 ? iron : lacquer,
    ]
  );
  for (const j of sides) {
    st.section('boss');
    const nx = 0.452 * j,
      nz = 0.892,
      studs = [10, 12, 8, 14][k];
    const guard = (a, r, d = 0) => {
      const x = 0.219 * r * sin(a),
        y = 0.232 * r * cos(a),
        z =
          0.078 * (1 - r * r) +
          0.004 * cos(a * studs) * sin(r * PI) ** 2 * min(1, r * r * 3) +
          d +
          0.032 * max(0, 1 - 3.816 * r * r);
      return [0.297 * j + nz * x + nx * z, 2.247 + y, 0.436 + z * nz - nx * x];
    };
    surface(iron, study ? 96 : 24, study ? 26 : 7, (u, r) => {
      const a = u * tau,
        rib = cos(a * studs) * sin(r * PI) ** 2 * min(1, r * r * 3);
      return [
        ...guard(a, r, 0.007 * cos(r * 22.5) * min(1, (r / 0.51) ** 3)),
        0.87 + 0.12 * rib,
        r > 0.96
          ? dark
          : r > 0.908
            ? binding
            : r > 0.868
              ? gilt
              : r > 0.849
                ? leather
                : r < 0.36
                  ? 0x88704c
                  : r < 0.424
                    ? binding
                    : r < 0.461
                      ? gilt
                      : r < 0.488
                        ? dark
                        : iron,
      ];
    });
    // Two tiers of turned lotus petals on a curved bronze boss. The root and
    // rolled-over tips tuck beneath the ground, leaving shadows between leaves.
    if (study) {
      const boss = (a, r, d) => guard(a, r, d + 0.007 * cos(r * 22.5) * min(1, (r / 0.51) ** 3));
      const petals = (count, inner, length, depth, turn) => {
        for (let n = 0; n < count; n++) {
          const spiral = [0.38, 0.163, 0.69, 0.04][k],
            centre = (tau * (n + turn * 0.5)) / count + 0.008 * sin(n * 4.58 + j * k);
          const worn = 0.86 + 0.125 * cos(n * 17.01 + 2 * j + k * 0.83);
          surface(
            gilt,
            14,
            12,
            (u, v) => {
              const w = 2 * u - 1,
                f = abs(w),
                t = sin(PI * v),
                arch = sqrt(t),
                a =
                  centre +
                  (PI / count) *
                    ((0.027 + 0.98 * arch * (0.613 + 0.56 * v)) * w + j * turn * spiral * t),
                r =
                  inner +
                  length * (v - 0.181 * f * f * t - 0.042 * t * cos(w * PI * 2)) +
                  0.004 * t * sin(a * 32),
                keel = exp(-76 * w * w),
                lip = exp(-113 * (f - 0.724) ** 2),
                fold = exp(-65 * (f - 0.417 - 0.044 * t) ** 2),
                rise =
                  depth *
                  arch *
                  ((1 - f ** 3) * (0.5 + 0.29 * v) + 0.37 * keel + 0.447 * lip - 0.163 * fold),
                shade =
                  worn *
                  (0.78 +
                    0.23 * arch -
                    0.22 * f ** 6 -
                    0.24 * fold +
                    0.091 * cos(w * 17 + v * 13) -
                    0.18 * exp(-88 * (v - 0.58) ** 2) * (1 - cos(6 * PI * w)));
              return [
                ...boss(a, r, rise - 0.002),
                shade,
                f > 0.98
                  ? dark
                  : f > 0.61
                    ? gilt
                    : f < 0.068
                      ? gold
                      : turn === 1
                        ? fold > 0.47
                          ? enamel
                          : 0x88704c
                        : binding,
              ];
            },
            false
          );
        }
      };
      petals(studs, 0.438, 0.431, 0.026, 1);
      petals([8, 10, 7, 9][k], 0.101, 0.287, 0.017, -1);
      // Rolled wire border and a string of small rivets.
      for (const r of [0.396, 0.865, 0.938]) {
        surface(gilt, 112, 6, (u, v) => {
          const a = tau * u,
            t = (v - 0.5) * PI,
            rr = r + 0.025 * sin(t),
            warp =
              0.0012 * sin(7 * a + j) +
              0.0014 * sin(17 * a + k) +
              0.002 * cos(39 * a + j * t * 2) * cos(t);
          return [
            ...boss(a, rr, 0.008 * cos(t) + warp - 0.001),
            0.83 + 0.12 * sin(2 * studs * a) - 0.19 * max(0, cos(4 * studs * a + t + j)) ** 5,
            v === 0 || v === 1 ? binding : r < 0.9 ? gilt : 0xa5804b,
          ];
        });
      }
      for (let n = 0; n < studs * 2; n++) {
        const a = (tau * n) / (studs * 2);
        oval(gilt, ...boss(a, 0.903, 0.002), 0.006, 0.006, 0.006, 4, 3);
      }
      surface(gilt, 28, 9, (u, v) => {
        const a = u * tau,
          r = 0.14 * v;
        return [
          ...boss(a, r, 0.021 * (1 - v * v) + 0.005 * v * sin(PI * v) * cos(8 * a)),
          0.96 - 0.19 * v,
          v < 0.65 ? enamel : v < 0.8 ? dark : gilt,
        ];
      });
    }
    // The curled return turns under the rim, through the chest lining.
    surface(dark, study ? 68 : 18, 3, (u, h) => {
      const [x, y, z] = guard(tau * u, 1, -0.187 * h);
      return [x, y, z, 0.75, h === 0 ? binding : dark];
    });
    st.section('shoulder');
    // Domed shoulder lames. Their top springs from the collar outwards
    // and falls into the side of the upper arm, with a double rolled lip.
    const shell = (a, h, r = 0) => {
      const t = sin(a),
        c = cos(a),
        b = 1 - h,
        ring = sqrt(1 - h ** 2.42),
        ridge = cos(12 * a) * ring;
      const w = 0.719 - 0.171 * h + t * (0.292 + 0.016 * b + 0.007 * ridge + r) * ring;
      return [
        j * w,
        1.971 +
          0.576 * h +
          (0.086 * b - 0.037 * h) * ring * t +
          0.058 * ring * t * t -
          0.012 * b * b * cos(18 * a),
        0.025 + (0.34 + 0.011 * ridge + r) * ring * c,
      ];
    };
    // Model a swallowing beast into the shoulder itself. These broad planes
    // survive in the walking mesh when the chased details are omitted.
    const temple = 0.53 + 0.025 * s,
      spread = 0.89,
      eyeLine = 0.587,
      cheek = 0.259;
    const bell = (x, y) => exp(-x * x - y * y);
    const muzzle = (x, y) => {
      const q = abs(x);
      return (
        0.037 * bell(x / 0.87, y / 0.87) +
        0.058 * bell(x / 0.207, (y + 0.216) / 0.383) +
        0.045 * bell((q - 0.164) / 0.146, (y + 0.296) / 0.158) +
        0.046 * bell((q - 0.365) / 0.387, (y - 0.277 - 0.396 * q) / 0.19) +
        0.037 * bell((q - 0.54) / 0.218, (y + 0.178) / 0.244) -
        0.025 * bell((q - 0.357) / 0.192, (y - 0.082) / 0.175) -
        0.033 * bell(x / 0.41, (y + 0.586) / 0.09) +
        0.024 * bell(x / 0.421, (y + 0.754) / 0.132)
      );
    };
    const ribbing = (h) => 0.013 * cos(PI * h * 10) * (1 - h);
    surface(lacquer, study ? 120 : 24, study ? 50 : 12, (u, v) => {
      const a = j * u * tau,
        x = (a - temple - tau * Math.round((a - temple) / tau)) / spread,
        y = (v - eyeLine) / cheek,
        d = muzzle(x, y),
        r = ribbing(v) + d;
      return [
        ...shell(a, v, r),
        0.81 + 0.065 * cos(12 * a) + min(0.23, 1.42 * d),
        v < 0.016
          ? binding
          : v < 0.211
            ? iron
            : v < 0.247
              ? leather
              : v < 0.288
                ? binding
                : v < 0.322
                  ? dark
                  : d > 0.052
                    ? 0x88704c
                    : lacquer,
      ];
    });
    // Turn the rim under the pauldron and form an oval rolled lip.
    surface(dark, study ? 108 : 24, 2, (u, v) => shell(-j * u * tau, 0, 0.013 - 0.112 * v));
    surface(binding, study ? 144 : 36, study ? 8 : 4, (u, v) => {
      const a = j * u * tau,
        phi = tau * v,
        p = shell(a, 0, 0.018 + 0.009 * cos(phi));
      return [p[0], p[1] + 0.011 * sin(phi), p[2], 0.86 + 0.12 * sin(phi), v < 0.333 ? binding : dark];
    });
    if (study) {
      for (let m = 0; m < 18; m++) {
        const a = (tau * m) / 18;
        oval(gilt, ...shell(a, 0.272, 0.004), 0.011, 0.011, 0.011, 5, 4);
        for (const j2 of sides)
          oval(binding, ...shell(a + j2 * 0.057, 0.142, 0.024), 0.009, 0.009, 0.009, 4, 3);
        surface(
          iron,
          6,
          5,
          (u, v) => {
            const w = 2 * u - 1,
              h = 0.028 + 0.182 * v + 0.022 * w * w * (1 - v),
              alpha = a + j * (0.172 - 0.023 * (1 - v) ** 3) * w;
            return [
              ...shell(alpha, h, 0.014 + 0.016 * cos(PI * h * 10) * (1 - h) + 0.008 * sin(PI * u)),
              0.74 + 0.19 * sin(PI * u),
              v === 0 ? binding : abs(w) > 0.98 ? dark : iron,
            ];
          },
          false
        );
      }
      const relief = (x, y, d) => {
        const h = eyeLine + cheek * y;
        return shell(temple + spread * x, h, ribbing(h) + muzzle(x, y) + d);
      };
      // A tapered stroke with a raised arris and a darker return. The third
      // coordinate of each knot controls the changing width of the cut.
      function chase(dir, c, knots, depth, base = 0.001) {
        const curve = new T.CatmullRomCurve3(knots.map(([x, y, w]) => new V(x, y, w)));
        const steps = (knots.length - 1) * 5,
          points = curve.getPoints(steps);
        surface(
          c,
          10,
          steps,
          (u, v) => {
            const i = Math.round(v * steps),
              p = points[i],
              prev = points[max(0, i - 1)],
              next = points[min(i + 1, steps)],
              dx = next.x - prev.x,
              dy = next.y - prev.y,
              w = (2 * u - 1) * j * dir,
              t = (w * p.z) / Math.hypot(dx, dy),
              groove = exp(-72 * (w - 0.34 - 0.089 * cos(v * 7)) ** 2),
              wider = min(1, 12 * abs(p.z)),
              flicker = sin(31 * v + 8 * w + j * k + dir * 11),
              end = min(1, abs(p.z) * 26),
              height =
                depth *
                  (1 - w * w) ** 0.62 *
                  end *
                  (0.94 + 0.053 * sin(v * 11 + k) + 0.032 * flicker - 0.31 * groove * wider) -
                (base + 0.007) * w ** 10 -
                0.004 * (1 - end),
              colour =
                abs(w) > 0.98
                  ? dark
                  : abs(w) > 0.72
                    ? binding
                    : groove * wider > 0.59
                      ? 0x88704c
                      : abs(w) < 0.1 && c === gilt
                        ? gold
                        : c;
            return [
              ...relief(dir * (p.x + t * dy), p.y - t * dx, base + height),
              0.81 +
                0.14 * sin(PI * u) +
                0.08 * sin(13 * v + j) -
                0.36 * groove * wider +
                0.064 * flicker,
              colour,
            ];
          },
          false
        );
      }
      const stud = (dir, c, x, y, w, h, r, d, slant = 0) => {
        surface(c, 24, 8, (u, v) => {
          const a = tau * u,
            X = v * w * sin(a) * dir * j,
            Y = v * h * cos(a),
            lift = d + r * (1 - v * v) - (d + 0.005) * v ** 12;
          return [
            ...relief(dir * (x + X), y + Y + slant * X, lift),
            0.94 - 0.19 * v,
            v > 0.91 ? dark : c,
          ];
        });
      };
      // A chased forehead rosette on a ground of coloured lacquer.
      // The short cuts converge to an inset glass centre. Vary their
      // taper, spacing and shoulder twist on the two flanks independently.
      const curl = [0.22, -0.13, 0.34, -0.2][k];
      const leaves = [5, 7, 6, 8][k];
      const cy = [0.72, 0.67, 0.77, 0.69][k];
      for (let l = 0; l < leaves; l++) {
        const turn = (tau * l) / leaves + 0.037 * sin(l * 7.5 + j) + j * curl;
        surface(
          0x88704c,
          8,
          10,
          (u, v) => {
            const w = u * 2 - 1,
              arch = sin(PI * v);
            const a = turn + 0.41 * curl * arch + j * (PI / leaves) * w * (0.04 + 0.85 * sqrt(arch));
            const radius = 0.062 + (0.216 + 0.019 * sin(12 * l + j)) * v - 0.043 * w * w * arch;
            const z = 0.014 + 0.026 * (1 - w * w) * sqrt(arch) + 0.006 * exp(-39 * w * w) * arch;
            return [
              ...relief(sin(a) * radius, cy + cos(a) * radius * 1.32, z),
              0.71 + 0.24 * arch - 0.14 * w,
              abs(w) > 0.85 ? dark : abs(w) < 0.16 ? gold : gilt,
            ];
          },
          false
        );
      }
      stud(1, 0xa5804b, 0, cy, 0.119, 0.16, 0.016, 0.029);
      stud(1, [0x275649, 0x6c2e22, 0x295461, 0x713b23][k], 0, cy, 0.087, 0.106, 0.023, 0.038);
      // A short paired spiral returns into the open plane of the cheek.
      for (const dir of sides) {
        chase(
          dir,
          0x88704c,
          [
            [0.587, 0.57, 0.003],
            [0.665, 0.76, 0.038],
            [0.69, 0.974, 0.04],
            [0.592, 1.176, 0.063],
            [0.442, 1.155, 0.052],
            [0.411, 1.044, 0.047],
            [0.486, 0.973, 0.044],
            [0.524, 1.036, 0.006],
          ],
          0.023,
          0.008
        );
        chase(
          dir,
          gilt,
          [
            [0.36, -0.168, 0.008],
            [0.574, -0.117, 0.034],
            [0.799, 0.01, 0.041],
            [0.963, -0.04, 0.056],
            [0.96, -0.203, 0.042],
            [0.89, -0.181, 0.021],
            [0.89, -0.12, 0.006],
          ],
          0.019,
          0.005
        );
        for (let l = 0; l < 7; l++) {
          const t = l / 6;
          stud(
            dir,
            0xa5804b,
            0.283 + t * 0.509,
            0.353 + t * 0.517 - 0.061 * sin(PI * t),
            0.021,
            0.026,
            0.011,
            0.027
          );
        }
      }
      stud(1, dark, 0, -0.547, 0.519, 0.177, 0.022, 0.006);
      for (const dir of sides) {
        // Bulging eye, almond canthus and the returning end of the brow.
        stud(dir, dark, 0.369, 0.096, 0.265, 0.217, 0.014, 0.002, 0.32);
        stud(dir, 0xa5804b, 0.358, 0.094, 0.201, 0.153, 0.033, 0.011, 0.33);
        stud(dir, dark, 0.324, 0.078, 0.086, 0.11, 0.021, 0.035);
        chase(
          dir,
          binding,
          [
            [0.139, 0.074, 0.008],
            [0.28, 0.194, 0.026],
            [0.429, 0.274, 0.04],
            [0.653, 0.409, 0.009],
          ],
          0.016,
          0.014
        );
        chase(
          dir,
          gilt,
          [
            [0.084, 0.049, 0.018],
            [0.223, 0.221, 0.09],
            [0.483, 0.343, 0.107],
            [0.714, 0.577, 0.093],
            [0.718, 0.789 + 0.044 * k, 0.047],
            [0.896, 1.07, 0.006],
          ],
          0.036,
          0.006
        );
        chase(
          dir,
          binding,
          [
            [0.083, 0.156, 0.008],
            [0.133, 0.445, 0.073],
            [0.393, 0.709, 0.1],
            [0.42, 0.966, 0.057],
            [0.674, 1.184, 0.008],
          ],
          0.027
        );
        chase(
          dir,
          0xa5804b,
          [
            [0.128, 0.019, 0.013],
            [0.299, -0.118, 0.053],
            [0.539, -0.018, 0.062],
            [0.775, 0.21, 0.055],
            [0.972, 0.254, 0.008],
          ],
          0.027,
          0.005
        );
        // Paired nostrils and the upper jaw curling back into the mane.
        stud(dir, dark, 0.153, -0.321, 0.093, 0.066, 0.008, 0.005, 0.29);
        chase(
          dir,
          gilt,
          [
            [0.024, -0.332, 0.007],
            [0.147, -0.213, 0.051],
            [0.263, -0.269, 0.052],
            [0.227, -0.389, 0.009],
          ],
          0.026,
          0.006
        );
        chase(
          dir,
          0xa5804b,
          [
            [0, -0.46, 0.046],
            [0.263, -0.452, 0.071],
            [0.542, -0.293, 0.096],
            [0.763, -0.253, 0.143],
            [0.811, -0.483, 0.106],
            [0.684, -0.552, 0.077],
            [0.63, -0.452, 0.053],
            [0.716, -0.413, 0.006],
          ],
          0.036,
          0.006
        );
        chase(
          dir,
          gilt,
          [
            [0.274, -0.448, 0.075],
            [0.31, -0.616, 0.063],
            [0.375, -0.736, 0.038],
            [0.464, -0.834, 0.006],
          ],
          0.035,
          0.022
        );
        chase(
          dir,
          binding,
          [
            [0.041, -0.456, 0.05],
            [0.052, -0.562, 0.049],
            [0.076, -0.608, 0.012],
          ],
          0.018,
          0.019
        );
        chase(
          dir,
          0xa5804b,
          [
            [0.16, -0.456, 0.045],
            [0.167, -0.559, 0.049],
            [0.194, -0.615, 0.006],
          ],
          0.016,
          0.019
        );
        chase(
          dir,
          gilt,
          [
            [0.473, -0.616, 0.009],
            [0.638, -0.735, 0.054],
            [0.937, -0.626, 0.074],
            [1.037, -0.32, 0.096],
            [1.306, -0.043, 0.029],
            [1.334, 0.234, 0.005],
          ],
          0.026
        );
        chase(
          dir,
          binding,
          [
            [0.778, -0.033, 0.005],
            [0.911, -0.108, 0.057],
            [1.024, 0.028, 0.074],
            [1.28, 0.141, 0.012],
          ],
          0.019
        );
        chase(
          dir,
          gilt,
          [
            [0.616, 0.241, 0.007],
            [0.905, 0.408, 0.146],
            [1.076, 0.69, 0.132],
            [0.976, 0.942, 0.08],
            [1.215, 1.185, 0.007],
          ],
          0.032
        );
        chase(
          dir,
          0x88704c,
          [
            [0.818, 0.023, 0.006],
            [1.121, 0.2, 0.096],
            [1.341, 0.507, 0.097],
            [1.57, 0.703, 0.054],
            [1.63, 1.049, 0.008],
          ],
          0.029
        );
      }
      chase(
        1,
        gilt,
        [
          [-0.588, -0.63, 0.008],
          [-0.329, -0.737, 0.054],
          [0, -0.786, 0.098],
          [0.329, -0.737, 0.054],
          [0.588, -0.63, 0.008],
        ],
        0.026
      );
      chase(
        1,
        binding,
        [
          [-0.386, -0.734, 0.006],
          [-0.169, -0.891, 0.058],
          [0, -0.925, 0.063],
          [0.197, -0.883, 0.047],
          [0.386, -0.734, 0.006],
        ],
        0.018
      );
      chase(
        1,
        gilt,
        [
          [0, -0.23, 0.008],
          [0, 0.189, 0.064],
          [0, 0.574, 0.097],
          [0.09 * s, 0.939, 0.046],
          [0, 1.252, 0.006],
        ],
        0.032
      );
      for (let m = 0; m < 6; m++) {
        const centre = 1.87 + m * 0.666;
        for (const dir of sides) {
          const x = centre * dir;
          chase(
            dir,
            0x88704c,
            [
              [x, -0.972, 0.008],
              [x + 0.151, -0.532, 0.051],
              [x + 0.222, -0.147, 0.071],
              [x + 0.104, 0.363, 0.039],
              [x, 1.012, 0.006],
            ],
            0.016
          );
          chase(
            dir,
            binding,
            [
              [x, -0.897, 0.004],
              [x + 0.097, -0.464, 0.029],
              [x + 0.09, -0.245, 0.033],
              [x + 0.027, -0.174, 0.023],
              [x + 0.034, -0.296, 0.004],
            ],
            0.013
          );
        }
      }
    }
    st.section('ribbon');
    const fly = reflect(j, [
      [0.31, 2.398, -0.217],
      [0.64, 2.49 + 0.12 * j * s, -0.359],
      [0.92, 2.583 + 0.15 * j * s, -0.35],
      [1.057 + 0.083 * j * s, 2.267 + 0.141 * j * s, -0.356],
      [0.729, 1.759, -0.361],
      [0.893 - 0.114 * j * s, 1.296 + 0.151 * j * s, -0.359],
      [0.799 - 0.058 * j * s, 0.961 + 0.179 * j * s, -0.269],
      [0.459, 1.227, -0.073],
    ]);
    const ribbon = new T.CatmullRomCurve3(fly.map((p) => new V(...p)));
    surface(enamel, study ? 32 : 10, study ? 100 : 28, (u, v) => {
      const point = ribbon.getPoint(v),
        tangent = ribbon.getTangent(v),
        angle = 0.74 * sin(10 * v) + 0.16,
        span = cos(u * tau),
        width = (0.081 + 0.041 * sin(PI * v)) * (1 + 0.065 * sin(18 * v)),
        d = width * (cos(angle) * span - 0.17 * sin(angle) * sin(u * tau)),
        z =
          width * (sin(angle) * span + 0.17 * cos(angle) * sin(u * tau)) +
          0.014 * sin(span * 8 + 19 * v);
      return [
        point.x + tangent.y * d,
        point.y - tangent.x * d,
        point.z + z,
        0.79 + 0.14 * cos(8 * span + 19 * v),
        abs(span) > 0.941 ? gilt : enamel,
      ];
    });
  }
  st.section('head');
  head(st, 'guardian', 0, 2.942, 0.065, 0.293, 0.346, 0.313, paint, k);
  // Laminated gilt wings frame the ears. Their inlaid flutes taper with
  // the narrowing leaf rather than finishing in the air beyond the rim.
  for (const j of sides) {
    for (let i = 0; i < 3; i++) {
      surface(gilt, study ? 20 : 8, study ? 22 : 6, (u, v) => {
        const a = j * tau * u,
          w = sin(v * PI) ** 0.65,
          d = sin(a) * w;
        return [
          j * (0.232 + (0.257 - i * 0.042) * v + 0.063 * d),
          2.855 + 0.132 * i + 0.312 * v + 0.025 * v * v - 0.037 * d,
          -0.037 - 0.092 * v + w * (0.075 * cos(a) + 0.025 * cos(2 * a)),
          0.8 + 0.14 * sin(PI * v),
          abs(sin(a)) < 0.28 ? gold : abs(sin(a)) > 0.83 ? binding : i % 2 ? gilt : iron,
        ];
      });
      if (study) {
        for (const e of [-1, 1]) {
          const ridge = Array.from({ length: 17 }, (_, l) => {
            const v = l / 16,
              w = sin(v * PI) ** 0.65,
              d = 0.58 * e * w;
            return [
              j * (0.232 + (0.257 - i * 0.042) * v + 0.063 * d),
              2.855 + 0.132 * i + 0.312 * v + 0.025 * v * v - 0.037 * d,
              -0.037 - 0.092 * v + w * 0.069,
            ];
          });
          pipe(gold, ridge, taper(0.0058), 23, 5);
        }
      }
    }
  }
  oval(iron, 0, 3.298, -0.027, 0.268, 0.16, 0.255, 18, 8);
  form(
    gilt,
    [
      [3.406, 0.048, 0.051, -0.02],
      [3.442, 0.074, 0.078, -0.02],
      [3.469, 0.046, 0.048, -0.02],
      [3.511, 0.064, 0.062, -0.02],
      [3.608, 0, 0, -0.02],
    ],
    12
  );
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    const rib = Array.from({ length: 9 }, (_, m) => {
      const t = (PI * m) / 16;
      return [0.269 * cos(t) * sin(a), 3.298 + 0.161 * sin(t), -0.027 + 0.256 * cos(t) * cos(a)];
    });
    pipe(gilt, rib, 0.008, study ? 14 : 6, study ? 6 : 4);
  }
  const grips = guardianGrips[k];

  for (const [i, pt] of grips.entries()) {
    const j = i ? 1 : -1,
      y = pt[1];
    const joint = new V(j * 0.806, 1.741 + 0.18 * (y - 1.75), 0.176);
    const wrist = new V(...pt);
    st.section('arm');
    const sleeve = [
      [j * 0.681, 2.291, 0.01],
      [j * 0.763, 1.977, 0.047],
      joint.toArray(),
      joint.clone().lerp(wrist, 0.334).toArray(),
      joint.clone().lerp(wrist, 0.68).toArray(),
      pt,
    ];
    pipe(
      cloth,
      sleeve,
      (t) =>
        (0.209 - 0.076 * t) *
        (1 - 0.5 * max(0, (t - 0.835) / 0.165) ** 2) *
        (1 + 0.054 * sin(51 * t + 0.527 * k)),
      study ? 35 : 19,
      study ? 17 : 10,
      1,
      8
    );
    // Follow the curling forearm through each band so the iron cuff
    // clears the heavy sleeve at both the wrist and elbow.
    const axis = new T.CatmullRomCurve3(sleeve.map((a) => new V(...a)));
    const section = (t) => {
      const p = axis.getPoint(t),
        dir = axis.getTangent(t),
        w = new V(0, 1, 0).cross(dir).normalize(),
        n = dir.cross(w).normalize();
      return (a, r) => [
        p.x + r * (w.x * sin(a) + n.x * cos(a)),
        p.y + r * (w.y * sin(a) + n.y * cos(a)),
        p.z + r * (w.z * sin(a) + n.z * cos(a)),
      ];
    };
    const ends = [0.532, 0.623, 0.701, 0.784, 0.859, 0.954];
    for (let i = 0; i < ends.length - 1; i++) {
      const slices = study ? 9 : 4,
        rows = Array.from({ length: slices + 1 }, (_, m) =>
          section(ends[i] + ((ends[i + 1] - ends[i]) * m) / slices)
        );
      surface(iron, study ? 40 : 14, slices, (u, v) => {
        const a = -tau * u,
          rad = 0.192 - 0.0057 * (i + v) + 0.008 * sin(v * PI) + 0.003 * cos(8 * a),
          rim = v < 0.137 || v > 0.88;
        return [
          ...rows[Math.round(slices * v)](a, rad),
          0.83 + 0.16 * sin(v * PI),
          rim ? (i === 0 || i === 4 ? binding : dark) : i === 0 || i === 4 ? leather : iron,
        ];
      });
      if (study && (i === 0 || i === 4)) {
        for (let m = 0; m < 12; m++) {
          const [x, y, z] = rows[4]((m * PI) / 6, 0.197 - 0.0057 * i);
          oval(gilt, x, y, z, 0.009, 0.009, 0.009, 5, 4);
        }
      }
    }
    // Carry the last iron loop into one continuous rolled cuff. The
    // sleeve tapers inside the leather, which returns into the wrist.
    // All rows use the same contour so grazing views show no open rim.
    const mouth = section(0.954);
    const forward = axis.getTangent(1);
    const length = wrist.distanceTo(axis.getPoint(0.954));
    const cuff = study
      ? [
          [0, 0.1635, binding],
          [0.22, 0.163, leather],
          [0.43, 0.16, leather],
          [0.52, 0.161, gilt],
          [0.59, 0.16, gilt],
          [0.66, 0.156, binding],
          [0.87, 0.154, leather],
          [1.02, 0.149, leather],
          [1.07, 0.141, leather],
          [1.06, 0.134, binding],
          [1, 0.128, binding],
          [0.996, 0.115, leather],
          [0.967, 0.099, binding],
          [0.81, 0.077, binding],
          [0.63, 0, binding],
        ]
      : [
          [0, 0.1635, binding],
          [0.63, 0.161, gilt],
          [1.06, 0.143, leather],
          [1.03, 0.115, binding],
          [0.85, 0.08, binding],
          [0.63, 0, binding],
        ];
    surface(leather, study ? 40 : 14, cuff.length - 1, (u, v) => {
      const [along, radius, pigment] = cuff[Math.round((cuff.length - 1) * v)];
      const a = -tau * u;
      const r = radius + 0.003 * cos(8 * a) * (1 - v);
      const p = new V(...mouth(a, r)).addScaledVector(forward, along * length);
      return [...p.toArray(), 0.944 - 0.41 * v ** 3, pigment];
    });
    st.section('hand');
    guardianHand(st, k, j, wrist.clone().addScaledVector(forward, -0.063).toArray(), paint);
  }
  if (k === 0) {
    // Pipa. The fingerboard, frets, strings and bridge face the visitor.
    const q = (u, v, z = 0.798) => [-0.174 + 0.78 * u + 0.625 * v, 1.548 - 0.625 * u + 0.78 * v, z];
    oval(amber, ...q(0, 0), 0.363, 0.526, 0.146, 18, 9, -0.676);
    oval(0xc69659, ...q(0, 0.04, 0.874), 0.319, 0.482, 0.111, 18, 9, -0.676);
    pipe(earth, [q(0, 0.21, 0.922), q(0, 1.532, 0.901)], 0.071, 3, 8, 0.355);
    for (let j = 0; j < 10; j++)
      pipe(gilt, [q(-0.087, 0.39 + 0.081 * j, 0.983), q(0.087, 0.39 + 0.081 * j, 0.983)], 0.018, 1, 4);
    pipe(earth, [q(-0.19, -0.257, 0.989), q(0.19, -0.257, 0.989)], 0.038, 1);
    for (const j of [-1.5, -0.5, 0.5, 1.5]) {
      pipe(gold, [q(j * 0.024, -0.24, 1.024), q(j * 0.015, 1.43, 0.97)], 0.007, 1, 4);
      oval(gold, ...q(Math.sign(j) * 0.094, 1.35 + 0.089 * j, 0.936), 0.067, 0.044, 0.044);
    }
    oval(gilt, ...q(0, 1.517, 0.93), 0.1, 0.127, 0.065);
  }
  if (k === 1) sword(st, 0.824, 1.674, 0.842, 1.495, 0.168);
  if (k === 2) {
    const dragon = [
      [-0.69, 0.995, 0.646],
      [-1.006, 1.199, 0.817],
      [-0.643, 1.602, 0.898],
      [-0.731, 1.951, 0.778],
      [-1.127, 2.154, 0.694],
      [-1.017, 2.522, 0.653],
      [-0.712, 2.672, 0.711],
      [-0.501, 2.552, 0.818],
    ];
    pipe(0x42665b, dragon, (t) => 0.011 + 0.085 * sqrt(t), 36, 9);
    pipe(
      gold,
      dragon.map(([x, y, z], i) => [x, y, z + 0.038 + i * 0.007]),
      0.017,
      35,
      4
    );
    oval(jade, -0.588, 2.612, 0.833, 0.197, 0.115, 0.117);
    oval(gilt, -0.488, 2.55, 0.831, 0.116, 0.061, 0.131);
    for (const j of sides)
      pipe(
        gold,
        [
          [-0.588, 2.658, 0.83 + 0.061 * j],
          [-0.692, 2.731, 0.844 + 0.061 * j],
          [-0.712, 2.828, 0.864 + 0.071 * j],
        ],
        (t) => 0.04 * (1 - t),
        6
      );
    oval(cream, -0.554, 2.655, 0.942, 0.029, 0.021, 0.031);
    oval(0x622f22, 0.464, 1.845, 0.751, 0.121, 0.121, 0.121);
  }
  if (k === 3) {
    const x = 0.825,
      z = 0.749;
    pipe(
      gold,
      [
        [x, 0.48, z],
        [x, 3.532, z],
      ],
      0.037,
      1,
      9
    );
    form(
      jade,
      [
        [2.953, 0.451, 0.389, z, x],
        [3.016, 0.426, 0.386, z, x],
        [3.155, 0.241, 0.205, z, x],
        [3.352, 0.073, 0.068, z, x],
        [3.362, 0, 0, z, x],
      ],
      22
    );
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10,
        X = x + 0.447 * sin(a),
        Z = z + 0.381 * cos(a);
      pipe(
        gold,
        [
          [X, 2.992, Z],
          [x + 0.248 * sin(a), 3.176, z + 0.209 * cos(a)],
          [x, 3.411, z],
        ],
        0.015,
        6,
        4
      );
      pipe(
        red,
        [
          [X, 2.981, Z],
          [X, 2.791, Z],
        ],
        0.022,
        1,
        5
      );
      oval(gold, X, 2.809, Z, 0.032, 0.032, 0.032, 5, 4);
    }
    hoop(gold, x, 2.963, z, 0.447, 0.388, 0.025);
    oval(ruby, x, 3.463, z, 0.078, 0.078, 0.078);
  }
}

// Standing figure. The white cloak shelters the diadem and hangs over the
// independently carved sleeves. Its gold edging follows the hem and folds.
function whiteRobe(st) {
  const { surface, form, oval, ring, pipe, hoop } = st;
  const torso = st.start();
  const ivory = 0xdbbb90,
    white = 0xdfd3bd,
    blueWhite = 0x87938b;
  halo(st, 3.33, 0.581, -0.468);
  for (const s of sides) oval(ivory, s * 0.229, 0.55, 0.18, 0.173, 0.091, 0.275, 12, 6);
  form(
    white,
    [
      [0.536, 0.405, 0.287, 0.036],
      [0.56, 0.552, 0.395],
      [0.642, 0.608, 0.434],
      [0.832, 0.48, 0.361, 0.055],
      [1.105, 0.411, 0.36, 0.012],
      [1.504, 0.405, 0.309, 0.034, 0.037],
      [1.823, 0.352, 0.293, 0.051, 0.057],
      [2.022, 0.251, 0.255, 0.036, 0.052],
      [2.18, 0.316, 0.256, 0.043, 0.038],
      [2.487, 0.405, 0.324],
      [2.747, 0.414, 0.231],
      [2.856, 0.261, 0.173],
      [2.901, 0.16, 0.134],
    ],
    65,
    ([x, y, z], a) => {
      const wave = cos(a * 11 + sin(y * 3) * 0.72 + y * 0.93),
        amp = y < 2 ? 0.055 : 0.024;
      return [x + amp * sin(a) * wave, y, z + amp * cos(a) * wave, 0.789 + 0.209 * wave];
    }
  );
  for (let j = 0; j < 5; j++) {
    const h = j * 0.189;
    pipe(
      j === 1 ? gilt : white,
      [
        [-0.329, 1.185 + h, 0.244],
        [-0.233, 0.885 + h, 0.425],
        [-0.093, 0.744 + h, 0.456],
        [0.135, 0.705 + h, 0.448],
        [0.342, 0.918 + h, 0.39],
      ],
      taper(0.041),
      12
    );
  }
  hoop(gold, 0, 0.613, 0, 0.588, 0.439, 0.024);
  form(ivory, [
    [2.683, 0.287, 0.243, 0.054],
    [2.992, 0.158, 0.147, 0.056],
    [3.137, 0.178, 0.192, 0.04],
  ]);
  oval(ivory, 0, 2.805, 0.149, 0.22, 0.191, 0.123);
  for (const s of sides) {
    const path = reflect(s, [
      [0.014, 3.918, -0.097],
      [0.405, 3.666, -0.078],
      [0.424, 3.26, -0.171],
      [0.539, 2.863, -0.184],
      [0.695, 2.51, -0.162],
      [0.698, 1.815, -0.15],
      [0.619, 1.25, -0.139],
      [0.735, 0.833, -0.172],
    ]);
    pipe(white, path, (t) => 0.087 + 0.161 * t, 28, 21, 1.33, 5);
    pipe(
      gold,
      path.map(([x, y, z], i) => [x - 0.025 * s, y, z + 0.123 + i * 0.021]),
      0.017,
      20
    );
    pipe(
      white,
      reflect(s, [
        [0.159, 2.878, 0.171],
        [0.32, 2.783, 0.145],
        [0.421, 2.498, 0.149],
        [0.34, 2.184, 0.24],
        [0.497, 1.687, 0.236],
        [0.566, 1.058, 0.129],
        [0.408, 0.704, 0.286],
      ]),
      (t) => 0.072 + 0.104 * sin(t * PI),
      24,
      19,
      1,
      4
    );
    // Flared sleeves and arcing stole.
    const wrist = s < 0 ? [0.378, 2.519, 0.497] : [0.322, 1.931, 0.517];
    const drape = reflect(s, [
      [0.449, 2.672, 0.077],
      [0.559, 2.328, 0.074],
      [0.65, 1.795, 0.119],
      [0.771, 1.395, 0.041],
      [0.587, 1.503, 0.25],
      [wrist[0] + 0.111, wrist[1] - 0.304, wrist[2] - 0.098],
      wrist,
    ]);
    pipe(white, drape, (t) => 0.141 + 0.053 * sin(t * PI), 34, 23, 1, 6);
    for (let j = 0; j < 4; j++)
      pipe(
        j === 0 ? gold : white,
        drape
          .slice(1)
          .map(([x, y, z], i) => [x + j * 0.038 * s, y + 0.103 * j * (i === 2 ? 1 : 0), z + 0.188]),
        taper(j === 0 ? 0.023 : 0.036),
        17,
        5
      );
    pipe(
      gilt,
      reflect(s, [
        [0.027, 1.93, 0.375],
        [0.25, 2.232, 0.359],
        [0.37, 2.553, 0.236],
        [0.277, 2.782, 0.21],
        [0.136, 2.869, 0.246],
      ]),
      0.018,
      13,
      5
    );
    pipe(
      blueWhite,
      reflect(s, [
        [0.012, 2.337, 0.351],
        [0.205, 2.501, 0.329],
        [0.265, 2.723, 0.233],
        [0.134, 2.862, 0.267],
      ]),
      taper(0.059),
      10
    );
  }
  // Overlap the shoulder drape at the base of the neck. Two layers recede
  // into the front pleats, with a narrow ochre line along the inner edge.
  for (const side of sides) {
    surface(
      white,
      16,
      15,
      (u, v) => {
        if (side < 0) u = 1 - u;
        const crest = cos(12 * u + 5.4 * v);
        return [
          side * (0.205 + 0.228 * u - 0.189 * v + 0.106 * sin(PI * v)),
          2.979 - 0.733 * v - 0.173 * u,
          0.03 + 0.394 * sin(v * 1.89 + 0.32) - u * 0.081 + 0.022 * crest,
          0.81 + 0.16 * crest,
          u < 0.042 ? gilt : u < 0.115 ? blueWhite : white,
        ];
      },
      false
    );
  }
  // A necklace of seed pearls and a suspended jade pendant.
  for (let i = 0; i < 17; i++) {
    const a = (i - 8) * 0.185;
    oval(
      i % 4 ? gold : jade,
      0.256 * sin(a),
      2.777 - 0.241 * cos(a),
      0.282 + 0.137 * cos(a),
      0.029,
      0.029,
      0.029,
      6,
      4
    );
  }
  oval(gilt, 0, 2.472, 0.436, 0.057, 0.08, 0.031);
  oval(jade, 0, 2.475, 0.457, 0.036, 0.059, 0.022);
  palm(st, -1, 0.254, 1.966, 0.668, ivory, 0.899);
  // The narrow neck of the kundika rises from a celadon-cream body.
  const vaseX = 0.24,
    vaseZ = 0.721;
  form(
    0xaabfa7,
    [
      [2.003, 0.086],
      [2.044, 0.143],
      [2.16, 0.157],
      [2.227, 0.134],
      [2.302, 0.064],
      [2.415, 0.056],
      [2.44, 0.085],
      [2.466, 0.074],
      [2.456, 0.045],
      [2.366, 0.023],
    ].map(([y, r]) => [y, r, r, vaseZ, vaseX]),
    18
  );
  hoop(gold, vaseX, 2.445, vaseZ, 0.082, 0.082, 0.018, 12);
  hoop(jade, vaseX, 2.179, vaseZ, 0.158, 0.158, 0.015, 14);
  // Willow spray and raised hand.
  const branch = [
    [-0.301, 2.432, 0.705],
    [-0.424, 2.738, 0.747],
    [-0.795, 3.233, 0.56],
    [-1.086, 3.242, 0.511],
    [-1.172, 2.992, 0.482],
  ];
  pipe(0x725224, branch, (t) => 0.016 - 0.01 * t, 18, 5);
  for (let i = 0; i < 10; i++) {
    const u = i / 9,
      x = -0.506 - 0.643 * u,
      y = 2.885 + 0.394 * sin(u * 2.65),
      z = 0.707 - 0.221 * u;
    pipe(
      jade,
      [
        [x, y, z],
        [x - 0.099, y - 0.044, z],
        [x - 0.139, y - 0.214, z],
      ],
      taper(0.037),
      6,
      4,
      0.35
    );
  }
  oval(ivory, -0.371, 2.598, 0.722, 0.105, 0.152, 0.066, 12, 7);
  for (let j = 0; j < 4; j++) {
    const x = -0.442 + 0.046 * j,
      upper = j < 2;
    finger(
      st,
      ivory,
      [
        [x, 2.626, 0.719],
        [x - 0.014, 2.742, 0.771],
        [upper ? x - 0.031 : -0.348, upper ? 2.861 : 2.692, 0.786],
      ],
      0.028
    );
  }
  finger(
    st,
    ivory,
    [
      [-0.311, 2.556, 0.779],
      [-0.269, 2.679, 0.803],
      [-0.35, 2.698, 0.816],
    ],
    0.039
  );
  st.stretch(torso, 0.5, 1.003, 0.89);
  head(st, 'guanyin', 0, 3.384, 0.064, 0.265, 0.34, 0.289);
  // A high chignon, a golden finial and a folded white hood behind the head.
  oval(hair, 0, 3.866, -0.041, 0.164, 0.238, 0.19);
  hoop(gilt, 0, 3.933, -0.028, 0.174, 0.173, 0.027);
  oval(gold, 0, 4.076, -0.041, 0.051, 0.077, 0.051);
  oval(white, 0, 3.435, -0.237, 0.369, 0.503, 0.178, 21, 10);
}
function seated(st, id) {
  const { form, oval, hoop, pipe, ring } = st;
  const laugh = id === 'maitreya',
    prince = id === 'manjusri';
  const silk = laugh ? red : prince ? 0x864024 : 0x28394e;
  const trim = laugh ? gold : prince ? jade : 0xaf752c;
  const tone = laugh ? 0xd09b5f : prince ? 0xe0ad69 : 0xd6a55b;
  halo(st, laugh ? 2.86 : 3.03, laugh ? 1.028 : 0.902, -0.73);
  const torso = st.start();
  // The lower folds follow the line of each crossed knee.
  oval(silk, 0, 0.916, 0, 1.504, 0.474, 1.06, 32, 16);
  for (const s of sides) {
    oval(silk, 0.742 * s, 1.103, 0.397, 0.73, 0.463, 0.645, 20, 12, 0.134 * s);
    // Pleats narrow towards the tucked end of each leg. A single folded
    // surface joins the crests so the fabric casts a shadow into each trough.
    st.surface(
      silk,
      25,
      22,
      (u, v) => {
        if (s < 0) u = 1 - u;
        const a = u * 1.47,
          fold = sin((v * 3.2 + 0.19 * u + 0.057 * sin(u * 7)) * tau);
        const radial = 1 + 0.027 * fold;
        return [
          s * 1.49 * sin(a),
          0.801 +
            (laugh ? 0.483 : 0.462) * v +
            0.299 * u * u +
            0.103 * pow(u - 0.54, 2) +
            0.032 * sin(6 * u + 2 * v) +
            0.085 * sin(2 * a),
          (0.426 + 0.695 * cos(a) + 0.12 * sin(2 * a)) * radial - 0.035 * v + (laugh ? 0.046 : 0),
          0.765 + 0.206 * fold + 0.012 * sin(19 * u),
          v < 0.05 ? gold : v < 0.119 ? trim : silk,
        ];
      },
      false
    );
  }
  if (!laugh) {
    for (const s of sides) oval(tone, s * 0.503, 1.377, 0.477, 0.381, 0.132, 0.214, 12, 6, -s * 0.272);
  }
  form(
    silk,
    [
      [0.814, 0.78, 0.73],
      [1.43, 0.743, 0.618],
      [1.755, 0.687, 0.514],
      [2.028, 0.756, 0.53],
      [2.35, 0.805, 0.431],
      [2.46, 0.691, 0.317],
      [2.531, 0.351, 0.169],
      [2.551, 0, 0],
    ],
    24
  );
  form(
    tone,
    [
      [2.081, 0.624, 0.513, 0.06, 0, 0.64],
      [2.302, 0.573, 0.394, 0.121, 0, 0.79],
      [2.429, 0.425, 0.331, 0.124, 0, 0.78],
      [2.534, 0.294, 0.262, 0.091, 0, 0.77],
      [2.62, 0.278, 0.218, 0.084, 0, 0.69],
      [2.761, 0.281, 0.228, 0.084, 0, 0.59],
      [2.86, 0.261, 0.228, 0.084, 0, 0.43],
    ],
    24
  );
  for (let i = 0; i < 3; i++) hoop(tone, 0, 2.568 + 0.052 * i, 0.084, 0.277, 0.22, 0.009);
  if (laugh) {
    const chest = [
      [0.998, 0.448, 0.33, 0.344],
      [1.109, 0.666, 0.543, 0.388],
      [1.216, 0.771, 0.599, 0.449],
      [1.365, 0.849, 0.657, 0.518],
      [1.541, 0.883, 0.689, 0.53],
      [1.69, 0.871, 0.692, 0.51],
      [1.849, 0.817, 0.633, 0.471],
      [1.94, 0.772, 0.579, 0.424],
      [2.061, 0.74, 0.539, 0.338],
      [2.184, 0.737, 0.5, 0.258],
      [2.275, 0.751, 0.462, 0.207],
      [2.37, 0.746, 0.404, 0.166],
      [2.463, 0.682, 0.357, 0.151],
      [2.536, 0.48, 0.31, 0.11],
      [2.613, 0.358, 0.272, 0.076],
      [2.683, 0.317, 0.245, 0.084],
    ];
    form(tone, chest, 42, ([x, y, z], a) => {
      const groove = exp(-(((y - 2.105 + 0.06 * sin(abs(x) * 5)) / 0.07) ** 2));
      return [x, y, z - 0.019 * groove * cos(a), 0.977 - 0.16 * groove];
    });
    oval(amber, 0, 1.541, 1.216, 0.039, 0.026, 0.009);
    for (const s of sides) {
      const collar = reflect(s, [
        [0.354, 2.54, 0.173],
        [0.659, 2.415, 0.398],
        [0.724, 2.002, 0.628],
        [0.875, 1.5, 0.74],
        [1.055, 1.33, 0.887],
      ]);
      pipe(silk, collar, 0.185, 16, 8);
      pipe(
        gold,
        collar.map(([x, y, z]) => [x - s * 0.125, y, z + 0.132]),
        0.035,
        12,
        5
      );
      const cord = [];
      for (let i = 0; i < 14; i++) {
        const t = i / 13,
          a = 1.14 * (1 - t);
        const x = 0.542 * sin(a),
          y = 1.959 + 0.611 * (1 - cos(a)) + 0.339 * (1 - t);
        // Each bead rests on the outer envelope of the chest, belly
        // or near shoulder. The centre knot is shared by the two strands.
        const k = min(chest.length - 1, max(1, chest.filter(([h]) => h < y).length)),
          lower = chest[k - 1],
          upper = chest[k],
          f = (y - lower[0]) / (upper[0] - lower[0]);
        const on = ([, rx, rz, cz]) => cz + rz * sqrt(max(0, 1 - (x / rx) ** 2));
        const z = 0.046 + on(lower) * (1 - f) + on(upper) * f;
        cord.push([s * x, y, z]);
        if (i !== 13 || s > 0) oval(i % 4 ? earth : gilt, s * x, y, z, 0.063, 0.064, 0.063, 8, 6);
      }
      pipe(earth, cord, 0.017, 15, 5);
    }
    // Gathered hemp sack and the knotted mouth held in the left hand.
    oval(0xb68549, 1.105, 1.464, 0.378, 0.513, 0.582, 0.489, 23, 13);
    oval(0xb68549, 1.023, 1.946, 0.653, 0.202, 0.254, 0.18, 10, 7);
    oval(0xd3a559, 0.994, 2.178, 0.691, 0.31, 0.152, 0.23, 11, 6);
    hoop(gold, 1.023, 2.051, 0.681, 0.188, 0.166, 0.033, 12);
  } else {
    // One continuous, overlapping kasaya. The raised crossing edge carries
    // two narrow gilt stripes, while the fully modelled folds fan out below.
    st.surface(
      silk,
      40,
      39,
      (u, v) => {
        const angle = (u - 0.5) * 2.31,
          a = sin(angle),
          fall = 1 - v;
        const arc = 0.214 * a * a + 0.151 * a + 0.053 * sin(2.3 * a + 0.52);
        const crease = (5.3 * v + 0.239 * a + 0.292 * sin(2.6 * a + 1.3 * v)) * tau;
        const fold = 0.68 * sin(crease) + 0.32 * sin(crease * 2 + 0.74);
        const radius = 0.848 - 0.066 * fall;
        const light = 0.802 + 0.216 * fold + 0.033 * sin(22 * a - 0.71 * v);
        const c = v > 0.984 || (v > 0.876 && v < 0.91) || v < 0.028 ? gold : v > 0.893 ? trim : silk;
        return [
          a * radius,
          2.126 + arc - 0.753 * fall - 0.087 * fall * a + 0.073 * fall * fall * sin(a * 4),
          0.119 + cos(angle) * (0.503 + 0.028 * fold) + 0.036 * fall,
          light,
          c,
        ];
      },
      false
    );
    const chain = [];
    for (let j = 0; j <= 28; j++) {
      const a = sin((j / 28 - 0.5) * 2.31),
        z = 0.131 + 0.515 * sqrt(1 - a * a);
      chain.push([a * 0.848, 2.126 + 0.214 * a * a + 0.151 * a + 0.053 * sin(2.3 * a + 0.52), z]);
    }
    pipe(gold, chain, 0.013, 28, 6);
    // Twisted silk braid immediately below the gilt collar.
    pipe(
      cream,
      chain.map(([x, y, z], i) => [x, y - 0.058 - 0.013 * cos(i * PI), z + 0.006]),
      0.007,
      56,
      4
    );
    pipe(
      gilt,
      chain.map(([x, y, z], i) => [x, y - 0.058 + 0.013 * cos(i * PI), z + 0.005]),
      0.008,
      56,
      4
    );
    // Continue the crossed mantle over the shoulder. The piping follows
    // each turned hem instead of hanging in front of the chest.
    for (const side of sides) {
      const hem = (a, v) => {
        const edge = 0.206 + 0.291 * v + side * 0.082 * sin(PI * v);
        const x = edge + (0.481 + 0.012 * v) * a;
        const q = 0.5 + 0.5 * cos(16 * a + 4 * v - 2 * v * a);
        return [
          side * x,
          2.565 - 0.492 * v - 0.141 * a * a + 0.024 * sin(4 * a + v),
          0.096 +
            0.42 * sin(1.69 * v + 0.334) -
            0.279 * a * a +
            0.054 * q -
            0.224 * v ** 4 -
            0.137 * (1 - v) ** 4,
          0.683 + 0.306 * q,
        ];
      };
      st.surface(silk, 18, 12, (u, v) => hem(side < 0 ? u : 1 - u, v), false);
      for (const a of [0.019, 0.086]) {
        const path = Array.from({ length: 12 }, (_, j) => hem(a, j / 11).slice(0, 3));
        pipe(a > 0.05 ? gold : trim, path, a > 0.05 ? 0.007 : 0.021, 11, 4);
      }
    }
    if (prince) {
      for (let i = 0; i < 17; i++) {
        const a = (i - 8) * 0.152;
        oval(
          i % 3 ? gold : jade,
          0.534 * sin(a),
          2.452 - 0.414 * cos(a),
          0.376 + 0.269 * cos(a),
          0.049,
          0.055,
          0.047,
          6,
          4
        );
      }
      ring(gilt, 0, 2.006, 0.667, 0.095, 0.023);
      oval(ruby, 0, 2.008, 0.668, 0.069, 0.079, 0.039);
    }
  }
  for (const s of sides) {
    const x1 = s * 0.88;
    const hand = laugh
      ? s < 0
        ? [-1.024, 1.405, 1]
        : [1.047, 1.982, 0.861]
      : prince
        ? [s * 1.053, 1.967, 0.76]
        : s < 0
          ? [-0.996, 2.032, 0.758]
          : [0.014, 1.58, 0.83];
    const elbow = [s * 1.019, 1.741, 0.259];
    pipe(
      silk,
      [[s * 0.49, 2.325, -0.016], [s * 0.789, 2.285, 0.013], elbow, [s * 1.063, 1.509, 0.396]],
      (t) => 0.26 + 0.085 * sin(t * PI),
      22,
      22,
      1,
      6
    );
    for (let k = 0; k < 3; k++)
      pipe(
        k === 1 ? gilt : silk,
        reflect(s, [
          [0.848, 2.304 - k * 0.176, 0.255],
          [1.12, 2.183 - k * 0.173, 0.302],
          [1.29, 2.106 - k * 0.159, 0.018],
        ]),
        taper(0.052)
      );
    const [a, b, c] = hand;
    pipe(
      silk,
      [elbow, [s * 0.993, 1.619, 0.568], [(a + x1) * 0.5, (1.594 + b) / 2, c * 0.91], hand],
      (t) => 0.265 - 0.14 * t,
      27,
      24,
      1,
      6
    );
    for (let i = 0; i < 4; i++) {
      const x = s * (0.944 + 0.079 * i);
      pipe(
        i === 0 ? trim : silk,
        [
          [x, 1.489, 0.423],
          [x + s * 0.069, 1.603, 0.576],
          [x + 0.11 * s, 1.776, 0.485],
          [x, 2.028, 0.356],
        ],
        taper(0.04),
        8,
        5
      );
    }
    const [X, Y, Z] = [(a * 3 + x1) * 0.25, (1.594 + 3 * b) / 4, c * 0.95];
    oval(silk, X, Y - 0.036, Z - 0.019, 0.18, 0.173, 0.183, 15, 10);
    // Turned cuffs surround both wrists and conceal the ends of the sleeves.
    if (!laugh && !prince && s > 0) {
      for (let j = 0; j < 3; j++) {
        const x = 0.225 + 0.042 * j;
        const arc = Array.from({ length: 21 }, (_, k) => [
          x,
          1.583 + 0.17 * sin((tau * k) / 20),
          0.809 + 0.186 * cos((tau * k) / 20),
        ]);
        pipe(j === 1 ? trim : gold, arc, j === 1 ? 0.039 : 0.019, 20, 6);
      }
    } else if (!laugh || s > 0) {
      for (let j = 0; j < 3; j++)
        hoop(
          j === 1 ? trim : gold,
          X,
          Y - 0.106 + 0.045 * j,
          Z,
          0.178,
          0.181,
          j === 1 ? 0.034 : 0.017,
          20
        );
    }
    if (!laugh && !prince && s > 0) {
      palm(st, -1, a, b, c + 0.017, tone, 1.27);
      form(0x29353a, [
        [1.645, 0.113, 0.117, 0.863],
        [1.661, 0.22, 0.205, 0.863],
        [1.775, 0.334, 0.314, 0.863],
        [1.918, 0.337, 0.334, 0.863],
        [1.922, 0.281, 0.288, 0.863],
        [1.822, 0, 0, 0.863],
      ]);
      hoop(gold, 0, 1.908, 0.863, 0.331, 0.331, 0.032);
      hoop(gilt, 0, 1.738, 0.863, 0.299, 0.297, 0.016);
      oval(jade, 0, 1.899, 0.869, 0.209, 0.082, 0.217, 14, 7);
    } else if (!laugh && !prince) {
      // Abhaya gesture. The heel, two palm pads, phalanges and thumb
      // meet at different heights instead of a single straight knuckle line.
      oval(tone, a, b, c, 0.163, 0.198, 0.083, 18, 11);
      oval(tone, a + 0.09, b - 0.031, c + 0.048, 0.073, 0.126, 0.046, 12, 8, -0.307);
      oval(tone, a - 0.072, b - 0.017, c + 0.033, 0.071, 0.139, 0.041, 11, 7, 0.242);
      for (let i = 0; i < 4; i++) {
        const x = a - 0.117 + i * 0.077;
        const high = b + [0.315, 0.377, 0.389, 0.365][i],
          spread = [-0.012, -0.006, 0.001, 0.012][i];
        finger(
          st,
          tone,
          [
            [x, b + 0.052, c],
            [x, b + 0.121, c + 0.018],
            [x + spread * 0.6, b + 0.253, c + 0.018],
            [x + spread, high - 0.03, c + 0.033],
            [x + spread + 0.002, high, c + 0.04],
          ],
          i ? 0.043 : 0.036
        );
      }
      finger(
        st,
        tone,
        [
          [a + 0.068, b - 0.077, c + 0.018],
          [a + 0.145, b - 0.005, c + 0.054],
          [a + 0.182, b + 0.081, c + 0.084],
          [a + 0.205, b + 0.16, c + 0.09],
          [a + 0.207, b + 0.189, c + 0.082],
        ],
        0.064
      );
      for (let i = 0; i < 2; i++) {
        pipe(
          0xbc753d,
          [
            [a - 0.129, b + 0.084 - i * 0.065, c + 0.05],
            [a - 0.017, b + 0.044 - i * 0.049, c + 0.086],
            [a + 0.069, b + 0.067 - i * 0.051, c + 0.079],
          ],
          taper(0.005),
          7,
          4
        );
      }
    } else {
      grasp(st, tone, s, a, b, c, 1, laugh && s < 0);
    }
  }
  if (prince) {
    sword(st, -1.067, 1.947, 0.844, 1.641, -0.207);
    pipe(
      jade,
      [
        [1.03, 1.455, 0.836],
        [1.011, 1.94, 0.842],
        [1.207, 2.364, 0.837],
        [1.272, 2.765, 0.752],
      ],
      0.036
    );
    for (let j = -2; j <= 2; j++)
      oval(
        j % 2 ? 0xcd9185 : 0xac463c,
        1.272 + 0.112 * j,
        2.732,
        0.741,
        0.129,
        0.247,
        0.156,
        8,
        6,
        -j * 0.454
      );
    for (let i = 0; i < 3; i++)
      oval(i % 2 ? cream : jade, 1.272, 2.94 + 0.042 * i, 0.748, 0.379, 0.044, 0.202, 14, 5);
  }
  st.stretch(torso, 0.5, laugh ? 1.058 : 1.092, laugh ? 0.972 : 0.915);
  head(
    st,
    id,
    0,
    laugh ? 3.263 : 3.335,
    0.113,
    laugh ? 0.524 : 0.408,
    laugh ? 0.542 : 0.487,
    laugh ? 0.533 : 0.433,
    tone
  );
}
// A narrow pierced aureole, a second ring and chased cloud cusps.
function halo(st, y, r, z = -0.52) {
  const { ring, oval, pipe } = st;
  ring(gilt, 0, y, z, r, 0.061, 40);
  ring(gold, 0, y, z + 0.042, r, 0.029, 40);
  ring(gold, 0, y, z, r + 0.13, 0.015, 40);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    oval(
      i % 4 ? gold : ruby,
      sin(a) * (r + 0.093),
      y + cos(a) * (r + 0.093),
      z + 0.002,
      0.035,
      0.036,
      0.035,
      5,
      3
    );
    if (cos(a) < -0.36) continue;
    const pts = [-0.125, -0.041, 0, 0.041, 0.125].map((l) => [
      sin(a + l) * (r + 0.118 + 0.143 * exp(-l * l * 300)),
      y + cos(a + l) * (r + 0.118 + 0.143 * exp(-l * l * 300)),
      z,
    ]);
    pipe(gilt, pts, taper(0.031), 5, 4);
  }
}
// Thumb and finger sweeps taper softly at the tip. The radius swells a
// little beyond each joint, leaving a warm shadow in the carved knuckles.
function finger(st, c, points, r) {
  st.pipe(
    c,
    points,
    (t) =>
      r *
      (1 -
        0.206 * t +
        0.035 * cos(t * tau * 2.3) +
        0.089 * exp(-(((t - 0.472) / 0.061) ** 2)) +
        0.067 * exp(-(((t - 0.744) / 0.064) ** 2))) *
      sqrt(max(0, 1 - max(0, (t - 0.804) / 0.196) ** 2)),
    12,
    7
  );
}
function grasp(st, tone, s, x, y, z, scale, relaxed) {
  const at = (a, b, c) => [x + s * scale * a, y + b * scale, z + c * scale];
  st.oval(tone, x, y, z, 0.167 * scale, 0.149 * scale, 0.131 * scale, 14, 8);
  for (let i = 0; i < 4; i++) {
    const px = -0.121 + i * 0.078,
      drop = 0.021 * abs(i - 1) + 0.007 * i,
      len = relaxed ? [0.076, 0.101, 0.093, 0.062][i] : [0.019, 0.034, 0.025, 0.006][i];
    finger(
      st,
      tone,
      [
        at(px, 0.057 - drop, 0.027),
        at(px + 0.012, 0.063 - drop, 0.112),
        at(px + 0.008, -0.024 - drop, 0.161),
        at(px - 0.017, -0.083 - drop, 0.137 + len * 0.6),
        at(px - 0.059, -0.111 - drop - len, 0.077 + len),
      ],
      i === 3 ? 0.038 : 0.045
    );
    // A shallow nail plate on the distal phalanx follows the change
    // in inclination from an open, resting hand to a closed grip.
    const k = scale * (i === 3 ? 0.83 : 1);
    st.oval(
      tone === 0xd09b5f || tone === 0xe0ad69 ? 0xf1c387 : tone,
      ...at(px - 0.035, -0.093 - drop - len * 0.41, 0.143 + 0.81 * len),
      0.023 * k,
      0.034 * k,
      0.013 * k,
      7,
      4,
      -s * 0.289,
      relaxed ? -0.304 : -0.88
    );
    for (const dy of [0, 0.011]) {
      const q = 0.025;
      st.pipe(
        0x965633,
        [
          at(px - q, -0.039 - drop - dy, 0.187 + 0.056 * len),
          at(px, -0.044 - drop - dy, 0.201 + 0.043 * len),
          at(px + q, -0.036 - drop - dy, 0.186 + 0.054 * len),
        ],
        taper(0.0031 * scale),
        3,
        3
      );
    }
  }
  finger(
    st,
    tone,
    [
      at(-0.109, 0.026, 0.046),
      at(-0.147, 0.121, 0.094),
      at(-0.084, 0.128, 0.171),
      at(0.027, 0.101, 0.189),
      at(0.064, 0.076, 0.19),
    ],
    0.059
  );
}
// A palm supporting the offering, with individual curled fingertips.
function palm(st, s, x, y, z, tone = skin, scale = 1) {
  const { oval, pipe } = st;
  oval(tone, x, y, z, 0.181 * scale, 0.09 * scale, 0.15 * scale, 11, 7);
  for (let i = 0; i < 4; i++) {
    const u = (i * 0.057 - 0.09) * scale;
    finger(
      st,
      tone,
      [
        [x + s * 0.044, y, z + u],
        [x + s * 0.177 * scale, y + 0.014, z + u],
        [x + s * (0.223 - 0.006 * i) * scale, y + 0.034, z + u * 1.03],
        [x + s * [0.244, 0.286, 0.302, 0.273][i] * scale, y + 0.059, z + u * 1.063],
      ],
      (i === 0 ? 0.029 : 0.033) * scale
    );
  }
  oval(
    tone,
    x - s * 0.016,
    y + 0.054,
    z + 0.12 * scale,
    0.12 * scale,
    0.047 * scale,
    0.056 * scale,
    9,
    5,
    s * 0.31
  );
}
function sword(st, x, y, z, h, slant = 0) {
  const { oval, pipe, form } = st;
  const fast = (l) => x + l * slant;
  pipe(
    earth,
    [
      [x - slant * 0.29, y - 0.29, z],
      [fast(0.258), y + 0.258, z],
    ],
    0.042,
    1,
    8
  );
  oval(gold, x - slant * 0.29, y - 0.29, z, 0.072, 0.069, 0.072);
  const base = y + 0.225;
  pipe(
    gold,
    [
      [-0.216, 0.074],
      [-0.132, 0.015],
      [0, 0],
      [0.132, 0.015],
      [0.216, 0.074],
    ].map(([u, v]) => [fast(0.225) + u, base + v, z]),
    0.035,
    6,
    6
  );
  oval(gilt, fast(0.225), base, z, 0.119, 0.081, 0.061);
  oval(ruby, fast(0.225), base + 0.018, z + 0.067, 0.042, 0.041, 0.019);
  form(
    0xccded6,
    [
      [base, 0.093, 0.031, z, fast(0.225)],
      [base + h * 0.85, 0.062, 0.027, z, fast(0.225 + h * 0.85)],
      [base + h, 0, 0, z, fast(h + 0.225)],
    ],
    4
  );
  pipe(
    gold,
    [
      [fast(0.225), base, z + 0.036],
      [fast(0.225 + 0.86 * h), base + h * 0.86, z + 0.027],
    ],
    0.011,
    1,
    4
  );
}

// Guardian hands. Each grip starts inside its cuff. The broad metacarpal
// section narrows under the knuckles, then each finger follows its own arc.
export function guardianHand(st, k, j, wrist, paint) {
  if (!st.study) return handForms(st, k, j, wrist, paint);
  // Sample only the palm and proximal phalanges for the join. No lift is
  // applied to the spaces between the fingers or to the finger pads.
  const parts = [];
  const collect = (color, n, m, at) => {
    const rows = Array.from({ length: m + 1 }, (_, v) =>
      Array.from({ length: n }, (_, u) => at(u / n, v / m))
    );
    const points = [];
    const stop = parts.length ? 0.42 : 1;
    for (let v = 1; v < m * stop; v++) {
      for (let u = 0; u < n; u++) {
        const col = rows[v][u];
        const p = new V(...col);
        const normal = new V(...rows[v][(u + 1) % n])
          .sub(new V(...rows[v][(u + n - 1) % n]))
          .cross(new V(...rows[v + 1][u]).sub(new V(...rows[v - 1][u])))
          .normalize();
        const f = min(1, (stop - v / m) * 10);
        points.push({ p, normal, col, f: f * f * (3 - 2 * f) });
      }
    }
    parts.push({ color, n, m, points, rows });
  };
  handForms({ study: true, surface: collect }, k, j, wrist, paint);
  const base = parts[0].points;
  const roots = parts.slice(1).flatMap((d) => d.points);
  // A small rolling fillet between two intersecting surfaces. Estimate
  // the local tangent plane from samples within a fingertip width and
  // move each sheet along the bisector, leaving the inner union intact.
  function fillet(sheet, other) {
    const h = 0.034;
    // Cell width equals the kernel support. The query only touches
    // samples from this cell and its twenty-six neighbours.
    const buckets = new Map();
    const offsets = [];
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) offsets.push(a + 64 * b + 4096 * c);
    const cell = (p) => Math.floor(25 * p.x) + 64 * Math.floor(25 * p.y) + 4096 * Math.floor(25 * p.z);
    for (const q of other) {
      const key = cell(q.p);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(q);
    }
    for (const { p, normal, col, f } of sheet) {
      let weight = 0,
        distance = 0;
      const average = new V();
      const key = cell(p);
      for (const offset of offsets) {
        const near = buckets.get(key + offset);
        if (!near) continue;
        for (const q of near) {
          const r = p.distanceToSquared(q.p);
          if (r > 0.0016) continue;
          const cosAngle = normal.dot(q.normal);
          if (cosAngle < -0.3) continue;
          const k = 1 - r / 0.0016;
          const cube = k * k * k;
          const w = q.f * cube * cube * min(1, 2 * (cosAngle + 0.3));
          average.addScaledVector(q.normal, w);
          distance += w * (q.normal.dot(p) - q.normal.dot(q.p));
          weight += w;
        }
      }
      if (weight < 0.001) continue;
      average.normalize();
      const d = abs(distance / weight);
      if (d >= h) continue;
      const shift = h * 0.25 * (1 - d / h) ** 2 * f * min(1, weight * 4);
      const bisector = average.add(normal);
      const q = p.clone().addScaledVector(bisector, shift / max(0.9, normal.dot(bisector)));
      col[0] = q.x;
      col[1] = q.y;
      col[2] = q.z;
    }
  }
  fillet(base, roots);
  fillet(roots, base);
  for (const { color, n, m, rows } of parts) {
    st.surface(color, n, m, (u, v) => rows[Math.round(v * m)][Math.round(u * n) % n]);
  }
}
function handForms(st, k, j, wrist, paint) {
  const palm = (points, normal) => handSweep(st, paint, [wrist, ...points], normal, 0);

  const digit = (r, points, normal = [0, 0, 1]) => handSweep(st, paint, points, normal, r);
  const radii = [0.037, 0.0385, 0.035, 0.0315];
  // Plucking hand. Let the index and thumb reach the strings while the
  // other fingers fold back, clearing the bridge on the soundboard.
  if (k === 0 && j < 0) {
    palm(
      [
        [-0.436, 1.638, 1.063],
        [-0.359, 1.605, 1.066],
        [-0.241, 1.568, 1.071],
      ],
      [0, 0, 1]
    );
    digit(
      0.048,
      [
        [-0.441, 1.67, 1.04],
        [-0.354, 1.699, 1.061],
        [-0.269, 1.742, 1.066],
        [-0.193, 1.769, 1.063],
        [-0.106, 1.698, 1.016],
      ],
      [0.42, 0.78, 0.88]
    );
    for (let i = 0; i < 4; i++) {
      const x = -0.288 - 0.022 * i,
        y = 1.653 - 0.0555 * i;
      digit(radii[i], [
        [x - 0.124 + 0.026 * i, y + 0.028, 1.054],
        [x - 0.009, y, 1.094 - 0.004 * i],
        [x + [0.115, 0.097, 0.074, 0.047][i], y + 0.011 - 0.018 * i, 1.113 - i * 0.005],
        [x + [0.171, 0.143, 0.106, 0.081][i], y - 0.028 - 0.014 * i, 1.091],
        [x + [0.188, 0.13, 0.076, 0.047][i], y - 0.079 - 0.007 * i, i === 0 ? 1.01 : 1.04],
      ]);
    }
    return;
  }
  // Cup the jewel. The middle and ring fingers carry its weight.
  if (k === 2 && j > 0) {
    palm(
      [
        [0.503, 1.628, 0.688],
        [0.469, 1.656, 0.762],
        [0.444, 1.712, 0.875],
      ],
      [0, -1, 0.3]
    );
    digit(
      0.049,
      [
        [0.523, 1.646, 0.658],
        [0.584, 1.692, 0.694],
        [0.609, 1.764, 0.734],
        [0.605, 1.823, 0.764],
        [0.566, 1.875, 0.792],
      ],
      [1, 0, 0.4]
    );
    for (let i = 0; i < 4; i++) {
      const x = 0.555 - 0.068 * i,
        y = 1.671 + 0.0065 * i,
        h = [0.192, 0.207, 0.166, 0.121][i];
      digit(radii[i], [
        [x + 0.031 * (i - 1), y - 0.009 * i, 0.723],
        [x - 0.004, y + 0.018, 0.8],
        [x - 0.011, y + 0.067, 0.881 - 0.008 * i],
        [x - 0.013 - 0.007 * i, y + h * 0.75, 0.906 - 0.015 * i],
        [x - 0.011 - 0.009 * i, y + h, [0.862, 0.87, 0.853, 0.811][i]],
      ]);
    }
    return;
  }
  // Unoccupied hands: two raised fingers and a curled ring finger for
  // Virudhaka, a relaxed downward turn of the palm for Vaisravana.
  if (j < 0 && k !== 2) {
    const raised = k === 1;
    const p = raised
      ? (a, b, c) => [-0.308 + a, 1.806 + b, 0.862 + c]
      : (a, b, c) => [-0.366 + a, 1.593 - b, 0.86 + c];
    palm([p(-0.029, -0.042, -0.081), p(0, 0, 0), p(0.01, 0.061, 0.115)], [0, -1, 0.25]);
    digit(
      0.047,
      [
        p(0.047, -0.03, -0.06),
        p(0.104, -0.012, -0.01),
        p(0.163, 0.018, 0.043),
        p(0.168, 0.082, 0.088),
        p(0.087, 0.112, 0.146),
      ],
      [0.8, 0.2, 1]
    );
    for (let i = 0; i < 4; i++) {
      const x = 0.114 - 0.067 * i;
      const s = raised && i < 2;
      const len = raised ? [0.257, 0.29, 0.123, 0.106][i] : [0.188, 0.214, 0.182, 0.146][i];
      digit(radii[i], [
        p(x - 0.02, 0.009, -0.034),
        p(x, 0.035, 0.061),
        p(x + 0.005, 0.097, 0.109),
        p(x + 0.015 - 0.008 * i, s ? 0.188 : len * 0.84, s ? 0.133 : 0.059),
        p(x + (s ? 0.047 - 0.072 * i : 0.021 - 0.017 * i), len, s ? 0.084 : -0.012),
      ]);
    }
    return;
  }
  // Opposable grip in the local frame of each attribute. The neck and
  // serpent take a wider opening between the thenar pad and fingertips.
  const fret = k === 0,
    serpent = k === 2;
  function p(a, b, c) {
    if (fret)
      return [
        -0.174 + 0.78 * a + 0.625 * (1.026 + b),
        1.548 - 0.625 * a + 0.78 * (1.026 + b),
        0.921 + c,
      ];
    if (serpent)
      return [-0.731 - 0.815 * a - 0.579 * b, 1.951 - 0.579 * a + 0.815 * b, 0.778 + c - 0.28 * b];
    if (k === 1) return [0.824 + a + 0.168 * b, 1.674 + b, 0.842 + c];
    return [0.825 + a, 1.922 + b, 0.749 + c];
  }
  const pad = serpent ? 0.029 : k === 3 ? -0.006 : 0;
  palm(
    [p(0.072 + pad, -0.015, -0.09), p(0.099 + pad, 0, -0.032), p(0.088 + pad, 0, 0.087 + pad)],
    fret ? [0.78, -0.625, 0] : serpent ? [-0.815, -0.579, 0] : [1, 0, 0]
  );
  for (let i = 0; i < 4; i++) {
    const y = 0.095 - 0.06 * i,
      d = [0.002, 0.011, 0.004, -0.007][i],
      w = 0.09 + d + pad;
    if (fret) {
      const t = [0.143, 0.055, -0.023, -0.109][i];
      digit(radii[i], [
        p(0.099, y, -0.042),
        p(0.106, y, 0.046),
        p(0.101 - i * 0.004, t, 0.1),
        p([0.041, 0.025, 0.05, 0.067][i], t + 0.004, 0.12 - i * 0.005),
        p([-0.018, -0.04, -0.006, 0.026][i], t - 0.008, 0.075),
      ]);
    } else {
      const t = y - (k === 3 ? 0.021 : 0) + [0.004, 0.002, 0.004, 0.008][i];
      digit(
        radii[i],
        [
          p(0.089 + pad, y, -0.045),
          p(0.094 + pad, y, 0.035 + pad),
          p(0.041 + d, y - 0.006, 0.075 + pad),
          p(-0.043 - d, t, 0.081 + pad - 0.003 * i),
          p(-w + 0.023, t - 0.013 + i * 0.004, -0.016 + 0.013 * i),
        ],
        [j * -0.94, serpent ? -0.45 : 0, 0.57]
      );
    }
  }
  if (fret)
    digit(
      0.048,
      [
        p(0.084, 0.058, -0.084),
        p(0.017, 0.063, -0.094),
        p(-0.061, 0.093, -0.085),
        p(-0.092, 0.157, -0.051),
        p(-0.073, 0.208, 0.013),
      ],
      [-1, 0.2, 0.3]
    );
  else {
    const h = k === 3 ? 0.081 : 0.041;
    digit(
      0.05,
      [
        p(0.048, 0.032, -0.118),
        p(-0.04, 0.08, -0.095 - pad),
        p(-0.104 - pad, 0.107, 0.003),
        p(-0.068 - pad, 0.112, 0.112 + pad),
        p(0.037, h, 0.126 + pad),
      ],
      [0, 0.33, 1]
    );
  }
}

// Parallel transport from the nail towards the wrist keeps the knuckle
// ridges on the dorsal side as the phalanges turn around the handle.
function handSweep(st, paint, points, normal, r) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  const n = st.study ? (r ? 34 : 46) : r ? 8 : 12,
    m = st.study ? (r ? 56 : 36) : r ? 16 : 11;
  let b = new V(...normal);
  const rings = [];
  for (let i = m; i >= 0; i--) {
    const t = i / m,
      axis = curve.getTangent(t),
      a = b.clone().cross(axis).normalize();
    b = axis.clone().cross(a).normalize();
    rings[i] = { p: curve.getPoint(t), a, b };
  }
  st.surface(paint, n, m, (u, t) => {
    const { p, a, b } = rings[Math.round(t * m)],
      w = -u * tau,
      s = sin(w),
      c = cos(w);
    const oval = (x, z, l) => [...p.clone().addScaledVector(a, x).addScaledVector(b, z).toArray(), l];
    if (!r) {
      const f = sqrt(max(0, 1 - (max(0, t - 0.717) / 0.283) ** 2 - (max(0, 0.142 - t) / 0.142) ** 2));
      // Shallow extensor tendons blending into the knuckles.
      const ridges = cos(PI * 4.1 * s) * max(0, c) ** 2 * sin(2.51 * t) ** 4;
      return oval(
        s * f * (0.094 + 0.054 * sin(2.38 * t)),
        c * f * (0.104 - 0.054 * t - 0.0065 * ridges),
        0.842 + 0.182 * t - 0.089 * ridges
      );
    }
    const g = (x, h) => exp(-((x / h) ** 2));
    const joint = g(t - 0.272 + 0.021 * s, 0.108) + g(t - 0.5, 0.062) + 0.73 * g(t - 0.719, 0.061);
    const back = max(0, c),
      front = max(0, -c);
    const fold =
      g(t - 0.481 + 0.014 * s * s, 0.012) +
      0.7 * g(t - 0.529 + 0.011 * s * s, 0.01) +
      0.84 * g(t - 0.697 + 0.016 * s * s, 0.011);
    const tip = sqrt(max(0, 1 - (max(0, t - 0.838) / 0.162) ** 2 - (max(0, 0.185 - t) / 0.185) ** 2));
    const shape =
      1.053 -
      0.224 * t +
      0.081 * joint +
      (r > 0.043 ? 0.45 : 0.265) * g(t - 0.09, 0.205) -
      0.048 * g(t - 0.617, 0.069);
    // On the study mesh, the long tendons broaden into each knuckle.
    // Keep a softer pad on the palm side of the two flexion creases.
    const hi = st.study ? 1 : 0;
    const tendon = hi * g(s, 0.34) * back * g(t - 0.383, 0.278);
    const groove =
      fold * (0.72 * back ** 3 + front ** 3) +
      hi * (0.33 * fold * s * s + 0.55 * g(t - 0.266 - 0.024 * s, 0.018) * back * back);
    // Incise a cuticle and raise the nail bed in the outer skin itself.
    const nail =
      back > 0
        ? ((s / (0.715 - hi * 0.058)) ** 4 +
            ((t - 0.849 + hi * (0.016 * s * s + 0.01)) / (0.099 - hi * (r > 0.043 ? 0.016 : 0.004))) **
              4) **
          0.25
        : 3;
    const bed = 1 / (1 + exp(25 * (nail - 1))),
      edge = g(nail - 1.09, 0.075);
    const relief = (0.052 * joint - 0.021 * g(t - 0.6, 0.092) - 0.019 * g(t - 0.376, 0.06)) * hi;
    const radius =
      r * tip * (shape + relief - (0.095 + 0.027 * hi) * groove - (0.066 + 0.057 * hi) * edge);
    const lip = hi * g(t - 0.922 + s * s * 0.026, 0.014) * bed;
    const glint = bed * (0.076 * hi + 0.065);
    // Soft quadrangular sections and flattened nail plates break the
    // cylindrical silhouette even when the figure is viewed without paint.
    const plane = hi * (0.114 * (1 - 0.6 * joint));
    return oval(
      s * radius * (1 + plane * c * c),
      c *
        radius *
        (1 +
          plane * s * s +
          0.063 * joint * back +
          0.13 * front * g(t - 0.844, 0.105) +
          glint +
          hi * 0.24 * s * s * bed +
          0.047 * tendon),
      0.855 +
        0.133 * t -
        (0.243 + hi * 0.149) * groove +
        (0.325 + hi * 0.142) * bed -
        (0.256 + hi * 0.174) * edge +
        0.126 * tendon +
        0.267 * lip +
        0.093 * hi * joint
    );
  });
}
