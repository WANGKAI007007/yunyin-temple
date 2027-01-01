import { gallery, modelFor } from '../web/ensemble.js';
import { writeFile, readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
const baker = process.argv[2];
if (!baker) throw Error('Specify compiled bake-light executable');
const scratch = await mkdtemp(join(tmpdir(), 'yunyin-relief-'));
try {
  const raw = join(scratch, 'mesh'),
    baked = join(scratch, 'shadows');
  for (const w of [...gallery, { key: 'shrine', relief: true }].filter(
    (o) => (o.eyes || o.relief) && o.key !== 'zen'
  )) {
    if (process.argv[3] && !new RegExp(process.argv[3]).test(w.key)) continue;
    const group = modelFor(w.key),
      parts = group.children.map((m) => m.geometry);
    const n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
    const m = parts.reduce((a, g) => a + g.index.count, 0);
    const index = new Uint32Array(m);
    let offset = 0,
      at = 0;
    for (const g of parts) {
      for (let k = 0; k < g.index.count; k++) index[at++] = g.index.getX(k) + offset;
      offset += g.attributes.position.count;
    }
    const arrays = [
      new Uint32Array([n, m]),
      ...['position', 'normal'].flatMap((k) => parts.map((g) => g.attributes[k].array)),
      index,
    ];
    await writeFile(
      raw,
      Buffer.concat(arrays.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)))
    );
    const run = spawnSync(resolve(baker), ['--studio', raw, baked], { stdio: 'inherit' });
    if (run.status !== 0) throw Error('Failed ' + w.key);
    const data = await readFile(baked);
    if (data.length !== n) throw Error('Invalid lighting for ' + w.key);
    await writeFile(new URL('../web/studio/' + w.key + '.ao.bin', import.meta.url), data);
    console.log(w.key, n, new Date().toISOString());
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
