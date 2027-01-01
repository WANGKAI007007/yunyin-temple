import test from 'node:test';
import assert from 'node:assert/strict';
import { works, views, framing, ming, field } from '../web/bronze-models.js';
import { buddha } from '../web/buddha.js';
import { readFile } from 'node:fs/promises';
test('The same six named positions work on all four objects, including the stele', async () => {
  const html = await readFile(new URL('../web/bronze.html', import.meta.url), 'utf8');
  assert.deepEqual(
    [...html.matchAll(/data-view="(\d+)"/g)].map((m) => Number(m[1])),
    views.map((_, i) => i)
  );
  assert.equal(views.indexOf('altar'), 4);
  for (const w of works) {
    for (const i of views.keys()) {
      const pose = framing(w, i);
      assert.ok(pose.length === 6 && pose.every(Number.isFinite));
      assert.ok(pose[3] > 0 && pose[4] > 0);
      if (i < 4) assert.deepEqual(pose.slice(0, 5), w.views[i]);
    }
    const low = framing(w, 4),
      face = framing(w, 0);
    assert.ok(low[5] < face[5] && low[1] < face[1] && low[3] > face[3]);
  }
});
test('Ming records separate external 3D presentations, museum photos and documentary sources', () => {
  assert.equal(ming.length, 4);
  assert.ok(field.length >= 5);
  const rows = [...ming, ...field];
  assert.equal(new Set(rows.map((r) => r[4])).size, rows.length);
  for (const r of rows) {
    assert.equal(r.length, 5);
    assert.ok(r.every((v) => v.length > 0));
    assert.equal(new URL(r[4]).protocol, 'https:');
  }
  assert.match(ming[0][4], /514c31582d9944a59156b4ba214cb846/);
  assert.match(ming[1][4], /spencerart\.ku\.edu/);
  assert.match(ming[2][4], /11dom\.com/);
});
test('Seven new medallions surround the disk and stay out of the freestanding turntable', () => {
  const hall = buddha(),
    figure = buddha({ backdrop: false });
  const p = hall.children[2].geometry.attributes.position;
  const start = figure.children[2].geometry.attributes.position.count;
  for (const [cx, cy] of [
    [0, 5.991],
    [-0.493, 5.813],
    [0.493, 5.813],
    [-0.952, 5.437],
    [0.952, 5.437],
    [-1.229, 4.895],
    [1.229, 4.895],
  ]) {
    let hits = 0;
    for (let i = start; i < p.count; i++)
      if (
        Math.abs(p.getX(i) - cx) < 0.06 &&
        Math.abs(p.getY(i) - cy - 0.071) < 0.06 &&
        p.getZ(i) > -0.48
      )
        hits++;
    assert.ok(hits >= 60, 'No raised head at ' + [cx, cy]);
  }
});
test('A small gap separates the raised mandorla from the central ceiling timber', () => {
  let peak = 0;
  for (const part of buddha().children) {
    part.geometry.computeBoundingBox();
    peak = Math.max(peak, part.geometry.boundingBox.max.y);
  }
  const top = 1.59 + 1.085 * peak;
  assert.ok(top < 8.55 && top > 8.35, 'Unexpected crown height ' + top);
});
