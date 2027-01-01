import test from 'node:test';
import assert from 'node:assert/strict';
import { drawHallGifts } from '../web/local-gifts.js';
import { stations, ids } from '../web/precinct.js';
import { riteLimits } from '../web/hall-rites.js';

function render(id, n, t = 1, pose = {}) {
  const index = ids.indexOf(id);
  const [x, y, z, yaw, pitch, fov] = stations[index];
  const calls = [],
    stack = [];
  const g = new Proxy(
    {
      globalAlpha: 1,
      canvas: { width: 850, height: 535 },
      save() {
        stack.push(this.globalAlpha);
      },
      restore() {
        this.globalAlpha = stack.pop();
      },
    },
    {
      get(target, key) {
        return (
          target[key] ??
          ((...args) => {
            assert.ok(args.every(Number.isFinite), key);
            calls.push([key, ...args]);
            return { addColorStop() {} };
          })
        );
      },
    }
  );
  drawHallGifts(g, { x, y, z, yaw, pitch, fov, ...pose }, index, n, t);
  assert.equal(stack.length, 0);
  assert.equal(g.globalAlpha, 1);
  return calls;
}

test('Every gift has a distinct projected result and disappears on reset', () => {
  for (const [id, limit] of Object.entries(riteLimits)) {
    assert.deepEqual(render(id, 0), []);
    // Face the correct side of the gallery as the two pairs of kings are met.
    const pose = (n) => (id === 'kings' && n > 2 ? { yaw: 1.17 } : {});
    for (let i = 1; i <= limit; i++) {
      const view = render(id, i, 1, pose(i));
      assert.ok(view.length > 0, id);
      assert.notDeepEqual(view, render(id, i - 1, 1, pose(i)), id);
      assert.deepEqual(view, render(id, i, 1, pose(i)));
      assert.notDeepEqual(view, render(id, i, 2, pose(i)), id);
    }
  }
});

test('Seven lamps stand on the front lip of the medicine altar', () => {
  // Each luminous shell has its own path. The wick begins below the flame at the left edge.
  const wicks = render('medicine', 7).filter(([op, x, y]) => op === 'moveTo' && x < 0 && y > 0);
  assert.equal(wicks.length, 7);
  const row = render('medicine', 7).filter(([op, , y]) => op === 'translate' && y > 300);
  assert.equal(row.length, 7);
  for (const [, x, y] of row) assert.ok(x > 210 && x < 640 && y > 378 && y < 405);
  assert.equal(row[3][1], 425);
});

test('Backs of altars, off-site cameras and objects behind the lens have no overlays', () => {
  for (const [id, n] of Object.entries(riteLimits)) {
    assert.deepEqual(render(id, n, 1, { x: 40 }), []);
    if (id === 'kings' || id === 'plum') continue;
    assert.deepEqual(render(id, n, 1, { yaw: Math.PI }), []);
    assert.deepEqual(render(id, n, 1, { z: stations[ids.indexOf(id)][2] - 5, yaw: Math.PI }), []);
  }
  assert.deepEqual(render('gate', 1), []);
});

test('Incense in the retreat follows the three individual stick tips during a side view', () => {
  const pose = { x: 1.6, yaw: -0.401, pitch: 0.04 };
  const roots = (t) =>
    render('zen', 1, t, pose).filter(([op, x, y, u, v]) => op === 'createLinearGradient' && y - v > 120);
  const a = roots(0.52),
    b = roots(2.31);
  assert.equal(a.length, 3);
  for (let j = 0; j < a.length; j++) {
    assert.deepEqual(a[j].slice(1, 3), b[j].slice(1, 3));
    assert.notDeepEqual(a[j].slice(3), b[j].slice(3));
  }
  assert.ok(a[0][1] < a[1][1] && a[1][1] < a[2][1]);
  assert.notEqual(a[0][2], a[2][2]);
});
