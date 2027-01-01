import test from 'node:test';
import assert from 'node:assert/strict';
import { buddha } from '../web/buddha.js';
import { closeupPose } from '../web/closeup.js';
import { stations } from '../web/precinct.js';

test('The standing figures share the main bronze batches without merging the two faces', () => {
  const single = buddha(),
    group = buddha({ attendants: true });
  assert.equal(single.children.length, group.children.length);
  let added = 0;
  const counts = [0, 0],
    heads = [0, 0];
  for (const [j, part] of group.children.entries()) {
    const g = part.geometry,
      { position: p, uv, color, normal } = g.attributes,
      base = single.children[j].geometry.attributes.position.count;
    assert.ok(p.count < 65536 && g.index.array instanceof Uint16Array);
    added += p.count - base;
    assert.deepEqual(
      p.array.subarray(0, 3 * base),
      single.children[j].geometry.attributes.position.array
    );
    assert.ok(g.index.array.every((i) => i < p.count));
    for (const a of [p, uv, color, normal]) assert.ok(a.array.every(Number.isFinite));
    for (let i = base; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        side = Number(x > 0);
      assert.ok(Math.abs(x) > 1.8 && Math.abs(x) < 3.6 && y >= 0 && y < 4.1 && Math.abs(z) < 0.94);
      counts[side]++;
      if (uv.getX(i) === 2 && y > 3.19) heads[side]++;
    }
  }
  assert.ok(added < 28000, String(added));
  assert.ok(counts.every((n) => n > 8000) && heads.every((n) => n > 2500));
});

test('Three-figure view fits both faces and the tip of the mandorla from a single panorama', () => {
  for (const aspect of [340 / 720, 392 / 770, 1, 16 / 10, 16 / 9, 21 / 9]) {
    const { x, y, z, yaw, pitch, fov } = closeupPose(1, aspect, true);
    assert.deepEqual([x, y, z, yaw], stations[1].slice(0, 4));
    const span = Math.tan((fov * Math.PI) / 360);
    assert.ok(fov <= 102);
    // Coordinates below are landmarks on the bronze in the local altar frame.
    for (const [u, v, w] of [
      [2.94, 3.47, 0.34],
      [-2.94, 3.47, 0.34],
      [0, 6.39, -0.67],
      [0, 2.22, 1.14],
    ]) {
      const up = v * 1.085 + 1.59 - y,
        dist = z + 9.5 - 1.085 * w;
      const d = dist * Math.cos(pitch) + up * Math.sin(pitch);
      assert.ok(Math.abs(u * 1.085 - x) < d * span * aspect);
      assert.ok(Math.abs(up * Math.cos(pitch) - dist * Math.sin(pitch)) < d * span);
    }
  }
  for (const id of [7, 8, 9, 12, 13, 14, 15])
    assert.deepEqual(closeupPose(id, 0.61, true), closeupPose(id, 0.61));
});
