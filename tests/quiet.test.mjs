import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { quietWords } from '../web/quiet-words.js';
import { minuteClock, breathPhase, roomToken, stepBead } from '../web/quiet.js';
import { text } from '../web/copybook.js';
import { loadMesh, raster } from '../web/sculpture.js';
import { makeServer } from '../scripts/serve.mjs';

const file = (name, encoding) => readFile(new URL('../web/' + name, import.meta.url), encoding);

test('The five quiet hall dictionaries have complete entries and a 52-line Chinese copybook', () => {
  assert.deepEqual(Object.keys(quietWords).sort(), ['en', 'ja', 'th', 'zh-Hans', 'zh-Hant']);
  for (const dictionary of Object.values(quietWords)) {
    for (const value of Object.values(dictionary)) assert.ok(value.trim().length);
  }
  assert.equal(text.length, 52 * 5);
  assert.match(text, /^观自在菩萨\p{Script=Han}+菩提萨婆诃$/u);
});

test('The 108th bead completes a round and a new gesture starts another', () => {
  let n = 0;
  for (let i = 1; i <= 216; i++) {
    n = stepBead(n);
    assert.equal(n, i > 108 ? i - 108 : i);
  }
});

test('Countdown rounds up, stops at zero and the breathing ring follows a 10-second period', () => {
  assert.deepEqual([600000, 59999, 1, 0, -1].map(minuteClock), [
    '10:00',
    '01:00',
    '00:01',
    '00:00',
    '00:00',
  ]);
  assert.equal(breathPhase(4999).inhaling, true);
  assert.equal(breathPhase(5000).inhaling, false);
  assert.equal(breathPhase(5000).scale, 1);
  assert.deepEqual(breathPhase(1), breathPhase(30001));
});

test('Static hosts never announce a room. Only the Node host advertises anonymous seats', async (t) => {
  assert.doesNotMatch(await file('index.html', 'utf8'), /data-sitting-room/);
  const server = await makeServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;
  const html = await (await fetch(root)).text();
  assert.match(html, /<html data-sitting-room /);
  assert.match(roomToken(), /^[0-9a-f]{32}$/);
  const body = await (await fetch(root + '/api/sitting')).json();
  assert.deepEqual(body.seats, []);
});

test('The scan has valid indices, genuine depth, distinct angle and lighting, and a fallback', async () => {
  const binary = await file('icon.bin');
  const bytes = binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.length);
  assert.throws(() => loadMesh(bytes.slice(0, -1)), /Incomplete/);
  const mesh = loadMesh(bytes);
  assert.equal(mesh.n, 34783);
  assert.equal(mesh.index.length / 3, 69568);
  assert.ok(mesh.index.every((i) => i < mesh.n));
  const depth = mesh.p.filter((_, i) => i % 7 === 2);
  assert.ok(Math.max(...depth) - Math.min(...depth) > 0.2);
  const front = raster(mesh, 140);
  const side = raster(mesh, 140, Math.PI / 2);
  const dark = raster(mesh, 140, 0, 0, true);
  const visible = (a) => a.filter((v, i) => i % 4 === 3 && v === 255).length;
  assert.ok(visible(front) > 2000);
  assert.ok(visible(side) > 1000);
  assert.ok(visible(front) !== visible(side));
  assert.equal(visible(front), visible(dark));
  assert.ok(front.some((x, i) => x !== dark[i]));
  for (const name of ['hall.webp', 'icon.webp'])
    assert.equal((await file(name)).toString('ascii', 8, 12), 'WEBP');
});

test('Upstream credits and both MIT license texts ship with the visitor bundle', async () => {
  const credit = await file('CREDITS.txt', 'utf8');
  assert.match(credit, /Minneapolis Institute of Art, CC0/);
  for (const origin of ['sansa', 'kongshan']) {
    const name = 'LICENSE-' + origin + '.txt';
    assert.ok(credit.includes(name));
    const license = await file(name, 'utf8');
    assert.match(license, /Permission is hereby granted/i);
    assert.match(license, /Copyright \(c\) 2026/);
  }
});
