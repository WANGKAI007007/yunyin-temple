// Original articulated figure for the last ritual step. Units are metres,
// +Y is up and the altar is in the -Z direction. No WebGL dependency.
const { sin, cos, sqrt, PI, min, max, abs, exp, hypot } = Math;
const xAxis = [1, 0, 0],
  up = [0, 1, 0],
  back = [0, 0, 1];
const vadd = (a, b, s = 1) => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];
const sub = (a, b) => vadd(a, b, -1);
const mix = (a, b, t) => a * (1 - t) + b * t;
const lerp = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a) => {
  const d = hypot(...a) || 1;
  return a.map((q) => q / d);
};
const smooth = (x, lo, hi) => {
  const t = max(0, min(1, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
const pitched = (t) => [0, cos(t), -sin(t)];
const rear = (t) => [0, sin(t), cos(t)];

// Two 42 cm leg links and a hinged spine. Feet roll from standing to
// kneeling. Neck flexion is independent, so the head does not drive the spine.
export function devoteePose(progress) {
  const p = max(0, min(1, progress));
  const k = smooth(p, 0.024, 0.235) * (1 - smooth(p, 0.785, 0.982));
  const b = smooth(p, 0.224, 0.47) * (1 - smooth(p, 0.586, 0.796));
  const sway = sin(k * PI);
  const shin = 1.546 * k;
  const thigh = 0.025 + 0.665 * k + 0.22 * b + 0.61 * sway;
  const ankle = [0, 0.09, 0.28 + 0.082 * k];
  const knee = vadd(ankle, pitched(shin), 0.418);
  const hip = vadd(knee, pitched(-thigh), 0.427);
  const pitch = 0.043 + 0.2 * sway + 0.05 * k + 1.823 * b;
  const headPitch = 0.157 + 0.16 * sway + 0.101 * k + 1.36 * b;
  const spine = pitched(pitch);
  const shoulder = vadd(hip, spine, 0.514);
  const neck = vadd(hip, spine, 0.59);
  const head = vadd(vadd(neck, pitched(headPitch), 0.134), rear(headPitch), -0.034);
  return { k, b, ankle, knee, hip, pitch, spine, shoulder, neck, head, headPitch };
}

// Per-vertex lighting and a depth buffer keep interlocking cloth, palms
// and the cushion in the same space on both the panorama and WebGL paths.

const TAU = PI * 2;
const skin = [208, 143, 103],
  robe = [108, 59, 38],
  drape = [132, 70, 38],
  shadow = [54, 30, 26],
  piping = [197, 135, 60],
  ivory = [210, 186, 143],
  feet = [57, 48, 42];
let buffer;
function allocate(size) {
  const w = size,
    h = Math.ceil(size * 1.25);
  return {
    w,
    h,
    pixels: new Uint8ClampedArray(w * h * 4),
    depth: new Float32Array(w * h),
    verts: new Float32Array(12 * 4096),
  };
}
function scene(buf, pose, night, sitting = false) {
  const az = sitting ? 0.11 : 0.692,
    el = sitting ? 0.24 : 0.407,
    ca = cos(az),
    sa = sin(az),
    ce = cos(el),
    se = sin(el);
  const { w, h, pixels, depth, verts: v } = buf;
  const { k, b, ankle, knee, hip, pitch, spine, shoulder, neck, head, headPitch } = pose;
  const scale = sitting ? h / 1.24 : h / 2.09;
  const cx = 0.5 * w + (sitting ? 0 : 0.06) * scale,
    cy = h * (sitting ? 0.968 : 0.847);
  depth.fill(-Infinity);
  pixels.fill(0);
  const shadowW = scale * (0.5 + 0.12 * k),
    shadowH = scale * (0.11 + 0.07 * k);
  if (!sitting)
    for (let j = Math.floor(cy - shadowH * 2); j < h; j++) {
      const qy = (j - cy - 0.02 * scale) / shadowH;
      for (let i = 0; i < w; i++) {
        const qx = (i - cx) / shadowW;
        const t = 1 - 0.55 * qx * qx - 0.55 * qy * qy;
        if (t > 0) pixels[4 * (j * w + i) + 3] = 170 * t * t;
      }
    }
  function triangle(a, b, c) {
    const x = v[a + 3],
      y = v[a + 4],
      z = v[a + 5];
    const u = v[b + 3] - x,
      t = v[b + 4] - y,
      p = v[c + 3] - x,
      q = v[c + 4] - y;
    const det = u * q - p * t;
    if (abs(det) < 0.00001) return;
    const left = max(0, Math.ceil(x + min(0, u, p))),
      right = min(w - 1, x + max(0, u, p));
    const top = max(0, Math.ceil(y + min(0, t, q))),
      bottom = min(h - 1, y + max(0, t, q));
    const du = q / det,
      dv = -t / det,
      dz = v[b + 5] - z,
      ez = v[c + 5] - z;
    for (let j = top; j <= bottom; j++) {
      let f = (left - x) * du - ((j - y) * p) / det,
        g = (left - x) * dv + ((j - y) * u) / det;
      for (let i = left; i <= right; i++, f += du, g += dv) {
        if (f < -0.00001 || g < -0.00001 || f + g > 1.00001) continue;
        const at = j * w + i,
          D = z + f * dz + g * ez;
        if (depth[at] >= D) continue;
        depth[at] = D;
        const o = at * 4,
          m = 1 - f - g;
        const grain = (((Math.imul(i, 127763) ^ Math.imul(j, 391781)) >>> 7) & 7) - 3;
        pixels[o] = m * v[a + 6] + f * v[b + 6] + g * v[c + 6] + grain;
        pixels[o + 1] = m * v[a + 7] + f * v[b + 7] + g * v[c + 7] + grain;
        pixels[o + 2] = m * v[a + 8] + f * v[b + 8] + g * v[c + 8] + grain;
        pixels[o + 3] = 255;
      }
    }
  }

  // Sweep a closed contour around each section, then accumulate tangent normals.
  // Section format: center, lateral axis, depth axis, two radii, pigment, local occlusion.
  function loft(rings, n, pleat = 0, mat = false) {
    const rows = rings.length,
      step = n * 12;
    for (let j = 0; j < rows; j++) {
      const [center, A, B, rx, rz, color, brightness = 1, isWrap = false, at = 0] = rings[j];
      const t = j / (rows - 1);
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          ix = j * step + i * 12;
        let wr = pleat
          ? pleat * (0.45 * sin(7 * a + 2 * t) + 0.32 * cos(13 * a - 2 * t) + 0.23 * sin(4 * a + 5 * t))
          : 0;
        let cloth = 1,
          tint = 0;
        if (isWrap) {
          const dx = cos(a) * rx;
          const margin = 0.372 - 0.689 * dx + 0.71 * dx * dx + 0.023 * sin(a) - at;
          const fold = sin(margin * 102 + 2 * cos(a)) * 0.47 + sin(margin * 49) * 0.42;
          const amplitude = smooth(at, 0.18, 0.275) * (1 - smooth(at, 0.49, 0.569));
          const foldWeight = smooth(margin, -0.023, 0.023);
          const stripe = exp(-((margin - 0.007) ** 2) / 0.00036);
          cloth =
            mix(
              0.754 + 0.055 * sin(margin * 48) * amplitude,
              0.95 + 0.12 * amplitude * fold,
              foldWeight
            ) +
            0.135 * stripe;
          wr += amplitude * foldWeight * (0.049 + 0.058 * fold) + 0.026 * stripe;
          tint = 0.46 * foldWeight + 0.85 * stripe;
        }
        const dx = rx * cos(a) * (1 + wr),
          dz = rz * sin(a) * (1 + wr);
        const x = (v[ix] = center[0] + A[0] * dx + B[0] * dz);
        const y = (v[ix + 1] = max(mat ? 0.001 : 0.083, center[1] + A[1] * dx + B[1] * dz));
        const z = (v[ix + 2] = center[2] + A[2] * dx + B[2] * dz);
        const d = sa * x + ca * z;
        v[ix + 3] = cx + scale * (x * ca - z * sa);
        v[ix + 4] = cy + scale * (d * se - y * ce);
        v[ix + 5] = d * ce + y * se;
        let occ = brightness * (1 + wr * 1.3);
        if (mat) {
          const xx = x * x;
          const shadow =
            exp(-17 * xx - 12 * (z - hip[2]) ** 2) +
            k * 0.7 * exp(-12 * xx - 35 * (z - knee[2]) ** 2) +
            b * exp(-24 * xx - 22 * (z - head[2]) ** 2);
          occ *= max(0.28, 1 - 0.81 * shadow);
        }
        v[ix + 9] = occ * cloth;
        v[ix + 6] = color[0] + 29 * tint;
        v[ix + 7] = color[1] + 21 * tint;
        v[ix + 8] = color[2] + 3 * tint;
      }
    }
    for (let j = 0; j < rows; j++) {
      const c = rings[j][0];
      for (let i = 0; i < n; i++) {
        const o = j * step + i * 12,
          g = i === 0 ? o + step - 12 : o - 12,
          h = i === n - 1 ? o - step + 12 : o + 12;
        const l = j ? o - step : o,
          r = j === rows - 1 ? o : o + step;
        const ax = v[h] - v[g],
          ay = v[h + 1] - v[g + 1],
          az = v[h + 2] - v[g + 2];
        const bx = v[r] - v[l],
          by = v[r + 1] - v[l + 1],
          bz = v[r + 2] - v[l + 2];
        let nx = ay * bz - az * by,
          ny = az * bx - ax * bz,
          nz = ax * by - ay * bx;
        const inv =
          (nx * (v[o] - c[0]) + ny * (v[o + 1] - c[1]) + nz * (v[o + 2] - c[2]) < 0 ? -1 : 1) /
          sqrt(nx * nx + ny * ny + nz * nz + 1e-18);
        nx *= inv;
        ny *= inv;
        nz *= inv;
        const key = max(0, -0.55 * nx + 0.74 * ny - 0.385 * nz);
        const fill = max(0, 0.76 * nx + 0.21 * ny + 0.61 * nz);
        const edge = max(0, 1 - abs((sa * nx + ca * nz) * ce + ny * se));
        const rim = edge ** 3 * (0.64 + 0.36 * ny),
          occ = v[o + 9];
        const light = occ * (0.54 + 0.55 * key + 0.27 * fill + 0.13 * ny + 0.27 * rim);
        v[o + 6] = (v[o + 6] * light + occ * (8 + 91 * rim + 14 * key)) * (night ? 0.92 : 1);
        v[o + 7] = (v[o + 7] * light + occ * (6 + 53 * rim + 10 * key)) * (night ? 0.78 : 1);
        v[o + 8] = (v[o + 8] * light + occ * (7 + 26 * rim + 7 * key)) * (night ? 0.72 : 1);
      }
    }
    for (let j = 1; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const u = j * step + i * 12,
          r = i === n - 1 ? u - step + 12 : u + 12;
        triangle(u - step, r - step, u);
        triangle(r - step, r, u);
      }
  }
  function oval(c, rx, ry, rz, color, axis = up, A = xAxis, B = back, n = 16, light = 1) {
    const rows = [];
    for (let i = 0; i <= 8; i++) {
      const a = PI * (i / 8 - 0.5),
        g = max(0.0001, cos(a));
      rows.push([vadd(c, axis, sin(a) * ry), A, B, rx * g, rz * g, color, light]);
    }
    loft(rows, n);
  }
  const horizontal = (y, z, w, d, col, oc = 1) => [[0, y, z], xAxis, back, w, d, col, oc];
  const red = [121, 40, 28],
    saffron = [170, 79, 34],
    base = [78, 27, 21],
    mat = [141, 57, 36];
  // Round-ended kneeling bolster with piping on the edge.
  if (!sitting)
    loft(
      [
        horizontal(0.001, -0.054, 0.001, 0.001, base, 0.56),
        horizontal(0.001, -0.054, 0.43, 0.69, base, 0.65),
        horizontal(0.015, -0.054, 0.47, 0.736, base),
        horizontal(0.024, -0.054, 0.48, 0.751, piping),
        horizontal(0.031, -0.054, 0.481, 0.752, red),
        horizontal(0.048, -0.054, 0.479, 0.75, red),
        horizontal(0.058, -0.054, 0.477, 0.747, piping),
        horizontal(0.066, -0.054, 0.466, 0.73, piping),
        horizontal(0.071, -0.054, 0.46, 0.719, red),
        horizontal(0.075, -0.054, 0.446, 0.698, saffron),
        horizontal(0.078, -0.054, 0.441, 0.692, red),
        horizontal(0.079, -0.054, 0.421, 0.66, piping),
        horizontal(0.079, -0.054, 0.413, 0.646, mat),
        ...Array.from({ length: 9 }, (_, i) =>
          horizontal(0.08 + (0.007 * i) / 8, -0.054, (0.412 * (9 - i)) / 9, (0.645 * (9 - i)) / 9, mat)
        ),
        horizontal(0.087, -0.054, 0.0001, 0.0001, mat),
      ],
      60,
      0,
      true
    );
  // Pose heights above the bolster.
  for (const p of [ankle, knee, hip, shoulder, neck, head]) p[1] += 0.085;
  if (!sitting)
    for (const s of [-1, 1]) {
      const a = vadd(ankle, xAxis, s * 0.096);
      const shoe = vadd(vadd(a, up, -0.045), back, -0.054 + 0.105 * k);
      oval(shoe, 0.061, 0.048, 0.138, feet);
      oval(vadd(shoe, up, -0.021), 0.063, 0.024, 0.139, [131, 108, 81]);
      oval(vadd(a, up, 0.012 - 0.03 * k), 0.039, 0.095 - 0.027 * k, 0.051, ivory);
    }
  const g = hip[1],
    z = hip[2];
  const hem = 0.085 + mix(0.144, 0.017, k);
  const waist = vadd(hip, spine, 0.1);
  if (sitting) {
    for (const sign of [-1, 1]) {
      const leg = vadd(hip, xAxis, 0.163 * sign);
      oval([leg[0], 0.204, -0.093], 0.25, 0.139, 0.241, robe, up, xAxis, back, 28, 0.85);
    }
    loft(
      [
        horizontal(0.083, -0.036, 0.316, 0.245, shadow, 0.76),
        horizontal(0.099, -0.036, 0.376, 0.258, robe, 0.87),
        horizontal(0.131, -0.037, 0.396, 0.262, robe, 0.91),
        horizontal(0.154, -0.039, 0.402, 0.263, robe, 0.86),
        horizontal(0.175, -0.045, 0.405, 0.261, robe, 0.97),
        horizontal(0.204, -0.046, 0.414, 0.255, robe),
        horizontal(0.239, -0.056, 0.406, 0.253, robe, 0.96),
        horizontal(0.256, -0.059, 0.387, 0.251, robe, 0.9),
        horizontal(0.277, -0.067, 0.378, 0.241, robe, 0.88),
        horizontal(0.3, -0.077, 0.355, 0.221, robe),
        horizontal(0.327, -0.035, 0.293, 0.222, robe),
        horizontal(0.347, -0.017, 0.218, 0.198, robe, 0.89),
        horizontal(0.364, -0.015, 0.188, 0.172, robe, 0.9),
        [waist, xAxis, back, 0.157, 0.13, robe, 0.9],
        [waist, xAxis, back, 0.001, 0.001, shadow, 0.4],
      ],
      52,
      0.059
    );
  } else
    loft(
      [
        horizontal(hem, 0.265 - 0.114 * k, 0.232, 0.176 + 0.183 * k, shadow, 0.55),
        horizontal(hem + 0.018, 0.265 - 0.114 * k, 0.24, 0.18 + 0.189 * k, robe),
        horizontal(hem + 0.026, 0.265 - 0.114 * k, 0.238, 0.18 + 0.184 * k, [152, 93, 54]),
        horizontal(hem + 0.039, 0.265 - 0.114 * k, 0.24, 0.18 + 0.188 * k, robe),
        horizontal(hem + (g - hem) * 0.22, 0.27 - 0.126 * k, 0.224, 0.16 + 0.197 * k, robe, 0.9),
        horizontal(hem + (g - hem) * 0.4, 0.28 - 0.141 * k, 0.221, 0.167 + 0.169 * k, robe),
        horizontal(hem + (g - hem) * 0.57, mix(knee[2], z, 0.55), 0.208, 0.15 + 0.184 * k, robe),
        horizontal(hem + (g - hem) * 0.7, mix(knee[2], z, 0.64), 0.2, 0.145 + 0.166 * k, robe),
        horizontal(hem + (g - hem) * 0.84, mix(knee[2], z, 0.78), 0.197, 0.153 + 0.104 * k, robe, 0.96),
        horizontal(g, z, 0.183, 0.156 + 0.028 * k, robe),
        [waist, xAxis, rear(0.6 * pitch), 0.156, 0.13, robe, 0.7],
        [waist, xAxis, rear(0.6 * pitch), 0.001, 0.001, shadow, 0.4],
      ],
      42,
      0.105
    );
  const torso = (at, w, d, color, light = 1, roll = 1) => [
    vadd(hip, spine, at),
    xAxis,
    rear(pitch * roll),
    w,
    d,
    color,
    light,
  ];
  // The upper fold runs from the left shoulder to the right waist.
  const wrap = Array.from({ length: 28 }, (_, i) => {
    const at = 0.197 + (0.354 * i) / 27;
    const upper = smooth(at, 0.231, 0.522);
    const w = 0.173 + 0.079 * upper - 0.041 * smooth(at, 0.507, 0.554);
    const d = 0.135 + 0.008 * upper - 0.028 * smooth(at, 0.456, 0.554);
    return [...torso(at, w, d, drape), true, at];
  });
  loft(
    [
      torso(-0.095, 0.081, 0.077, robe, 0.73, 0.11),
      torso(-0.036, 0.166, 0.146, robe, 0.91, 0.33),
      torso(0.025, 0.177, 0.148, robe, 1, 0.65),
      torso(0.084, 0.163, 0.141, robe, 0.89, 0.74),
      torso(0.122, 0.152, 0.136, shadow, 0.76, 0.85),
      torso(0.134, 0.166, 0.139, shadow, 0.93, 0.89),
      torso(0.149, 0.164, 0.138, [80, 43, 27], 1, 0.92),
      torso(0.171, 0.166, 0.14, shadow, 1, 0.94),
      torso(0.183, 0.171, 0.14, [76, 40, 26]),
      torso(0.19, 0.16, 0.13, robe, 0.72),
      ...wrap,
      torso(0.564, 0.171, 0.103, drape),
      torso(0.577, 0.114, 0.093, drape, 0.92),
      torso(0.587, 0.059, 0.067, drape, 0.8),
    ],
    42,
    0.061
  );
  const headUp = pitched(headPitch),
    headBack = rear(headPitch);
  oval(neck, 0.065, 0.109, 0.067, skin, headUp, xAxis, headBack, 20, 0.79);
  loft(
    [
      torso(0.54, 0.137, 0.117, shadow),
      torso(0.564, 0.128, 0.116, robe),
      torso(0.576, 0.115, 0.109, [160, 98, 60]),
      torso(0.587, 0.109, 0.099, shadow),
      torso(0.596, 0.091, 0.084, ivory),
      torso(0.603, 0.072, 0.068, ivory),
    ],
    32
  );
  // Crown, occiput and jaw follow the head axis; a separate pinna and inner ear
  // keep the back view recognisably human at small sizes.
  const skull = (y, z, w, d, c, o = 1) => [
    vadd(vadd(head, headUp, y), headBack, z),
    xAxis,
    headBack,
    w,
    d,
    c,
    o,
  ];
  loft(
    [
      skull(-0.118, -0.06, 0.019, 0.024, skin, 0.69),
      skull(-0.106, -0.044, 0.051, 0.052, skin, 0.78),
      skull(-0.088, -0.032, 0.065, 0.068, skin, 0.8),
      skull(-0.071, -0.019, 0.072, 0.079, skin, 0.77),
      skull(-0.059, -0.003, 0.077, 0.091, skin, 0.81),
      skull(-0.035, 0.003, 0.081, 0.098, skin, 0.94),
      skull(-0.009, 0.003, 0.087, 0.105, skin),
      skull(0.02, 0.006, 0.089, 0.107, [194, 138, 104]),
      skull(0.046, 0.008, 0.087, 0.105, [186, 137, 107]),
      skull(0.071, 0.009, 0.078, 0.096, [183, 137, 107]),
      skull(0.094, 0.008, 0.061, 0.077, [191, 147, 110]),
      skull(0.108, 0.006, 0.042, 0.054, [203, 154, 116]),
      skull(0.117, 0.005, 0.024, 0.03, [208, 160, 120]),
      skull(0.12, 0.004, 0.0001, 0.0001, skin),
    ],
    30
  );
  for (const s of [-1, 1]) {
    const ear = vadd(vadd(vadd(head, headUp, -0.026), headBack, 0.008), xAxis, 0.085 * s);
    oval(ear, 0.014, 0.036, 0.022, skin, headUp, xAxis, headBack, 12, 0.96);
    oval(vadd(ear, xAxis, 0.009 * s), 0.007, 0.024, 0.012, [155, 86, 60], headUp, xAxis, headBack, 10);
    const S = vadd(shoulder, xAxis, s * 0.187);
    const reaching = smooth(b, 0, 0.88);
    const lateral = 0.019;
    const handsUp = vadd(vadd(shoulder, xAxis, s * lateral), back, -0.309);
    handsUp[1] -= 0.023;
    const wrist = sitting
      ? [s * 0.085, 0.33, -0.281]
      : lerp(handsUp, [s * 0.191, 0.111, -0.498], reaching);
    const direction = norm(sub(wrist, S));
    const distance = min(0.581, hypot(...sub(wrist, S)));
    const through = (0.3 ** 2 - 0.283 ** 2 + distance ** 2) / (2 * distance);
    const pole = [s * (0.6 - 0.26 * reaching), -1 + 0.59 * reaching, 0.7 * reaching];
    const out = norm(vadd(pole, direction, -dot(direction, pole)));
    const E = vadd(vadd(S, direction, through), out, sqrt(max(0, 0.3 ** 2 - through ** 2)));
    E[1] = max(E[1], 0.153);
    const A = norm(sub(E, S)),
      F = norm(sub(wrist, E));
    const side = norm(cross(A, F));
    const mid = norm(vadd(A, F));
    const sleeve = (o, u, r, d, c, light = 1, sag = 0) => [
      vadd(o, up, -sag * (1 - reaching)),
      side,
      norm(cross(side, u)),
      r * (1 - 0.171 * reaching),
      d * (1 - 0.17 * reaching),
      c,
      light,
    ];
    loft(
      [
        sleeve(vadd(S, A, -0.052), A, 0.026, 0.026, drape),
        sleeve(vadd(S, A, -0.034), A, 0.076, 0.072, drape),
        sleeve(S, A, 0.101, 0.089, drape),
        sleeve(lerp(S, E, 0.25), A, 0.098, 0.092, drape),
        sleeve(lerp(S, E, 0.45), A, 0.092, 0.086, robe),
        sleeve(lerp(S, E, 0.57), A, 0.095, 0.091, robe, 0.78),
        sleeve(lerp(S, E, 0.63), A, 0.105, 0.096, drape, 0.94, 0.01),
        sleeve(lerp(S, E, 0.69), A, 0.099, 0.103, drape, 0.88, 0.012),
        sleeve(lerp(S, E, 0.83), A, 0.114, 0.123, robe, 0.89, 0.019),
        sleeve(E, mid, 0.119, 0.134, robe, 1, 0.029),
        sleeve(lerp(E, wrist, 0.25), F, 0.127, 0.129, drape, 0.9, 0.04),
        sleeve(lerp(E, wrist, 0.36), F, 0.121, 0.117, robe, 0.85, 0.042),
        sleeve(lerp(E, wrist, 0.49), F, 0.129, 0.137, drape, 0.94, 0.049),
        sleeve(lerp(E, wrist, 0.57), F, 0.119, 0.123, robe, 0.84, 0.052),
        sleeve(lerp(E, wrist, 0.68), F, 0.123, 0.128, robe, 0.91, 0.055),
        sleeve(lerp(E, wrist, 0.75), F, 0.123, 0.125, [174, 109, 55], 0.92, 0.056),
        sleeve(lerp(E, wrist, 0.79), F, 0.12, 0.122, shadow, 0.95, 0.055),
        sleeve(lerp(E, wrist, 0.81), F, 0.113, 0.119, robe, 0.85, 0.052),
        sleeve(lerp(E, wrist, 0.78), F, 0.054, 0.046, shadow, 0.52),
      ],
      22,
      0.086
    );
    oval(lerp(E, wrist, 0.872), 0.049, 0.061, 0.047, ivory, F, side, norm(cross(side, F)), 12);
    const fingerAxis = sitting ? norm([-s, -0.12, -0.52]) : pitched(reaching * 1.56);
    const normal = sitting ? up : norm(lerp([s, 0, 0], up, reaching));
    const across = norm(cross(normal, fingerAxis));
    const palm = vadd(wrist, fingerAxis, 0.045);
    oval(palm, 0.022, 0.067, 0.046, skin, fingerAxis, normal, across, 12);
    for (let i = -1.5; i <= 1.5; i++) {
      const tip = vadd(vadd(wrist, fingerAxis, 0.125 - abs(i) * 0.007), across, i * 0.019);
      oval(tip, 0.011, 0.049 - abs(i) * 0.004, 0.01, skin, fingerAxis, normal, across, 8);
    }
    oval(vadd(palm, across, -s * 0.043), 0.014, 0.048, 0.015, skin, fingerAxis, normal, across, 8);
  }
}

export function devoteeFrame(progress, size, night = false, sitting = false) {
  // Scratch pixel storage is reused. Clone pixels before retaining another pose.
  const w = Math.ceil(size);
  if (!Number.isFinite(w) || w < 1 || w > 2048) throw RangeError('Invalid devotee frame width');
  if (!buffer || buffer.w !== w) buffer = allocate(w);
  const pose = devoteePose(sitting ? 0.235 : progress);
  if (sitting) {
    for (const joint of [pose.hip, pose.shoulder, pose.head, pose.neck]) {
      joint[1] -= 0.245;
      joint[2] -= 0.225;
    }
  }
  scene(buffer, pose, night, sitting);
  return buffer;
}
let canvas, paint, prev;
export function drawDevotee(ctx, progress, bounds, night = false) {
  const { x, y, width, height } = bounds;
  const w = min(width, height * 0.8);
  if (!(w > 0)) return;
  const target = min(376, max(112, Math.ceil(w * 1.38)));
  const t = min(1, max(0, progress));
  // A single cached frame suffices throughout both still poses.
  const frame = t < 0.024 || t > 0.982 ? 0 : t >= 0.47 && t <= 0.586 ? 66 : Math.round(t * 132);
  const key = target + '-' + frame + '-' + night;
  if (!canvas) {
    canvas = document.createElement('canvas');
    paint = canvas.getContext('2d');
  }
  if (key !== prev) {
    const img = devoteeFrame(frame / 132, target, night);
    if (canvas.width !== img.w || canvas.height !== img.h) {
      canvas.width = img.w;
      canvas.height = img.h;
    }
    paint.putImageData(new ImageData(img.pixels, img.w, img.h), 0, 0);
    prev = key;
  }
  ctx.drawImage(canvas, x + (width - w) / 2, y + height - w * 1.25, w, w * 1.25);
}
