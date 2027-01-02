import test from 'node:test';
import assert from 'node:assert/strict';
import { drawTraveler } from '../web/traveler-lite.js';

test('Panorama visitor uses a cached, depth-shaded mesh with a grounded shadow', (t) => {
  let paints = 0, draws = 0, image, rect;
  const context = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData({ data }) {
      image = data.slice();
      paints++;
    },
  };
  const previous = globalThis.document;
  t.after(() => {
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const fx = {
    drawImage(surface, x, y, width, height) {
      draws++;
      rect = { surface, x, y, width, height };
    },
  };
  function measure() {
    const { surface, x, y, width, height } = rect;
    let top = Infinity, bottom = 0, count = 0, brightness = 0;
    const shadow = new Set();
    for (let i = 0; i < image.length; i += 4) {
      const alpha = image[i + 3];
      if (!alpha) continue;
      const screenY = y + Math.floor(i / 4 / surface.width) * height / surface.height;
      if (alpha !== 255) {
        assert.ok(screenY > 0.75 * 640);
        shadow.add(alpha);
        continue;
      }
      count++;
      brightness += image[i] + image[i + 1] + image[i + 2];
      top = Math.min(top, screenY);
      bottom = Math.max(bottom, screenY);
    }
    assert.ok(shadow.size > 50);
    assert.ok(Math.abs(bottom / 640 - 0.8) < 0.015);
    assert.ok(Math.abs((bottom - top) / 640 - 0.34) < 0.015);
    return { center: x + width / 2, count, brightness };
  }
  drawTraveler(fx, 360, 640, null, 0);
  assert.equal(draws, 0);
  const actor = { appearance: {}, yaw: 0, stride: 0 };
  drawTraveler(fx, 360, 640, actor, 0);
  const back = image;
  const rear = measure();
  assert.equal(rear.center, 180);
  for (const yaw of [0, 0.01, -2 * Math.PI]) {
    drawTraveler(fx, 1280, 640, { ...actor, yaw }, 0);
  }
  assert.equal(draws, 4);
  assert.equal(paints, 1);
  assert.equal(measure().center, 1280 * 0.41);

  actor.yaw = Math.PI / 2;
  drawTraveler(fx, 1280, 640, actor, 0);
  assert.ok(measure().count < rear.count * 0.85);
  actor.yaw = Math.PI;
  drawTraveler(fx, 1280, 640, actor, 0);
  assert.equal(paints, 3);
  assert.ok(back.some((value, i) => value !== image[i]));
  const day = measure();
  drawTraveler(fx, 1280, 640, actor, 1);
  const night = measure();
  assert.equal(day.count, night.count);
  assert.ok(night.brightness < day.brightness * 0.8);

  Object.assign(actor.appearance, { age: 2, build: 2, trim: 2, color: 3 });
  drawTraveler(fx, 1280, 640, actor, 1);
  assert.ok(measure().count > night.count);
  assert.equal(paints, 5);
  drawTraveler(fx, 360, 720, { ...actor, yaw: 0, atAltar: true }, 0);
  const line = rect.y + 0.92 * rect.height;
  assert.ok(line > 598 && line < 633);
  assert.ok(rect.height < 230);
});
