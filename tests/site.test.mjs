import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { makeServer, publicFiles } from '../scripts/serve.mjs';
import { walkable } from '../web/visit.js';
import { views } from '../web/positions.js';
import { build } from '../web/world.js';
import { useBakedShading } from '../web/scene-settings.js';
const root = new URL('../', import.meta.url);

test('App entry, local imports, third-party notices and self-hosted assets', async () => {
  const files = await publicFiles();
  for (const key of [
    'index.html',
    'LICENSE.txt',
    'LICENSE-three.txt',
    'LICENSE-font.txt',
    'three.module.js',
    'ma.ttf',
    'settings.json',
    'lotus.svg',
    'start.js',
    'journey.css',
    'temple.css',
  ])
    assert(files.has(key), key);
  assert.equal(
    await readFile(files.get('LICENSE.txt'), 'utf8'),
    await readFile(new URL('LICENSE', root), 'utf8')
  );
  for (const [name, file] of files) {
    if (!name.endsWith('.js') || name === 'three.module.js') continue;
    const text = await readFile(file, 'utf8');
    execFileSync(process.execPath, ['--check', file]);
    for (const [, path] of text.matchAll(/(?:from\s*|import\(\s*)['"]\.\/([^'"]+\.js)['"]/g))
      assert(files.has(path), name + ' imports ' + path);
  }
});
test('HTTP preview serves web/ only, with JS and JSON MIME types', async (t) => {
  const app = await makeServer();
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const root = 'http://127.0.0.1:' + app.address().port;
  for (const [file, type] of [
    ['/', 'text/html'],
    ['/start.js', 'text/javascript'],
    ['/locales/en.json', 'application/json'],
    ['/pano/100a.webp', 'image/webp'],
  ]) {
    const r = await fetch(root + file);
    assert.equal(r.status, 200);
    assert.ok(r.headers.get('content-type').includes(type));
    await r.arrayBuffer();
  }
  assert.equal((await fetch(root + '/package.json')).status, 404);
  assert.equal((await fetch(root + '/scripts/serve.mjs')).status, 404);
  assert.equal((await fetch(root + '/', { method: 'POST' })).status, 405);
});
test('The bridge leads into the hall without walking into the pond or altar', () => {
  for (let z = 24; z >= -3; z -= 0.125) assert(walkable(0, z), 'route at z=' + z);
  assert(!walkable(8, 14));
  assert(!walkable(0, -5.69));
  for (const [i, [x, , z]] of views.entries()) if (i !== 4) assert(walkable(x, z), 'spawn ' + i);
});
test('All day/night cube faces and the two alternate altar faces are present', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('scripts/regenerate.mjs', root)), '--check']);
});
test('Geometry is complete, indices are valid and baked shading fits the mesh', async (t) => {
  // Only 2D texture painting is stubbed. The geometry builders run in full.
  const noop = () => {};
  const ctx = {
    arc: noop,
    beginPath: noop,
    fill: noop,
    fillRect: noop,
    lineTo: noop,
    moveTo: noop,
    restore: noop,
    save: noop,
    stroke: noop,
    translate: noop,
    fillText: noop,
    strokeRect: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => delete globalThis.document);
  const shade = useBakedShading ? await readFile(new URL('web/bounce.bin', root)) : null;
  const batches = build(shade);
  assert.ok(batches.some((b) => b.key === 'static'));
  for (const { pack, idx, key } of batches) {
    assert.equal(pack.length % 12, 0);
    const vertices = pack.length / 12;
    if (key === 'static' && shade) assert.equal(vertices, shade.length);
    assert.ok(vertices > 0 && idx.length > 0);
    assert.equal(idx.length % 3, 0);
    assert.ok(pack.every(Number.isFinite), key + ' data');
    assert.ok(
      idx.every((i) => i < vertices),
      key + ' indices'
    );
  }
});
