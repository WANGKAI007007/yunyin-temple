import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadContent } from '../web/content.js';
import { guardianPose } from '../web/guardian-views.js';
import { withDeadline } from '../web/visit.js';

const read = (file) => readFile(new URL('../web/' + file, import.meta.url), 'utf8');

test('Entry and guardian views work on WebViews without Object.hasOwn', async () => {
  const original = Object.hasOwn;
  try {
    Object.hasOwn = undefined;
    const { available, errors } = await loadContent(async (file) => JSON.parse(await read(file)));
    assert.ok(available['zh-Hans']);
    assert.equal(errors.length, 0);
    assert.equal(guardianPose('king0', 0).length, 7);
    assert.equal(guardianPose('constructor', 0), null);
  } finally {
    Object.hasOwn = original;
  }
});

test('A pending scene times out, a retry can load, and a late result cannot overwrite it', async () => {
  let complete;
  const slow = new Promise((resolve) => (complete = resolve));
  const frames = [];
  await assert.rejects(
    withDeadline(slow, 12).then((x) => frames.push(x)),
    /timed out/
  );
  frames.push(await withDeadline(Promise.resolve('panorama'), 100));
  complete('late');
  await slow;
  assert.deepEqual(frames, ['panorama']);
  await assert.rejects(withDeadline(Promise.reject(Error('offline')), 100), /offline/);
});

test('If scripts fail the start page still offers a panorama, a gallery and a retry', async () => {
  const page = await read('index.html');
  const boot = page.slice(page.indexOf('<div id="boot">'));
  assert.match(boot, /id="light-entry" href="\?start=gate&amp;view=panorama"/);
  assert.match(boot, /href="\.\/portraits\.html"/);
  assert.match(boot, /id="reload-entry"/);
});
