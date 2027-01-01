import test from 'node:test';
import assert from 'node:assert/strict';
import { initialSky, skies, skyText } from '../web/climate.js';
import { weatherPixel } from '../web/panorama.js';
import { masks, archive } from '../scripts/capture-plan.mjs';
import { views } from '../web/positions.js';
import { makeServer } from '../scripts/serve.mjs';
import { once } from 'node:events';

test('URL overrides preference, unknown seasons fall back safely and all 5 translations fit', () => {
  assert.equal(initialSky('winter', 'summer'), 'winter');
  assert.equal(initialSky('x', 'summer'), 'summer');
  assert.equal(initialSky('constructor', 'invalid'), 'spring');
  assert.equal(skies.length, 5);
  assert.deepEqual(Object.keys(skyText).sort(), ['en', 'ja', 'th', 'zh-Hans', 'zh-Hant']);
  for (const row of Object.values(skyText)) {
    assert.equal(row.length, 9);
    assert.equal(new Set(row.slice(1, 6)).size, 5);
    assert.ok(row.every((s) => s.length));
  }
});
test('Colour changes are local to the designated material, with separate snowy night levels', () => {
  const src = 0xffa4a2d9;
  const red = (rgb) => rgb & 255,
    green = (rgb) => (rgb >> 8) & 255;
  for (let i = 0; i < 5; i++) {
    assert.equal(weatherPixel(src, 0xff000000, i, false) >>> 0, src);
    if (i < 2) assert.equal(weatherPixel(src, 255, i, false) >>> 0, src);
  }
  const leaf = weatherPixel(src, 255, 2, false),
    maple = weatherPixel(src, 255, 3, false);
  assert.ok(red(leaf) < green(leaf));
  assert.ok(red(maple) > green(maple));
  const slate = 0xff342e28;
  for (const surface of [0xff00, 0xff0000]) {
    const snow = weatherPixel(slate, surface, 4, false),
      night = weatherPixel(slate, surface, 4, true);
    assert.ok(red(snow) > red(night) && red(night) > red(slate));
    assert.equal(weatherPixel(slate, surface, 3, false) >>> 0, slate);
  }
});
test('One mask per outdoor face, shared between day and night, never in the hall', () => {
  const jobs = masks(views);
  assert.equal(new Set(jobs.map((j) => j.name)).size, 36);
  for (const job of jobs) {
    assert.ok(job.id !== 1 && !job.night && job.side === 768 && job.camera.seasonIndex === 5);
  }
  assert.throws(() => archive(new Map([['mask../01.webp', new Uint8Array(1)]])));
});
test('The source server delivers local audio and a real canopy mask with the correct media types', async (t) => {
  const server = await makeServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  for (const path of ['audio/drum.mp3', 'audio/gong.mp3', 'audio/rain.mp3', 'masks/00.webp']) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/' + path);
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get('content-type'),
      path.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp'
    );
    assert.ok((await response.arrayBuffer()).byteLength > 4096);
  }
});
