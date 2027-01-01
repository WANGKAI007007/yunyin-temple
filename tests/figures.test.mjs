import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figure } from '../web/figures.js';
import { poseGuardian } from '../web/guardian-stance.js';
import { Color, Matrix4, Vector3 } from '../web/three.module.js';

const ids = ['maitreya', 'medicine', 'guanyin', 'manjusri', 'king0', 'king1', 'king2', 'king3'];
test('Eight sculpted figures fit their altars and the mobile geometry budget', () => {
  let total = 0;
  const profiles = new Set();
  for (const name of ids) {
    const guardian = name.startsWith('king'),
      root = figure(name);
    assert.equal(root.name, name);
    root.updateMatrixWorld(true);
    assert.equal(root.children.length, 1);
    const { geometry: g, material } = root.children[0];
    assert.ok(g.index && g.index.count % 3 === 0 && material.vertexColors);
    const count = g.attributes.position.count;
    total += count;
    for (const a of ['position', 'normal', 'color']) {
      assert.equal(g.attributes[a].count, count);
      assert.ok(g.attributes[a].array.every(Number.isFinite));
    }
    assert.ok(g.attributes.color.array.every((x) => x >= 0));
    assert.ok(g.index.array.every((i) => i < count));
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    assert.equal(min.y, 0);
    assert.ok(Math.abs(max.y - (guardian ? 3.6 : 4.2)) < 0.09, name);
    assert.ok(Math.max(-min.x, max.x) <= (guardian ? 1.35 : 1.85), name);
    assert.ok(Math.max(-min.z, max.z) <= 1.4, name);
    profiles.add([count, min.x, max.x, max.y, max.z].join('/'));
  }
  assert.equal(profiles.size, 8);
  assert.ok(total < 180000, 'Vertex count ' + total);
});
test('Sculptures rebuild deterministically with no shared mutable buffers', () => {
  const mesh = () => figure('medicine').children[0].geometry;
  const a = mesh(),
    b = mesh();
  for (const key of ['position', 'color', 'normal']) {
    assert.notEqual(a.attributes[key].array, b.attributes[key].array);
    assert.deepEqual(a.attributes[key].array, b.attributes[key].array);
  }
  assert.throws(() => figure('king4'), /Unknown sculpture/);
});

test('The bridge, nose tip and both cheeks are carved on one continuous face', () => {
  for (const [id, y, z, width, height, depth, tilt] of [
    ['maitreya', 3.263, 0.113, 0.524, 0.542, 0.533, 0.148],
    ['medicine', 3.335, 0.113, 0.408, 0.487, 0.433, 0.214],
    ['manjusri', 3.335, 0.113, 0.408, 0.487, 0.433, 0.214],
    ['guanyin', 3.384, 0.064, 0.265, 0.34, 0.289, 0.216],
  ]) {
    const { attributes, index } = figure(id).children[0].geometry;
    // Project the inclined sculpture back into the neutral facial plane.
    // Otherwise the bridge and tip sit outside the horizontal test strip.
    const p = attributes.position.clone();
    for (let i = 0; i < p.count; i++) {
      const dy = p.getY(i) - y,
        dz = p.getZ(i) - z;
      p.setY(i, y + (dy + tilt * dz) / (1 + tilt ** 2));
      p.setZ(i, z + (dz - tilt * dy) / (1 + tilt ** 2));
    }
    // Keep only the facial band. A separate protruding nose must not pass
    // simply because another mesh behind the head touches both cheeks.
    const strip = new Map();
    let tip = -1;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / width,
        b = (p.getY(i) - y) / height,
        d = (p.getZ(i) - z) / depth;
      if (Math.abs(x) > 0.75 || b < -0.36 || b > 0.15 || d < 0.6) continue;
      strip.set(i, []);
      if (Math.abs(x) < 0.08 && b < -0.16 && d > 1.15 && (tip < 0 || p.getZ(i) > p.getZ(tip))) tip = i;
    }
    assert.notEqual(tip, -1, id);
    for (let j = 0; j < index.count; j += 3)
      for (let k = 0; k < 3; k++) {
        const a = index.getX(j + k),
          b = index.getX(j + ((k + 1) % 3));
        if (strip.has(a) && strip.has(b)) {
          strip.get(a).push(b);
          strip.get(b).push(a);
        }
      }
    const connected = new Set([tip]);
    for (const i of connected) for (const next of strip.get(i)) connected.add(next);
    assert.ok(
      [...connected].some((i) => p.getY(i) > y + 0.07 * height),
      id
    );
    for (const side of [-1, 1])
      assert.ok(
        [...connected].some((i) => side * p.getX(i) > 0.5 * width),
        id
      );
  }
});

test('Open eyes on the seven figures curve with each cheek and have connected enamel and pigment', () => {
  const gazes = new Set();
  for (const id of ids.filter((name) => name !== 'maitreya')) {
    const guardian = id.startsWith('king');
    const {
      index,
      attributes: { color, position },
    } = figure(id).children[0].geometry;
    // The vertex shading scales all channels together. Compare chromaticity
    // rather than absolute brightness to identify the pigments.
    const pigment = (hex) => {
      const c = new Color(hex);
      return (i) =>
        Math.abs(color.getX(i) / color.getY(i) - c.r / c.g) < 0.0001 &&
        Math.abs(color.getZ(i) / color.getY(i) - c.b / c.g) < 0.0001;
    };
    const pupil = pigment(guardian ? 0x241919 : 0x221819);
    const enamel = pigment(guardian ? 0xffdda5 : 0xe9c797);
    const rim = pigment(guardian ? 0x583427 : 0x573329);
    // Test left/right and eye relief in the original facial coordinate system.
    // The head can lean and turn independently of the armour and plinth.
    if (guardian) {
      const { head } = poseGuardian(Number(id[4]));
      const origin = new Vector3(...head(0, 0, 0));
      const basis = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ].map((v) => new Vector3(...head(...v)).sub(origin));
      const inverse = new Matrix4()
        .makeBasis(...basis)
        .setPosition(origin)
        .invert();
      position.applyMatrix4(inverse);
    }
    const patch = new Set();
    const centers = [];
    for (let i = 0; i < position.count; i++) {
      if (pupil(i)) centers.push(i);
      if (pupil(i) || enamel(i) || rim(i)) patch.add(i);
    }
    const links = new Map([...patch].map((i) => [i, []]));
    for (let j = 0; j < index.count; j += 3)
      for (let k = 0; k < 3; k++) {
        const a = index.getX(j + k),
          b = index.getX(j + ((k + 1) % 3));
        if (patch.has(a) && patch.has(b)) {
          links.get(a).push(b);
          links.get(b).push(a);
        }
      }
    for (const side of [-1, 1]) {
      const points = centers.filter((i) => side * position.getX(i) > 0);
      assert.ok(points.length >= 6, id);
      const connected = new Set([points[0]]);
      for (const i of connected) for (const n of links.get(i)) connected.add(n);
      assert.ok(
        points.every((i) => connected.has(i)),
        id
      );
      const coords = [...connected].filter(enamel).map((i) => side * position.getX(i));
      const mean = points.reduce((total, i) => total + side * position.getX(i), 0) / points.length;
      assert.ok(Math.min(...coords) > 0 && Math.min(...coords) < mean && Math.max(...coords) > mean, id);
      const depth = [...connected].map((i) => position.getZ(i));
      assert.ok(Math.max(...depth) - Math.min(...depth) > 0.035, id);
      if (guardian && side > 0) gazes.add(mean.toFixed(4));
    }
  }
  assert.equal(gazes.size, 4);
});
