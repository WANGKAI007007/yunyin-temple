import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Release number is identical in package, both landing pages and newest changelog entry', async () => {
  const load = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
  const { version } = JSON.parse(await load('package.json'));
  for (const path of ['README.md','README.en.md']) {
    assert.equal((await load(path)).match(/\*\*([\d.]+[-\w.]+)\*\*/)?.[1], version, path);
  }
  assert.equal((await load('CHANGELOG.md')).match(/^## (\S+)/m)?.[1], version);
});
