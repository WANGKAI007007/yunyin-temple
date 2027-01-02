import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { normalizeAppearance, portraitMesh, palette } from '../web/visitor-figure.js';
import { setVisitor, visitorFrame, robeColors, skinColors } from '../web/visitor-model.js';
import { devoteeFrame } from '../web/devotee.js';

const digest = ({ pixels }) => createHash('sha256').update(pixels).digest('hex');
const frame = (profile, angle = 0.5) => visitorFrame(profile, 192, 222, { angle, closeup: 'bust', fast: true });

test('Every face, hair, outfit, pigment, and bracelet has a visible effect', () => {
  for (const [field, n] of Object.entries({
    face: 3, hair: 4, robe: 3, color: robeColors.length, skin: skinColors.length, beads: 3,
  })) {
    const samples = new Set();
    for (let value = 0; value < n; value++) samples.add(digest(frame({ [field]: value })));
    assert.equal(samples.size, n, field);
  }
  assert.deepEqual(normalizeAppearance({ color: 7, beads: -1, hair: 2.7, face: '1' }), normalizeAppearance());
});

test('The head is a continuous sculpted surface, with finite geometry at each resolution', () => {
  const profile = normalizeAppearance({ face: 2, hair: 2 });
  for (const detail of [0, 1, 2]) {
    const mesh = portraitMesh(profile, detail, palette(profile).skin);
    const [face] = mesh;
    for (const { centers, columns, vertices } of mesh) {
      assert.equal(vertices.length, centers.length * columns * 6);
      assert.ok(vertices.every(Number.isFinite));
    }
    if (detail === 2) assert.ok(face.centers.length * face.columns >= 36000);
  }
  const front = digest(frame(profile, 0));
  assert.notEqual(front, digest(frame(profile, Math.PI)));
  assert.notEqual(front, digest(frame(profile, Math.PI / 2)));
  assert.equal(front, digest(frame(profile, 0)));
});

test('Editing a draft leaves the saved bow and cushion alone, and clearing restores the guest', () => {
  const capture = () => [
    digest(devoteeFrame(0, 128)), digest(devoteeFrame(0.5, 128, true)),
    digest(devoteeFrame(0.235, 128, false, true)),
  ];
  const guest = capture();
  try {
    const selected = normalizeAppearance({ color: 3, hair: 2, beads: 2 });
    setVisitor(selected);
    const saved = capture();
    for (const [i, hash] of guest.entries()) assert.notEqual(saved[i], hash);
    selected.color = 4;
    frame(selected);
    assert.deepEqual(capture(), saved);
    setVisitor(selected);
    for (const [i, hash] of capture().entries()) assert.notEqual(saved[i], hash);
  } finally {
    setVisitor(null);
  }
  assert.deepEqual(capture(), guest);
});

test('Full views retain the feet and hair throughout a bow on a compact phone canvas', () => {
  const profile = { robe: 1, face: 2, hair: 3 };
  let standing;
  for (const progress of [0, 0.12, 0.24, 0.34, 0.45, 0.56, 0.74, 0.91, 1]) {
    const frame = visitorFrame(profile, 144, 224, { angle: 1.24, progress, fast: true });
    const { pixels, w, h } = frame;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (!pixels[i + 3]) continue;
      count++;
      const x = (i / 4) % w, y = Math.floor(i / 4 / w);
      assert.ok(x > 0 && x < w - 1 && y > 0 && y < h - 1, String([x, y, progress]));
    }
    assert.ok(count > 900);
    if (progress === 0) standing = digest(frame);
    if (progress === 1) assert.equal(standing, digest(frame));
  }
});
