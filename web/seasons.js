import { heightAt, shrines } from './precinct.js';
// Airborne material in metres, projected through the same camera as the six-face
// fallback and the live garden. No image reads, timers or per-frame particle pool.
const { abs, cos, sin, tan, PI, min, max, round, sqrt } = Math;
const clip = (x) => max(0, min(1, x));
const wrap = (x, period) => x - round(x / period) * period;
const climate = {
  // tint, daytime mist, nighttime mist, fall speed, drift, particle budget
  clear: ['255,230,166', 0, 0, -0.07, 0.1, 360],
  spring: ['255,214,204', 0.083, 0.029, 0.44, 0.28, 860],
  summer: ['125,175,194', 0.21, 0.084, 8.6, 0.83, 3000],
  autumn: ['255,172,84', 0.112, 0.042, 0.66, 0.24, 725],
  winter: ['216,234,250', 0.232, 0.1, 0.59, 0.18, 2210],
};

// Repeat a deterministic volume of air. Each layer fades at its wrap boundary,
// so a step across a tile seam cannot produce a sudden shower of new particles.
let seed = 53873;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const air = Array.from({ length: climate.summer[5] }, (_, i) => ({
  span: i % 4 === 0 ? 6.8 : i % 4 === 1 ? 14 : 26,
  x: rand(),
  y: rand(),
  z: rand(),
  phase: rand() * 2 * PI,
  speed: 0.68 + rand() * 0.58,
  size: 0.55 + rand() * 0.81,
}));

// Overhangs match world.js. Avoid drawing through the shrine, the covered
// walkways, the bell pavilion and the south gate, even when the camera turns.
function eaves(x, z) {
  if (z > 29 || z < -15) {
    let gap = Math.max(Math.abs(x - 10) - 3, Math.abs(z - 70) - 6);
    for (const h of shrines) gap = min(gap, max(abs(x - h.x) - 7.2, abs(z - h.z) - 5.6));
    return gap;
  }
  const a = abs(x);
  return min(
    max(a - 12.6, z - 0.97),
    max(abs(x + 13) - 4.78, abs(z - 1.2) - 4.78),
    max(abs(x - 14) - 4.78, abs(z - 2.5) - 4.78),
    max(a - 7.53, abs(z - 28) - 3.71),
    16.1 - a,
    27.1 - z
  );
}
function ground(x, z) {
  if (z > 29 || z < -15) return heightAt(x, z);
  if (z > 8 && z < 20 && abs(x) < 13) return abs(x) < 2.25 ? 0.76 * (1 - ((z - 14) / 6) ** 2) : -0.34;
  if (z < 4 && abs(x) < 4) return min(1.57, (4 - z) * 0.43);
  return 0;
}

function mist(ctx, w, h, horizon, tint, amount) {
  if (!amount) return;
  // Move the band with the horizon, not with the top of the display.
  const band = ctx.createLinearGradient(0, horizon - h * 0.91, 0, horizon + h * 0.62);
  for (const [pos, gain] of [
    [0, 0.27],
    [0.4, 0.7],
    [0.595, 1],
    [0.8, 0.46],
    [1, 0.19],
  ])
    band.addColorStop(pos, 'rgba(' + tint + ',' + gain * amount + ')');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, w, h);
}

const pink = [
  ['#fff6df', '#ffb3ad', '#d85a78'],
  ['#fff6fa', '#ff91b2', '#d03a62'],
  ['#fffaf7', '#ffdae0', '#f28da6'],
];
const red = [
  ['#ffb64f', '#ee4920', '#97171a'],
  ['#ffdf65', '#ff961a', '#b3350a'],
  ['#ff9058', '#dc2816', '#94121c'],
];
const lobes = [
  [-0.55, 0.46],
  [-0.39, 0.31],
  [-0.94, 0.07],
  [-0.76, 0.018],
  [-1, -0.22],
  [-0.43, -0.15],
  [-0.67, -0.72],
  [-0.44, -0.56],
  [-0.51, -0.8],
  [-0.19, -0.38],
  [-0.19, -0.76],
  [-0.09, -0.69],
  [0, -1.17],
];
function leaf(ctx, x, y, r, angle, turn, palette, maple) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r * turn, r);
  ctx.beginPath();
  if (maple) {
    ctx.moveTo(0, 0.55);
    for (const [u, v] of lobes) ctx.lineTo(u, v);
    for (let i = lobes.length - 2; i >= 0; i--) ctx.lineTo(-lobes[i][0], lobes[i][1]);
    ctx.closePath();
  } else {
    ctx.moveTo(0.06, 0.94);
    ctx.bezierCurveTo(-0.21, 0.66, -1.02, -0.24, -0.46, -0.83);
    ctx.quadraticCurveTo(-0.2, -1.05, 0, -0.65);
    ctx.bezierCurveTo(0.32, -1.44, 1.1, -0.31, 0.06, 0.94);
  }
  if (r > 3) {
    const dye = ctx.createLinearGradient(-0.36, -0.8, 0.23, 0.85);
    dye.addColorStop(0, palette[0]);
    dye.addColorStop(0.62, palette[1]);
    dye.addColorStop(1, palette[2]);
    ctx.fillStyle = dye;
  } else ctx.fillStyle = palette[1];
  ctx.fill();
  if (maple && r > 4) {
    ctx.beginPath();
    ctx.moveTo(-0.12, 1.1);
    ctx.quadraticCurveTo(0.09, 0.62, 0, -0.92);
    ctx.moveTo(-0.75, -0.095);
    ctx.lineTo(0, 0.35);
    ctx.lineTo(0.75, -0.095);
    ctx.lineWidth = 0.055;
    ctx.strokeStyle = '#ffdb7999';
    ctx.stroke();
  }
  ctx.restore();
}

// A small translucent halo is most visible on out-of-focus snow and fireflies.
function glint(ctx, x, y, r, snow) {
  if (r > 1.7) {
    const bloom = ctx.createRadialGradient(x, y, 0, x, y, r);
    bloom.addColorStop(0, snow ? '#ffffff' : '#fff9d4');
    bloom.addColorStop(snow ? 0.49 : 0.21, snow ? '#f5fcffc2' : '#ffdf7fe6');
    bloom.addColorStop(snow ? 0.84 : 0.34, snow ? '#d9efff22' : '#ffc54051');
    bloom.addColorStop(1, snow ? '#cde3ff00' : '#ffaa2300');
    ctx.fillStyle = bloom;
  } else ctx.fillStyle = snow ? '#f5fbff' : '#fff0ae';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * PI);
  ctx.fill();
}

export function drawSeason(ctx, camera, t, season, nightAmount, reduce, active, live) {
  if (active === 1) return;
  const c = camera,
    { width: w, height: h } = ctx.canvas;
  const aerial = active === 4;
  // The narrow-screen live camera starts just inside the south gate. It can
  // still see rainfall past the lintel, never within the covered doorway.
  const throughGate = c.z > 24 && c.z < 29 && abs(c.x) < 7.53 && cos(c.yaw) > 0;
  const open = aerial || throughGate ? 1 : clip(eaves(c.x, c.z) * 1.8);
  if (!open || !w || !h) return;
  const [tint, noon, dusk, speed, wind, count] = Object.prototype.hasOwnProperty.call(climate, season)
    ? climate[season]
    : climate.clear;
  const rain = season === 'summer',
    snow = season === 'winter',
    maple = season === 'autumn';
  const foliage = maple || season === 'spring';
  const night = clip(nightAmount);
  const focal = (0.5 * h) / tan((c.fov * PI) / 360);
  const mid = w * 0.5 * (1 - (c.shift || 0));
  const sy = sin(c.yaw),
    cy = cos(c.yaw),
    sp = sin(c.pitch),
    cp = cos(c.pitch);
  const alpha = ctx.globalAlpha * open;
  ctx.save();
  mist(ctx, w, h, h * 0.5 + (focal * sp) / max(0.04, cp), tint, (noon + (dusk - noon) * night) * open);
  // Reduced-motion visitors keep the season lighting without airborne motion.
  if (reduce) {
    ctx.restore();
    return;
  }
  const budget = count * (live ? 1 : 0.84) * (w * h < 235000 ? 0.72 : 1);
  const breeze = sin(t * 0.69) * 0.44 + sin(t * 0.23) * 0.47;
  const drift = wind * (t + breeze);
  const sway = rain ? 0 : snow ? 0.13 : 0.29;
  const maxSize = min(30, h * 0.04);
  if (rain) ctx.strokeStyle = '#e1f7ff';
  for (let i = 0; i < budget; i++) {
    const p = air[i],
      span = p.span,
      phase = p.phase + t * p.speed;
    const x = wrap(p.x * span + drift + sway * sin(phase) - c.x, span);
    const y = wrap(p.y * span - speed * t * p.speed + sway * 0.36 * cos(phase * 2) - c.y, span);
    const z = wrap(p.z * span + 0.23 * drift + sway * cos(phase * 0.79) - c.z, span);
    const forward = x * sy - z * cy,
      depth = forward * cp + y * sp;
    if (depth < 0.44) continue;
    const k = focal / depth;
    const u = mid + k * (x * cy + z * sy),
      v = h * 0.5 - k * (y * cp - forward * sp);
    if (u < -40 || u > w + 40 || v < -40 || v > h + 40) continue;
    const edge = clip((0.5 - max(abs(x), abs(y), abs(z)) / span) * 9);
    let opacity = edge * alpha * clip((depth - 0.44) * 1.8);
    if (!aerial) {
      const wx = c.x + x,
        wy = c.y + y,
        wz = c.z + z;
      opacity *= clip((wy - ground(wx, wz)) * 4);
      if (wy < 10) opacity *= clip(eaves(wx, wz) * 2.6);
    }
    if (opacity < 0.01) continue;
    const r = k * p.size;
    if (rain) {
      // Project a short, slanted displacement in world space. As the camera
      // looks upwards the streaks fan out rather than following the screen.
      const dx = (-wind * (1 + 0.32 * cos(t * 0.69))) / (speed * p.speed);
      const ahead = dx * (sy - 0.23 * cy);
      const scale = (k * 0.121 * p.speed) / (1 + (0.121 * p.speed * (ahead * cp + sp)) / depth);
      const du = scale * (dx * (cy + 0.23 * sy) - ((u - mid) * (ahead * cp + sp)) / focal);
      const dv = scale * (ahead * sp - cp - ((v - h * 0.5) * (ahead * cp + sp)) / focal);
      ctx.globalAlpha = opacity * (0.16 + p.size * 0.205) * (1 - 0.3 * night);
      ctx.lineWidth = min(1.8, 0.6 + r * 0.0028);
      ctx.beginPath();
      ctx.moveTo(u, v);
      ctx.lineTo(u + du, v + dv);
      ctx.stroke();
    } else if (foliage) {
      ctx.globalAlpha = opacity * (0.71 + 0.21 * p.size) * (1 - 0.25 * night);
      const scale = min(maxSize, max(1.3, (maple ? 0.061 : 0.037) * r));
      const palette = (maple ? red : pink)[i % 3];
      leaf(
        ctx,
        u,
        v,
        scale,
        phase * 1.18 + sin(phase * 1.7),
        0.16 + 0.84 * abs(cos(phase * 1.32)),
        palette,
        maple
      );
    } else {
      ctx.globalAlpha =
        opacity * (snow ? 0.62 + p.size * 0.19 : 0.32 + night * 0.28 + sin(phase * 1.7) * 0.24);
      glint(ctx, u, v, min(13, 0.98 + r * (snow ? 0.011 : 0.012 + night * 0.018)), snow);
    }
  }

  // Pond rings stay anchored on the water, with a small, short-lived splash
  // on exposed paving. A ring is sampled in the horizontal plane, not in UI space.
  if (rain && !aerial) {
    ctx.lineWidth = 0.88;
    for (let i = 0; i < 290; i++) {
      const p = air[i];
      const age = (p.phase + t * p.speed * 1.84) % 1;
      const x = wrap(p.x * 19 - c.x, 19),
        z = wrap(p.z * 19 - c.z, 19);
      const wx = c.x + x,
        wz = c.z + z;
      const surface = ground(wx, wz);
      if (eaves(wx, wz) < 0) continue;
      // Skip the parapets, rock banks and the island below the cherry trees.
      const ax = abs(wx);
      if (wz > 8 && wz < 20) {
        if (ax > 1.9 && ax < 3.2) continue;
        if (
          surface < 0 &&
          (wz < 9.5 ||
            wz > 18.9 ||
            ax > 11.85 ||
            (abs(ax - 7.8) < 1.94 && abs(wz - 14) < 2.62) ||
            (abs(c.x) < 2.35 && abs(x) > 4) ||
            wx * c.x < 0)
        )
          continue;
      }
      const y = surface - c.y;
      const forward = x * sy - z * cy,
        depth = forward * cp + y * sp;
      if (depth <= 0.32) continue;
      const k = focal / depth;
      const u = mid + k * (x * cy + z * sy),
        v = h * 0.5 - k * (y * cp - forward * sp);
      if (u < 0 || u > w || v < 0 || v > h) continue;
      const water = surface < 0;
      const radius = (water ? 0.17 : 0.057) * k * (0.14 + 0.86 * age);
      const aspect = min(1, abs(y) / sqrt(x * x + y * y + z * z));
      ctx.globalAlpha = alpha * (1 - age) * (water ? 0.53 : 0.29);
      ctx.beginPath();
      ctx.ellipse(u, v, radius, radius * aspect, 0, 0, 2 * PI);
      ctx.stroke();
      if (age < 0.21) {
        ctx.fillStyle = '#ecfcff';
        ctx.fillRect(u, v - k * 0.026 * sin(age * 15), 1.8, 1.4);
      }
    }
  }
  ctx.restore();
}
