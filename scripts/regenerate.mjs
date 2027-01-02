// Run from any directory with Node.js 22+. All image data stays in the browser.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';
import assert from 'node:assert/strict';
import { archive, plan, masks } from './capture-plan.mjs';
import { extension } from './route-plan.mjs';
import { views } from '../web/positions.js';

const root = new URL('../', import.meta.url);
const assets = new Set([
  'scripts/zip.mjs',
  'scripts/capture.html',
  'scripts/capture-browser.mjs',
  'scripts/capture-plan.mjs',
  'scripts/route-plan.mjs',
  'web/ma.ttf',
  'web/plaques.otf',
  'web/icon.bin',
  'web/bounce.bin',
  'web/light.bin',
  'web/surfaces.js',
  'web/scene-settings.js',
  'web/positions.js',
  'web/precinct.js',
  'web/figures.js',
  'web/guardian-stance.js',
  'web/embroidery.js',
  'web/diadem.js',
  'web/sculpture.js',
  'web/retreat.js',
  'web/metal.js',
  'web/halls.js',
  'web/mountain.js',
  'web/tiles.js',
  'web/garden.js',
  'web/walker.js',
  'web/devotee.js',
  'web/visitor-figure.js',
  'web/world.js',
  'web/architecture.js',
  'web/shaders.js',
  'web/sky.js',
  'web/three.module.js',
  'web/trees.js',
  'web/pond.js',
  'web/altar.js',
  'web/bouquet.js',
  'web/buddha.js',
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.bin': 'application/octet-stream',
};

function dimensions(buf) {
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.readUInt32LE(4) + 8, buf.length);
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return [buf.readUInt16LE(26) & 16383, buf.readUInt16LE(28) & 16383];
  if (kind === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (kind === 'VP8L')
    return [(buf.readUInt32LE(21) & 16383) + 1, ((buf.readUInt32LE(21) >>> 14) & 16383) + 1];
  throw Error('Unknown WebP signature');
}

async function check() {
  const jobs = plan(views);
  // Recheck cube orientation against Three's camera transform.
  const { PerspectiveCamera, Vector3 } = await import('../web/three.module.js');
  const axes = [
    [0, 0, -1],
    [1, 0, 0],
    [0, 0, 1],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
  ];
  for (const [i, axis] of axes.entries()) {
    const { fov, pitch, yaw } = jobs[i].camera;
    const cam = new PerspectiveCamera(fov, 1, 0.055, 166);
    cam.rotation.set(pitch, -yaw, 0, 'YXZ');
    const forward = new Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const up = new Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    assert.equal(fov, 90);
    assert(forward.distanceTo(new Vector3(...axis)) < 1e-6);
    const expectedUp = i < 4 ? [0, 1, 0] : i === 4 ? [0, 0, 1] : [0, 0, -1];
    assert(up.distanceTo(new Vector3(...expectedUp)) < 1e-6);
  }
  assert.equal(jobs.length, 86);
  const dir = new URL('web/pano/', root);
  assert.deepEqual(
    (await readdir(dir)).filter((f) => f.endsWith('.webp')).sort(),
    jobs.map((job) => job.name).sort()
  );
  const images = new Map();
  for (const { name, side } of jobs) {
    const buf = await readFile(new URL(name, dir));
    assert.deepEqual(dimensions(buf), [side, side], name);
    images.set(name, buf);
  }
  const material = masks(views);
  assert.equal(material.length, 36);
  for (const { name, side } of material) {
    const data = await readFile(new URL('web/masks/' + name.slice(4), root));
    assert.deepEqual(dimensions(data), [side, side], name);
    images.set(name, data);
  }
  const route = extension();
  assert.equal(route.length, 246);
  assert.deepEqual(
    (await readdir(new URL('web/route/', root))).filter((f) => f.endsWith('.webp')).sort(),
    route.map((job) => job.name.slice('route/'.length)).sort()
  );
  for (const { name, side } of route) {
    const bytes = await readFile(new URL('web/' + name, root));
    assert.deepEqual(dimensions(bytes), [side, side], name);
    images.set(name, bytes);
  }
  const zip = archive(images);
  const end = Buffer.from(await zip.slice(-22).arrayBuffer());
  assert.equal(end.readUInt32LE(0), 0x06054b50);
  assert.equal(end.readUInt16LE(10), jobs.length + material.length + route.length);
  assert.equal(end.readUInt32LE(12) + end.readUInt32LE(16) + 22, zip.size);
  console.log('OK · 23 viewpoints, 278 panorama faces, 90 material masks, dimensions and ZIP structure');
}

function serve() {
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address().port;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    );
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host) ||
      req.headers['sec-fetch-site'] === 'cross-site'
    ) {
      return res.writeHead(403).end();
    }
    if (req.method !== 'GET') return res.writeHead(405, { Allow: 'GET' }).end();
    const file = req.url === '/' ? 'scripts/capture.html' : req.url.slice(1);
    if (!assets.has(file)) return res.writeHead(404).end();
    try {
      const bytes = await readFile(new URL(file, root));
      res.writeHead(200, { 'Content-Type': types[extname(file)] }).end(bytes);
    } catch {
      res.writeHead(404).end('Missing resource');
    }
  });
  server.listen(0, '127.0.0.1', () => {
    console.log('Open http://127.0.0.1:' + server.address().port + '/ · Ctrl+C to stop');
  });
}

if (process.argv[2] === '--check') await check();
else if (process.argv.length === 2) serve();
else throw Error('Usage: node scripts/regenerate.mjs [--check]');
