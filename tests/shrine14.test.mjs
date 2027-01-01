import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../web/three.module.js';
import { gallery, modelFor, shrinePose, applyStudyLight } from '../web/ensemble.js';
const asset = (file) => readFile(new URL('../web/' + file, import.meta.url));
test('The main devotional pose keeps all seven niches, and each lighting cache fits only its own mesh', async () => {
  const main = gallery[0],
    open = modelFor('yunyin'),
    screen = modelFor('shrine');
  const a = await asset('studio/yunyin.ao.bin'),
    b = await asset('studio/shrine.ao.bin');
  assert.equal(applyStudyLight(screen, a), false);
  assert.equal(applyStudyLight(open, b), false);
  assert.equal(applyStudyLight(screen, b), true);
  assert.equal(applyStudyLight(open, a), true);
  const box = new T.Box3().setFromObject(screen);
  assert.ok(box.max.y > 6.33 && Math.abs(new T.Box3().setFromObject(open).max.y - 5.2075) < 0.004);
  const [x, y, z, h, w, t] = shrinePose(main, true);
  for (const mesh of screen.children) {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const elevation = (p.getY(i) - y) * Math.cos(t) - (p.getZ(i) - z) * Math.sin(t);
      assert.ok(Math.abs(elevation) < h / 2 && Math.abs(p.getX(i) - x) < w / 2);
    }
  }
});
test('Twelve comparable portraits and two devotional framings per hall sculpture', async () => {
  const page = String(await asset('portraits.html'));
  for (const item of gallery) {
    if (!item.hall) {
      assert.equal(shrinePose(item), null);
      continue;
    }
    for (const full of [false, true]) {
      const frame = shrinePose(item, full);
      assert.ok(frame.length === 6 && frame.every(Number.isFinite) && frame[5] < 0 && frame[4] > 0);
    }
    assert.ok(page.includes("'" + item.key + "'"));
    const [before, after] = await Promise.all(
      [13, 14].map((i) => asset('pairs/' + item.key + '-' + i + '.webp'))
    );
    assert.equal(after.toString('ascii', 8, 12), 'WEBP');
    assert.ok(!before.equals(after));
  }
});
