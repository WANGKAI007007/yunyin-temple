import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { directions, archive } from '../scripts/capture-plan.mjs';
import { extension } from '../scripts/route-plan.mjs';
import { stations } from '../web/precinct.js';

test('The extended capture plan covers both full cubes and all outdoor masks, with correct views', () => {
  const jobs = extension();
  const byName = new Map(jobs.map((job) => [job.name, job]));
  assert.equal(byName.size, jobs.length);
  const outdoor = [7, 11, 16, 17, 18, 19, 20, 21, 22];
  for (let id = 7; id < stations.length; id++) {
    const [x, y, z] = stations[id];
    for (const [face, [yaw, pitch]] of directions.entries()) {
      for (const night of [0, 1]) {
        const name = 'route/r' + id + night + face + '.webp';
        const job = byName.get(name);
        assert.equal(job.night, night, name);
        assert.deepEqual(job.camera, { x, y, z, yaw, pitch, fov: 90, gifts: [0, 0, 0, 0] }, name);
      }
      const mask = byName.get('route/m' + id + '-' + face + '.webp');
      assert.equal(!!mask, outdoor.includes(id));
      if (mask) {
        assert.equal(mask.night, 0);
        assert.equal(mask.camera.seasonIndex, 5);
      }
    }
  }
  for (const badPath of ['route/../r700.webp', 'route/r726.webp', 'route/m12-0.webp']) {
    assert.throws(() => archive(new Map([[badPath, Uint8Array.of(1)]])), /Invalid panorama/);
  }
});

test(
  'Local capture server serves all imported modules and the fonts and sculpture',
  { timeout: 15000 },
  async (t) => {
    const server = spawn(process.execPath, [
      fileURLToPath(new URL('../scripts/regenerate.mjs', import.meta.url)),
    ]);
    t.after(() => server.kill());
    const [line] = await once(server.stdout, 'data');
    const url = String(line).match(/http:\/\/127\.0\.0\.1:\d+\//)[0];
    async function read(path, type) {
      const response = await fetch(new URL(path, url));
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('content-type').split(';')[0], type, path);
      return response;
    }
    const html = await (await read('/', 'text/html')).text();
    assert.ok(html.includes('/scripts/capture-browser.mjs'));
    const modules = new Set(['/scripts/capture-browser.mjs']);
    for (const path of modules) {
      const code = await (await read(path, 'text/javascript')).text();
      for (const [, rel] of code.matchAll(/(?:from\s*|import\(\s*)['"](\.{1,2}\/[^'"]+\.m?js)['"]/g))
        modules.add(new URL(rel, new URL(path, url)).pathname);
    }
    assert.ok(modules.has('/web/mountain.js') && modules.has('/web/precinct.js'));
    for (const [file, type] of [
      ['ma.ttf', 'font/ttf'],
      ['plaques.otf', 'font/otf'],
      ['icon.bin', 'application/octet-stream'],
      ['bounce.bin', 'application/octet-stream'],
      ['light.bin', 'application/octet-stream'],
    ]) {
      const body = await (await read('/web/' + file, type)).arrayBuffer();
      assert.ok(body.byteLength > 0);
    }
    assert.equal((await fetch(url + 'package.json')).status, 404);
  }
);
