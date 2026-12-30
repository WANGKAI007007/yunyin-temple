import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, cp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeZip } from '../scripts/zip.mjs';
import { loadContent } from '../web/content.js';

test('Generate a locale in a separate copy and prevent overwriting it', async (t) => {
  const tmp = await mkdtemp(join(tmpdir(), 'temple-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));
  const read = async (f) => JSON.parse(await readFile(join(tmp, 'web', f), 'utf8'));
  await mkdir(join(tmp, 'web'));
  await mkdir(join(tmp, 'scripts'));
  for (const f of [
    'package.json',
    'web/settings.json',
    'web/content.js',
    'web/locales',
    'scripts/new-locale.mjs',
  ]) {
    await cp(new URL('../' + f, import.meta.url), join(tmp, f), { recursive: true });
  }
  const run = (tag) =>
    execFileSync(process.execPath, ['scripts/new-locale.mjs', tag, 'en', 'Français', 'FR'], {
      cwd: tmp,
      stdio: 'pipe',
    });
  const tag = (await read('locales/index.json')).includes('fr') ? 'fr-CA' : 'fr';
  run(tag);
  const { available, errors } = await loadContent(read);
  assert.deepEqual(errors, []);
  assert.equal(available[tag].tour.name, 'Français');
  assert.throws(() => run(tag));
  assert.equal((await read('locales/index.json')).filter((t) => t === tag).length, 1);
});
test('The release writer rejects paths outside the project and empty archives', () => {
  assert.throws(() => makeZip(new Map()));
  for (const path of ['../extra.js', '/tmp/extra.js', '.git/config', 'data/.env'])
    assert.throws(() => makeZip(new Map([[path, new Uint8Array(1)]])));
});
