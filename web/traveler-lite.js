import { standingGeometry } from './devotee.js';

// The panorama camera turns around a stationary visitor. Keep one supersampled
// sprite, including its contact shadow, and only repaint when its view changes.
const { abs, ceil, cos, floor, max, min, PI, round, sin, sqrt } = Math;
const stops = 48;
const foot = 0.92;
const height = 0.84;
let cached;

function project(mesh, angle, night, width, size, vertices) {
  const { positions, normals, colors } = mesh;
  const c = cos(angle), s = sin(angle), scale = size * height / 1.81;
  const tilt = 0.117, up = cos(tilt), down = sin(tilt);
  for (let i = 0, j = 0; i < positions.length; i += 3, j += 6) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    const d = s * x + c * z;
    vertices[j] = width * 0.5 + scale * (c * x - s * z);
    vertices[j + 1] = size * foot - scale * (up * y - down * d);
    vertices[j + 2] = up * d + down * y;

    // Rotate normals with the mesh. Warm daylight, cool skylight and a faint
    // rim on the cloth follow the same lighting direction as the walker shader.
    const nx = c * normals[i] - s * normals[i + 2], ny = normals[i + 1];
    const nz = s * normals[i] + c * normals[i + 2];
    const key = max(0, 0.615 * nx + 0.682 * ny + 0.397 * nz);
    const sky = 0.5 + 0.5 * ny;
    const rim = (1 - min(1, abs(up * nz + down * ny))) ** 3 * sky * (night ? 0.52 : 1);
    const r = night ? 0.09 + 0.04 * sky + 0.102 * key : 0.19 + 0.208 * sky + 1.28 * key;
    const g = night ? 0.06 + 0.123 * sky + 0.183 * key : 0.15 + 0.329 * sky + 1.03 * key;
    const b = night ? 0.05 + 0.232 * sky + 0.32 * key : 0.14 + 0.458 * sky + 0.72 * key;
    vertices[j + 3] = 275 * sqrt(colors[i] ** 2 * r + 0.028 * rim) - 9;
    vertices[j + 4] = 275 * sqrt(colors[i + 1] ** 2 * g + 0.033 * rim) - 9;
    vertices[j + 5] = 275 * sqrt(colors[i + 2] ** 2 * b + 0.04 * rim) - 9;
  }
}

function paint({ surface, frame, depth, vertices: v, mesh, night, turn }) {
  const { width: w, height: h } = surface;
  const pixels = frame.data;
  pixels.fill(0);
  depth.fill(-Infinity);
  project(mesh, turn * 2 * PI / stops, night, w, h, v);
  for (let y = floor(h * (foot - 0.07)); y < h; y++) {
    const dy = (y / h - foot) / 0.066;
    for (let x = 0; x < w; x++) {
      const dx = (x - 0.5 * w) / (0.287 * h);
      const falloff = max(0, 1 - dx * dx - dy * dy);
      pixels[(y * w + x) * 4 + 3] = (night ? 114 : 163) * falloff ** 3;
    }
  }
  // Interpolate depth and lit colours in screen space. Both faces are needed
  // at the open edges of the sleeves and robe.
  const indices = mesh.indices;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 6, b = indices[i + 1] * 6, c = indices[i + 2] * 6;
    const x = v[a], y = v[a + 1];
    const bx = v[b] - x, by = v[b + 1] - y, cx = v[c] - x, cy = v[c + 1] - y;
    const area = bx * cy - by * cx;
    if (abs(area) < 1e-6) continue;
    const left = max(0, ceil(x + min(0, bx, cx))), right = min(w - 1, x + max(0, bx, cx));
    const top = max(0, ceil(y + min(0, by, cy))), bottom = min(h - 1, y + max(0, by, cy));
    if (left > right || top > bottom) continue;
    const du = cy / area, dv = -by / area;
    for (let py = top; py <= bottom; py++) {
      let u = (left - x) * du - (py - y) * cx / area;
      let t = (left - x) * dv + (py - y) * bx / area;
      for (let px = left; px <= right; px++, u += du, t += dv) {
        const q = 1 - u - t;
        if (u < -1e-6 || t < -1e-6 || q < -1e-6) continue;
        const p = py * w + px;
        const z = q * v[a + 2] + u * v[b + 2] + t * v[c + 2];
        if (z <= depth[p]) continue;
        depth[p] = z;
        for (let k = 3; k < 6; k++) pixels[p * 4 + k - 3] = q * v[a + k] + u * v[b + k] + t * v[c + k];
        pixels[p * 4 + 3] = 255;
      }
    }
  }
  surface.getContext('2d').putImageData(frame, 0, 0);
}

export function drawTraveler(fx, w, h, actor, night) {
  if (!actor || w <= 0 || h <= 0) return;
  const mesh = standingGeometry(actor.appearance);
  const turn = (round((actor.yaw || 0) * stops / (2 * PI)) % stops + stops) % stops;
  // The frontal altar cloth extends lower than the ground on the outdoor
  // plates. Keep the shoes below its fringe and above the navigation strip.
  const altar = actor.atAltar ? min(1, max(0, 2 * cos(turn * 2 * PI / stops))) : 0;
  const belowCloth = min(h * 0.862, h - (h < 510 ? 74 : 99));
  const baseline = h * 0.8 * (1 - altar) + belowCloth * altar;
  const span = h * (0.34 - 0.08 * altar) / height;
  const size = min(704, max(256, ceil(span / 32) * 64));
  if (!cached || cached.surface.height !== size) {
    const surface = document.createElement('canvas');
    surface.width = ceil(size * 0.62);
    surface.height = size;
    const frame = surface.getContext('2d').createImageData(surface.width, size);
    cached = { surface, frame, depth: new Float32Array(surface.width * size) };
  }
  if (mesh !== cached.mesh || turn !== cached.turn || night !== cached.night) {
    if (!cached.vertices || cached.vertices.length !== mesh.positions.length * 2)
      cached.vertices = new Float32Array(mesh.positions.length * 2);
    Object.assign(cached, { mesh, turn, night });
    paint(cached);
  }
  const { surface } = cached;
  const width = span * surface.width / size;
  const center = w * (w < 760 || h < 500 || w <= h ? 0.5 : 0.41);
  fx.drawImage(surface, center - width * 0.5, baseline - foot * span, width, span);
}
