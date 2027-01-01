import assert from 'node:assert/strict';
import { test } from 'node:test';
import { views } from '../web/positions.js';
import { drawSeason } from '../web/seasons.js';

function view(i) {
  const [x, y, z, yaw, pitch, fov] = views[i];
  return { x, y, z, yaw, pitch, fov, shift: 0 };
}

// Record primitives so that these checks run with Node alone. The actual canvas
// is shared with offerings and the bowing figure and must keep its state.
function draw(season, options = {}) {
  const {
    camera = view(0),
    active = 0,
    width = 1280,
    height = 800,
    t = 4.2,
    night = 0,
    reduce = false,
    live = true,
  } = options;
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
  const record =
    (key) =>
    (...args) => {
      assert.ok(args.every(Number.isFinite), key);
      assert.ok(ctx.globalAlpha >= 0 && ctx.globalAlpha <= 1);
      calls.push([key, ...args]);
    };
  for (const key of [
    'fillRect',
    'beginPath',
    'ellipse',
    'arc',
    'closePath',
    'stroke',
    'moveTo',
    'lineTo',
    'translate',
    'rotate',
    'scale',
    'fill',
    'quadraticCurveTo',
    'bezierCurveTo',
  ])
    ctx[key] = record(key);
  for (const key of ['createRadialGradient', 'createLinearGradient']) {
    ctx[key] = (...args) => {
      record(key)(...args);
      return { addColorStop: (p, color) => calls.push(['color', p, color]) };
    };
  }
  drawSeason(ctx, camera, t, season, night, reduce, active, live);
  assert.equal(ctx.globalAlpha, 1);
  assert.equal(stack.length, 0);
  return calls;
}

test('The shrine and covered pavilions stay dry, including when walking in from outdoors', () => {
  for (const season of ['clear', 'spring', 'summer', 'autumn', 'winter']) {
    for (const live of [true, false]) {
      assert.deepEqual(draw(season, { active: 1, live }), []);
      assert.deepEqual(draw(season, { camera: view(1), live }), []);
      for (const [x, z] of [
        [-13, 1.2],
        [14, 2.5],
        [16.9, 14],
      ]) {
        assert.deepEqual(draw(season, { camera: { ...view(2), x, z }, live }), []);
      }
    }
  }
});

test('Season primitives follow the camera and the clock with no random frame jitter', () => {
  for (const [season, primitive] of [
    ['spring', 'bezierCurveTo'],
    ['summer', 'stroke'],
    ['autumn', 'closePath'],
    ['winter', 'arc'],
    ['clear', 'arc'],
  ]) {
    const frame = draw(season);
    assert.ok(frame.some(([key]) => key === primitive));
    assert.deepEqual(draw(season), frame);
    assert.notDeepEqual(draw(season, { t: 5 }), frame);
    assert.notDeepEqual(draw(season, { camera: { ...view(0), x: 1 } }), frame);
    assert.notDeepEqual(draw(season, { camera: { ...view(0), yaw: 0.4 } }), frame);
    assert.notDeepEqual(draw(season, { night: 1 }), frame);
  }
});

test('The summer shower reaches the pond and is visible past the gate on a narrow screen', () => {
  for (const live of [false, true]) {
    const pond = draw('summer', { camera: view(3), active: 3, live });
    assert.ok(pond.some(([key]) => key === 'ellipse'));
    const gate = draw('summer', {
      camera: { ...view(0), z: live ? 25.65 : 23.1, fov: 78 },
      width: 320,
      height: 640,
      live,
    });
    assert.ok(gate.some(([key]) => key === 'stroke'));
    const aerial = draw('winter', { camera: view(4), active: 4, live });
    assert.ok(aerial.some(([key]) => key === 'arc'));
  }
});

test('Reduced motion keeps a static seasonal tint and skips all particle draws', () => {
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    const still = draw(season, { reduce: true });
    assert.deepEqual(draw(season, { reduce: true, t: 999 }), still);
    assert.deepEqual(
      still.filter(([key]) => !['color', 'createLinearGradient'].includes(key)),
      [['fillRect', 0, 0, 1280, 800]]
    );
  }
});
