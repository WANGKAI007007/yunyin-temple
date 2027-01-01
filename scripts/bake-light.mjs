// Export only positions, normals and triangle indices. Texture canvases are
// placeholders because the baker never paints or samples them.
import { build } from '../web/world.js';
import { heightAt } from '../web/precinct.js';
import { readFileSync, openSync, writeSync, closeSync } from 'node:fs';
const ctx = new Proxy({}, { get: () => () => ctx });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const scan = readFileSync(new URL('../web/icon.bin', import.meta.url));
const batches = build(null, scan.buffer.slice(scan.byteOffset, scan.byteOffset + scan.byteLength));
const out = openSync(process.argv[2], 'w');
const write = (array) =>
  writeSync(out, new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
const included = batches.filter(({ key }) => ['static', 'courts', 'land', 'joinery'].includes(key));
const h = new Float32Array(512 * 1536);
for (let j = 0; j < 1536; j++)
  for (let i = 0; i < 512; i++) {
    const x = (i + 0.5) / 10 - 25.6,
      z = (j + 0.5) / 10 - 76.8;
    let y = heightAt(x, z);
    if (z > 68 && z < 72 && x >= 12 && x <= 20) y = 0.38 * (1 - ((x - 16) / 4) ** 2);
    h[j * 512 + i] = y;
  }
write(h);
write(Uint32Array.of(included.length));
for (const b of included) {
  const count = b.pack.length / 12,
    target = b.key === 'courts' ? 1 : b.key === 'land' ? 2 : 0;
  console.log(b.key, count, b.idx.length / 3);
  write(Uint32Array.of(target, count, b.idx.length));
  write(b.pack);
  write(b.idx);
}
closeSync(out);
