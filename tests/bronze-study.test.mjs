import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../web/three.module.js';
import { works, scanMesh, library } from '../web/bronze-models.js';
import { finish } from '../web/bronze-light.js';
import { cpu } from '../web/bronze-cpu.js';
import { buddha } from '../web/buddha.js';

const asset = (p) => readFile(new URL('../web/' + p, import.meta.url));
const data = async (work) => Uint8Array.from(await asset('studio/' + work.key + '.bin')).buffer;

test('All four study subjects have a cover, four valid framing presets and traceable sources', async () => {
  assert.equal(works.length, 4);
  assert.equal(new Set(works.map((s) => s.key)).size, 4);
  const credits = (await asset('CREDITS.txt')).toString();
  for (const [i, w] of works.entries()) {
    const frame = await asset('studio/' + i + '.webp');
    assert.equal(frame.toString('ascii', 8, 12), 'WEBP');
    assert.equal(w.views.length, 4);
    for (const view of w.views) {
      assert.ok(view.length === 5 && view.every(Number.isFinite) && view[3] > 0 && view[4] > 0);
    }
    if (i) assert.ok(credits.includes('www.clevelandart.org/art/' + w.key));
  }
  for (const row of library) assert.equal(new URL(row[4]).protocol, 'https:');
});
test('Open access meshes fit the turntable, and malformed data fails before rendering', async () => {
  let triangles = 0;
  for (const w of works.slice(1)) {
    const bytes = await data(w);
    const g = scanMesh(T, bytes, w).children[0].geometry;
    assert.equal(g.index.count / 3, w.size[1]);
    triangles += g.index.count / 3;
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.min.y) < 0.0001 && Math.abs(g.boundingBox.max.y - 1) < 0.0001);
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    assert.throws(() => scanMesh(T, bytes.slice(0, 12), w), /Truncated/);
    g.index.setX(0, w.size[0]);
    assert.throws(() => scanMesh(T, bytes, w), /Malformed/);
  }
  assert.equal(triangles, 959405);
});
test('A turntable omits the mandorla. Removing the study shader restores the material references', () => {
  const model = buddha({ backdrop: false });
  const b = new T.Box3().setFromObject(model);
  assert.ok(Math.abs(b.max.y - 5.2075) < 0.004);
  const mats = model.children.map((c) => c.material);
  const study = finish(T, model);
  study.setClay(true);
  model.children.forEach((c) => assert.equal(c.material.uniforms.clay.value, true));
  study.dispose();
  model.children.forEach((c, i) => assert.equal(c.material, mats[i]));
});
test('The software viewer draws the front and reverse of the stele and distinguishes study finishes', async () => {
  const w = works[3],
    model = scanMesh(T, await data(w), w);
  const light = finish(T, model, true);
  const camera = new T.OrthographicCamera(-0.48, 0.48, 0.56, -0.56, 0.01, 60);
  let image;
  const ctx = {
    createImageData: (width, height) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
    putImageData: (f) => (image = f.data.slice()),
  };
  const draw = cpu(T, model, true, { clientWidth: 360, clientHeight: 420, getContext: () => ctx });
  function frame(z, clay) {
    camera.position.set(0, 0.5, z);
    camera.lookAt(0, 0.5, 0);
    camera.updateMatrixWorld(true);
    draw(camera, clay, true);
    let covered = 0;
    for (let i = 3; i < image.length; i += 4) if (image[i]) covered++;
    assert.ok(covered > 16000 && covered < image.length / 4);
    return Buffer.from(image);
  }
  const front = frame(15, false);
  assert.ok(!front.equals(frame(-15, false)));
  assert.ok(!front.equals(frame(15, true)));
  light.dispose();
});
