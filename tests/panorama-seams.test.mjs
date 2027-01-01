import test from 'node:test';
import assert from 'node:assert/strict';
import { softenHallLanterns } from '../web/panorama.js';

const pixel = (r, g, b) => (0xff000000 | r | (g << 8) | (b << 16)) >>> 0;
function fixture(n) {
  const faces = Array.from({ length: 6 }, (_, i) =>
    new Uint32Array((i === 0 ? 4 : 1) * n * n).fill(pixel(34, 22, 43))
  );
  return { faces, roof: faces[4], right: faces[1], left: faces[3] };
}

test('Both upper lantern seams blend into the correct zenith edges without touching the altar', () => {
  const n = 896;
  const { faces, roof, right, left } = fixture(n);
  const origin = Math.round(n * 0.12);
  const rear = n - 1 - origin;
  const front = faces[0].slice();
  const sky = pixel(34, 22, 43);
  const hot = pixel(98, 49, 47);
  for (let d = 0; d < 18; d++) {
    right[rear + d * n] = d < 2 ? sky : hot;
    left[origin + d * n] = hot;
  }
  softenHallLanterns(faces, n);
  assert.deepEqual(faces[0], front);
  for (const [s, x, index] of [
    [right, rear, origin * n + n - 1],
    [left, origin, origin * n],
  ]) {
    assert.equal(roof[index], pixel(66, 35, 45));
    assert.equal(s[x], roof[index]);
    assert.equal(s[x + 9 * n], hot);
    for (let j = 0; j < 9; j++) {
      const d = (s[x + (j + 1) * n] & 255) - (s[x + j * n] & 255);
      assert.ok(d >= 0 && d <= 8);
    }
  }
  assert.equal(roof[(n - origin) * n - 1], sky);
  assert.ok(faces[2].every((c) => c === sky));
  assert.ok(faces[5].every((c) => c === sky));
});

test('Carved edges, cool colours and luminous details outside the hall corners remain unchanged', () => {
  const n = 160;
  const { faces, right } = fixture(n);
  for (let d = 0; d < 12; d++) {
    right[125 + d * n] = pixel(112, 39, 137);
    right[131 + d * n] = pixel(243, 114, 62);
    right[74 + d * n] = pixel(98, 49, 47);
    right[150 + d * n] = d === 0 ? pixel(240, 180, 67) : pixel(98, 49, 47);
  }
  const copy = faces.map((face) => face.slice());
  softenHallLanterns(faces, n);
  for (let i = 0; i < 6; i++) assert.deepEqual(faces[i], copy[i]);
});
