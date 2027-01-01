// The retreat uses the original indexed Mia scan in the same temple coordinates.
// Filter the normals with the existing icon routine. Never resample the scan.
import * as T from './three.module.js';
import { loadMesh } from './sculpture.js';
import { applyFinish } from './metal.js';

export function seated(buffer) {
  if (!buffer) return new T.Group();
  const { n, p, index, material } = loadMesh(buffer);
  const geo = new T.BufferGeometry();
  const pos = new Float32Array(n * 3);
  const norm = new Float32Array(n * 3);
  const rgb = new Float32Array(n * 3);
  const tint = [0.805, 0.441, 0.139];
  for (let i = 0; i < n; i++) {
    const k = i * 7;
    const nz = (p[k + 5] * 3.86) / 3.27;
    const scale = 1 / (Math.hypot(p[k + 3], p[k + 4], nz) || 1);
    const occlusion = 0.072 + 0.74 * material[i] + 0.25 * p[k + 6];
    for (let j = 0; j < 3; j++) {
      pos[3 * i + j] = p[k + j] * (j === 2 ? 3.27 : 3.86) + (j === 1 ? 1.94 : 0);
      norm[3 * i + j] = scale * (j === 2 ? nz : p[k + 3 + j]);
      rgb[3 * i + j] = tint[j] * occlusion;
    }
  }
  for (const [name, v] of [
    ['position', pos],
    ['normal', norm],
    ['color', rgb],
  ])
    geo.setAttribute(name, new T.BufferAttribute(v, 3));
  geo.setIndex(new T.BufferAttribute(index, 1));
  applyFinish(geo, null, 'zen');
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'Mia • Amoghasiddhi';
  return new T.Group().add(mesh);
}
