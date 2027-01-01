import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buddha, headPoint, mainHeadPose } from '../web/buddha.js';
import { modelFor } from '../web/ensemble.js';
import { Raycaster, Vector3, Triangle } from '../web/three.module.js';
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

test('The pupil is visible between both lids from below in the walk and studio', () => {
  for (const study of [false, true]) {
    const f = buddha({ study, backdrop: false });
    const mesh = (code) => f.children.find((m) => m.geometry.attributes.uv.getX(0) === code);
    const skin = mesh(2),
      { position, color } = skin.geometry.attributes;
    const s = Math.sin(mainHeadPose.tilt),
      c = Math.cos(mainHeadPose.tilt);
    // Project through the inclined head. Interpolate the actual vertex
    // pigment on the visible surface between the upper and lower lids.
    for (const dir of [-1, 1]) {
      function sample(level) {
        const origin = headPoint(dir * 0.237, level, 0.012 + 1.3 / mainHeadPose.depth);
        const ray = new Raycaster(new Vector3(...origin), new Vector3(0, s, -c));
        const [hit] = ray.intersectObject(skin);
        assert.ok(hit);
        for (const key of [3, 5])
          assert.ok(
            ray.intersectObject(mesh(key)).every((p) => p.distance > hit.distance),
            'detached eye pigment'
          );
        const { a, b, c: i } = hit.face;
        const v = (index) => new Vector3().fromBufferAttribute(position, index);
        const w = Triangle.getBarycoord(hit.point, v(a), v(b), v(i), new Vector3());
        return {
          depth: hit.distance,
          red: w.x * color.getX(a) + w.y * color.getX(b) + w.z * color.getX(i),
        };
      }
      const lower = sample(4.524),
        pupil = sample(4.554),
        upper = sample(4.581);
      assert.ok(upper.red > 0.32 && lower.red > 0.32 && pupil.red < 0.02, 'iris contrast');
      assert.ok(upper.depth < pupil.depth && lower.depth < pupil.depth, 'recessed under both eyelids');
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
