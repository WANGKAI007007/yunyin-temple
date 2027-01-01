import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buddha } from '../web/buddha.js';
import { modelFor } from '../web/ensemble.js';
import { Raycaster, Vector3 } from '../web/three.module.js';
const read = (k) => readFile(new URL('../web/' + k, import.meta.url));

test('All five comparisons have three distinct matched 920px WebP pairs', async () => {
  const keys = ['yunyin', 'king0', 'king1', 'king2', 'king3'];
  const frames = new Set();
  for (const id of keys)
    for (const angle of ['', '-b', '-c'])
      for (const version of [14, 15]) {
        const image = await read('pairs/' + id + '-' + version + angle + '.webp');
        assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8 ');
        assert.equal(image.readUInt16LE(26) & 16383, 920);
        assert.equal(image.readUInt16LE(28) & 16383, 920);
        frames.add(image.toString('hex', 24, 100));
      }
  assert.equal(frames.size, 30);
});

test('Both inlaid pupils sit within the principal eyelids from below in the walk and studio', () => {
  for (const study of [false, true]) {
    const f = buddha({ study, backdrop: false });
    const mesh = (code) => f.children.find((m) => m.geometry.attributes.uv.getX(0) === code);
    const s = Math.sin(0.257),
      c = Math.cos(0.257);
    // Project in the frame of the inclined head, along the axis normal
    // to the eyes. The eye pigment and skin belong to separate batches.
    for (const dir of [-1, 1]) {
      const level = 4.554;
      const drop = 0.028 * ((4.59 - level) / 0.592) ** 2 * (3 - 2 * ((4.59 - level) / 0.592));
      const y = 4.112 + c * (level - 4.18) * 0.912 - s * 1.3 - drop;
      const z = 0.037 + s * (level - 4.18) * 0.912 + c * 1.3 - 0.08 * drop;
      const ray = new Raycaster(new Vector3(dir * 0.827 * 0.228, y, z), new Vector3(0, s, -c));
      const [pupil] = ray.intersectObject(mesh(5)),
        [skin] = ray.intersectObject(mesh(2));
      assert.ok(pupil && skin);
      const gap = skin.distance - pupil.distance;
      assert.ok(gap > 0 && gap < 0.008, 'Pigment offset ' + gap);
    }
  }
});

test('Guardians retain separate hair, plate and chased-metal finishes with individual relief', () => {
  const totals = new Set();
  for (const id of ['king0', 'king1', 'king2', 'king3']) {
    const g = modelFor(id).children[0].geometry;
    totals.add(g.index.count);
    const { position: p, uv } = g.attributes;
    let hair = 0,
      plate = 0,
      gilt = 0;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        x = Math.abs(p.getX(i)),
        z = p.getZ(i),
        gloss = uv.getX(i) - 8;
      if (y > 2.27 && y < 2.79 && x < 0.23 && z > 0.275 && gloss < 0.21) hair++;
      if (y > 0.66 && y < 2.32 && z > 0.17 && gloss > 0.34 && gloss < 0.65) plate++;
      if (y > 1.59 && y < 2.41 && z > 0.22 && gloss > 0.7) gilt++;
    }
    for (const [key, n] of Object.entries({ hair, plate, gilt }))
      assert.ok(n > 200, id + ' ' + key + ': ' + n);
  }
  assert.equal(totals.size, 4);
});
