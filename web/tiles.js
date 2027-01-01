// Draw spatially adjacent triangles together. Vertex order stays untouched so
// the precomputed shading still indexes exactly the same vertex attributes.
import { Box3, Vector3 } from './three.module.js';
export function partition(batch) {
  const { idx, pack, key } = batch;
  if (idx.length < 9000 || ['glow', 'swim', 'water'].includes(key)) return null;
  const tags = new Map(),
    group = new Uint16Array(idx.length / 3);
  let regions = [];
  for (let i = 0; i < idx.length; i += 3) {
    const k = idx[i] * 12;
    const tag = (Math.floor(pack[k] / 16) + 64) * 256 + Math.floor(pack[k + 2] / 15) + 64;
    let g = tags.get(tag);
    if (g === undefined) {
      g = regions.length;
      tags.set(tag, g);
      regions.push({ bounds: new Box3(), count: 0 });
    }
    group[i / 3] = g;
    regions[g].count += 3;
  }
  let offset = 0;
  for (const item of regions) {
    item.start = offset;
    item.offset = offset * 4;
    offset += item.count;
  }
  const ordered = new Uint32Array(idx.length);
  const point = new Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    const cell = regions[group[i / 3]];
    for (let j = 0; j < 3; j++) {
      const n = idx[i + j];
      ordered[cell.start++] = n;
      cell.bounds.expandByPoint(point.fromArray(pack, n * 12));
    }
  }
  for (const r of regions) r.bounds.expandByScalar(0.55);
  batch.idx = ordered;
  return regions;
}
