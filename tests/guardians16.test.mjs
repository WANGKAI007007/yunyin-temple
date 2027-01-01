import { poseGuardian } from '../web/guardian-stance.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../web/three.module.js';
import { guardianHand, guardianGrips } from '../web/figures.js';
import { studies, guardianPose, detailsFor } from '../web/guardian-views.js';

test('Each guardian has six different matched pairs at 920px', () => {
  const images = new Set();
  assert.equal(studies.length, 6);
  for (let k = 0; k < 4; k++) {
    const key = 'king' + k;
    for (const [a, [view, detail]] of studies.entries()) {
      const pose = guardianPose(key, view, detail);
      assert.equal(pose.length, 7);
      assert.ok(pose.every(Number.isFinite));
      assert.ok(pose[3] >= 0.5 && pose[4] >= 0.5);
      for (const ver of [15, 16]) {
        const frame = readFileSync(
          new URL('../web/pairs/v16/' + key + '-' + ver + '-' + a + '.webp', import.meta.url)
        );
        assert.equal(frame.toString('ascii', 8, 16), 'WEBPVP8 ');
        assert.equal(frame.readUInt16LE(26) & 16383, 920);
        assert.equal(frame.readUInt16LE(28) & 16383, 920);
        images.add(frame.toString('hex', 22, 200));
      }
    }
  }
  assert.equal(images.size, 48);
});
test('Hand and armour detail links resolve only for the four guardians', () => {
  const names = new Set();
  for (let k = 0; k < 4; k++) {
    const id = 'king' + k;
    for (const v of [2, 3]) assert.equal(detailsFor(id, v).length, 3);
    for (const d of [1, 2]) {
      const [x, y, z, h, width] = guardianPose(id, 2, d);
      const [wx, wy, wz] = poseGuardian(k).hand(...guardianGrips[k][d - 1]);
      assert.ok(Math.abs(wx - x) < width * 0.5 && Math.abs(wy - y) < h * 0.5 && Math.abs(wz - z) < 0.36);
      names.add(detailsFor(id, 2)[d][0]);
    }
    assert.equal(guardianPose(id, 2, 20), null);
    assert.equal(guardianPose(id, 3, 2).length, 7);
  }
  assert.equal(names.size, 8);
  for (const key of ['king4', 'yunyin', 'zen', 'constructor']) {
    assert.equal(detailsFor(key, 2).length, 0);
    assert.equal(guardianPose(key, 0), null);
  }
});

// Reuse the sculpt generator and sample the same cross sections as the
// scene mesh. A ray with odd intersection parity starts inside the palm.
for (const study of [false, true])
  test('All forty finger bases enter a palm in ' + (study ? 'study' : 'walk') + ' mode', () => {
    let total = 0;
    for (let k = 0; k < 4; k++)
      for (const [i, grip] of guardianGrips[k].entries()) {
        const j = i ? 1 : -1,
          w = new T.Vector3(...grip),
          elbow = new T.Vector3(j * 0.806, 1.741 + 0.18 * (w.y - 1.75), 0.176);
        const sheets = [];
        guardianHand(
          {
            study,
            surface: (_, n, m, at) =>
              sheets.push(
                Array.from({ length: m + 1 }, (_, v) =>
                  Array.from({ length: n }, (_, u) => new T.Vector3(...at(u / n, v / m)))
                )
              ),
          },
          k,
          j,
          w.clone().addScaledVector(w.clone().sub(elbow).normalize(), -0.063).toArray(),
          1
        );
        const palm = sheets.shift(),
          tris = [],
          hit = new T.Vector3();
        assert.equal(sheets.length, 5);
        for (let v = 1; v < palm.length; v++)
          for (let u = 0; u < palm[v].length; u++) {
            const q = (u + 1) % palm[v].length;
            tris.push(
              [palm[v - 1][u], palm[v - 1][q], palm[v][u]],
              [palm[v - 1][q], palm[v][q], palm[v][u]]
            );
          }
        const ray = new T.Ray(new T.Vector3(), new T.Vector3(1, 0.32, 0.19).normalize());
        for (const [digit, sheet] of sheets.entries()) {
          const joined = sheet.slice(0, Math.round(sheet.length * 0.31)).some((row) =>
            row.some((p) => {
              ray.origin.copy(p);
              let count = 0;
              for (const tri of tris) if (ray.intersectTriangle(...tri, false, hit)) count++;
              return count % 2;
            })
          );
          assert.ok(joined, 'Detached finger ' + [k, i, digit].join('/'));
          total++;
        }
      }
    assert.equal(total, 40);
  });
