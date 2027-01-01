import test from 'node:test';
import assert from 'node:assert/strict';
import { waterPlane } from '../web/garden.js';
import { Frustum, Matrix4, PerspectiveCamera } from '../web/three.module.js';
import { stations } from '../web/precinct.js';

function plane(id, rotation = 0, seasonIndex = 0) {
  const [x, y, z, yaw, pitch, fov] = stations[id];
  const camera = new PerspectiveCamera(fov, 1.6, 0.055, 166);
  camera.position.set(x, y, z);
  camera.rotation.set(pitch, -yaw - rotation, 0, 'YXZ');
  camera.updateMatrixWorld();
  const vp = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  return waterPlane({ x, z, seasonIndex }, new Frustum().setFromProjectionMatrix(vp));
}

test('The gate stream and the lotus pond reflect in their own waterlines', () => {
  for (const index of [0, 1, 2, 3, 4]) {
    assert.equal(plane(7, 0, index), 0.023);
    assert.equal(plane(3, 0, index), -0.34);
    assert.equal(plane(0, 0, index), -0.34);
  }
});

test('Reflect only nearby water in view and omit all reflections in weather masks', () => {
  for (const id of [7, 0]) {
    assert.equal(plane(id, Math.PI), null);
    assert.equal(plane(id, 0, 5), null);
  }
  for (const id of [1, 8, 9, 12, 13, 14, 15, 17]) assert.equal(plane(id), null);
});
