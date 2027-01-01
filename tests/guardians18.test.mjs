import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { figure, guardianGrips } from '../web/figures.js';
import { poseGuardian } from '../web/guardian-stance.js';
import { guardianPose } from '../web/guardian-views.js';
import { Vector3 } from '../web/three.module.js';

function extent(g, part, axis) {
  const field = g.attributes.position;
  let min = Infinity,
    max = -Infinity;
  for (const { name, first, end } of g.userData.parts) {
    if (name !== part) continue;
    for (let i = first; i < end; i++) {
      const x = field.array[3 * i + axis];
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
  }
  assert.ok(max > min, part);
  return [min, max];
}

test('Standing silhouettes keep both soles rooted and the crown fixed at both resolutions', () => {
  for (let k = 0; k < 4; k++) {
    const widths = [];
    for (const study of [false, true]) {
      const g = figure('king' + k, { study }).children[0].geometry;
      const [left, right] = extent(g, 'shoulder', 0);
      const top = extent(g, 'head', 1)[1];
      const base = 0.235;
      const p = g.attributes.position;
      const feet = g.userData.parts.filter((part) => part.name === 'leg');
      assert.equal(feet.length, 2);
      for (const { first, end } of feet) {
        let onBase = 0;
        for (let i = first; i < end; i++) {
          assert.ok(p.getY(i) > base - 0.004);
          if (p.getY(i) <= base) onBase++;
        }
        assert.ok(onBase >= 5);
      }
      assert.ok(Math.abs(top - 3.608) < 0.002);
      const fraction = (right - left) / (top - base);
      assert.ok(fraction > 0.4 && fraction < 0.43);
      assert.ok(extent(g, 'skirt', 1)[0] > 0.96);
      widths.push(right - left);
      const [, y, , height] = guardianPose('king' + k, 1);
      assert.ok(y - height / 2 < 0 && y + height / 2 > top);
    }
    assert.ok(Math.abs(widths[0] - widths[1]) < 0.005);
  }
});

test('Wrist and sleeve stay together, and grips preserve distances in instrument space', () => {
  for (let k = 0; k < 4; k++) {
    const pose = poseGuardian(k),
      g = guardianGrips[k];
    for (const grip of g) assert.deepEqual(pose.arm(...grip), pose.hand(...grip));
    const dist = ([a, b]) => new Vector3(...a).distanceTo(new Vector3(...b));
    assert.ok(Math.abs(dist(g.map((v) => pose.hand(...v))) / dist(g) - 0.756) < 1e-8);
  }
});

test('Four guardian comparisons have 24 different portrait renders', () => {
  const names = new Set();
  for (let k = 0; k < 4; k++)
    for (const version of [17, 18])
      for (let angle = 0; angle < 3; angle++) {
        const frame = readFileSync(
          new URL('../web/pairs/v18/king' + k + '-' + version + '-' + angle + '.webp', import.meta.url)
        );
        assert.equal(frame.toString('ascii', 8, 16), 'WEBPVP8 ');
        assert.equal(frame.readUInt16LE(26) & 16383, 720);
        assert.equal(frame.readUInt16LE(28) & 16383, 1080);
        names.add(frame.toString('hex', 22, 210));
      }
  assert.equal(names.size, 24);
});
