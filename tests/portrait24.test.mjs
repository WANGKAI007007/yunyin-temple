import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { normalizeAppearance, palette, portraitMesh } from '../web/visitor-figure.js';
import { setVisitor, visitorFrame } from '../web/visitor-model.js';
import { devoteeFrame, standingGeometry } from '../web/devotee.js';

const digest = (data) => createHash('sha256').update(data).digest('hex');

test('Legacy profiles default to a young, regular build and plain borders', () => {
  const legacy = { face: 1, hair: 1, robe: 2, skin: 3, color: 4, beads: 1 };
  const expected = { ...legacy, age: 0, build: 1, trim: 0 };
  assert.deepEqual(normalizeAppearance(legacy), expected);
  for (const value of [null, false, '2', -1, 2.5, 3, Infinity, NaN]) {
    assert.deepEqual(normalizeAppearance({ ...legacy, age: value, build: value, trim: value }), expected);
  }
  assert.equal(standingGeometry(legacy), standingGeometry(expected));
});

test('Head relief and hair pigmentation change with age, while clothing reuses the head', () => {
  function mesh(options) {
    const profile = normalizeAppearance({ hair: 1, ...options });
    return portraitMesh(profile, 1, palette(profile).skin);
  }
  const heads = [0, 1, 2].map((age) => mesh({ age }));
  for (const surface of [0, 1]) {
    const labels = new Set(heads.map((head) => {
      assert.ok(head[surface].vertices.every(Number.isFinite));
      return digest(head[surface].vertices);
    }));
    assert.equal(labels.size, 3);
  }
  assert.equal(heads[2], mesh({ age: 2, trim: 2, robe: 1, color: 5 }));
  assert.notDeepEqual(heads[2][0].centers, mesh({ age: 2, build: 0 })[0].centers);
});

test('All three new choices are visible in previews, prostration and meditation', () => {
  try {
    for (const field of ['age', 'build', 'trim']) {
      const frames = [0, 1, 2].map(value => {
        const profile = { hair: 2, [field]: value };
        setVisitor(profile);
        return [
          digest(visitorFrame(profile, 152, 180, { closeup: 'bust', fast: true }).pixels),
          digest(devoteeFrame(0.52, 144).pixels),
          digest(devoteeFrame(0.235, 144, false, true).pixels),
        ];
      });
      for (let i = 0; i < 3; i++) {
        assert.equal(new Set(frames.map(values => values[i])).size, 3, field + ' pose ' + i);
      }
    }
  } finally {
    setVisitor(null);
  }
});

test('The standing mesh is grounded, segmented and cached without a ritual cushion', () => {
  const outfit = { age: 2, face: 1, build: 2, trim: 2, beads: 2, robe: 2 };
  const mesh = standingGeometry(outfit);
  assert.equal(mesh, standingGeometry({ ...outfit }));
  const { positions, normals, colors, indices, parts } = mesh;
  assert.ok(parts instanceof Uint8Array && parts.length < 50000);
  for (const array of [positions, normals, colors]) {
    assert.ok(array instanceof Float32Array && array.length === parts.length * 3);
    assert.ok(array.every(Number.isFinite));
  }
  assert.ok(colors.every(value => value >= 0 && value <= 1));
  assert.ok(indices instanceof Uint32Array && indices.length % 3 === 0 && indices.length > 0);
  assert.ok(indices.every(index => index < parts.length));
  const groups = [[], [], [], []];
  for (let i = 0; i < parts.length; i++) {
    const x = positions[3 * i], y = positions[3 * i + 1], z = positions[3 * i + 2];
    const length = Math.hypot(normals[3 * i], normals[3 * i + 1], normals[3 * i + 2]);
    assert.ok(Math.abs(length - 1) < 1e-5);
    assert.ok(y >= 0 && Math.abs(x) < 0.5 && Math.abs(z) < 0.45);
    groups[parts[i]].push(y);
    if (parts[i] === 2 || parts[i] === 3) assert.ok(Math.abs(x) > 0.01);
  }
  assert.ok(Math.max(...groups[0]) > 1.7);
  assert.ok(Math.min(...groups[1]) > 0.1 && Math.max(...groups[1]) < 1.2);
  assert.equal(Math.min(...groups[2]), 0);
  assert.ok(Math.max(...groups[2]) < 0.55);
  assert.ok(Math.min(...groups[3]) < 0.78 && Math.max(...groups[3]) > 1.3);
  for (let i = 0; i < indices.length; i += 3) {
    const j = indices[i];
    for (const k of [indices[i + 1], indices[i + 2]]) {
      assert.equal(parts[k], parts[j]);
      if (parts[j] >= 2) assert.ok(positions[3 * k] * positions[3 * j] > 0);
    }
  }
  const slim = standingGeometry({ ...outfit, build: 0 });
  assert.notEqual(mesh, slim);
  const width = ({ positions }) => positions.reduce((w, v, i) => i % 3 ? w : Math.max(w, v), 0);
  assert.ok(width(slim) < width(mesh));
});
