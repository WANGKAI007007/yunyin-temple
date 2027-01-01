import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { devoteePose, devoteeFrame } from '../web/devotee.js';

test('Standing, kneeling, touching down and rising preserve leg and spine lengths', () => {
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  let last = devoteePose(0);
  for (let i = 0; i <= 160; i++) {
    const pose = devoteePose(i / 160);
    const { ankle, knee, hip, shoulder, neck, head } = pose;
    for (const [a, b, m] of [
      [ankle, knee, 0.418],
      [knee, hip, 0.427],
      [hip, shoulder, 0.514],
      [hip, neck, 0.59],
    ]) {
      assert.ok(Math.abs(distance(a, b) - m) < 1e-7);
    }
    assert.ok(distance(head, last.head) < 0.09);
    assert.ok(knee[1] > 0.098 && head[1] > 0.119);
    last = pose;
  }
  assert.ok(devoteePose(0.22).knee[1] < 0.11);
  assert.ok(devoteePose(0.22).head[1] > 1);
  const low = devoteePose(0.5);
  assert.ok(low.head[1] < 0.125 && low.head[2] < low.knee[2]);
  assert.deepEqual(low, devoteePose(0.577));
  assert.deepEqual(devoteePose(1), devoteePose(0));
});

test('The software-rendered figure bows within a fixed cushion footprint, even in panorama mode', () => {
  function capture(t, night = false) {
    const { w, h, pixels } = devoteeFrame(t, 128, night);
    let top = h,
      bottom = 0,
      opaque = 0,
      brightness = 0;
    for (let pos = 0; pos < w * h; pos++) {
      if (pixels[4 * pos + 3] !== 255) continue;
      const x = pos % w,
        y = Math.floor(pos / w);
      assert.ok(x > 0 && x < w - 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      opaque++;
      brightness += pixels[4 * pos] + pixels[4 * pos + 1] + pixels[4 * pos + 2];
    }
    assert.ok(top > 1 && bottom < h - 1 && opaque > w * h * 0.1);
    return { top, bottom, opaque, brightness };
  }
  const stand = capture(0),
    kneel = capture(0.23),
    low = capture(0.5),
    dusk = capture(0.5, true);
  assert.ok(stand.top + 20 < kneel.top && kneel.top + 35 < low.top);
  assert.equal(stand.bottom, low.bottom);
  assert.equal(low.bottom, kneel.bottom);
  assert.equal(dusk.opaque, low.opaque);
  assert.ok(dusk.brightness < low.brightness);
  assert.deepEqual(stand, capture(1));
});

test('The shared sitting portrait has transparency and is separate from the floor cushion', async () => {
  const file = await readFile(new URL('../web/meditator.webp', import.meta.url));
  assert.equal(file.toString('ascii', 8, 12), 'WEBP');
  assert.equal(file.toString('ascii', 12, 16), 'VP8X');
  assert.ok(file[20] & 16);
  const { w, h, pixels } = devoteeFrame(0.235, 128, false, true);
  assert.equal(pixels[3], 0);
  assert.equal(pixels[(w * h - 1) * 4 + 3], 0);
  assert.equal(pixels[((w * h) / 2 + w / 2) * 4 + 3], 255);
});
