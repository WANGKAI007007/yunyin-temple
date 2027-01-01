// Compare triangle interpolation against the generating *digital* relief.
// These are dimensionless internal discrepancies, never physical measurements.
import { buddha } from '../web/buddha.js';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function sampleFace(study) {
  const across = 301,
    tall = 281,
    step = 1 / 400,
    left = -0.375,
    bottom = 4.08;
  const depths = new Float64Array(across * tall).fill(-Infinity);
  let report;
  const inspectFace = ({ relief, points: p, triangles: idx }) => {
    for (let j = 0; j < idx.length; j += 3) {
      const a = 3 * idx[j],
        b = 3 * idx[j + 1],
        c = 3 * idx[j + 2];
      if (Math.max(p[a + 2], p[b + 2], p[c + 2]) < 0.25) continue;
      const ax = (p[a] - left) / step,
        ay = (p[a + 1] - bottom) / step,
        bx = (p[b] - left) / step,
        by = (p[b + 1] - bottom) / step,
        cx = (p[c] - left) / step,
        cy = (p[c + 1] - bottom) / step;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-7)),
        x1 = Math.min(across - 1, Math.max(ax, bx, cx) + 1e-7);
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 1e-7)),
        y1 = Math.min(tall - 1, Math.max(ay, by, cy) + 1e-7);
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-12) continue;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const wb = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
          const wc = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
          const wa = 1 - wb - wc;
          if (Math.min(wa, wb, wc) < -1e-7) continue;
          const k = x + across * y;
          depths[k] = Math.max(depths[k], wa * p[a + 2] + wb * p[b + 2] + wc * p[c + 2]);
        }
    }
    const field = [],
      eyes = [];
    for (let y = 0; y < tall; y++)
      for (let x = 0; x < across; x++) {
        const px = left + x * step,
          py = bottom + y * step;
        // Normalise both meshes by the same width of the head below the hair.
        const d = Math.abs(relief(px, py) - depths[x + y * across]) / 1.16;
        if (!Number.isFinite(d)) throw new Error('Missing sample at ' + [px, py]);
        field.push(d);
        if (py >= 4.46 && py <= 4.65 && Math.abs(px) > 0.068) eyes.push(d);
      }
    function summarize(values) {
      values.sort((a, b) => a - b);
      const n = values.length;
      return {
        samples: n,
        rms: Math.sqrt(values.reduce((v, k) => v + k * k, 0) / n),
        p95: values[Math.floor(0.95 * n)],
        max: values[n - 1],
      };
    }
    report = { face: summarize(field), eyes: summarize(eyes) };
  };
  const model = buddha({ study, inspectFace });
  report.vertices = model.children.reduce((s, m) => s + m.geometry.attributes.position.count, 0);
  report.triangles = model.children.reduce((s, m) => s + m.geometry.index.count / 3, 0);
  return report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(JSON.stringify({ walk: sampleFace(false), study: sampleFace(true) }, null, 2));
