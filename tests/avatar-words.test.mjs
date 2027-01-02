import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { avatarWords } from '../web/avatar-words.js';
import { validAvatar } from '../web/identity-rules.js';
import { normalizeAppearance } from '../web/visitor-figure.js';

test('The five built-in avatar translations have matching plain text and distinct option labels', async () => {
  const registered = JSON.parse(await readFile(new URL('../web/locales/index.json', import.meta.url)));
  const labels = Object.keys(avatarWords.en).sort();
  for (const lang of ['zh-Hans', 'zh-Hant', 'en', 'ja', 'th']) {
    assert(registered.includes(lang));
    const words = avatarWords[lang];
    assert.deepEqual(Object.keys(words).sort(), labels, lang);
    const { options, ...copy } = words;
    for (const line of [...Object.values(copy), ...Object.values(options).flat()]) {
      assert.equal(typeof line, 'string', lang);
      assert(line.trim() && !/[<>]/.test(line), lang);
    }
    for (const list of Object.values(options)) assert.equal(new Set(list).size, list.length);
  }
});

test('Every translated avatar choice maps to a renderable, savable preset', () => {
  const defaults = normalizeAppearance();
  for (const { options } of Object.values(avatarWords)) {
    assert.deepEqual(Object.keys(options).sort(), Object.keys(defaults).sort());
    for (const [field, names] of Object.entries(options)) {
      for (const index of names.keys()) {
        const choice = { ...defaults, [field]: index };
        assert(validAvatar(choice));
        assert.deepEqual(normalizeAppearance(choice), choice);
      }
      assert(!validAvatar({ ...defaults, [field]: names.length }), field + ' is missing a choice');
    }
  }
});

test('Only the complete Beta 23 and Beta 24 preset records are accepted', () => {
  const old = { face: 1, hair: 1, robe: 0, color: 5, skin: 2, beads: 0 };
  const current = normalizeAppearance(old);
  assert(validAvatar(old));
  assert.deepEqual(current, { ...old, age: 0, build: 1, trim: 0 });
  assert(validAvatar(current));
  for (const key of Object.keys(current)) {
    const partial = { ...current };
    delete partial[key];
    assert(!validAvatar(partial));
    assert(!validAvatar({ ...partial, unexpected: 0 }));
    for (const bad of [-1, false, null, '0', 1.5, NaN, Infinity, avatarWords.en.options[key].length]) {
      assert(!validAvatar({ ...current, [key]: bad }));
    }
  }
  const size = Object.values(avatarWords.en.options).reduce((total, items) => total * items.length, 1);
  assert.equal(size, 69984);
});
