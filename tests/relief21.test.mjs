import test from 'node:test';
import assert from 'node:assert/strict';
import { buddha } from '../web/buddha.js';
import { readFileSync } from 'node:fs';

test('Gaze, nostrils and mouth share the casting, from the walking model to the close study', () => {
  for (const study of [false, true]) {
    let seen = false;
    const figure = buddha({
      study,
      backdrop: false,
      inspectFace({ relief: z }) {
        seen = true;
        // Sample each side, in the upright face frame, before the ritual inclination.
        for (const side of [-1, 1]) {
          const at = (x, y) => z(side * x, y);
          const turn = (x, y, step) => at(x, y) - 0.5 * (at(x, y - step) + at(x, y + step));
          assert.ok(turn(0.22, 4.571, 0.018) > 0.004, 'raised upper lid');
          assert.ok(turn(0.22, 4.547, 0.013) < -0.002, 'lid return');
          assert.ok(at(0.12, 4.36) > at(0.12, 4.32) + 0.037, 'wing above the recess');
          assert.ok(at(0.02, 4.22) > at(0.02, 4.196) + 0.009, 'upper lip');
          assert.ok(at(0.02, 4.165) > at(0.02, 4.196) + 0.009, 'lower lip');
          // Keep the change of slope small as the corner fades into the cheek.
          let peak = 0;
          for (let y = 4.15; y < 4.396; y += 0.001)
            peak = Math.max(peak, Math.abs(2 * turn(0.216, y, 0.001)) / 0.000001);
          assert.ok(peak < 12, 'abrupt cheek transition ' + peak);
        }
      },
    });
    assert.ok(seen);
    let stray = 0;
    for (const m of figure.children) {
      const { position: p, uv } = m.geometry.attributes;
      if (![3, 5].includes(uv.getX(0))) continue;
      for (let i = 0; i < p.count; i++)
        if (p.getZ(i) > 0.38 && Math.abs(p.getX(i)) < 0.33 && p.getY(i) > 3.91 && p.getY(i) < 4.47)
          stray++;
    }
    assert.equal(stray, 0, 'free-standing dark strokes over the central face');
  }
});
test('Six registered pairs use full-size WebP renders of both editions', () => {
  for (let i = 0; i < 6; i++) {
    const shots = [20, 21].map((v) =>
      readFileSync(new URL('../web/pairs/v21/yunyin-' + v + '-' + i + '.webp', import.meta.url))
    );
    for (const bytes of shots) {
      assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8 ');
      assert.equal(bytes.readUInt16LE(26) & 16383, 840);
      assert.equal(bytes.readUInt16LE(28) & 16383, 960);
    }
    assert.ok(!shots[0].equals(shots[1]));
  }
});
