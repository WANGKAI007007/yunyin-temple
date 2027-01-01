// Rebuild from the pinned public CC0 mesh. Only this offline tool needs meshoptimizer 0.25.0.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { MeshoptDecoder } from 'meshoptimizer';
const glb = await readFile(process.argv[2]);
if (
  createHash('sha256').update(glb).digest('hex') !==
  'a74f3e90a29a1ef19b20845ff344dc065e6e5925f6abb923f7159f14e4100f4e'
)
  throw Error('Unexpected source mesh');
const end = 20 + glb.readUInt32LE(12),
  data = JSON.parse(glb.subarray(20, end)),
  bin = glb.subarray(end + 8);
await MeshoptDecoder.ready;
const [index, points] = data.bufferViews.map(({ extensions }) => {
  const { count, byteStride, byteOffset, byteLength, mode } = extensions.EXT_meshopt_compression;
  const out = new Uint8Array(count * byteStride);
  MeshoptDecoder.decodeGltfBuffer(
    out,
    count,
    byteStride,
    bin.subarray(byteOffset, byteOffset + byteLength),
    mode
  );
  return out;
});
const xyz = new Int16Array(points.buffer),
  idx = new Uint16Array(index.buffer),
  n = xyz.length / 4;
const p = new Float32Array(n * 3),
  normal = new Float32Array(n * 3);
for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) p[3 * j + k] = xyz[j * 4 + k] / 65534;
for (let j = 0; j < idx.length; j += 3) {
  const a = 3 * idx[j],
    b = 3 * idx[j + 1],
    c = 3 * idx[j + 2];
  for (let k = 0; k < 3; k++) {
    const u = (k + 1) % 3,
      v = (k + 2) % 3,
      f = (p[b + u] - p[a + u]) * (p[c + v] - p[a + v]) - (p[c + u] - p[a + u]) * (p[b + v] - p[a + v]);
    normal[a + k] += f;
    normal[b + k] += f;
    normal[c + k] += f;
  }
}
for (let i = 0; i < normal.length; i += 3) {
  const norm = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
  for (let k = 0; k < 3; k++) normal[i + k] /= norm;
}
// Uniform Fibonacci directions, orthographic z buffers, cosine-weighted visibility.
const hit = new Float32Array(n),
  all = new Float32Array(n),
  d = 960,
  sz = d * 0.86;
const x = new Float32Array(n),
  y = x.slice(),
  z = x.slice(),
  depth = new Float32Array(d * d);
const m = 240;
for (let f = 0; f < m; f++) {
  const phi = f * 2.3999632297,
    co = Math.cos(phi),
    si = Math.sin(phi),
    t = ((f + 0.5) * 2) / m - 1,
    l = Math.sqrt(1 - t * t);
  for (let j = 0; j < n; j++) {
    const a = p[j * 3],
      b = p[j * 3 + 1],
      c = p[j * 3 + 2],
      e = si * a + co * c;
    x[j] = (a * co - c * si) * sz + d / 2;
    y[j] = (b * l - e * t) * sz + d / 2;
    z[j] = e * l + t * b;
  }
  depth.fill(-1);
  for (let j = 0; j < idx.length; j += 3) {
    const a = idx[j],
      b = idx[j + 1],
      c = idx[j + 2],
      ax = x[a],
      ay = y[a],
      bx = x[b],
      by = y[b],
      cx = x[c],
      cy = y[c];
    const u = bx - ax,
      v = by - ay,
      w = cx - ax,
      h = cy - ay,
      det = u * h - v * w;
    if (det < 0.0001) continue;
    const x0 = Math.ceil(Math.min(ax, bx, cx)),
      x1 = Math.max(ax, bx, cx),
      y0 = Math.ceil(Math.min(ay, by, cy)),
      y1 = Math.max(ay, by, cy);
    for (let r = y0; r <= y1; r++)
      for (let q = x0; q <= x1; q++) {
        const b1 = ((q - ax) * h - (r - ay) * w) / det,
          c1 = (u * (r - ay) - v * (q - ax)) / det;
        if (b1 >= 0 && c1 >= 0 && b1 + c1 <= 1) {
          const pos = r * d + q;
          depth[pos] = Math.max(depth[pos], z[a] + (z[b] - z[a]) * b1 + (z[c] - z[a]) * c1);
        }
      }
  }
  for (let j = 0; j < n; j++) {
    const wt = normal[3 * j] * si * l + normal[3 * j + 1] * t + normal[3 * j + 2] * co * l;
    if (wt <= 0) continue;
    all[j] += wt;
    if (depth[Math.round(y[j]) * d + Math.round(x[j])] - z[j] < 0.0025) hit[j] += wt;
  }
}
const out = Buffer.alloc(8 + n * 10 + index.length);
out.writeUInt32LE(n, 0);
out.writeUInt32LE(idx.length, 4);
for (let j = 0; j < n; j++) {
  for (let k = 0; k < 3; k++) {
    out.writeInt16LE(xyz[4 * j + k], 8 + j * 10 + k * 2);
    out.writeInt8(Math.round(127 * normal[j * 3 + k]), 8 + j * 10 + 6 + k);
  }
  out[8 + j * 10 + 9] = Math.round((255 * hit[j]) / (all[j] || 1));
}
out.set(index, 8 + n * 10);
await writeFile(process.argv[3], out);
console.log('Icon:', n, 'vertices', idx.length / 3, 'triangles');
