import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../web/three.module.js';
import { buddha } from '../web/buddha.js';

// Local model dimensions only. Use the same orthographic slices in the
// walking mesh and close-up, without the halo, pupils or ears.
test('The main bronze maintains a full jaw, exposed neck and a continuous ribcage at both resolutions', () => {
  const depths = [];
  for (const study of [false, true]) {
    let ratio;
    const model = buddha({
      study,
      backdrop: false,
      inspectFace({ points }) {
        const span = (y) => {
          let min = Infinity,
            max = -Infinity;
          for (let i = 0; i < points.length; i += 3)
            if (Math.abs(points[i + 1] - y) < 0.005) {
              min = Math.min(min, points[i]);
              max = Math.max(max, points[i]);
            }
          return max - min;
        };
        ratio = span(4.16) / span(4.557);
      },
    });
    assert.ok(ratio > 0.84 && ratio < 0.875, 'jaw / orbital breadth ' + ratio);
    const piece = (code) => model.children.find((m) => m.geometry.attributes.uv.getX(0) === code);
    const skin = piece(2),
      cloth = piece(4);
    const depth = (mesh, y) => {
      const ray = new Raycaster(new Vector3(0.2, y, 2), new Vector3(0, 0, -1));
      return ray.intersectObject(mesh)[0]?.point.z;
    };
    const contour = [3.4, 3.23, 3.1, 2.92, 2.74, 2.57].map((y) => depth(skin, y));
    for (let i = 1; i < contour.length; i++) {
      assert.ok(
        contour[i] > contour[i - 1] && contour[i] - contour[i - 1] < 0.111,
        'chest profile ' + contour
      );
    }
    assert.ok(depth(cloth, 2.57) - contour.at(-1) > 0.055);
    const p = cloth.geometry.attributes.position;
    let shoulder = 0,
      collar = 0;
    for (let i = 0; i < p.count; i++) {
      const k = Math.abs(p.getX(i));
      if (p.getY(i) > 3.22 && p.getY(i) < 3.25) shoulder = Math.max(shoulder, k);
      if (p.getY(i) > 3.75 && k < 0.88) collar++;
    }
    assert.ok(shoulder > 1.21 && shoulder < 1.27);
    assert.equal(collar, 0, 'Robe rising into the jaw');
    depths.push(contour);
  }
  for (const [i, z] of depths[0].entries()) assert.ok(Math.abs(depths[1][i] - z) < 0.002);
});

test('The two editions contain five equally sized, distinct paired studies', () => {
  const frames = [];
  for (const angle of [0, 1, 2, 3, 4])
    for (const version of [19, 20]) {
      const f = readFileSync(
        new URL('../web/pairs/v20/yunyin-' + version + '-' + angle + '.webp', import.meta.url)
      );
      assert.equal(f.toString('ascii', 8, 16), 'WEBPVP8 ');
      assert.equal(f.readUInt16LE(26) & 16383, 720);
      assert.equal(f.readUInt16LE(28) & 16383, 1080);
      assert.ok(frames.every((x) => !x.equals(f)));
      frames.push(f);
    }
});
