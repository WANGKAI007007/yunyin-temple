import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import {
  chooseLocale,
  loadContent,
  nextLamp,
  plan,
  selection,
  validateLocale,
  validateSettings,
  validateTags,
} from '../web/content.js';
const read = async (path) =>
  JSON.parse(await readFile(new URL('../web/' + path, import.meta.url), 'utf8'));
const tags = await read('locales/index.json');
const { available, settings, errors } = await loadContent(read);

test('Every registered locale is complete and every language file is registered', async () => {
  assert.deepEqual(errors, []);
  assert.deepEqual(Object.keys(available), tags);
  const disk = (await readdir(new URL('../web/locales/', import.meta.url))).filter(
    (file) => file.endsWith('.json') && file !== 'index.json'
  );
  assert.deepEqual(disk.sort(), tags.map((tag) => tag + '.json').sort());
});
test('A malformed translation cannot stop the other languages', async () => {
  const { available, errors } = await loadContent((path) =>
    path === 'locales/ja.json' ? {} : read(path)
  );
  assert.equal(errors[0].tag, 'ja');
  assert.equal(available.ja, undefined);
  assert.ok(available.en);
});
test('Display language uses URL then saved language then configured default', () => {
  assert.equal(chooseLocale(tags, 'en', 'ja', 'th'), 'ja');
  assert.equal(chooseLocale(tags, 'en', 'missing', 'th'), 'th');
  assert.equal(chooseLocale(tags, 'en', undefined, 'missing'), 'en');
  assert.equal(chooseLocale(['en'], 'th', 'invalid', null), 'en');
});
test('Invalid language paths, duplicates, markup and overlong wishes are rejected', () => {
  for (const invalid of [['../en'], ['en', 'en'], ['zh-hans'], []])
    assert.throws(() => validateTags(invalid));
  for (const text of ['<img>', 'bad"attribute', 'a&b', '']) {
    const copy = structuredClone(available.en);
    copy.ritual.placeholder = text;
    assert.throws(() => validateLocale(copy, 'en'));
  }
  const copy = structuredClone(available.en);
  copy.ritual.wishes = ['x'.repeat(121)];
  assert.throws(() => validateLocale(copy, 'en'));
});
test('Community settings require valid amounts, offerings, a language and a bow count', () => {
  assert.doesNotThrow(() => validateSettings(settings, tags));
  for (const patch of [
    { bowCount: 0 },
    { bowCount: 10 },
    { bowCount: 1.1 },
    { showSimulatedCheckout: 'false' },
    { initialOfferings: ['bogus'] },
    { initialOfferings: ['oil', 'oil'] },
    { demoAmounts: { incense: 0, oil: 6, flower: 9 } },
    { defaultLocale: 'missing' },
    { gateway: 'unknown' },
  ]) {
    assert.throws(() => validateSettings({ ...settings, ...patch }, tags));
  }
  assert.deepEqual(selection({ ...settings, initialOfferings: ['oil'] }), [false, true, false]);
});
for (let mask = 0; mask < 8; mask++) {
  test('Offering combination ' + mask + ' has a free route and the right amount', () => {
    const on = [1, 2, 4].map((bit) => Boolean(mask & bit));
    const demo = {
      ...settings,
      showSimulatedCheckout: true,
      demoAmounts: { incense: 3, oil: 6, flower: 9 },
    };
    const route = plan(demo, on);
    assert.equal(route.amount, [0, 3, 6, 9, 9, 12, 15, 18][mask]);
    assert.equal(route.checkout, mask !== 0);
    assert.deepEqual(
      route.steps,
      [0, 1, 2, 3, 4].filter((i) => i >= 3 || on[i])
    );
    assert.deepEqual(plan({ ...demo, showSimulatedCheckout: false }, on), { ...route, checkout: false });
  });
}
test('Two lamps can be lit in either order, with no double counting', () => {
  assert.equal(nextLamp(0, 2), 2);
  assert.equal(nextLamp(2, 2), 2);
  assert.equal(nextLamp(2, 1), 3);
  assert.equal(nextLamp(1, 2), 3);
  assert.equal(nextLamp(nextLamp(0)), 3);
});
