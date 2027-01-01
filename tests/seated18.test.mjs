import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buddha } from '../web/buddha.js';
import { Raycaster, Vector3 } from '../web/three.module.js';

function widthInBand(model, low, high) {
  let min = Infinity,
    max = -Infinity;
  for (const mesh of model.children) {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < low || p.getY(i) >= high) continue;
      min = Math.min(min, p.getX(i));
      max = Math.max(max, p.getX(i));
    }
  }
  assert.ok(max > min);
  return max - min;
}

test('The seated figure tapers above the lap in both the hall and the full study', () => {
  for (const study of [false, true]) {
    const model = buddha({ study, backdrop: false });
    const sleeves = widthInBand(model, 2.4, 2.6);
    const knees = widthInBand(model, 1.1, 1.7);
    // These are bounds on this particular sculpture, excluding the lotus,
    // attendants and mandorla. They are not religious or historical rules.
    assert.ok(knees > 4 && knees < 4.1);
    assert.ok(sleeves / knees > 0.65 && sleeves / knees < 0.7);
    const finish = (code) => model.children.find((m) => m.geometry.attributes.uv.getX(0) === code);
    const skin = finish(2),
      cloth = finish(4);
    for (const z of [1.03, 1.08, 1.16]) {
      const bottom = new Raycaster(new Vector3(0, 1.72, z), new Vector3(0, 1, 0)).intersectObject(
        skin
      )[0];
      const top = new Raycaster(new Vector3(0, 2.16, z), new Vector3(0, -1, 0)).intersectObject(
        cloth
      )[0];
      assert.ok(bottom && top);
      const gap = bottom.point.y - top.point.y;
      assert.ok(Math.abs(gap) < 0.008, 'palm / cloth clearance ' + gap);
    }
  }
});

test('The seated study includes three matched full-figure views for each edition', () => {
  for (const view of [0, 1, 2]) {
    const [a, b] = [17, 18].map((version) => {
      const image = readFileSync(
        new URL('../web/pairs/v18/yunyin-' + version + '-' + view + '.webp', import.meta.url)
      );
      assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8 ');
      assert.equal(image.readUInt16LE(26) & 0x3fff, 720);
      assert.equal(image.readUInt16LE(28) & 0x3fff, 1080);
      return image;
    });
    assert.ok(!a.equals(b));
  }
});
