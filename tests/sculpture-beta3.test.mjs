import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { loadMesh, raster } from '../web/sculpture.js';

const bin = await readFile(new URL('../web/icon.bin', import.meta.url));
const model = loadMesh(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));

test('Gilding preserves every scanned position and the original occlusion field', () => {
  for (let i = 0; i < model.n; i++) {
    const start = 8 + i * 10;
    for (let axis = 0; axis < 3; axis++)
      assert.equal(model.p[i * 7 + axis], Math.fround(bin.readInt16LE(start + axis * 2) / 65534));
    assert.equal(model.p[i * 7 + 6], Math.fround(bin[start + 9] / 255));
    assert.ok(Number.isFinite(model.material[i]) && model.material[i] > 0);
  }
});

test('Both shading paths preserve the silhouette and keep highlight detail in the gilding', () => {
  for (const size of [180, 420]) {
    const day = raster(model, size),
      night = raster(model, size, 0, 0, true);
    let opaque = 0,
      shadow = 0,
      highlight = 0,
      sun = 0,
      lamp = 0;
    for (let i = 0; i < day.length; i += 4) {
      assert.equal(day[i + 3], night[i + 3]);
      if (!day[i + 3]) continue;
      opaque++;
      for (let c = 0; c < 3; c++) assert.ok(day[i + c] < 255 && night[i + c] < 255);
      if (day[i] < 85) shadow++;
      if (day[i] > 215) highlight++;
      if (day[i] > night[i] + 20) sun++;
      if (night[i] > day[i] + 20) lamp++;
    }
    assert.ok(opaque > size * size * 0.3);
    assert.ok(shadow > opaque * 0.04 && highlight > opaque * 0.02);
    assert.ok(
      sun > opaque * 0.25 && lamp > opaque * 0.005,
      'Night lamps illuminate different parts of the scan'
    );
  }
});

test('Moving between small drag frames and full-detail views leaves no stale depth or changing grain', () => {
  const front = raster(model, 400);
  const initial = front.slice();
  const side = raster(model, 215, -1.27, 0.23, true);
  raster(model, 140, Math.PI, -0.2);
  assert.deepEqual(side, raster(model, 215, -1.27, 0.23, true));
  assert.deepEqual(front, initial);
  assert.deepEqual(raster(model, 400), initial);
});
