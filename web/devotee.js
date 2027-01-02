import { normalizeAppearance, palette, portraitMesh } from './visitor-figure.js';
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
const guest = {
  skin: [208, 143, 103],
  robe: [108, 59, 38],
  drape: [132, 70, 38],
  shadow: [54, 30, 26],
  edge: [174, 109, 55],
};
const piping = [197, 135, 60],
  ivory = [210, 186, 143],
  feet = [57, 48, 42];

// Coordinates follow a strip of woven cloth, so stitching travels with a
// moving sleeve or a gathering hem. x spans one repeat, y spans the trim.
function embroidery(trim, phase, y) {
  const x = 2 * (phase - Math.floor(phase + 0.5));
  const u = abs(x);
  const stitch = (d) => 1 - smooth(abs(d), 0.018, 0.125);
  const piping = 0.54 * stitch(min(y, 1 - y));
  if (trim === 1) {
    const scroll = 0.5 + 0.19 * cos(PI * x) + 0.082 * cos(PI * 3 * x);
    const curl = hypot((u - 0.56) * 0.81, y - 0.42) - 0.169;
    return max(piping, stitch(y - scroll), stitch(curl) * smooth(u + y, 0.73, 0.96));
  }
  // A single pointed bud inside two swept-back outer lotus petals.
  const bud = stitch(u - 0.266 * sin(PI * (y - 0.16) / 0.72)) * smooth(y, 0.12, 0.27);
  const leaf = stitch(abs(y - 0.17 - 0.57 * u) - 0.143 * sin(PI * u / 0.82)) *
    (1 - smooth(u, 0.76, 0.9));
  return max(piping, bud, leaf);
}

let buffer;
function allocate(w, h) {
  return {
    w,
    h,
    pixels: new Uint8ClampedArray(w * h * 4),
    depth: new Float32Array(w * h),
    verts: new Float32Array(12 * 4096),
  };
}
// Keep one unlit rest mesh. Animation takes place in the WebGL vertex shader,
// without running the software portrait rasterizer once per walking frame.
let lastOutfit, restMesh;
export function standingGeometry(appearance) {
  const profile = normalizeAppearance(appearance);
  const key = Object.values(profile).join('/');
  if (key === lastOutfit) return restMesh;
  const positions = [], colors = [], normals = [], parts = [], indices = [];
  function face(i, j, k) {
    // Sweeps may run either way at a cuff, the ears or the soles.
    const u = i * 3, v = j * 3, w = k * 3;
    const ax = positions[v] - positions[u], ay = positions[v + 1] - positions[u + 1];
    const az = positions[v + 2] - positions[u + 2];
    const bx = positions[w] - positions[u], by = positions[w + 1] - positions[u + 1];
    const bz = positions[w + 2] - positions[u + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (nx * nx + ny * ny + nz * nz < 1e-24) return;
    const side = n => normals[u + n] + normals[v + n] + normals[w + n];
    if (nx * side(0) + ny * side(1) + nz * side(2) < 0) indices.push(i, k, j);
    else indices.push(i, j, k);
  }
  const mesh = {
    point(v, i, nx, ny, nz, part) {
      positions.push(v[i], max(0, v[i + 1] - 0.083), v[i + 2] - 0.28);
      const length = hypot(nx, ny, nz);
      if (length < 1e-9) normals.push(0, 1, 0);
      else normals.push(nx / length, ny / length, nz / length);
      const ambient = v[i + 9] / 255;
      for (let k = 6; k < 9; k++) colors.push(max(0, min(1, v[i + k] * ambient)));
      parts.push(part);
    },
    strip(rows, n) {
      const start = parts.length - rows * n;
      for (let j = 1; j < rows; j++) {
        for (let i = 0; i < n; i++) {
          const u = start + j * n + i, r = i === n - 1 ? u + 1 - n : u + 1;
          face(u - n, r - n, u);
          face(r - n, r, u);
        }
      }
    },
  };
  scene(allocate(1, 1), devoteePose(0), false, false, { profile, fast: true }, mesh);
  restMesh = {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    parts: new Uint8Array(parts),
    indices: new Uint32Array(indices),
  };
  lastOutfit = key;
  return restMesh;
}

function scene(buf, pose, night, sitting, view, walking = null) {
  const profile = view ? view.profile : appearance;
  const cloth = profile ? palette(profile) : guest;
  const { skin, robe, drape, shadow } = cloth;
  const build = (profile?.build ?? 1) - 1;
  const age = (profile?.age ?? 0) * 0.5;
  const thread = profile?.color === 4 ? lerp(shadow, [153, 106, 54], 0.51) : cloth.edge;
  let part = 0;
  const az = view ? PI + (view.angle || 0) : sitting ? 0.11 : 0.692,
    el = view ? 0.025 : sitting ? 0.24 : 0.407,
    ca = cos(az),
    sa = sin(az),
    ce = cos(el),
    se = sin(el);
  const { w, h, pixels, depth } = buf;
  let v = buf.verts;
  const { k, b, ankle, knee, hip, pitch, spine, shoulder, neck, head } = pose;
  const headPitch = view ? pose.headPitch - 0.118 * (1 - k) : pose.headPitch;
  // Place the turntable axis through the head for portraits, through
  // the spine for the full-length view. Use orthographic projection.
  let scale = sitting ? h / 1.24 : h / 2.09;
  let cx = 0.5 * w + (sitting ? 0 : 0.06) * scale,
    cy = h * (sitting ? 0.968 : 0.847);
  if (view) {
    const close = view.closeup;
    const size = close === 'bust' ? 0.88 : close ? 0.49 : 2.02;
    const width = close === 'bust' ? 0.79 : close ? 0.395 : 0.82 + 0.67 * smooth(b, 0, 0.9);
    scale = min(h / size, w / width);
    const pivotZ = close ? head[2] : 0.25 * (1 - k) - 0.052 * b;
    const pivotY = close
      ? head[1] + (close === 'bust' ? -0.127 : 0.041)
      : 0.085 + 0.925 * min(1, (h / size) / scale);
    cx = 0.5 * w + scale * sa * pivotZ;
    cy = 0.5 * h + scale * (pivotY * ce - ca * pivotZ * se);
  }
  depth.fill(-Infinity);
  pixels.fill(0);
  const shadowW = scale * (0.5 + 0.12 * k),
    shadowH = scale * (0.11 + 0.07 * k);
  if (!sitting && !view)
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
        const grain = ((((Math.imul(i, 127763) ^ Math.imul(j, 391781)) >>> 7) & 7) - 3) *
          (view ? 1.04 : 1);
        pixels[o] = m * v[a + 6] + f * v[b + 6] + g * v[c + 6] + grain;
        pixels[o + 1] = m * v[a + 7] + f * v[b + 7] + g * v[c + 7] + grain;
        pixels[o + 2] = m * v[a + 8] + f * v[b + 8] + g * v[c + 8] + grain;
        pixels[o + 3] = 255;
      }
    }
  }

  // Sweep a closed contour around each section, then accumulate tangent normals.
  // Section format: center, lateral axis, depth axis, two radii, pigment, local occlusion.
  function loft(rings, n, pleat = 0, mat = false, mesh = null) {
    const rows = rings.length,
      step = n * 12;
    if (rows * step > v.length) v = buf.verts = new Float32Array(rows * step);
    for (let j = 0; j < rows; j++) {
      const [center, A, B, rx, rz, color, brightness = 1, isWrap = false, at = 0] = rings[j];
      const t = rings[j][9] ?? j / (rows - 1);
      const border = rings[j][10];
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          ix = j * step + i * 12;
        let wr = pleat
          ? pleat * (0.45 * sin(7 * a + 2 * t) + 0.32 * cos(13 * a - 2 * t) + 0.23 * sin(4 * a + 5 * t))
          : 0;
        if (profile && pleat && (!isWrap || isWrap === 'skirt')) {
          const p = a + 0.038 * sin(7 * a + 2 * t) + 0.025 * sin(4.5 * t + 3 * a);
          wr += pleat * (0.26 * sin(18 * p - t) + 0.12 * sin(26 * p));
        }
        let pigment = color;
        let cloth = 1,
          tint = 0;
        // A straight opening on the jacket. The overlapping gown falls
        // asymmetrically, with an inset seam and a narrow double border.
        if (isWrap === 'skirt') {
          const edge = coat ? 0 : 0.078 + 0.056 * (1 - t);
          const offset = abs(cos(a) * rx - edge);
          const band = smooth(-sin(a), 0.32, 0.8) *
            (1 - smooth(offset, coat ? 0.023 : 0.009, coat ? 0.035 : 0.017));
          const stitch = (1 - smooth(abs(offset - 0.022), 0, 0.009)) * band;
          const seam = 1 - smooth(offset, 0, 0.008);
          cloth = 1 - band * (coat ? 0.31 : 0.16) + 0.34 * stitch - 0.19 * seam * band;
          wr = wr * (1 - 0.35 * band) + 0.029 * band - 0.022 * seam * band;
          if (coat && t < 0.065) pigment = lerp(color, shadow, 0.65);
          if (!coat && t > 0.126 && t < 0.166) pigment = lerp(color, shadow, 0.36);
        } else if (profile && isWrap) {
          const x = rx * cos(a), front = -sin(a);
          const v = smooth(front, 0.48, 0.78);
          const distance = at - 0.416;
          const seam = coat ? x : x + 0.49 * distance;
          const lapel = abs(distance > 0 && !coat ? abs(x) - 0.49 * distance : seam);
          const upper = smooth(at, 0.496, 0.60);
          const backSeam = (1 - v) * smooth(at, 0.556, 0.584);
          const band = v * (1 - smooth(lapel, 0.018, 0.03)) + backSeam;
          const white = v * smooth(distance, 0.025, 0.057) *
            (1 - smooth(abs(x) - (coat ? 0.008 : distance * 0.49), -0.018, -0.009));
          const selvedge = exp(-(((lapel - 0.018) / 0.0038) ** 2)) * v;
          const folds = sin(9 * a - 12 * at) + 0.47 * cos(14 * a + 0.78 * sin(23 * at)) +
            0.18 * sin(26 * a + at * 11);
          const sling = sin(89 * at - 8 * x * x + 2 * cos(a));
          const volume = 1 - smooth(at, 0.43, 0.59);
          wr = (0.021 * folds + 0.019 * sling * (1 - smooth(at, 0.24, 0.34))) * volume +
            0.015 * band + 0.003 * selvedge - 0.015 * white;
          cloth = 1 - band * (loose ? 0.06 : 0.18) + selvedge * 0.34 + upper * 0.025;
          tint = selvedge * 0.45;
          if (white > 0) pigment = lerp(color, [207, 194, 171], white * 0.94);
        } else if (isWrap) {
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
        if (border) {
          const amount = embroidery(profile.trim, i * border.repeats / n, border.y);
          pigment = lerp(pigment, thread, 0.65 * amount);
          wr += 0.003 * amount;
        }
        const offset = ix / 2;
        const dx = mesh ? mesh[offset] : rx * cos(a) * (1 + wr),
          dy = mesh ? mesh[offset + 1] : 0,
          dz = mesh ? mesh[offset + 2] : rz * sin(a) * (1 + wr);
        const x = (v[ix] = center[0] + A[0] * dx + B[0] * dz);
        const y = (v[ix + 1] = max(mat ? 0.001 : 0.083, center[1] + A[1] * dx + B[1] * dz + B[2] * dy));
        const z = (v[ix + 2] = center[2] + A[2] * dx + B[2] * dz - B[1] * dy);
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
        v[ix + 6] = mesh ? mesh[offset + 3] : pigment[0] + 29 * tint;
        v[ix + 7] = mesh ? mesh[offset + 4] : pigment[1] + 21 * tint;
        v[ix + 8] = mesh ? mesh[offset + 5] : pigment[2] + (profile ? 16 : 3) * tint;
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
        if (walking) {
          walking.point(v, o, nx, ny, nz, part);
          continue;
        }
        if (view) {
          // Warm silkbox and a broad skylight stay fixed as the figure turns.
          const forward = sa * nx + ca * nz, lateral = ca * nx - sa * nz;
          const key = max(0, -0.55 * lateral + 0.64 * ny + 0.535 * forward);
          const rim = max(0, 0.65 * lateral + 0.51 * ny - 0.56 * forward);
          const l = v[o + 9] * (0.604 + 0.142 * ny + 0.472 * key + 0.24 * rim);
          v[o + 6] = (v[o + 6] * l + 16 * key + 115 * rim ** 3) * (night ? 0.9 : 1);
          v[o + 7] = (v[o + 7] * l + 11 * key + 89 * rim ** 3) * (night ? 0.76 : 1);
          v[o + 8] = (v[o + 8] * l + 8 * key + 72 * rim ** 3 + 3) * (night ? 0.68 : 1);
          continue;
        }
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
    if (walking) return walking.strip(rows, n);
    for (let j = 1; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const u = j * step + i * 12,
          r = i === n - 1 ? u - step + 12 : u + 12;
        triangle(u - step, r - step, u);
        triangle(r - step, r, u);
      }
  }
  // Refine only the narrow woven border. Keep original section parameters
  // for pleating, otherwise inserting rows would shift all folds above it.
  function bordered(rings, n, pleat, start, end, repeats) {
    if (!profile?.trim) return loft(rings, n, pleat);
    const divisions = Math.ceil((fine ? 12 : 6) / (end - start));
    const panel = [];
    for (let j = 0; j < rings.length; j++) {
      const row = rings[j];
      row[9] = j / (rings.length - 1);
      panel.push(row);
      if (j < start || j > end) continue;
      row[10] = { y: (j - start) / (end - start), repeats };
      if (j === end) continue;
      const next = rings[j + 1];
      for (let k = 1; k < divisions; k++) {
        const f = k / divisions;
        const line = row.slice();
        for (const a of [0, 1, 2, 5]) line[a] = lerp(row[a], next[a], f);
        for (const a of [3, 4, 6]) line[a] = mix(row[a] ?? 1, next[a] ?? 1, f);
        line[9] = (j + f) / (rings.length - 1);
        line[10] = { y: (j + f - start) / (end - start), repeats };
        panel.push(line);
      }
    }
    loft(panel, max(n, repeats * (fine ? 22 : 10)), pleat);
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
  if (!sitting && !view)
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
  part = 2;
  if (!sitting)
    for (const s of [-1, 1]) {
      const a = vadd(ankle, xAxis, s * 0.096);
      const shoe = vadd(vadd(a, up, -0.045), back, -0.054 + 0.105 * k);
      oval(shoe, 0.061, 0.048, 0.138, feet);
      oval(vadd(shoe, up, -0.021), 0.063, 0.024, 0.139, [131, 108, 81]);
      if (profile) {
        // A fitted ankle and dark cloth binding join the shoes to the robe.
        const ankleBand = (rise, radius, color) => [
          vadd(a, up, rise - 0.026 * k), xAxis, back, radius, radius * 1.09, color,
        ];
        loft([
          ankleBand(-0.038, 0.046, feet), ankleBand(0.004, 0.043, feet),
          ankleBand(0.011, 0.042, shadow), ankleBand(0.03, 0.04, shadow),
          ankleBand(0.069, 0.046, robe),
          ...(walking ? [
            ankleBand(0.096, 0.053, shadow), ankleBand(0.172, 0.061, shadow),
            ankleBand(0.25, 0.065, shadow), ankleBand(0.365, 0.066, shadow),
          ] : []),
        ], 18);
      } else oval(vadd(a, up, 0.012 - 0.03 * k), 0.039, 0.095 - 0.027 * k, 0.051, ivory);
    }
  const g = hip[1],
    z = hip[2];
  const hem = 0.085 + mix(walking ? 0.143 : profile ? 0.102 : 0.144, 0.017, k);
  const large = profile?.face === 1;
  const loose = profile?.robe === 1;
  const coat = profile?.robe === 2;
  const fine = view && !view.fast;
  const precision = fine ? 140 : 48;
  const waist = vadd(hip, spine, 0.1);
  part = 1;
  if (sitting) {
    for (const sign of [-1, 1]) {
      const leg = vadd(hip, xAxis, 0.163 * sign);
      oval([leg[0], 0.204, -0.093], 0.25 + build * 0.011, 0.139, 0.241, robe, up, xAxis, back, 28, 0.85);
    }
    bordered(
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
        [waist, xAxis, back, 0.157 + build * 0.022, 0.13 + build * 0.018, robe, 0.9],
        [waist, xAxis, back, 0.001, 0.001, shadow, 0.4],
      ],
      52,
      0.059, 1, 4, 12
    );
  } else if (profile) {
    // Overlapping gores taper into the sash. Deep fluting is strongest
    // around the ankle, then opens over the knee as the pelvis descends.
    const rows = fine ? 38 : 17;
    const skirt = [];
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const fullness = (loose ? 1.15 : coat ? 0.93 : 1) * (1 - t) ** 1.51;
      const rx = (large ? 0.178 : 0.164) + 0.102 * fullness + 0.025 * sin(t * 3) +
        0.02 * k + build * (0.012 + 0.013 * t);
      const rz = 0.122 + 0.085 * fullness + (0.22 - 0.20 * t ** 1.8) * k + build * 0.018;
      const center = lerp([0, hem, 0.27 - 0.115 * k], vadd(hip, spine, loose ? 0.162 : 0.148), t);
      center[2] -= 0.043 * sin(PI * t) * k;
      const color = i === 0 ? shadow : i === 1 && !loose ? cloth.edge : robe;
      skirt.push([
        center, xAxis, rear(pitch * t ** 7 * 0.57), rx, rz, color, 0.93 + 0.09 * sin(4 * t),
        loose ? false : 'skirt',
      ]);
    }
    bordered(skirt, precision, loose ? 0.072 : 0.069, 1, fine ? 4 : 2, 12);
    if (coat) {
      for (const f of [0.52, 0.64, 0.76, 0.88]) {
        const [axis, , normal, , radius] = skirt[Math.round(rows * f)];
        const knot = vadd(axis, normal, -radius * 1.037);
        oval(knot, 0.04, 0.0048, 0.009, shadow, up, xAxis, back, 14);
        oval(knot, 0.009, 0.0086, 0.011, cloth.edge, up, xAxis, back, 12);
      }
    }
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
  part = 0;
  const torso = (at, w, d, color, light = 1, roll = 1) => [
    vadd(hip, spine, at),
    xAxis,
    rear(pitch * roll),
    w + 0.024 * build * (1 - smooth(at, 0.46, 0.57)),
    d + 0.018 * build * (1 - smooth(at, 0.4, 0.565)),
    color,
    light,
  ];
  if (profile) {
    const lines = fine ? 76 : 20;
    const tunic = [];
    for (let i = 0; i <= lines; i++) {
      const t = i / lines, at = 0.125 + t * 0.442;
      const chest = smooth(at, 0.183, 0.46);
      const slope = smooth(at, 0.476, 0.571);
      const w = (large ? 0.177 : 0.16) + 0.031 * chest - 0.121 * slope;
      const d = 0.116 + 0.004 * chest - 0.048 * smooth(at, 0.46, 0.572);
      const layer = loose ? 0.011 * (1 - slope) + 0.017 * (1 - smooth(at, 0.16, 0.23)) : 0;
      const shade = 0.85 + 0.12 * chest - 0.23 * smooth(at, 0.522, 0.61);
      tunic.push([...torso(at, w + layer, d + layer, drape, shade, 0.71 + 0.29 * chest), true, at]);
    }
    loft(tunic, precision);
    if (!loose) {
      const belt = (at, color, f) => torso(at, large ? 0.195 : 0.182, 0.139, color, f, 0.67);
      bordered([
        belt(0.104, shadow, 0.72), belt(0.108, cloth.edge, 0.88), belt(0.112, shadow, 1),
        belt(0.132, shadow, 1.13), belt(0.139, robe, 0.96), belt(0.151, shadow, 1.04),
        belt(0.156, cloth.edge, 0.87), belt(0.162, shadow, 0.79),
      ], 64, 0.029, 2, 5, 12);
    }
  } else {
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
  }
  const headUp = pitched(headPitch),
    headBack = rear(headPitch);
  if (profile) {
    const radius = (large ? 0.052 : 0.044) + 0.004 * build;
    const base = vadd(head, headBack, 0.019);
    const neckRing = (t, r, shade) => [
      lerp(vadd(neck, spine, -0.05), base, t), xAxis, rear(mix(pitch, headPitch, t)),
      r, r * 1.13, skin, shade,
    ];
    loft([
      neckRing(-0.18, radius + 0.018, 0.53), neckRing(0.29, radius + 0.005, 0.68),
      neckRing(0.39, radius, 0.76), neckRing(0.53, radius, 0.71),
      neckRing(0.66, radius + 0.004, 0.6), neckRing(0.84, radius + 0.007, 0.49),
    ], 48);
    // Folded neck facing cuts across the sternum and rises at the nape.
    const face = rear(pitch + (coat ? 0.03 : loose ? 0.21 : 0.38));
    const binding = (at, w, d, color, shade) => {
      const fold = (1 - smooth(at, 0.537, 0.58)) * (coat ? 0.003 : 0.016 + build * 0.003);
      return [
        vadd(vadd(hip, spine, at + (coat ? 0.007 : 0)), rear(pitch), -fold), xAxis, face,
        w * (coat ? 0.87 : 1), d + fold, loose && color === cloth.edge ? drape : color, shade,
      ];
    };
    bordered([
      binding(0.512, 0.083, 0.077, shadow, 0.7), binding(0.537, 0.111, 0.1, robe, 0.82),
      binding(0.548, 0.106, 0.098, drape, 0.95), binding(0.56, 0.095, 0.094, drape, 1),
      binding(0.564, 0.094, 0.093, cloth.edge, 0.98), binding(0.567, 0.093, 0.091, robe, 1),
      binding(0.583, 0.079, 0.083, shadow, 1), binding(0.584, 0.076, 0.079, ivory, 0.95),
      binding(0.59, 0.072, 0.075, ivory, 1), binding(0.592, 0.066, 0.069, ivory, 0.94),
      binding(0.584, 0.034, 0.044, shadow, 0.62),
    ], 64, 0, 1, 4, 8);
  } else {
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
  }
  if (profile) {
    const detail = view?.closeup ? (fine ? 2 : 1) : fine || walking ? 1 : 0;
    for (const { vertices, centers, columns } of portraitMesh(profile, detail, skin)) {
      const rings = centers.map(([x, y, z]) => [
        vadd(vadd(vadd(head, headUp, y), headBack, z), xAxis, x), xAxis, headBack, 1, 1, skin,
      ]);
      loft(rings, columns, 0, false, vertices);
    }
  } else {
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
    }
  }
  part = 3;
  for (const s of [-1, 1]) {
    const acrossShoulder = (large ? 0.164 : 0.149) + 0.018 * build + (walking ? 0.024 : 0);
    const S = vadd(shoulder, xAxis, s * (profile ? acrossShoulder : 0.187));
    const reaching = smooth(b, 0, 0.88);
    const lateral = profile ? 0.0137 : 0.019;
    if (profile) S[1] -= walking ? 0.051 : 0.041;
    const handsUp = vadd(vadd(shoulder, xAxis, s * lateral), back, profile ? -0.259 : -0.309);
    handsUp[1] -= profile ? 0.157 : 0.023;
    const wrist = walking
      ? vadd(S, [s * (0.082 + build * 0.008), -0.557, -0.091])
      : sitting
      ? [s * 0.085, 0.33, -0.281]
      : lerp(handsUp, [s * 0.191, 0.111, -0.498], reaching);
    const direction = norm(sub(wrist, S));
    const distance = min(0.581, hypot(...sub(wrist, S)));
    const through = (0.3 ** 2 - 0.283 ** 2 + distance ** 2) / (2 * distance);
    const pole = walking ? [s * 0.58, 0, 1] :
      [s * ((profile ? 0.46 : 0.6) - 0.26 * reaching), -1 + 0.59 * reaching, 0.7 * reaching];
    const out = norm(vadd(pole, direction, -dot(direction, pole)));
    const E = vadd(vadd(S, direction, through), out, sqrt(max(0, 0.3 ** 2 - through ** 2)));
    E[1] = max(E[1], 0.153);
    const A = norm(sub(E, S)),
      F = norm(sub(wrist, E));
    const side = norm(cross(A, F));
    const mid = norm(vadd(A, F));
    const width = profile ? (loose ? 0.91 : coat ? 0.74 : 0.79) * (1 + 0.061 * build) : 1;
    const sleeve = (o, u, r, d, c, light = 1, sag = 0) => [
      vadd(o, up, -sag * (1 - reaching) * (walking ? 0.18 : loose ? 1.86 : profile ? 0.91 : 1)),
      side,
      norm(cross(side, u)),
      r * (1 - 0.171 * reaching) * width,
      d * (1 - 0.17 * reaching) * width * (loose ? 1.12 : 1),
      c,
      light,
    ];
    // A quadratic fabric arc bridges the outer elbow. A continuous
    // derivative at the two tangencies keeps the contour soft in profile.
    const elbow = () => {
      const first = lerp(S, E, 0.59), last = lerp(E, wrist, 0.44);
      return Array.from({ length: fine ? 16 : 9 }, (_, j) => {
        const t = j / (fine ? 15 : 8);
        const left = lerp(first, E, t), right = lerp(E, last, t);
        const origin = lerp(left, right, t);
        const axis = norm(sub(right, left)), fold = sin(14 * t) * 0.005;
        const r = 0.094 + 0.018 * t + fold;
        return sleeve(origin, axis, r, r + 0.011, robe, 0.97 - fold * 4, 0.014 + 0.024 * t);
      });
    };
    const outerSleeve = [
        ...(profile ? [
          sleeve(vadd(vadd(S, A, -0.075), xAxis, -0.059 * s), A, 0.023, 0.027, drape, 0.95),
          sleeve(vadd(vadd(S, A, -0.064), xAxis, -0.038 * s), A, 0.046, 0.052, drape, 0.95),
          sleeve(vadd(vadd(S, A, -0.051), xAxis, -0.018 * s), A, 0.062, 0.066, drape, 0.98),
        ] : [sleeve(vadd(S, A, -0.052), A, 0.026, 0.026, drape)]),
        sleeve(vadd(S, A, -0.034), A, 0.076, 0.072, drape, profile ? 0.96 : 1),
        sleeve(S, A, profile ? 0.095 : 0.101, 0.089, drape),
        sleeve(lerp(S, E, 0.25), A, 0.098, 0.092, drape),
        sleeve(lerp(S, E, 0.45), A, 0.092, 0.086, robe),
        ...(profile ? elbow() : [
          sleeve(lerp(S, E, 0.57), A, 0.095, 0.091, robe, 0.78),
          sleeve(lerp(S, E, 0.63), A, 0.105, 0.096, drape, 0.94, 0.01),
          sleeve(lerp(S, E, 0.69), A, 0.099, 0.103, drape, 0.88, 0.012),
          sleeve(lerp(S, E, 0.83), A, 0.114, 0.123, robe, 0.89, 0.019),
          sleeve(E, mid, 0.119, 0.134, robe, 1, 0.029),
          sleeve(lerp(E, wrist, 0.25), F, 0.127, 0.129, drape, 0.9, 0.04),
          sleeve(lerp(E, wrist, 0.36), F, 0.121, 0.117, robe, 0.85, 0.042),
        ]),
        sleeve(lerp(E, wrist, 0.49), F, 0.129, 0.137, drape, 0.94, 0.049),
        sleeve(lerp(E, wrist, 0.57), F, 0.119, 0.123, robe, 0.84, 0.052),
        sleeve(lerp(E, wrist, 0.68), F, 0.123, 0.128, robe, 0.91, 0.055),
        sleeve(lerp(E, wrist, 0.75), F, 0.123, 0.125, cloth.edge, 0.92, 0.056),
        sleeve(lerp(E, wrist, 0.79), F, 0.12, 0.122, shadow, 0.95, 0.055),
        sleeve(lerp(E, wrist, 0.81), F, 0.113, 0.119, robe, 0.85, 0.052),
        sleeve(lerp(E, wrist, 0.78), F, 0.054, 0.046, shadow, 0.52),
      ];
    bordered(outerSleeve, profile && fine ? 52 : 22, profile ? 0.041 : 0.086,
      outerSleeve.length - 6, outerSleeve.length - 4, 6);
    if (profile) {
      const binormal = norm(cross(side, F));
      const cuff = (f, r, color, shade) => [lerp(E, wrist, f), side, binormal, r, r * 0.9, color, shade];
      loft([
        cuff(0.59, 0.035, shadow, 0.55), cuff(0.79, 0.046, ivory, 0.72),
        cuff(0.83, 0.041, ivory, 1), cuff(0.851, 0.044, ivory, 0.85),
        cuff(0.87, 0.041, ivory, 1), cuff(0.88, 0.039, shadow, 0.72),
        cuff(0.879, 0.033, skin, 0.67), cuff(0.97, 0.027, skin, 0.94),
        cuff(1, 0.022, skin, 0.96),
      ], 30, 0.046);
      if (profile.beads && s === -1) {
        const center = lerp(E, wrist, 0.92);
        for (let j = 0; j < 16; j++) {
          const a = j * PI / 8;
          const bead = vadd(vadd(center, side, 0.036 * cos(a)), binormal, 0.033 * sin(a));
          oval(bead, 0.0077, 0.0076, 0.0077, j % 8 === 0 ? piping : cloth.beads, up, xAxis, back, view ? 13 : 8);
        }
      }
    } else oval(lerp(E, wrist, 0.872), 0.049, 0.061, 0.047, ivory, F, side, norm(cross(side, F)), 12);
    const fingerAxis = walking ? norm([0, -1, -0.11]) :
      sitting ? norm([-s, -0.12, -0.52]) : pitched(reaching * 1.56);
    const normal = sitting ? up : norm(lerp([s, 0, 0], up, reaching));
    const across = norm(cross(normal, fingerAxis));
    if (profile) {
      // The palm flattens at the fingers. The four fingers taper independently
      // and meet their counterparts when the palms are raised.
      const hand = (axis, spread = 0, outward = 0) =>
        vadd(vadd(vadd(wrist, fingerAxis, axis), across, s * spread), normal, outward);
      const slice = (axis, w, d, shade) => [
        hand(axis), normal, across, w * (1 - age * 0.07 + build * 0.055), d, skin, shade,
      ];
      loft([
        slice(-0.022, 0.012, 0.021, 0.77), slice(0.001, 0.018, 0.029, 0.92),
        slice(0.023, 0.019, 0.036, 0.99), slice(0.057, 0.017, 0.039, 0.97),
        slice(0.08, 0.015, 0.037, 0.96), slice(0.094, 0.012, 0.036, 0.93),
        slice(0.1, 0.006, 0.019, 0.84),
      ], view ? 24 : 12);
      const tip = lerp(skin, [179, 67, 54], 0.082);
      for (let j = 0; j < 4; j++) {
        const length = [0.065, 0.081, 0.088, 0.08][j];
        const finger = (q, radius, shade, pigment = skin) => [
          hand(0.082 + length * q, (j - 1.5) * (0.0185 - 0.0015 * q),
            -0.004 - q * 0.003 - (walking ? (0.03 - 0.005 * j) * q * q : 0)),
          normal, across, radius * (1 + build * 0.041), radius * 0.94, pigment, shade,
        ];
        loft([
          finger(-0.17, 0.011, 0.87), finger(0.12, 0.0111, 0.99),
          finger(0.33, 0.0096, 0.98), finger(0.44, 0.0099 + 0.0006 * age, 0.96),
          finger(0.49, 0.0097, 0.92 - age * 0.052), finger(0.56, 0.0092, 1),
          finger(0.72, 0.0088, 0.94 - age * 0.041), finger(0.79, 0.0084, 0.99, tip),
          finger(0.9, 0.008, 1, tip), finger(0.97, 0.0058, 0.99, tip), finger(1, 0.0001, 0.99, tip),
        ], view ? 16 : 8);
      }
      const thumb = (y, z, radius, shade = 1) => [
        hand(y, z, 0.004 - y * 0.071), normal, across, radius, radius * 1.03, skin, shade,
      ];
      loft([
        thumb(0.008, 0.023, 0.011, 0.91), thumb(0.038, 0.035, 0.0143),
        thumb(0.057, 0.043, 0.0124), thumb(0.067, 0.046, 0.0121, 0.92 - 0.04 * age),
        thumb(0.084, 0.046, 0.0101), thumb(0.094, 0.044, 0.0086),
        thumb(0.099, 0.043, 0.0058), thumb(0.101, 0.042, 0.0002),
      ], view ? 16 : 8);
      continue;
    }
    const palm = vadd(wrist, fingerAxis, 0.045);
    oval(palm, 0.022, 0.067, 0.046, skin, fingerAxis, normal, across, 12);
    for (let i = -1.5; i <= 1.5; i++) {
      const tip = vadd(vadd(wrist, fingerAxis, 0.125 - abs(i) * 0.007), across, i * 0.019);
      oval(tip, 0.011, 0.049 - abs(i) * 0.004, 0.01, skin, fingerAxis, normal, across, 8);
    }
    oval(vadd(palm, across, -s * 0.043), 0.014, 0.048, 0.015, skin, fingerAxis, normal, across, 8);
  }
}

export function devoteeFrame(progress, size, night = false, sitting = false, view = null) {
  // Scratch pixel storage is reused. Clone pixels before retaining another pose.
  const w = Math.ceil(size);
  if (!Number.isFinite(w) || w < 1 || w > 2048) throw RangeError('Invalid devotee frame width');
  const h = Math.ceil(view ? view.height : w * 1.25);
  if (!Number.isFinite(h) || h < 1 || h > 2560) throw RangeError('Invalid devotee frame height');
  if (!buffer || buffer.w !== w || buffer.h !== h) buffer = allocate(w, h);
  const pose = devoteePose(sitting ? 0.235 : progress);
  if (sitting) {
    for (const joint of [pose.hip, pose.shoulder, pose.head, pose.neck]) {
      joint[1] -= 0.245;
      joint[2] -= 0.225;
    }
  }
  scene(buffer, pose, night, sitting, view);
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

let appearance = null;
export function getAppearance() {
  return appearance;
}
export function setAppearance(next) {
  appearance = next;
  prev = null;
}
