import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { closeupPose } from '../web/closeup.js';
import { stations, worship } from '../web/precinct.js';
import { leafField, surfaceField } from '../web/surfaces.js';
import { buddha, mainHeadPose } from '../web/buddha.js';
import { extension } from '../scripts/route-plan.mjs';
import { validateLocale } from '../web/content.js';

test('Closeups use each shrine’s own panorama origin and retain mobile framing', () => {
  for (const [id, v] of stations.entries()) {
    const wide = closeupPose(id, 1.8),
      mobile = closeupPose(id, 0.5);
    if (!worship.includes(id)) {
      assert.equal(wide, null);
      continue;
    }
    assert.deepEqual([wide.x, wide.y, wide.z], v.slice(0, 3));
    assert.ok(wide.fov > 14 && mobile.fov > wide.fov && mobile.fov <= 64);
    assert.ok(wide.pitch > 0 && wide.pitch < 0.6);
    assert.equal(wide.yaw, mobile.yaw);
    if (id === 9) assert.ok(wide.yaw < -1);
    assert.equal(closeupPose(id, 8).fov, wide.fov);
    wide.fov = 1;
    assert.ok(closeupPose(id, 1.8).fov > 14);
  }
});
test('Both light settings include higher-resolution portraits plus the two guardian directions', () => {
  const shots = extension().filter((j) => j.side >= 1536);
  assert.equal(shots.length, 14);
  for (const s of shots) {
    if (s.id === 9) {
      assert.match(s.name, /r9[01][13]\.webp$/);
      assert.equal(s.side, 1536);
    } else {
      assert.ok(worship.includes(s.id));
      assert.equal(s.side, 2048);
      assert.equal(s.name.at(-6), '0');
    }
  }
});
test('Gold leaf data is reproducible, has varied slopes and a sparse overlap channel', () => {
  const src = surfaceField(),
    a = leafField(src);
  assert.deepEqual(a, leafField(src));
  assert.equal(a.length, 4 * 256 ** 2);
  let seams = 0;
  for (let i = 3; i < a.length; i += 4) if (a[i] > 50) seams++;
  assert.ok(seams > 1000 && seams < 14000);
  for (let j = 0; j < 3; j++) {
    const levels = new Set();
    for (let i = j; i < a.length; i += 4) levels.add(a[i]);
    assert.ok(levels.size > 55);
  }
});
test('Main sculpture fits the pre-existing altar and left/right upper lids face outwards', () => {
  const statue = buddha();
  let size = 0,
    finishes = new Set(),
    lids = [[], []];
  const c = Math.cos(mainHeadPose.tilt),
    s = Math.sin(mainHeadPose.tilt);
  for (const part of statue.children) {
    const g = part.geometry,
      { position: p, normal: n, uv } = g.attributes;
    size += p.count;
    assert.equal(p.count, n.count);
    assert.equal(p.count, uv.count);
    // Full-resolution bronze must still fit one 16-bit index stream per finish.
    assert.ok(p.count < 65536 && g.index.array instanceof Uint16Array);
    assert.ok(p.array.every(Number.isFinite) && n.array.every(Number.isFinite));
    assert.ok(g.index.array.every((i) => i < p.count));
    finishes.add(uv.getX(0));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      assert.ok(y > -0.01 && y < 6.39 && Math.abs(x) < 2.62);
      // Evaluate elevation and normal in the inclined face frame. A fixed
      // world-Y band cuts the brows when the sculpture bows toward the hall.
      const level =
        4.18 + ((y - mainHeadPose.pivotY) * c + (z - mainHeadPose.pivotZ) * s) / mainHeadPose.height;
      if (
        uv.getX(i) === 2 &&
        z > 0.45 &&
        level > 4.567 &&
        level < 4.615 &&
        Math.abs(x) / mainHeadPose.width > 0.157 &&
        Math.abs(x) / mainHeadPose.width < 0.342
      ) {
        const facing = c * n.getZ(i) - s * n.getY(i);
        assert.ok(facing > 0.5, 'inverted upper lid');
        lids[Number(x > 0)].push(facing);
      }
    }
  }
  assert.ok(size > 80000 && size < 188000);
  assert.equal(finishes.size, 5);
  // A hard threshold can count a whole arc on one side only as the
  // hand-shaped lids turn. Compare the entire normal distribution as
  // well as the density of samples and the strongly forward-facing area.
  for (const lid of lids) {
    assert.ok(lid.filter((f) => f > 0.6).length > 130);
    lid.sort((a, b) => a - b);
  }
  assert.equal(lids[0].length, lids[1].length);
  const differences = lids[0].map((f, i) => Math.abs(f - lids[1][i]));
  assert.ok(Math.max(...differences) < 0.035, 'local variation ' + Math.max(...differences));
  const mean = differences.reduce((a, b) => a + b, 0) / differences.length;
  assert.ok(mean < 0.01, 'upper-lid asymmetry ' + mean);
});
test('New translations are optional and validated as text', async () => {
  for (const tag of ['zh-Hans', 'zh-Hant', 'en', 'ja', 'th']) {
    const obj = JSON.parse(await readFile(new URL('../web/locales/' + tag + '.json', import.meta.url)));
    assert.ok(obj.tour.closeup);
    delete obj.tour.closeup;
    assert.doesNotThrow(() => validateLocale(obj, tag));
    obj.tour.closeup = '<i>x</i>';
    assert.throws(() => validateLocale(obj, tag));
  }
});
