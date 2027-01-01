import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from '../web/world.js';
import { lightField, mapHeight, mapWidth, surfaceField } from '../web/surfaces.js';
import { validateLocale } from '../web/content.js';

const bytes = (name) => readFile(new URL('../web/' + name, import.meta.url));

test('Built-in light map fits the actual halls and terrain including the retreat scan', async (t) => {
  const ctx = new Proxy({}, { get: () => () => ctx });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => delete globalThis.document);
  const scan = await bytes('icon.bin'),
    light = await bytes('light.bin');
  const groups = build(null, scan.buffer.slice(scan.byteOffset, scan.byteOffset + scan.byteLength));
  const courts = groups.find((b) => b.key === 'courts');
  const ids = [];
  for (let i = 11; i < courts.pack.length; i += 12) ids.push(courts.pack[i]);
  const map = lightField(light, groups);
  assert.equal(map.length, mapHeight * mapWidth * 4);
  const point = (x, z) => map[4 * (Math.floor(z * 10 + 768) * 512 + Math.floor(x * 10 + 256))];
  // The deck under the altar is occluded. The front court is open.
  assert.ok(point(0, 56.25) < point(0, 65));
  let shaded = 0;
  for (let i = 0; i < ids.length; i++) {
    const raw = courts.pack[i * 12 + 11];
    assert.equal(Math.trunc(raw + 0.1), ids[i]);
    if (raw > ids[i] + 0.05) shaded++;
  }
  assert.ok(shaded > 40000);
  assert.deepEqual(lightField(light, groups), map);
});
test('A stale or incomplete bake cannot alter another mesh or throw during loading', async () => {
  const pack = new Float32Array(24);
  pack[11] = 3;
  const groups = [
    { key: 'courts', pack },
    { key: 'land', pack },
  ];
  for (const data of [null, new Uint8Array(2), new Uint8Array(72), await bytes('light.bin')]) {
    assert.equal(lightField(data, groups), null);
    assert.equal(pack[11], 3);
  }
});
test('The tileable material field is deterministic, nonconstant and power of two', () => {
  const tex = surfaceField();
  assert.deepEqual(tex, surfaceField());
  assert.equal(tex.length, 256 * 256 * 4);
  for (let j = 0; j < 4; j++) {
    const levels = new Set();
    for (let i = j; i < tex.length; i += 4) levels.add(tex[i]);
    assert.ok(levels.size > 120);
  }
});
test('Viewing mode is translated and old language packs without its keys remain valid', async () => {
  for (const l of ['en', 'zh-Hans', 'zh-Hant', 'ja', 'th']) {
    const locale = JSON.parse(await bytes('locales/' + l + '.json'));
    assert.ok(locale.tour.observe && locale.tour.restoreUI);
    validateLocale(locale, l);
    delete locale.tour.observe;
    delete locale.tour.restoreUI;
    validateLocale(locale, l);
  }
});
