import test from 'node:test';
import assert from 'node:assert/strict';
import { altarEffects } from '../web/journey.js';
import { altarProjection } from '../web/offerings.js';
const camera = { x: 0, y: 3.34, z: -1.84, pitch: -0.112, yaw: 0, fov: 33 };

// Trace actual Canvas calls without depending on a browser or a rasterizer.
function trace(
  gifts,
  { t = 1, live = false, night = 0, coarse = false, width = 1320, height = 800, ...pose } = {}
) {
  const calls = [],
    stack = [];
  const ctx = {
    canvas: { width, height },
    globalAlpha: 1,
    save() {
      stack.push(this.globalAlpha);
    },
    restore() {
      this.globalAlpha = stack.pop();
    },
  };
  for (const fn of [
    'translate',
    'scale',
    'beginPath',
    'lineTo',
    'moveTo',
    'closePath',
    'ellipse',
    'bezierCurveTo',
    'createLinearGradient',
    'createRadialGradient',
    'fill',
    'fillRect',
  ])
    ctx[fn] = (...args) => {
      assert.ok(args.every(Number.isFinite), fn);
      calls.push([fn, ...args]);
      return {
        addColorStop(offset, color) {
          calls.push(['stop', offset, color]);
        },
      };
    };
  altarEffects(ctx, { ...camera, ...pose, gifts }, t, live, night, coarse);
  assert.equal(stack.length, 0);
  assert.equal(ctx.globalAlpha, 1);
  return calls;
}
const select = (calls, key) => calls.filter(([op]) => op === key);

test('Ritual targets project through the shifted lens and reject points behind the camera', () => {
  const project = altarProjection({ ...camera, pitch: 0, shift: 0.25, fov: 90 }, 800, 600);
  const [x, y, scale] = project(0, 3.34, -4.84);
  assert.equal(x, 300);
  assert.equal(y, 300);
  assert.ok(Math.abs(scale - 100) < 1e-6);
  assert.equal(project(0, 3.34, 1)[2], 0);
  assert.deepEqual(trace([1, 3, 1, 1], { yaw: Math.PI }), []);
  assert.deepEqual(trace([0, 0, 1, 0]), []);
});

test('Three projected embers follow the moving sticks only in the live view', () => {
  const tips = (value, live) => select(trace([value, 0, 0, 0], { live }), 'ellipse');
  const still = tips(1, false);
  assert.equal(still.length, 3);
  assert.ok(still[0][1] < still[1][1] && still[1][1] < still[2][1]);
  assert.deepEqual(still, tips(0.7, false));
  assert.deepEqual(still, tips(1, true));
  assert.ok(tips(0.7, true)[1][2] < still[1][2] - 10);
});

test('Left and right flames are independent, with separate oil and table reflections', () => {
  for (const side of [1, 2]) {
    const flame = trace([0, side, 0, 0]);
    const wick = select(flame, 'moveTo')[0];
    const pools = select(flame, 'translate').filter(([, , y]) => y > wick[2] + 6);
    assert.ok(pools.length >= 2);
    assert.ok(select(flame, 'translate').every(([, x]) => (side === 1 ? x < 660 : x > 660)));
    assert.notDeepEqual(flame, trace([0, side, 0, 0], { night: 1 }));
  }
  assert.equal(
    select(trace([0, 3, 0, 0]), 'moveTo').length,
    2 * select(trace([0, 1, 0, 0]), 'moveTo').length
  );
});

test('A fixed clock freezes smoke and fire, and the narrow screen path uses fewer vertices', () => {
  const gifts = [1, 3, 1, 1];
  const phone = { width: 390, height: 844, fov: 60 };
  const first = trace(gifts, phone);
  assert.deepEqual(first, trace(gifts, phone));
  const next = trace(gifts, { ...phone, t: 2 });
  for (const op of ['lineTo', 'bezierCurveTo']) assert.notDeepEqual(select(first, op), select(next, op));
  const coarse = trace(gifts, { ...phone, coarse: true });
  assert.ok(select(coarse, 'lineTo').length < select(first, 'lineTo').length * 0.5);
  assert.deepEqual(select(first, 'ellipse'), select(coarse, 'ellipse'));
  assert.deepEqual(select(first, 'moveTo'), select(coarse, 'moveTo'));
});

test('Smoke roots stay attached to the ember while the upper folds move', () => {
  function sheets(t, coarse = false) {
    const calls = trace([1, 0, 0, 0], { pitch: 0.15, t, coarse });
    // Every plume has one long gradient. The shorter gradients shade ash and coals.
    const roots = select(calls, 'createLinearGradient').filter(([, x, y, u, v]) => y - v > 160);
    assert.equal(roots.length, 3);
    return roots;
  }
  const a = sheets(0.25),
    b = sheets(1.13),
    phone = sheets(0.25, true);
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(a[i].slice(1, 3), b[i].slice(1, 3));
    assert.notDeepEqual(a[i].slice(3), b[i].slice(3));
    assert.deepEqual(a[i], phone[i]);
    const [x, y, k] = altarProjection({ ...camera, pitch: 0.15 }, 1320, 800)(
      0.093 * (i - 1),
      3.552,
      -5.69
    );
    assert.ok(Math.abs(x - a[i][1]) < 0.1);
    assert.ok(y - a[i][2] > 0 && y - a[i][2] < 0.024 * k);
  }
});

test('Side views and zoomed-out smoke never emit invalid coordinates or an oversized mobile path', () => {
  for (const yaw of [-0.85, 0, 0.85]) {
    const calls = trace([1, 3, 1, 1], {
      coarse: true,
      live: true,
      width: 390,
      height: 844,
      pitch: 0.025,
      yaw,
      x: -4 * Math.sin(yaw),
      fov: 78,
    });
    assert.ok(select(calls, 'lineTo').length < 1100);
    assert.equal(select(calls, 'ellipse').length, 3);
  }
});
