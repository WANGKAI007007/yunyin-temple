// Continuous terrain. North is -Z. The first courtyard turns west through the
// side gate and the upper path follows the slope beyond the principal altar.
import { views } from './positions.js';
export const shrines = [
  { i: 8, id: 'maitreya', x: 0, z: 56, y: 0 },
  { i: 9, id: 'kings', x: 0, z: 38, y: 0 },
  { i: 12, id: 'medicine', x: 0, z: -26, y: 1.2 },
  { i: 13, id: 'guanyin', x: 0, z: -44, y: 2.4 },
  { i: 14, id: 'manjusri', x: -15, z: -41, y: 2.4 },
  { i: 15, id: 'zen', x: 0, z: -66, y: 5.4 },
];
export const byView = new Map(shrines.map((h) => [h.i, h]));
export const stations = [
  ...views,
  [22.8, 1.8, 70, -Math.PI / 2, 0.115, 62], // 7 eastern gate
  [0, 1.88, 60.2, 0, 0.085, 61], // 8 Maitreya
  [0, 1.9, 41.32, -1.17, 0.085, 78], // 9 four guardians
  [14, 1.93, 7.53, 0, 0.17, 68], // 10 drum
  [11.3, 2.92, -21.6, 0.29, 0.31, 69], // 11 plum
  [0, 3.08, -21.8, 0, 0.085, 61], // 12 medicine
  [0, 4.28, -39.8, 0, 0.085, 61], // 13 compassion
  [-15, 4.28, -36.8, 0, 0.085, 62], // 14 library
  [0, 7.28, -61.8, 0, 0.085, 61], // 15 zen
  [0, 1.76, 69, 0, 0.184, 61], // 16 front cloister
  [0, 4.16, -51.2, 0, 0.33, 63], // 17 ascent
  [13.5, 1.76, -12, 0, 0.12, 66], // 18 east walk
  [0, 1.76, 48, 0, 0.2, 65], // 19 courtyard
  [0, 2.96, -17.55, 0, 0.304, 70], // 20 medicinal forecourt
  [0, 2.96, -32.4, -0.12, 0.228, 67], // 21 Guanyin forecourt
  [-13.6, 2.96, -31.4, -0.14, 0.295, 68], // 22 library steps
];
export const ids = [
  'bridge',
  'hall',
  'bell',
  'pond',
  'aerial',
  'crossing',
  'terrace',
  'gate',
  'maitreya',
  'kings',
  'drum',
  'plum',
  'medicine',
  'guanyin',
  'manjusri',
  'zen',
  'entry',
  'ascent',
  'east',
  'court',
  'herbs',
  'lotus',
  'library',
];
export const route = [7, 16, 8, 19, 9, 0, 5, 3, 2, 10, 6, 1, 18, 20, 12, 11, 22, 14, 21, 13, 17, 15];
export const worship = [8, 9, 1, 12, 13, 14, 15];
export const ramp = [
  [-15, -18.6, 0, 1.2],
  [-32.5, -35.7, 1.2, 2.4],
  [-52, -59.5, 2.4, 5.4],
];
export function terrace(z) {
  for (const [from, to, y, top] of ramp) {
    if (z >= from) return y;
    if (z > to) return y + ((top - y) * (from - z)) / (from - to);
  }
  return 5.4;
}
const { abs, hypot, max, min } = Math;
export function heightAt(x, z) {
  if (z > 28.5 && z < 32.5) return 0;
  if (z > 29 || z < -14.7) {
    if (z > 68 && z < 72 && x > 12 && x < 20) return 0.38 * (1 - ((x - 16) / 4) ** 2);
    for (const h of shrines) if (abs(x - h.x) < 6.5 && abs(z - h.z) < 5.0) return h.y + 0.18;
    return terrace(z);
  }
  if (z >= 8 && z <= 20 && abs(x) < 2) return 0.76 * (1 - ((z - 14) / 6) ** 2);
  if (z < 4 && abs(x) < 4) return min(1.57, max(0, (3.97 - z) * 0.43));
  if (max(abs(x + 13), abs(z - 1.2)) < 3.85 || max(abs(x - 14), abs(z - 2.5)) < 3.85) return 0.42;
  return 0;
}
export const trees4 = [
  [6.25, 73.5],
  [3.7, 65.1],
  [-7.9, 64],
  [-10, 46.5],
  [10, 47],
  [9.6, 31.5],
  [-10, 32],
  [8.3, -21],
  [13.5, -29],
  [-9.6, -29],
  [10, -37],
  [11, -49],
  [-16, -51],
  [-8.4, -60],
  [8.3, -62],
  [-8.6, -72],
  [9, -71],
];
const yard = [
  [3.19, 20.75, 0.82],
  [3.19, 7.4, 0.79],
  [4.86, 4.02, 0.81],
  [5.94, 6.7, 1.36],
  [9.6, 22.36, 1.65],
  [12, 25, 0.89],
  [11.6, 5.9, 1.17],
  [14, -7, 1.02],
];
const near = (dx, dz, r) => dx * dx + dz * dz < r * r;
export function canWalk(x, z) {
  if (!Number.isFinite(x + z)) return false;
  const a = abs(x);
  if (z > 75.5 || z < -74.6 || x < -20.1) return false;
  if (z >= 64 && x >= 9.55) return x < 25.4 && abs(z - 70) < 1.55;
  if (x > 19.9 || (x > 17.1 && (z > 26.5 || z < -14.9)) || (z > 63.8 && x > 9.55)) return false;
  // The open gate leaves extend well beyond the face of the yellow wall.
  if (z > 64 && x > 7.62 && abs(abs(z - 70) - 1.91) < 0.37) return false;
  if (z > 28.75 || z <= -14.9) {
    if (z > 63.4 && x < -8.86) return false;
    if (z > 63.6 && a > 14) return false;
    if (z < -52 && a > 12.5) return false;
    if (z >= 29 && x < -15.7) return false;
    if (z < -15 && z > -24.9 && x < -15.65) return false;
    if (z > 63.1 && z < 64.45 && x > 9.55) return false;
    if (z >= 29 && z <= 30.9 && a > 4.85) return false;
    if (z <= -51.55 && z >= -60.1 && a > 3.54) return false;
    if (z <= -14.95 && z >= -19 && a > 16.4) return false;
    if (x > 13.2 && x < 15.9 && z > 32 && z < 60) return false;
    // Columns supporting the west and east entrance galleries.
    if (
      (abs(x + 14.58) < 0.46 || abs(x - 16.08) < 0.46) &&
      z > 31.54 &&
      z < 61.72 &&
      abs(z - 32 - Math.round((z - 32) / 4.18) * 4.18) < 0.46
    )
      return false;
    for (const [tx, tz] of trees4) if (near(tx - x, tz - z, 0.97)) return false;
    if (max(abs(x - 13.5), abs(z + 29)) < 1.98 || (x > 8.5 && x < 16.9 && abs(z + 32.3) < 0.56))
      return false;
    if (x < -7 && x > -9.35 && z < -34.3 && z > -49.8) return false;
    for (const p of shrines) {
      const dx = abs(x - p.x),
        dz = z - p.z;
      if (abs(dz) > 5.24 || dx > 6.91) continue;
      if (dx > 4.38 || (p.i === 9 && dx > 3.16)) return false;
      if (near(dx - 2.32, abs(dz) - 4.7, 0.56)) return false;
      if (p.i !== 9 && dx < 2.37 && dz > -3.58 && dz < 1.03) return false;
    }
    return true;
  }
  if (x < -17.04) return false;
  // The drum blocks the pavilion. Allow a passage under the east cloister
  // behind the poles and hanging lanterns, still inside the perimeter wall.
  if (x > 17.06 && x < 18.54) {
    const dz = abs(z - (Math.round((z + 4) / 11) * 11 - 4));
    if (dz < 0.56 || abs(dz - 4) < 0.56) return false;
  }
  if (z > 26.5 && (a > 5.05 || near(a - 2.7, z - 28, 0.75))) return false;
  if (z > 7.68 && z < 20.04 && a > 1.76 && a < 13.33) return false;
  if (z < 4.04 && a > 3.57 && a < 11.81) return false;
  if (z < 0.8 && a > 2.53 && a < 11.85) return false;
  if (z < -3.76 && a < 11.85 && (a > 1.27 || z < -4.84)) return false;
  if (z < 0.56 && a > 11.81 && a < 12.08) return false;
  if (near(x + 13, z - 1.2, 1.53) || near(x - 14, z - 2.5, 1.45)) return false;
  if (x < -10.94 && x > -12.36 && abs(z - 1.2) < 0.57) return false;
  if (x > 11.4 && x < 16.58 && abs(a - 14) > 1.37 && abs(z - 2.5) < 2.5) return false;
  for (const [X, Z, D] of yard) {
    if (near(a - X, z - Z, D)) return false;
  }
  for (let dx of [-2.68, 2.68])
    for (let dz of [-2.68, 2.68])
      if (near(x + 13 + dx, z - 1.2 + dz, 0.66) || near(x - 14 + dx, z - 2.5 + dz, 0.66)) return false;
  return true;
}
export function placeAt(x, z) {
  for (const h of shrines) if (abs(x - h.x) < 4.74 && abs(z - h.z) < 5.7) return h.i;
  if (z > 64) return x > 7 ? 7 : 16;
  if (z > 49) return 16;
  if (z > 32) return 19;
  if (z > 21.3) return 0;
  if (z >= 7.6) return abs(x) > 2.2 ? 3 : z <= 20.04 ? 5 : 0;
  if (z > -4.92) {
    if (x < -8.4) return 2;
    if (x > 8.4) return 10;
    return z < 0.74 ? 1 : 6;
  }
  if (z > -17) return 18;
  if (z > -33.6) return x > 7.8 ? 11 : x < -9 && z < -26 ? 22 : z < -31.4 ? 21 : 20;
  if (z > -50.4) return x < -7.3 ? 22 : 21;
  return 17;
}
// Generate and shorten a walk on a 40 cm grid. Every traversed segment is
// checked again at shoe-length intervals, including diagonal corners.
// A thin buffer around each sample keeps a diagonal shortcut from grazing
// a corner between samples. Endpoints chosen by hand can touch the walls.
function padded(x, z) {
  const d = 0.06;
  return (
    canWalk(x - d, z - d) && canWalk(x - d, z + d) && canWalk(x + d, z - d) && canWalk(x + d, z + d)
  );
}
export function clearLine([x, z], [u, v], clear = canWalk) {
  const n = Math.max(1, Math.ceil(hypot(u - x, v - z) / 0.105));
  for (let k = 0; k <= n; k++) if (!clear(x + ((u - x) * k) / n, z + ((v - z) * k) / n)) return false;
  return true;
}
let grid;
const stride = 121,
  rows = 380,
  step = 0.4;
const point = (k) => [(k % stride) * step - 21, Math.floor(k / stride) * step - 75.2];
function graph() {
  let graph = new Uint8Array(stride * rows);
  for (let k = 0; k < graph.length; k++) graph[k] = +padded(...point(k));
  return graph;
}
export function trail(from, to) {
  if (!canWalk(...from) || !canWalk(...to)) return [];
  if (clearLine(from, to, padded)) return [to];
  grid ??= graph();
  function node(p) {
    const base = Math.round((p[1] + 75.2) / step) * stride + Math.round((p[0] + 21) / step);
    let key = -1,
      best = Infinity;
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++) {
        const k = base + j * stride + i;
        if (!grid[k]) continue;
        const q = point(k),
          d = hypot(p[0] - q[0], p[1] - q[1]);
        if (d < best && clearLine(p, q, padded(...p) ? padded : canWalk)) {
          best = d;
          key = k;
        }
      }
    return key;
  }
  const first = node(from),
    last = node(to);
  if (first < 0 || last < 0) return [];
  const prev = new Int32Array(grid.length).fill(-1),
    list = new Int32Array(grid.length);
  list[0] = first;
  prev[first] = first;
  for (let at = 0, end = 1; at < end && prev[last] < 0; at++) {
    const k = list[at];
    for (const delta of [1, -1, stride, -stride]) {
      const j = k + delta;
      if (!grid[j] || prev[j] >= 0) continue;
      list[end++] = j;
      prev[j] = k;
    }
  }
  if (prev[last] < 0) return [];
  const path = [to];
  for (let j = last; j !== first; j = prev[j]) path.push(point(j));
  path.push(point(first));
  path.reverse();
  const out = [];
  let p = from;
  for (let i = 0; i < path.length;) {
    // Find a visible waypoint by bisection. A linear scan back from the
    // destination used to recheck hundreds of long, blocked diagonals.
    let j = i,
      end = path.length;
    if (!clearLine(p, path[j], padded)) {
      if (!clearLine(p, path[j])) return [];
    } else if (clearLine(p, to, padded)) j = end - 1;
    else
      while (j + 1 < end) {
        const middle = Math.floor((j + end) / 2);
        if (clearLine(p, path[middle], padded)) j = middle;
        else end = middle;
      }
    out.push(path[j]);
    p = path[j];
    i = j + 1;
  }
  return out;
}
