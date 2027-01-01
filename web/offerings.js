// The controls and the effects use the same lens as the 3D and cube-map views.
// Build it once per frame: the camera can move and shift during a ritual.
const { sin, cos, PI, tan, min, max } = Math;

export function altarProjection(c, w, h) {
  const sy = sin(c.yaw),
    cy = cos(c.yaw),
    sp = sin(c.pitch),
    cp = cos(c.pitch);
  const lens = (h * 0.5) / tan((c.fov * PI) / 360),
    center = w * 0.5 * (1 - (c.shift || 0));
  return (x, y, z) => {
    x -= c.x;
    y -= c.y;
    z -= c.z;
    const a = x * sy - z * cy;
    const depth = a * cp + y * sp;
    if (depth < 0.24) return [-2000, -2000, 0];
    const k = lens / depth;
    return [center + (x * cy + z * sy) * k, h * 0.5 - (y * cp - a * sp) * k, k];
  };
}

// A travelling circulation field curls the rising plume. Each stick catches
// the same draft, but rolls its own smoke sheet on the way up. Track both
// edges in 3D. Looking from the side changes which way their folds overlap.
function plume(ctx, project, X, source, Z, j, t, coarse, length) {
  const count = coarse ? 30 : 64;
  // Store each sample as x, y, radius and the two projected fold offsets.
  const axis = plumeBuffer;
  let n = 0;
  const wind = 0.037 * sin(0.49 * t) + 0.024 * cos(1.45 * t);
  for (let i = 0; i <= count; i++) {
    const u = (i / count) * length;
    const phase = 10.4 * u - 1.52 * t + j * 1.31;
    const fold = phase * 1.84 + 1.12 * sin(0.71 * phase + j) + 0.31 * sin(6.6 * u - 0.66 * t);
    const lip = 32.1 * u - 4.91 * t + j * 2.3 + 0.92 * cos(fold) + 0.85 * sin(phase);
    const wave = sin(fold),
      face = cos(fold),
      roll = sin(lip),
      edge = cos(lip);
    // The first few centimetres stay narrow and almost vertical; vortices
    // and buoyant eddies dominate after the surrounding air is entrained.
    const spread = (u * u) / (u + 0.19);
    const draft = 0.155 * sin(4.8 * u - 0.62 * t) + 0.055 * cos(8.4 * u - 1.34 * t);
    const curl = (0.054 + 0.026 * sin(phase)) * wave + 0.025 * edge;
    const a = X + wind * u + spread * (draft + 0.088 * sin(phase) + curl);
    const b = source + 0.014 + u * 1.35 + spread * (0.067 * face - 0.021 * roll);
    const d = Z + spread * (0.064 * cos(phase) + 0.036 * roll - 0.04 * wave);
    const [x, y, k] = project(a, b, d);
    if (!k) break;
    const mult = min(1, 4.6 * u);
    const width = 0.0045 + 0.081 * spread;
    const radius = max(0.4, k * width * (0.99 + mult * (0.27 * face + 0.19 * edge)));
    const near = radius * (0.66 * roll + 0.38 * face) * mult;
    const far = radius * (0.76 * wave - 0.29 * edge) * mult;
    // At a distance, subpixel perspective changes need no extra projections.
    let x1 = near,
      x2 = far,
      y1 = 0,
      y2 = 0;
    if (!coarse && radius > 1) {
      const l = project(a + near / k, b + width * 0.32 * wave * mult, d + width * edge * mult);
      const r = project(a + far / k, b - width * 0.49 * roll * mult, d - width * face * mult);
      if (l[2] && r[2]) {
        x1 = l[0] - x;
        y1 = l[1] - y;
        x2 = r[0] - x;
        y2 = r[1] - y;
      }
    }
    axis[n++] = x;
    axis[n++] = y;
    axis[n++] = radius;
    axis[n++] = x1;
    axis[n++] = y1;
    axis[n++] = x2;
    axis[n++] = y2;
  }
  if (n < 14) return;
  const haze = ctx.createLinearGradient(axis[0], axis[1], axis[n - 7], axis[n - 6]);
  haze.addColorStop(0, 'rgba(248,226,188,.23)');
  haze.addColorStop(0.038, 'rgba(255,247,229,.85)');
  haze.addColorStop(0.16, 'rgba(237,241,248,.77)');
  haze.addColorStop(0.37, 'rgba(214,226,238,.46)');
  haze.addColorStop(0.7, 'rgba(190,210,230,.22)');
  haze.addColorStop(1, 'rgba(200,215,237,0)');
  ctx.fillStyle = haze;
  const alpha = ctx.globalAlpha;
  function sheet(width, near, far, power) {
    ctx.globalAlpha = alpha * power * (coarse ? 1.13 : 1.05);
    ctx.beginPath();
    for (let a = 0; a < n; a += 7)
      ctx.lineTo(
        axis[a] - axis[a + 2] * width + near * axis[a + 3] + far * axis[a + 5],
        axis[a + 1] + near * axis[a + 4] + far * axis[a + 6]
      );
    for (let a = n - 7; a >= 0; a -= 7)
      ctx.lineTo(
        axis[a] + axis[a + 2] * width + near * axis[a + 3] + far * axis[a + 5],
        axis[a + 1] + near * axis[a + 4] + far * axis[a + 6]
      );
    ctx.closePath();
    ctx.fill();
  }
  // A broad, faint halo surrounds two vapour trails of different thickness.
  if (!coarse) sheet(2.41, 0.12, -0.12, 0.021);
  sheet(1.78, 0.13, -0.17, 0.051);
  sheet(1.26, 0.16, -0.13, coarse ? 0.103 : 0.075);
  if (!coarse) sheet(0.93, 0.24, -0.12, 0.071);
  sheet(0.63, 0.44, -0.22, 0.103);
  if (!coarse) sheet(0.46, 0.67, -0.28, 0.082);
  sheet(0.25, 0.86, -0.32, coarse ? 0.183 : 0.099);
  if (!coarse) sheet(0.125, 0.97, -0.35, 0.079);
  sheet(0.32, -0.65, 0.66, coarse ? 0.114 : 0.084);
  if (!coarse) sheet(0.083, -0.91, 0.77, 0.117);
  ctx.globalAlpha = alpha;
}
const plumeBuffer = new Float32Array(65 * 7);

function glow(ctx, x, y, r, rgb, opacity, ratio = 1) {
  if (r < 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  if (ratio !== 1) ctx.scale(1, ratio);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  opacity = min(1, opacity);
  const color = (alpha) => 'rgba(' + rgb + ',' + alpha + ')';
  gradient.addColorStop(0, color(opacity));
  gradient.addColorStop(0.28, color(opacity * 0.51));
  gradient.addColorStop(0.65, color(opacity * 0.104));
  gradient.addColorStop(1, color(0));
  ctx.fillStyle = gradient;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

// The hottest ring peeks through a short shell of chalky ash. Keep flecks
// attached to that shell as the camera moves, even with a frozen clock.
function ember(ctx, x, y, k, j, t, night, radius) {
  const pulse =
    0.85 + 0.09 * sin(3.15 * t + j * 2) + 0.042 * sin(7.7 * t + j) + 0.018 * cos(11 * t + 3 * j);
  const size = max(0.86, k * radius);
  glow(ctx, x, y, 0.072 * k, '255,87,17', (0.48 + 0.16 * night) * pulse);
  glow(ctx, x, y, 0.027 * k, '255,132,39', 0.87 * pulse);
  const coal = ctx.createLinearGradient(x, y - 1.35 * size, x, y + 1.58 * size);
  coal.addColorStop(0, '#faedcb');
  coal.addColorStop(0.27, '#ffdd88');
  coal.addColorStop(0.54, '#ff882d');
  coal.addColorStop(0.71, '#d43b16');
  coal.addColorStop(1, '#42221c');
  ctx.fillStyle = coal;
  ctx.beginPath();
  ctx.ellipse(x, y + 0.08 * size, size, size * 1.4, 0, 0, 2 * PI);
  ctx.fill();
  if (size > 1.3) {
    const ash = ctx.createLinearGradient(x - size, y, x + size, y);
    ash.addColorStop(0, '#70554b');
    ash.addColorStop(0.2, '#c2a993');
    ash.addColorStop(0.58, '#ebd9ba');
    ash.addColorStop(1, '#77635a');
    ctx.fillStyle = ash;
    ctx.beginPath();
    const cap = 1.74 + 0.47 * cos(3.8 * j + 1.08);
    for (let i = 0; i <= 8; i++) {
      const s = i * 0.25 - 1;
      ctx.lineTo(
        x + size * (s * 0.8 + 0.17 * j),
        y - size * (cap + 0.19 * cos(3.4 * i - j) - 0.27 * s * s)
      );
    }
    for (let i = 8; i >= 0; i--) {
      const s = i * 0.25 - 1;
      ctx.lineTo(x + size * s * 0.99, y - size * (0.53 + 0.36 * sin(2.1 * i + 3 * j) + 0.13 * s));
    }
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 13; i++) {
      const phase = i * 11.3 + j * 2.46;
      const a = i < 6;
      ctx.fillStyle = a ? 'rgba(80,58,50,.41)' : 'rgba(43,17,10,.68)';
      ctx.fillRect(
        x + size * (0.75 * cos(phase) - 0.089),
        y + size * ((a ? -cap + 0.52 : 0.99) + 0.33 * sin(2.76 * phase)),
        0.21 * size,
        0.31 * size
      );
    }
  }
  glow(
    ctx,
    x + size * 0.28 * sin(j + 1.7 * t),
    y + 0.11 * size,
    size * 1.36,
    '255,241,150',
    0.76 * pulse
  );
}

export function incenseTip(
  ctx,
  project,
  X,
  Y,
  Z,
  j,
  t,
  night = 0,
  coarse = false,
  length = 1,
  radius = 0.011
) {
  const [x, y, r] = project(X, Y, Z);
  const { width, height } = ctx.canvas;
  if (!r || x < -r || x > width + r || y < -0.09 * r || y > height + 1.55 * r) return;
  plume(ctx, project, X, Y, Z, j, t, coarse || r < 120, length);
  if (x > -0.08 * r && x < width + 0.08 * r && y < height + 0.08 * r)
    ember(ctx, x, y, r, j, t, night, radius);
}

// Warm luminous soot gives way to amber at the tip. The flame's inner
// dark cone sits above a charred wick, with a cold blue skirt at the foot.
// Position and length come from the world-space lamp, including its lean.
export function oilFire(ctx, x, y, w, h, tip, t, phase) {
  const bend = 0.102 * sin(8.8 * t + phase) + 0.049 * cos(15.6 * t + phase * 1.8);
  const breath = 0.037 * sin(7.2 * t + phase * 3) + 0.028 * cos(12.6 * t + phase);
  const tint = ctx.createLinearGradient(x, y, x, y - h);
  tint.addColorStop(0, 'rgba(128,132,211,.33)');
  tint.addColorStop(0.054, 'rgba(211,145,98,.73)');
  tint.addColorStop(0.12, '#ffc164');
  tint.addColorStop(0.27, '#fff3af');
  tint.addColorStop(0.48, '#fff6c2');
  tint.addColorStop(0.69, '#ffd361');
  tint.addColorStop(0.85, '#ffad40db');
  tint.addColorStop(1, '#ff831b38');
  function lobe(width, height, dx, bottom, fill) {
    const b = y - h * bottom;
    ctx.beginPath();
    ctx.moveTo(x, b);
    ctx.bezierCurveTo(
      x - width * 1.78,
      b - height * 0.114,
      x - width * 0.88 + dx * 0.26,
      b - height * (0.39 + breath),
      x + dx - width * bend,
      b - height
    );
    ctx.bezierCurveTo(
      x + width * 0.13 + dx * 0.92,
      b - height * 0.803,
      x + width * (1.32 + bend) + dx * 0.36,
      b - height * 0.45,
      x + width * 0.936 + dx * 0.136,
      b - height * 0.23
    );
    ctx.bezierCurveTo(
      x + width * 0.838 + dx * 0.092,
      b - height * 0.115,
      x + width * 0.391,
      b - height * 0.021,
      x,
      b
    );
    ctx.fillStyle = fill;
    ctx.fill();
  }
  lobe(w * 1.29, h * 1.048, tip + w * bend * 0.4, -0.012, 'rgba(255,156,54,.13)');
  lobe(w * 1.12, h * 1.018, tip + w * bend * 0.3, -0.009, 'rgba(255,166,60,.24)');
  lobe(w, h, tip, 0, tint);
  const core = ctx.createLinearGradient(x, y, x, y - h * 0.79);
  core.addColorStop(0, 'rgba(131,114,233,.6)');
  core.addColorStop(0.16, '#ffdba2');
  core.addColorStop(0.43, '#ffffee');
  core.addColorStop(0.69, '#fffedb');
  core.addColorStop(1, '#ffeda375');
  lobe(w * 0.69, h * (0.709 + breath), tip * 0.68, 0.03, core);
  lobe(w * 0.39, h * (0.44 + breath), tip * 0.24, 0.074, 'rgba(255,255,248,.85)');
  const foot = ctx.createLinearGradient(x, y, x, y - h * 0.24);
  foot.addColorStop(0, 'rgba(77,49,58,.76)');
  foot.addColorStop(0.33, 'rgba(131,95,86,.73)');
  foot.addColorStop(1, 'rgba(236,135,46,.16)');
  lobe(w * 0.41, h * 0.214, -w * 0.094, 0, foot);
  ctx.fillStyle = '#58352b';
  ctx.beginPath();
  ctx.moveTo(x - 0.087 * w, y + 0.031 * h);
  ctx.bezierCurveTo(
    x - 0.099 * w,
    y - 0.061 * h,
    x - 0.17 * w,
    y - 0.121 * h,
    x + 0.01 * w,
    y - 0.148 * h
  );
  ctx.bezierCurveTo(
    x + 0.014 * w,
    y - 0.058 * h,
    x + 0.097 * w,
    y - 0.045 * h,
    x + 0.087 * w,
    y + 0.031 * h
  );
  ctx.fill();
  ctx.fillStyle = '#ff7538';
  ctx.fillRect(x - 0.095 * w, y - 0.134 * h, 0.135 * w, 0.027 * h);
}

// The lit wick and the two reflections are projected separately. Keeping the
// tip close to the animated WebGL silhouette also fits the still cube image.
function lotusFlame(ctx, project, side, t, live, night) {
  const X = 0.65 * side,
    Z = -5.76;
  const [x, y, r] = project(X, 2.945, Z);
  const motion = sin(t * 6 + X * 7);
  // The panorama captures tag 19 at t=0, including its asymmetric lean.
  const outline = sin((live ? t * 6 : 0) + (X + 0.018) * 7);
  const flicker = 1 + 0.052 * sin(t * 5.1) + 0.032 * sin(t * 9.7 + side) + 0.019 * cos(t * 17 + side);
  const [tx, ty, depth] = project(
    X + 0.018 + 0.0207 * outline,
    3.131 + (live ? 0.015 * sin(t * 5.1) : 0),
    Z
  );
  if (!r || !depth || ty > y) return;
  const H = y - ty,
    W = 0.038 * r;
  const dx = tx - x + W * (0.066 * motion + 0.051 * sin(t * 8.4 + side));
  const h = H * (1.02 + 0.026 * sin(t * 8.2 + side) + 0.012 * motion);
  const power = flicker * (0.88 + 0.29 * night);
  glow(ctx, x, y - 0.4 * H, r * 0.443, '255,160,56', 0.224 * power);
  glow(ctx, x, y - 0.45 * H, r * 0.165, '255,186,60', 0.51 * power);
  glow(ctx, x, y - 0.32 * H, r * 0.077, '255,246,155', 0.67 * flicker, 1.55);
  // A shallow pool of light on the cloth and a smaller glint on the oil.
  if (y > 0) {
    for (const [Y, dz, radius, amount] of [
      [2.55, 0.065, 0.294, 0.29],
      [2.918, 0.035, 0.076, 0.89],
    ]) {
      const [u, v, k] = project(X, Y, Z + dz);
      if (!k || v <= y) continue;
      glow(ctx, u, v, k * radius, '255,181,69', amount * power, 0.17);
      glow(ctx, u, v, k * radius * 0.42, '255,240,162', amount * 0.6 * power, 0.085);
    }
  }
  oilFire(ctx, x, y, W, h, dx, t, side);
  glow(ctx, x, y + 0.012 * r, 0.024 * r, '255,224,99', power * 0.71);
}

export function altarEffects(ctx, c, t, live, night = 0, coarse = false) {
  const [incense, lamps, , tag] = c.gifts;
  if (!incense && !lamps && !tag) return;
  const w = ctx.canvas.width,
    h = ctx.canvas.height,
    project = altarProjection(c, w, h);
  function visible(x, y, r) {
    return r > 0 && x > -r && x < w + r && y > -r && y < h + r;
  }
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  if (incense) {
    const source = 3.552 + (live ? 0.33 * (1 - incense) : 0);
    for (let j = -1; j <= 1; j++) {
      incenseTip(ctx, project, 0.093 * j, source, -5.69, j, t, night, coarse, 0.15 + 0.85 * incense);
    }
  }
  for (const side of [-1, 1]) {
    if (!(lamps & (side < 0 ? 1 : 2))) continue;
    const [x, y, r] = project(0.65 * side, 3.035, -5.76);
    if (visible(x, y, r * 0.59)) lotusFlame(ctx, project, side, t, live, night);
  }
  if (tag) {
    const [x, y, r] = project(0, 2.2, -5.362);
    if (visible(x, y, r * 0.14)) glow(ctx, x, y, r * 0.14, '255,141,40', 0.17 + 0.052 * sin(t * 2.35));
  }
  ctx.restore();
}
