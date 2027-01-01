import test from 'node:test';
import assert from 'node:assert/strict';
import { figure } from '../web/figures.js';
import { poseGuardian } from '../web/guardian-stance.js';

test('Each planted sole has a contact patch inside the stone, with the hips over the rear leg', () => {
  const spans = [];
  for (let k = 0; k < 4; k++) {
    const g = figure('king' + k).children[0].geometry;
    const p = g.attributes.position;
    const feet = g.userData.parts
      .filter(({ name }) => name === 'leg')
      .map(({ first, end }) => {
        const x = [],
          z = [];
        for (let i = first; i < end; i++) {
          if (p.getY(i) > 0.235) continue;
          x.push(p.getX(i));
          z.push(p.getZ(i));
          // Use the inscribed portion of the faceted stone, excluding its gilt edging.
          assert.ok(Math.hypot(p.getX(i) / 0.9282, p.getZ(i) / 0.6916) < 0.97);
        }
        assert.ok(Math.max(...x) - Math.min(...x) > 0.25);
        assert.ok(Math.max(...z) - Math.min(...z) > 0.27);
        return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2];
      })
      .sort((a, b) => a[1] - b[1]);
    const [[rear, back], [lead, front]] = feet;
    const pose = poseGuardian(k);
    const hip = pose.waist(0, 1.81, 0)[0];
    const chest = pose.chest(0, 2.28, 0)[0];
    assert.ok(front - back > 0.22);
    assert.ok(rear * lead < 0 && rear * hip > 0);
    assert.ok(hip / rear > 0.25 && hip / rear < 0.6);
    assert.ok(chest / hip > 0.5 && chest / hip < 1);
    spans.push(Math.abs(rear - lead));
  }
  // From the compact parasol pose through the broad sword guard.
  assert.ok(spans[3] < spans[0] && spans[0] < spans[2] && spans[2] < spans[1]);
});

test('Leading knees track their own insteps while the gaze counters the breastplate', () => {
  for (let k = 0; k < 4; k++) {
    const pose = poseGuardian(k);
    const rear = Math.sign(pose.waist(0, 1.81, 0)[0]);
    const travel = [rear, -rear].map((j) => {
      // Sample ankle and knee on the same unposed axis as the greave in figures.js.
      const x = j * (j === rear ? 0.336 : 0.458) * 0.993;
      const z = j === rear ? -0.16 : 0.219;
      const [ax, , az] = pose.leg(x, 0.448, z);
      const [tx, , tz] = pose.leg(x, 0.448, z + 0.25);
      const [kx, , kz] = pose.leg(x, 0.947, z);
      assert.ok((kx - ax) * j > 0 && kz > az);
      assert.ok(Math.abs((kx - ax) * (tz - az) - (kz - az) * (tx - ax)) < 1e-6);
      return Math.hypot(kx - ax, kz - az);
    });
    assert.ok(travel[1] > 1.6 * travel[0]);
    const face = pose.head(0, 2.942, 0.315)[0] - pose.head(0, 2.942, 0.065)[0];
    const chest = pose.chest(0, 2.28, 0.25)[0] - pose.chest(0, 2.28, 0)[0];
    assert.ok(face * chest < 0);
  }
});
