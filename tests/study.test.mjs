import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { hallStudy, closeupPose } from '../web/closeup.js';
import { studyLens, studyDepth, projection } from '../web/panorama.js';
import { altarProjection } from '../web/offerings.js';
import { stations } from '../web/precinct.js';
import { validateLocale } from '../web/content.js';
const root = new URL('../web/', import.meta.url);

test('Framing covers both wrists, both shoulders, face and attendants without translating the viewer', () => {
  const marks = {
    detail: [
      [0.635, 4.28, 0.13],
      [0, 5.21, 0.25],
    ],
    hands: [
      [0.895, 2.084, 1.084],
      [0, 2.38, 1.12],
    ],
    robe: [
      [1.54, 2.52, 0.75],
      [0.76, 3.57, 0.49],
    ],
    group: [
      [2.95, 3.31, 0.35],
      [0, 6.04, -0.68],
    ],
  };
  assert.deepEqual(hallStudy, Object.keys(marks));
  for (const ratio of [340 / 740, 392 / 812, 0.63, 1, 1.18, 1.6, 2.1]) {
    const width = ratio * 800;
    for (const key of hallStudy) {
      const pose = closeupPose(1, ratio, key);
      assert.deepEqual([pose.x, pose.y, pose.z, pose.yaw], stations[1].slice(0, 4));
      const point = altarProjection(pose, width, 800);
      for (const [x, y, z] of marks[key])
        for (const side of [1, -1]) {
          const [u, v] = point(x * 1.085 * side, y * 1.085 + 1.59, z * 1.085 - 9.5);
          assert.ok(u > 0 && u < width && v > 0 && v < 800, [key, ratio, x, y, z, u, v]);
        }
    }
    assert.deepEqual(closeupPose(1, ratio, true), closeupPose(1, ratio, 'group'));
    for (const id of [8, 9, 12, 13, 14, 15])
      for (const key of hallStudy)
        assert.deepEqual(closeupPose(id, ratio, key), closeupPose(id, ratio));
  }
});
test('The high-resolution inset has the same optical centre and stays behind all gifts', () => {
  const angle = studyLens.pitch;
  assert.ok(Math.abs(studyDepth(0, Math.sin(angle), -Math.cos(angle), true) - 1) < 1e-9);
  assert.ok(studyDepth(0, 0.44, -1, true) > 0);
  assert.ok(studyDepth(0, 0.08, -1, false) > 0);
  assert.equal(studyDepth(0, 0.08, -1, true), 0);
  for (const ray of [
    [0, -1, -1],
    [1, 0, -1],
    [0, 1, -1],
    [0, 0.45, 1],
  ])
    assert.equal(studyDepth(...ray, false), 0);
});
test('Settled detail uses the inset, falls back on failure, and never hides the altar after a gift', (t) => {
  const original = new Map();
  const patch = (key, value) => {
    original.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  };
  t.after(() => {
    for (const [key, config] of original)
      if (config) Object.defineProperty(globalThis, key, config);
      else delete globalThis[key];
  });
  let p;
  const raster = {
    createImageData: () => ({ data: new Uint8ClampedArray(4) }),
    putImageData: (f) => {
      p = Array.from(f.data);
    },
  };
  patch('document', { createElement: () => ({ style: {}, getContext: () => raster }) });
  patch('innerWidth', 1);
  patch('innerHeight', 1);
  patch('devicePixelRatio', 1);
  const draw = projection({ appendChild() {} });
  const fill = (val) => new Uint32Array(16).fill(val);
  const cube = {
    code: '10',
    front: 4,
    size: 4,
    faces: Array.from({ length: 6 }, () => fill(0xff003344)),
    study: { pixels: fill(0xff284298), n: 4 },
  };
  const c = { ...closeupPose(1, 1.6, 'hands'), gifts: [0, 0, 0, 0] };
  draw(cube, c, false);
  assert.deepEqual(p, [152, 66, 40, 255]);
  c.gifts[0] = 1;
  draw(cube, c, false);
  assert.deepEqual(p, [68, 51, 0, 255]);
  c.pitch = 0.38;
  draw(cube, c, false);
  assert.deepEqual(p, [152, 66, 40, 255]);
  cube.study = null;
  draw(cube, c, false);
  assert.deepEqual(p, [68, 51, 0, 255]);
});
test('Two square daytime and evening study images ship alongside the panorama', async () => {
  const imgs = await Promise.all([0, 1].map((n) => readFile(new URL('study' + n + '.webp', root))));
  assert.notDeepEqual(imgs[0], imgs[1]);
  for (const img of imgs) {
    assert.equal(img.toString('ascii', 8, 16), 'WEBPVP8 ');
    assert.equal(img.readUInt16LE(26) & 16383, studyLens.side);
    assert.equal(img.readUInt16LE(28) & 16383, studyLens.side);
  }
});
test('All languages label the four close views. Community translations can omit the new words.', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  assert.deepEqual(
    [...html.matchAll(/data-view="([^"]+)"/g)].map((m) => m[1]),
    hallStudy
  );
  for (const file of await readdir(new URL('locales/', root))) {
    if (!file.endsWith('.json') || file === 'index.json') continue;
    const obj = JSON.parse(await readFile(new URL('locales/' + file, root), 'utf8'));
    for (const k of ['studyFace', 'studyHands', 'studyRobe', 'studyGroup']) {
      assert.ok(obj.tour[k]);
      delete obj.tour[k];
    }
    assert.doesNotThrow(() => validateLocale(obj, file));
    obj.tour.studyFace = '<svg>';
    assert.throws(() => validateLocale(obj, file));
  }
});

test('Portrait hands retain the crown and the face view clears the bottom controls', () => {
  for (const [width, height] of [
    [340, 675],
    [392, 705],
    [390, 844],
    [600, 800],
    [1365, 936],
    [1280, 720],
    [940, 492],
  ]) {
    const aspect = width / height;
    const face = altarProjection(closeupPose(1, aspect, 'detail'), width, height);
    const [, low] = face(0, 1.59 + 1.085 * 3.284, -9.5 + 1.085 * 0.52);
    assert.ok(low < height - 60, 'control clearance at ' + width);
    if (aspect < 0.8) {
      const hands = altarProjection(closeupPose(1, aspect, 'hands'), width, height);
      const [, crown] = hands(0, 1.59 + 1.085 * 5.112, -9.5 + 1.085 * 0.45);
      const [, lap] = hands(0, 1.59 + 1.085 * 1.92, -9.5 + 1.085 * 1.2);
      assert.ok(crown > 10 && lap < height - 74, [width, crown, lap]);
    }
  }
});
