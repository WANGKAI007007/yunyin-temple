import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleFace } from '../scripts/face-error.mjs';
import { works, views, framing } from '../web/bronze-models.js';
import { buddha } from '../web/buddha.js';
import * as T from '../web/three.module.js';
import { cpu } from '../web/bronze-cpu.js';
import { finish } from '../web/bronze-light.js';

test('Densely sampled brows and cheeks converge to the same digital relief as the walk', () => {
  const a = sampleFace(false),
    b = sampleFace(true);
  for (const part of ['face', 'eyes']) {
    assert.equal(b[part].samples, a[part].samples);
    assert.ok(b[part].samples > 18000);
    assert.ok(b[part].p95 < a[part].p95 * 0.3);
    assert.ok(b[part].rms < a[part].rms * 0.35);
  }
  assert.ok(b.triangles > 700000 && b.triangles < 730000);
  assert.ok(a.triangles < 345000);
});
test('Worn gilding stays in model space and a new side light keeps the image registered', () => {
  const figure = buddha({ backdrop: false }),
    finishStudy = finish(T, figure);
  const skin = figure.children.find((m) => m.geometry.attributes.uv.getX(0) === 2).geometry;
  let count = 0,
    high = 0,
    face = 0,
    sum = 0;
  const { position: p, uv } = skin.attributes;
  for (let i = 0; i < uv.count; i++) {
    const worn = uv.getY(i);
    assert.ok(Number.isFinite(worn) && worn >= 0 && worn <= 1);
    if (worn > 0.4) high++;
    count++;
    if (Math.abs(p.getX(i)) < 0.22 && p.getZ(i) > 0.4 && p.getY(i) > 4.14 && p.getY(i) < 4.5) {
      sum += worn;
      face++;
    }
  }
  assert.ok(face > 500 && sum / face < 0.13 && high > count * 0.003);
  finishStudy.setRake(true);
  figure.children.forEach((c) => assert.equal(c.material.uniforms.raking.value, true));
  const preset = framing(works[0], views.indexOf('eyes'));
  const [x, y, z, h, w, tilt] = preset;
  const camera = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 60);
  camera.position.set(x, y + 15 * Math.sin(tilt), z + 15 * Math.cos(tilt));
  camera.lookAt(x, y, z);
  camera.updateMatrixWorld(true);
  let img;
  const ctx = {
    createImageData: (width, height) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
    putImageData: (f) => (img = f.data.slice()),
  };
  const draw = cpu(T, figure, false, {
    clientWidth: 450,
    clientHeight: 276,
    getContext: () => ctx,
  });
  draw(camera, false, true, false);
  const normal = img;
  draw(camera, false, true, true);
  const side = img;
  draw(camera, true, true, true);
  const clay = img;
  let changed = 0,
    solid = 0;
  for (let i = 0; i < img.length; i += 4) {
    if (normal[i + 3] === 255) solid++;
    assert.equal(normal[i + 3], side[i + 3]);
    assert.equal(normal[i + 3], clay[i + 3]);
    if (Math.abs(normal[i] - side[i]) > 12) changed++;
  }
  assert.ok(solid > 100000 && changed > solid * 0.2);
  finishStudy.dispose();
});
