import assert from 'node:assert/strict';
import test from 'node:test';
import { follower, hallStops, perspective, walkText } from '../web/follow.js';
import { travel } from '../web/pilgrim.js';
import { stations, placeAt, canWalk, clearLine, heightAt } from '../web/precinct.js';
import { startingLook } from '../web/avatar-client.js';
const station = (n) => {
  const [x, y, z, yaw, pitch, fov] = stations[n];
  return { x, y, z, yaw, pitch, fov, shift: 0, gifts: [0, 0, 0, 0], seasonIndex: 0 };
};

test('The gate approach clears the altar and both bridges at walking pace', () => {
  const c = station(7), follow = follower(), walk = travel(c, 1);
  const stops = new Set();
  let i = 0, high = 0;
  for (; i < 2400; i++) {
    const dt = 1/30, done = walk(dt, 1.78);
    const { camera, actor } = follow.update(c, dt, 1.55, 1, startingLook);
    if (i % 5 === 0) assert.ok(clearLine([actor.x,actor.z], [camera.x,camera.z]));
    assert.ok(canWalk(actor.x, actor.z));
    assert.equal(actor.y, heightAt(c.x, c.z));
    assert.equal(actor.opacity, 1, 'traveller stays visible on the main route');
    assert.equal(camera.gifts, c.gifts);
    assert.equal(actor.appearance, startingLook);
    stops.add(placeAt(actor.x, actor.z));
    high = Math.max(high, actor.y);
    if (done) break;
  }
  assert.deepEqual([...stops], hallStops);
  assert.equal(high, 1.57);
  assert.ok(i > 1500 && i < 1800);
  assert.equal(c.x, 0);
  assert.equal(c.z, stations[1][2]);
});

test('Orbit never turns the traveller, moves the feet or places a camera beyond a wall', () => {
  for (const aspect of [0.455, 1.8]) {
    for (let n = 0; n < stations.length; n++) {
      if (n === 4) continue;
      const c = station(n), follow = follower(), heading = c.yaw;
      follow.reset(c);
      for (let step = 0; step < 32; step++) {
        c.yaw += Math.PI/16;
        c.pitch = 1.3 * Math.sin(c.yaw);
        const start = { ...c };
        const { camera, actor } = follow.update(c, 0.03, aspect, 1.36, startingLook, true);
        assert.ok(canWalk(camera.x, camera.z));
        assert.ok(camera.y > heightAt(camera.x,camera.z) + 0.5);
        assert.ok(Number.isFinite(camera.pitch));
        assert.equal(actor.yaw, heading);
        assert.equal(actor.stride, 0);
        assert.deepEqual(c, start);
      }
    }
  }
});

test('Phase follows distance, settles without foot drift and resets at a new station', () => {
  const follow = follower(), c = station(0);
  follow.reset(c);
  const tick = () => follow.update(c, 0.05, 1.6, 1, startingLook).actor;
  for (let i = 0; i < 7; i++) { c.x += 0.08; tick(); }
  const moving = { ...tick() };
  assert.ok(moving.stride > 0.4);
  assert.equal(moving.yaw, Math.PI/2);
  for (let i = 0; i < 20; i++) tick();
  assert.equal(tick().phase, moving.phase);
  assert.equal(tick().stride, 0);
  Object.assign(c, station(15));
  assert.equal(tick().phase, 0);
  assert.equal(tick().yaw, c.yaw);
});

test('Arrival links, stored choice, close-ups and localized controls', () => {
  const mode = (s, saved) => perspective(new URLSearchParams(s), saved);
  assert.ok(mode('start=gate'));
  assert.equal(mode('start=gate','first'), false);
  assert.ok(mode('start=gate&perspective=third&to=hall','first'));
  assert.equal(mode('start=altar','third'), false);
  assert.equal(mode('start=hall&look=detail','third'), false);
  assert.ok(Object.values(walkText).length === 5);
  for (const words of Object.values(walkText)) assert.ok(words.length === 7 && words.every(Boolean));
});

test('Hall arrival frames the halo, head and both shoes on phone and desktop', () => {
  for (const aspect of [0.45, 0.75, 1.2, 1.78, 2.16]) {
    const { camera, actor } = follower().update(station(1), 0.016, aspect, 1, startingLook);
    const screenY = (y, z) => 0.5 - 0.5 * Math.tan(
      Math.atan2(y - camera.y, camera.z - z) - camera.pitch
    ) / Math.tan(camera.fov * Math.PI / 360);
    // World scale and placement of the main statue in world.js.
    assert.equal(camera.shift, 0);
    assert.ok(screenY(8.4, -9.5) > 0.06);
    assert.ok(screenY(7.6, -9.5) < screenY(actor.y + 1.85, actor.z));
    const feet = screenY(actor.y, actor.z);
    assert.ok(feet < 0.84 && feet > 0.74);
  }
});
