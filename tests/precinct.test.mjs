import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canWalk,
  clearLine,
  heightAt,
  ids,
  placeAt,
  ramp,
  route,
  shrines,
  stations,
  terrace,
  trail,
  trees4,
  worship,
} from '../web/precinct.js';
import { actionAt, guides, travel } from '../web/pilgrim.js';

function camera(n) {
  const [x, y, z, yaw, pitch] = stations[n];
  return { x, y, z, yaw, pitch };
}
function point(n) {
  const [x, , z] = stations[n];
  return [x, z];
}
test('Each stop has a name, a description and a location, including the separate aerial view', () => {
  assert.equal(stations.length, 23);
  assert.equal(new Set(ids).size, stations.length);
  assert.deepEqual(new Set(route), new Set(ids.map((_, i) => i).filter((i) => i !== 4)));
  assert.equal(route.length, 22);
  assert.equal(ids[route.at(0)], 'gate');
  assert.equal(ids[route.at(-1)], 'zen');
  for (const [lang, [names, words, descriptions]] of Object.entries(guides)) {
    for (const list of [names, descriptions]) {
      assert.equal(list.length, stations.length, lang);
      assert.ok(
        list.every((text) => text.trim().length > 0),
        lang
      );
    }
    assert.ok(words.length >= 23, lang);
  }
  for (const n of route) {
    assert.ok(canWalk(...point(n)), ids[n]);
    assert.equal(placeAt(...point(n)), n, ids[n]);
  }
  assert.deepEqual(new Set(route.filter((n) => worship.includes(n))), new Set(worship));
  for (const n of worship) assert.ok(Object.values(actionAt).includes(n), ids[n]);
  assert.equal(actionAt[4], route[0]);
});

test('Walk to any ground stop from any other stop without hitting an obstacle or jumping', () => {
  for (const i of route)
    for (const j of route) {
      const c = camera(i),
        target = camera(j);
      const label = ids[i] + ' → ' + ids[j];
      const step = travel(c, j);
      assert.ok(step, label);
      let finished = false;
      for (let k = 0; k < 1600 && !finished; k++) {
        const { x, z } = c;
        const dt = [0.05, 1 / 30, 0.042][k % 3];
        finished = step(dt);
        assert.ok(Math.hypot(c.x - x, c.z - z) <= 5.35 * dt + 1e-8, label);
        if (!canWalk(c.x, c.z)) assert.fail(label + ' at ' + c.x + ', ' + c.z);
        assert.ok(Number.isFinite(c.y), label);
      }
      assert.ok(finished, label);
      assert.ok(Math.hypot(c.x - target.x, c.z - target.z) < 1e-6, label);
      assert.ok(Math.cos(target.yaw - c.yaw) > 0.999, label);
      assert.ok(Math.abs(target.pitch - c.pitch) < 0.023, label);
      assert.equal(placeAt(c.x, c.z), j, label);
    }
});

test('A northbound pilgrim can enter every side hall through either door and circle the altar', () => {
  // Sample the same axis-aligned movements used by the keyboard / joystick.
  function walk([x, z], [u, v]) {
    const length = Math.hypot(u - x, v - z);
    assert.ok(x === u || z === v);
    const steps = Math.ceil(length / (3.82 / 60));
    for (let i = 1; i <= steps; i++) {
      const X = x + ((u - x) * i) / steps,
        Z = z + ((v - z) * i) / steps;
      assert.ok(canWalk(X, Z), 'blocked at ' + X + ', ' + Z);
    }
  }
  // Only turn, step forward and strafe. Exit the main hall to the south,
  // go around the drum tower, then climb all the way to the retreat.
  const path = [
    point(7),
    [0, 70],
    point(8),
    [0, 59.6],
    [3.4, 59.6],
    [3.4, 50],
    [0, 50],
    point(9),
    point(1),
    [0, 5.2],
    [10.2, 5.2],
    [10.2, 7.3],
    [15.4, 7.3],
    [15.4, 6.1],
    [18.7, 6.1],
    [18.7, -12],
    point(18),
    [13.5, -17.55],
    point(20),
    point(12),
    [0, -22.4],
    [3.4, -22.4],
    [3.4, -32.4],
    [-15, -32.4],
    point(14),
    [-15, -32.4],
    point(21),
    point(13),
    [0, -40.4],
    [3.4, -40.4],
    [3.4, -51.2],
    point(17),
    point(15),
  ];
  for (let i = 1; i < path.length; i++) walk(path[i - 1], path[i]);
  for (const { x, y, z, i, id } of shrines) {
    assert.equal(heightAt(x, z + 4), y + 0.18, id);
    assert.equal(placeAt(x, z + 4), i, id);
    assert.ok(!canWalk(x + 5, z) && !canWalk(x - 5, z), id);
    for (const side of [-1, 1]) {
      assert.ok(!canWalk(x + side * 2.32, z + 4.7), id);
      const aisle = x + side * (i === 9 ? 1.5 : 3.4);
      walk([x, z + 5.5], [x, z + 3.6]);
      walk([x, z + 3.6], [aisle, z + 3.6]);
      walk([aisle, z + 3.6], [aisle, z - 5.4]);
      walk([aisle, z - 5.4], [x, z - 5.4]);
    }
    if (i === 9) assert.ok(clearLine([x, z + 5.4], [x, z - 5.4]));
    else assert.ok(!canWalk(x, z) && !clearLine([x, z + 5.4], [x, z - 5.4]), id);
  }
});

test('The east cloister stays on the east side and stair heights match their landings', () => {
  const east = trail(point(1), point(18));
  assert.ok(east.some(([x]) => x > 18));
  assert.ok(east.every(([x]) => x >= 0));
  for (const [start, end, bottom, top] of ramp) {
    assert.equal(terrace(start), bottom);
    assert.equal(terrace(end), top);
    assert.ok(Math.abs(terrace((start + end) / 2) - (top + bottom) / 2) < 1e-8);
  }
  assert.equal(heightAt(16, 70), 0.38);
  assert.equal(heightAt(0, 14), 0.76);
  assert.equal(heightAt(0, -1.84), 1.57);
});

test('Outside terrain, gate leaves, tree trunks, pools, posts, instruments and altar are solid', () => {
  for (const p of [
    [Infinity, 0],
    [0, NaN],
    [0, 76],
    [0, -75],
    [26, 70],
    [-21, -21],
    [10, 73],
    [9, 71.91],
    [14.55, 33.6],
    [-14.58, 32],
    [16.08, 32],
    [18, 3],
    [8, 14],
    [-13, 1.2],
    [14, 2.5],
    [0, -5.7],
    [4, -56],
    [13.5, -29],
    ...trees4,
  ]) {
    assert.ok(!canWalk(...p), 'walkable at ' + p);
    assert.deepEqual(trail(point(7), p), []);
  }
});
