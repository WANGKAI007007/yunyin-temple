import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buddha, headPoint, mainHeadPose } from '../web/buddha.js';
import { Raycaster, Vector3, Triangle } from '../web/three.module.js';

// The door view is a perspective projection. The forward knees are
// closer to the observer than the ears, particularly at the cushion.
const project = ([x, y, z]) => {
  const above = 1.59 + 1.085 * y - 3.18,
    ahead = 9.14 - 1.085 * z;
  const c = Math.cos(0.195),
    s = Math.sin(0.195);
  const size = 1 / (ahead * c + above * s);
  return [1.085 * x * size, (above * c - ahead * s) * size];
};

for (const study of [false, true]) {
  test('Doorway silhouette and unobstructed downward gaze · ' + (study ? 'studio' : 'walk'), () => {
    let faceWidth = 0,
      chin = Infinity,
      kneeWidth = 0,
      earWidth = 0,
      crown = -Infinity;
    let eye;
    const cast = buddha({
      study,
      backdrop: false,
      inspectFace({ points, relief }) {
        eye = headPoint(0.236, 4.55, relief(0.236, 4.55));
        for (let i = 0; i < points.length; i += 3) {
          const [x, y] = project(headPoint(points[i], points[i + 1], points[i + 2]));
          faceWidth = Math.max(faceWidth, 2 * Math.abs(x));
          chin = Math.min(chin, y);
        }
      },
    });
    for (const m of cast.children) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const level = p.getY(i);
        if (level < 1.15 || (level > 1.92 && level < 3.81)) continue;
        const [x, y] = project([p.getX(i), level, p.getZ(i)]);
        if (level < 1.93) kneeWidth = Math.max(kneeWidth, 2 * Math.abs(x));
        else {
          earWidth = Math.max(earWidth, 2 * Math.abs(x));
          crown = Math.max(crown, y);
        }
      }
    }
    assert.ok(faceWidth / kneeWidth > 0.23 && faceWidth / kneeWidth < 0.25);
    assert.ok(earWidth / kneeWidth > 0.28 && earWidth / kneeWidth < 0.3);
    assert.ok((crown - chin) / kneeWidth > 0.28 && (crown - chin) / kneeWidth < 0.32);
    const skin = cast.children.find((m) => m.geometry.attributes.uv.getX(0) === 2);
    const { position, color } = skin.geometry.attributes;
    const v = (i) => new Vector3().fromBufferAttribute(position, i);
    // Trace both pupils from three actual observer positions, including
    // oblique foreshortening from the lower viewpoint. The first surface
    // must be the pigmented part of the skin and not the brow or a rim.
    for (const [height, along] of [
      [3.18, -0.36],
      [3.34, -1.84],
      [2.53, -3.4],
    ]) {
      const from = new Vector3(0, (height - 1.59) / 1.085, (along + 9.5) / 1.085);
      for (const side of [-1, 1]) {
        const target = new Vector3(side * eye[0], eye[1], eye[2]);
        const dir = target.clone().sub(from).normalize();
        const elevation = Math.atan2(dir.y, -dir.z);
        assert.ok(elevation > mainHeadPose.tilt && elevation < mainHeadPose.tilt + 0.29);
        const [hit] = new Raycaster(from, dir).intersectObject(cast, true);
        assert.ok(hit && hit.object === skin && hit.point.distanceTo(target) < 0.004, 'occluded eye');
        const { a, b, c } = hit.face;
        const w = Triangle.getBarycoord(hit.point, v(a), v(b), v(c), new Vector3());
        const red = w.x * color.getX(a) + w.y * color.getX(b) + w.z * color.getX(c);
        assert.ok(red < 0.024, 'iris pigment ' + red);
      }
    }
  });
}
test('All six views preserve the same pixel dimensions for both casts', () => {
  const unique = new Set();
  for (const i of [0, 1, 2, 3, 4, 5]) {
    for (const v of [21, 22]) {
      const data = readFileSync(
        new URL('../web/pairs/v22/yunyin-' + v + '-' + i + '.webp', import.meta.url)
      );
      assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8 ');
      assert.equal(data.readUInt16LE(26) & 16383, 840);
      assert.equal(data.readUInt16LE(28) & 16383, 960);
      unique.add(data.toString('hex', 24, 128));
    }
  }
  assert.equal(unique.size, 12);
});

import { closeupPose, hallVantages } from '../web/closeup.js';
test('Live hall uses the matched perspective origins and preserves face framing on tall screens', () => {
  const expected = [
    [0, 3.18, -0.36, 0, 0.195, 46],
    [0, 3.34, -1.84, 0, 0.244, 35],
    [0, 2.53, -3.4, 0, 0.48, 34],
    [1.86, 3.12, -2.66, -0.28, 0.394, 33],
  ];
  assert.deepEqual(Object.keys(hallVantages), ['doorway', 'nave', 'cushion', 'oblique']);
  for (const [i, k] of Object.keys(hallVantages).entries()) {
    const { x, y, z, yaw, pitch, fov } = closeupPose(1, 840 / 960, k);
    assert.deepEqual([x, y, z, yaw, pitch, fov], expected[i]);
    assert.ok(closeupPose(1, 0.4, k).fov >= fov);
    assert.deepEqual(closeupPose(8, 0.4, k), closeupPose(8, 0.4));
  }
});
