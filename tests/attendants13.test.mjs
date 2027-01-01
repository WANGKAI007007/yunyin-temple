import test from 'node:test';
import assert from 'node:assert/strict';
import { disciple } from '../web/buddha.js';
import { Raycaster, Vector3 } from '../web/three.module.js';

test('Both disciples keep their own pedestal, ears and inset eyes at either resolution', () => {
  for (const side of [-1, 1]) {
    const h = side > 0 ? 3.485 : 3.426;
    const center = -0.095 * side * (h - 1.27);
    let walk;
    for (const study of [false, true]) {
      const group = study ? disciple(side) : disciple(side, { study: false });
      const finish = (code) =>
        group.children.find((child) => child.geometry.attributes.uv.getX(0) === code);
      let count = 0;
      for (const { geometry: g } of group.children) {
        g.computeBoundingBox();
        const { min, max } = g.boundingBox;
        assert.ok(min.y >= 0 && max.y < 3.9);
        assert.ok(min.x > -1 && max.x < 1 && min.z > -1 && max.z < 1);
        count += g.attributes.position.count;
        for (const attribute of Object.values(g.attributes))
          assert.ok(attribute.array.every(Number.isFinite));
        const wear = g.attributes.uv;
        for (let i = 0; i < wear.count; i++) assert.ok(wear.getY(i) >= 0 && wear.getY(i) <= 1);
      }
      if (study) assert.ok(count > walk * 6);
      else walk = count;
      const skin = finish(2);
      assert.ok(finish(5).geometry.boundingBox.min.y === 0);
      const p = skin.geometry.attributes.position;
      // The elder has a narrower head. These strips lie beyond the temple
      // on both sides, detecting a missing or twice-mirrored ear.
      const ears = [0, 0];
      for (let i = 0; i < p.count; i++) {
        const dx = p.getX(i) - center;
        if (p.getY(i) > 3.21 && Math.abs(dx) > 0.278) ears[Number(dx > 0)]++;
      }
      assert.ok(ears.every((n) => n > 10));
      // Trace along the bowed head axis. Pigment should sit above the lid,
      // without a large air gap in the study or clipping in the walk.
      // The new upper lid sits higher on the orbital plane. Probe the
      // pupil and both margins of the iris in the inclined head frame.
      const landmarks =
        side === 1
          ? [
              [0.086135, -0.071011],
              [0.098861, -0.07048],
              [0.111312, -0.06704],
            ]
          : [
              [0.093353, -0.067688],
              [0.107142, -0.065698],
              [0.120622, -0.060608],
            ];
      for (const sign of [-1, 1])
        for (const [dx, dy] of landmarks) {
          const x = center + sign * dx;
          const ray = new Raycaster(
            new Vector3(x, h + 0.522 * dy - 0.139, 0.061 + 0.123 * dy + 0.48),
            new Vector3(0, 0.139, -0.48).normalize()
          );
          const [base] = ray.intersectObject(skin);
          const [eye] = ray.intersectObject(finish(5));
          assert.ok(base && eye, JSON.stringify({ study, side, sign, dx, dy }));
          const gap = base.distance - eye.distance;
          assert.ok(gap > 0 && gap < 0.006, JSON.stringify({ study, side, sign, dx, dy, gap }));
        }
    }
  }
  assert.throws(() => disciple(0), RangeError);
});
