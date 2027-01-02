import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWalker, walkingPose, walkingSurface, walkCycle } from '../web/walker.js';
import { heightAt, ramp, shrines } from '../web/precinct.js';

const close = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b);
const tau = 2 * Math.PI;

test('A planted shoe stays fixed in the courtyard while the other passes it', () => {
  for (const yaw of [0, Math.PI / 2, -0.714]) {
    for (const [name, sign, start] of [['right', 1, 0], ['left', -1, 0.5]]) {
      for (let i = -25; i <= 25; ++i) {
        const t = i / 100;
        const pose = walkingPose({
          x: 3 + Math.sin(yaw) * t * walkCycle, z: 23 - Math.cos(yaw) * t * walkCycle,
          yaw, phase: (t + start) * tau, stride: 1,
        });
        const boot = pose[name];
        close(pose.x - pose.s * boot.z, 3);
        close(pose.z + pose.c * boot.z, 23);
        close(boot.lift, 0);
        close(boot.y, 0);
        if (i === 0) {
          assert.ok(pose[sign > 0 ? 'left' : 'right'].lift > 0.09);
          close(pose.sway, sign);
        }
      }
    }
  }
});

test('Phase wraps smoothly, with both soles down and torso still at a stop', () => {
  for (let i = -4; i <= 4; ++i) {
    const phase = i * Math.PI / 2;
    const pose = d => walkingPose({ x: 0, z: 23, phase: phase + d, stride: 1 });
    const a = pose(-1e-6), b = pose(1e-6);
    close(a.bob, b.bob, 1e-5);
    for (const foot of ['right', 'left'])
      for (const axis of ['z', 'y', 'pitch', 'lift']) close(a[foot][axis], b[foot][axis], 1e-5);
    const rest = walkingPose({ x: 0, z: 23, phase, stride: 0 });
    close(rest.bob, 0);
    close(rest.sway, 0);
    for (const foot of [rest.right, rest.left])
      for (const value of Object.values(foot)) close(value, 0);
  }
});

test('Contact height follows stone treads, both bridge crowns and the raised temple floors', () => {
  close(walkingSurface(0, 4), 0);
  for (let i = 0; i < 9; ++i) close(walkingSurface(0, 3.72 - i * 0.35), (i + 1) * 0.15);
  close(walkingSurface(0, 0.717), 1.5);
  for (const [from, to, y, top] of ramp) {
    const n = Math.round((top - y) / 0.15);
    for (let i = 0; i < n; ++i)
      close(walkingSurface(13, from + (i + 0.5) * (to - from) / n), y + (i + 1) * 0.15);
  }
  for (const h of shrines) close(walkingSurface(h.x, h.z + 3), h.y + 0.18);
  close(walkingSurface(0, 0), 1.505);
  close(walkingSurface(0, -1.9), 1.58);
  close(walkingSurface(0, -3.53), 1.72);
  close(walkingSurface(0, 14), 0.755);
  close(walkingSurface(16, 70), 0.39);
  for (const z of [9, 12, 14, 16, 19, 3.72, 0.2, -2]) {
    const { y, right, left, bob } = walkingPose({ x: 0, z });
    close(y, heightAt(0, z));
    close(y + right.y, walkingSurface(0, z));
    close(right.y, left.y);
    close(bob, right.y);
  }
  assert.ok(walkingPose({ x: 0, z: 18 }).right.pitch > 0);
  assert.ok(walkingPose({ x: 0, z: 10 }).right.pitch < 0);
});

test('Stairs are climbed and descended without a jump of the torso or a buried ankle', () => {
  for (const [x, from, to] of [[0, 4.7, -1.5], [13, -14.5, -19.6], [0, -51.5, -60.5]]) {
    for (const [a, b] of [[from, to], [to, from]]) {
      let previous;
      for (let i = 0; i <= 400; ++i) {
        const z = a + (b - a) * i / 400;
        const yaw = a < b ? Math.PI : 0;
        const phase = Math.abs(z - a) * tau / walkCycle;
        const pose = walkingPose({ x, z, yaw, phase, stride: 1 });
        const hips = pose.y + pose.bob;
        if (i) assert.ok(Math.abs(hips - previous) < 0.03);
        previous = hips;
        for (const boot of [pose.left, pose.right])
          assert.ok(pose.y + boot.y + 0.005 >= walkingSurface(x, z + pose.c * boot.z));
      }
    }
  }
});

test('Garden reuses the character buffers and only draws the ground shadow in the main pass', () => {
  const calls = [];
  const gl = new Proxy({}, {
    get(_, key) {
      if (key === 'getParameter') return name => 'original ' + name;
      if (key === 'createBuffer' || key === 'createVertexArray') return () => ({});
      if (key === key.toUpperCase()) return key;
      return (...args) => calls.push([key, ...args]);
    },
  });
  const program = () => ({ p: {}, u: {} });
  const vp = { elements: new Float32Array(16) };
  const walker = createWalker(gl, { program, light: vp, px: 1 / 1024 });
  const eye = { x: 0, y: 2, z: 7 };
  const actor = { x: 0, z: 2, stride: 1, phase: 1, appearance: { robe: 2 } };
  const count = key => calls.filter(([method]) => method === key).length;
  const uploads = () => calls.filter(([method, , , mode]) =>
    method === 'bufferData' && mode === 'STATIC_DRAW').length;
  calls.length = 0;
  walker.draw(vp, null, 0, eye);
  walker.draw(vp, { ...actor, opacity: 0 }, 0, eye);
  assert.equal(calls.length, 0);
  walker.draw(vp, actor, 0, eye, true);
  assert.equal(uploads(), 5);
  assert.equal(count('drawArrays'), 0);
  assert.equal(count('drawElements'), 1);
  walker.draw(vp, { ...actor, phase: 1.2 }, 0.7, eye);
  assert.equal(uploads(), 5);
  assert.equal(count('drawElements'), 2);
  assert.equal(count('drawArrays'), 1);
  const patch = calls.find(([method]) => method === 'bufferSubData');
  const coords = patch[3].subarray(0, patch[5]);
  assert.ok(coords.length >= 3 * 18);
  for (let i = 0; i < coords.length; i += 18) {
    // Adjacent shadow triangles must not cut through a stair riser.
    for (let j = 4; j < 18; j += 3) close(coords[i + j], coords[i + 1]);
  }
  assert.deepEqual(calls.filter(([method]) => method === 'depthMask').map(row => row[1]), [false, true]);
  assert.deepEqual(calls.filter(([method]) => method === 'disable'), [['disable', 'BLEND']]);
  assert.deepEqual(calls.at(-1), ['useProgram', 'original CURRENT_PROGRAM']);
  walker.draw(vp, { ...actor, appearance: { robe: 1 } }, 1, eye);
  assert.equal(uploads(), 10);
});
