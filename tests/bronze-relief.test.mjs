import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from '../web/three.module.js';
import { buddha } from '../web/buddha.js';

const sculpture = buddha();
const byFinish = (code) =>
  sculpture.children.find((obj) => obj.geometry.attributes.uv.getX(0) === code);

function gapAt(x, y, lower) {
  const ray = new Raycaster(new Vector3(x, y, 2), new Vector3(0, 0, -1));
  const [inlay] = ray.intersectObject(byFinish(5));
  const [base] = ray.intersectObject(byFinish(lower));
  assert.ok(inlay && base, 'missing surface at ' + [x, y]);
  return inlay.point.z - base.point.z;
}

test('The embossed chest mark follows the torso, including all four returns', () => {
  for (const [x, y] of [
    [0, 0],
    [0.069, 0],
    [0.092, 0.05],
    [-0.05, 0.092],
    [-0.092, -0.05],
    [0.05, -0.092],
  ]) {
    const clearance = gapAt(x, 3.388 + y, 2);
    assert.ok(clearance > 0 && clearance < 0.009, 'mark clearance ' + clearance);
  }
});

test('The jewel clears the surrounding hair in the live sculpture', () => {
  for (const x of [-0.033, 0, 0.033]) {
    // The head inclines 0.257 rad. Sample the cabochon at its transformed equator.
    const center =
      4.112 + Math.cos(0.257) * (5.152 - 4.18) * 0.912 - Math.sin(0.257) * (0.444 - 0.012) * 0.835;
    const clearance = gapAt(x, center, 3);
    assert.ok(clearance > 0.004 && clearance < 0.07, 'jewel clearance ' + clearance);
  }
});
