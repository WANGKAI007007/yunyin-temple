import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import * as T from '../web/three.module.js';
import { gallery, modelFor, applyStudyLight } from '../web/ensemble.js';
import { framing, views } from '../web/bronze-models.js';
import { ids, worship } from '../web/precinct.js';
import { figure } from '../web/figures.js';
import { finish } from '../web/bronze-light.js';
import { cpu } from '../web/bronze-cpu.js';
const get = (file) => readFile(new URL('../web/' + file, import.meta.url));
const local = gallery.filter((w) => w.hall);
test('12 temple studies cover all seven shrines, keeping museum comparisons separate', async () => {
  assert.equal(local.length, 12);
  assert.equal(gallery.length, 15);
  assert.equal(new Set(gallery.map((o) => o.key)).size, 15);
  assert.deepEqual(new Set(local.map((o) => o.hall)), new Set(worship.map((i) => ids[i])));
  assert.equal(local.filter((w) => w.hall === 'kings').length, 4);
  assert.equal(local.filter((w) => w.hall === 'hall').length, 3);
  for (const w of gallery) {
    assert.equal((await get('studio/' + w.cover + '.webp')).toString('ascii', 8, 12), 'WEBP');
    for (const prop of ['name', 'note', 'era', 'short'])
      assert.ok(w[prop].length === 2 && w[prop].every(Boolean));
    for (const v of views.keys()) {
      const pose = framing(w, v);
      assert.ok(pose.length === 6 && pose.every(Number.isFinite) && pose[3] > 0 && pose[4] > 0);
    }
  }
});
test('Mia positions follow the original icon file, unchanged index by index', async () => {
  const buf = Uint8Array.from(await get('icon.bin')).buffer,
    d = new DataView(buf);
  const model = modelFor('zen', buf),
    g = model.children[0].geometry,
    p = g.attributes.position;
  assert.equal(p.count, 34783);
  assert.deepEqual(g.index.array, new Uint16Array(buf, 8 + 10 * p.count));
  for (let i = 0; i < p.count; i++)
    for (let j = 0; j < 3; j++) {
      const expected =
        (d.getInt16(8 + 10 * i + j * 2, true) / 65534) * (j === 2 ? 3.27 : 3.86) +
        (j === 1 ? 1.94 : 0);
      assert.ok(Math.abs(p.array[3 * i + j] - expected) < 3e-7);
    }
  assert.throws(() => modelFor('zen', buf.slice(0, 800)), /Incomplete/);
});
test('Study detail uses its own illumination, finite geometry and individually anchored pigment', async () => {
  for (const w of local.filter((w) => w.eyes && w.key !== 'zen')) {
    const m = modelFor(w.key);
    if (!['young', 'elder'].includes(w.key)) {
      const g = m.children[0].geometry;
      assert.ok(
        g.attributes.position.count >
          figure(w.key).children[0].geometry.attributes.position.count * 4,
        w.key
      );
      const uv = g.attributes.uv;
      let matte = 0,
        bright = 0,
        worn = 0;
      for (let i = 0; i < uv.count; i++) {
        assert.ok(uv.getX(i) >= 8 && uv.getX(i) <= 9 && uv.getY(i) >= 0 && uv.getY(i) <= 1);
        matte += uv.getX(i) < 8.3;
        bright += uv.getX(i) > 8.6;
        worn += uv.getY(i) > 0.2;
      }
      assert.ok(matte > 90 && bright > 90 && worn > 90, w.key);
    }
    const visibility = await get('studio/' + w.key + '.ao.bin');
    assert.equal(applyStudyLight(m, visibility.subarray(1)), false);
    assert.ok(applyStudyLight(m, visibility));
    const b = new T.Box3().setFromObject(m);
    const [cx, cy, cz, h, width] = w.views[1];
    assert.ok(
      b.max.y <= cy + h / 2 &&
        b.min.y >= cy - h / 2 &&
        b.max.x <= cx + width / 2 &&
        b.min.x >= cx - width / 2,
      w.key
    );
    for (const obj of m.children) {
      const g = obj.geometry;
      for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite));
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
    }
  }
});
test('Software rendering keeps eyes in frame and responds to raking light on every new subject', async () => {
  const data = Uint8Array.from(await get('icon.bin')).buffer;
  for (const w of local.slice(1)) {
    const m = modelFor(w.key, data);
    const paint = finish(T, m);
    let frame;
    const ctx = {
      createImageData: (width, height) => ({
        width,
        height,
        data: new Uint8ClampedArray(4 * width * height),
      }),
      putImageData(d) {
        frame = d;
      },
    };
    const draw = cpu(T, m, false, { clientWidth: 360, clientHeight: 415, getContext: () => ctx });
    const [x, y, z, v, h, t] = framing(w, 5);
    const span = Math.max(v, (h * 415) / 360);
    const c = new T.OrthographicCamera(
      (-span * 180) / 415,
      (span * 180) / 415,
      span / 2,
      -span / 2,
      0.01,
      60
    );
    c.position.set(x, y + 15 * Math.sin(t), z + 15 * Math.cos(t));
    c.lookAt(x, y, z);
    c.updateMatrixWorld();
    const sample = (clay, side) => {
      draw(c, clay, true, side);
      let total = 0,
        n = 0;
      for (let i = 0; i < frame.data.length; i += 4)
        if (frame.data[i + 3]) {
          total += frame.data[i];
          n++;
        }
      assert.ok(n > frame.width * frame.height * 0.42 && total > n * 10, w.key);
      return total;
    };
    assert.equal(new Set([sample(false, false), sample(true, false), sample(true, true)]).size, 3);
    paint.dispose();
  }
});
test('Each guardian button faces the corresponding plinth, including on a narrow screen', async () => {
  const { closeupPose } = await import('../web/closeup.js');
  const angles = new Set();
  for (const n of [0, 1, 2, 3])
    for (const a of [0.4, 1, 1.8]) {
      const shot = closeupPose(9, a, 'king' + n);
      angles.add(shot.yaw);
      const x = n < 2 ? -5.05 : 5.05,
        z = n % 2 ? 35.75 : 40.25;
      const d = shot.z - z;
      assert.ok(Math.abs(Math.tan(shot.yaw) * d - x) < 1e-6);
      assert.ok(shot.fov > 15 && shot.fov < 92);
    }
  assert.equal(angles.size, 4);
});
