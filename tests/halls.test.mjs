import test from 'node:test';
import assert from 'node:assert/strict';
import { halls } from '../web/halls.js';
import { shrines } from '../web/precinct.js';

// Collect the actual placements without creating a WebGL context.
function layout(t) {
  const noop = () => {};
  const brush = {
    save: noop,
    restore: noop,
    translate: noop,
    arc: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    stroke: noop,
    strokeRect: noop,
    fill: noop,
    fillRect: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
  };
  const sheet = { getContext: () => brush };
  globalThis.document = { createElement: () => sheet };
  t.after(() => delete globalThis.document);
  const figures = new Map(),
    plaques = [],
    tiles = new Set(),
    gilding = [],
    boxes = [],
    columns = [];
  let current;
  function record(...args) {
    assert.equal(current, 'courts');
    assert.ok(args.every(Number.isFinite));
  }
  halls({
    batch: (key) => {
      current = key;
    },
    box: (...a) => {
      record(...a);
      boxes.push(a);
    },
    cyl: (...a) => {
      record(...a);
      columns.push(a);
    },
    halo: record,
    orb: record,
    roof: record,
    figure: (id) => id,
    prop: (id, ...a) => {
      record(...a);
      assert.ok(!figures.has(id));
      figures.set(id, a);
    },
    plaque: (name, ...a) => {
      record(...a);
      plaques.push(name);
      current = 'static';
    },
    mesh: (point, u, v, colour, tag) => {
      for (let j = 0; j <= v; j++)
        for (let i = 0; i <= u; i++) {
          const position = point(i / u, j / v);
          record(...position);
          if (tag === 3) gilding.push(position);
        }
    },
    put: (face, ...a) => {
      assert.equal(current, sheet);
      assert.ok(a.every(Number.isFinite));
      tiles.add(face);
    },
  });
  return { figures, plaques, tiles, boxes, columns, sheet, gilding };
}

test('Each hall has its own image and the four guardians face across the passage', (t) => {
  const { figures, plaques } = layout(t);
  assert.deepEqual(plaques, ['弥勒殿', '雨花殿', '药师殿', '观音殿', '藏经阁', '后山禅院']);
  assert.equal(figures.size, 9);
  for (const { id, x, y, z } of shrines) {
    if (id !== 'kings') {
      assert.deepEqual(figures.get(id), [x, y + 0.2, z - 1.8, 1, 0, 3]);
    } else {
      for (let i = 0; i < 4; i++) {
        const s = i < 2 ? -1 : 1;
        assert.deepEqual(figures.get('king' + i), [
          x + s * 5.05,
          y + 0.44,
          z + (i % 2 ? -2.25 : 2.25),
          1,
          (-s * Math.PI) / 2,
          3,
        ]);
      }
    }
  }
});

test('Altar, burner and two wicks match the dynamic offering positions on each terrace', (t) => {
  const { boxes, columns } = layout(t);
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  for (const { id, x, y, z } of shrines) {
    if (id === 'kings') continue;
    assert.ok(
      boxes.some(([u, v, w, , h]) => u === x && near(v + h / 2, y + 1.18) && near(w, z + 0.25)),
      id
    );
    assert.ok(
      columns.some(([u, v, w]) => u === x && near(v, y + 1.45) && near(w, z + 0.28)),
      id
    );
    for (const side of [-1, 1]) {
      assert.ok(
        columns.some(
          ([u, v, w, , h]) => near(u, x + side * 0.88) && near(v + h / 2, y + 1.49) && near(w, z + 0.28)
        ),
        id
      );
    }
  }
});

test('Walls and columns leave a clear approach and two walk-through aisles', (t) => {
  const { boxes, columns } = layout(t);
  const solids = [...boxes, ...columns.map(([x, y, z, r, h]) => [x, y, z, r * 2, h, r * 2])];
  for (const { id, x, y, z } of shrines) {
    for (const lane of [-3.6, 0, 3.6]) {
      const start = z + (lane === 0 && id !== 'kings' ? 1.25 : -6);
      const hit = solids.find(
        ([a, b, c, w, h, d]) =>
          Math.abs(x + lane - a) < w / 2 + 0.22 &&
          b + h / 2 > y + 0.5 &&
          b - h / 2 < y + 2.2 &&
          c + d / 2 > start &&
          c - d / 2 < z + 6
      );
      assert.equal(hit, undefined, id + ' lane ' + lane);
    }
  }
});

test('Screens and carved trim share one 1024px texture with inset UVs', (t) => {
  const { sheet, tiles } = layout(t);
  assert.equal(sheet.width, 1024);
  assert.equal(sheet.height, 1024);
  assert.equal(tiles.size, 16);
  for (const face of tiles) {
    assert.ok(face.attributes.uv.array.every((v) => v > 0 && v < 1));
    assert.equal(face.index.array.length, 6);
  }
});

test('The east lintel has raised carving, and all carved doorways retain headroom', (t) => {
  const { gilding } = layout(t);
  const east = gilding.filter(([, , z]) => Math.abs(z - 70) < 2.3);
  assert.ok(east.every(([, y]) => y > 2.3));
  const petals = east.filter(([, y, z]) => Math.abs(z - 70) < 0.12 && y > 3 && y < 3.3).map(([x]) => x);
  assert.ok(Math.max(...petals) - Math.min(...petals) > 0.035);
  for (const { id, x, y, z } of shrines) {
    for (const side of [-1, 1]) {
      const trim = gilding.filter(
        ([u, , w]) => Math.abs(w - z - side * 4.7) < 0.39 && Math.abs(u - x) < 3.4
      );
      assert.ok(trim.length > 0 && trim.every(([, v]) => v - y > 2.3), id);
      for (const sign of [-1, 1])
        assert.ok(
          trim.some(([u]) => (u - x) * sign > 1),
          id
        );
    }
  }
  assert.ok(gilding.length < 15000, 'Keep relief detail within the mobile vertex budget');
});
