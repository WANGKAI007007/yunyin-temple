import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buddha } from '../web/buddha.js';
import { Raycaster, Vector3 } from '../web/three.module.js';

test('Both resolutions place the forward shin above the returning leg and preserve the hanging folds', () => {
  const profiles = [];
  for (const study of [false, true]) {
    const figure = buddha({ study, backdrop: false });
    const cloth = figure.children.find((m) => m.geometry.attributes.uv.getX(0) === 4);
    const profile = [];
    function depth(x, y) {
      const ray = new Raycaster(new Vector3(x, y, 2.7), new Vector3(0, 0, -1));
      const face = ray.intersectObject(cloth)[0];
      assert.ok(face, 'The lap must have no holes');
      profile.push(face.point.z);
      return face.point.z;
    }
    // Two sloping ridges meet a shallower pocket below the hands.
    assert.ok(depth(-0.4, 1.31) > depth(-0.4, 1.48) + 0.12);
    assert.ok(depth(0.4, 1.72) > depth(0.4, 1.48) + 0.034);
    assert.ok(depth(-0.665, 1.31) > depth(-0.665, 1.56) + 0.09);
    assert.ok(depth(0.665, 1.64) > depth(0.665, 1.4) + 0.04);
    // Sample a horizontal slice across the cloth falling onto the seat.
    const fall = Array.from({ length: 41 }, (_, i) => depth((i - 20) * 0.025, 1.252));
    const peaks = fall.filter((v, i) => i > 1 && i < 39 && v > fall[i - 1] && v >= fall[i + 1]);
    assert.ok(peaks.length >= 3, 'lost the folds under the crossed legs');
    assert.ok(Math.max(...fall) - Math.min(...fall) > 0.072);
    profiles.push(profile);
  }
  for (const [i, z] of profiles[0].entries()) assert.ok(Math.abs(z - profiles[1][i]) < 0.045);
});
test('Five pairs of studies have four corresponding, distinct views and retain the previous fronts', () => {
  const load = (f) => readFileSync(new URL('../web/pairs/' + f + '.webp', import.meta.url));
  for (const key of ['yunyin', 'king0', 'king1', 'king2', 'king3']) {
    const frames = [];
    for (let angle = 0; angle < 4; angle++) {
      for (const version of [18, 19]) {
        const f = load('v19/' + key + '-' + version + '-' + angle);
        assert.equal(f.toString('ascii', 8, 16), 'WEBPVP8 ');
        assert.equal(f.readUInt16LE(26) & 16383, 720);
        assert.equal(f.readUInt16LE(28) & 16383, 1080);
        assert.ok(frames.every((other) => !other.equals(f)));
        if (version === 18 && angle !== 3) assert.ok(f.equals(load('v18/' + key + '-18-' + angle)));
        frames.push(f);
      }
    }
  }
});
