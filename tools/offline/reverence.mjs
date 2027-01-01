// Run from the checkout with offline dependencies installed.
// node tools/offline/reverence.mjs ../beta21 21
// node tools/offline/reverence.mjs . 22
// Studio and hall views use each edition's own buffers.
import { context } from './gl.mjs';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { GlobalFonts, createCanvas } = require('@napi-rs/canvas'),
  sharp = require('sharp');
const [source, version, ...selected] = process.argv.slice(2);
if (!source || !['21', '22'].includes(version))
  throw Error('Specify a project root and edition (21 or 22)');
const web = resolve(source, 'web');
const dest = fileURLToPath(new URL('../../web/pairs/v22/', import.meta.url));
mkdirSync(dest, { recursive: true });
const saveAs = (i) => join(dest, 'yunyin-' + version + '-' + i + '.webp');
const load = (name) => readFileSync(join(web, name));
const get = (name) => import(pathToFileURL(join(web, name)).href);
const pick = (i) => !selected.length || selected.includes(String(i));
const width = 840,
  height = 960;
const { hallVantages } = await import('../../web/closeup.js');
const seats = Object.values(hallVantages);
const portraits = [
  [0, 4.423, 0.21, 1.64, 1.435, -0.39, 0],
  [0, 4.339, 0.12, 1.952, 1.708, -0.075, -1.395],
];
if (seats.some((_, i) => pick(i))) {
  const { garden } = await get('garden.js');
  GlobalFonts.registerFromPath(join(web, 'ma.ttf'), 'Temple');
  GlobalFonts.registerFromPath(join(web, 'plaques.otf'), 'Plaques');
  globalThis.document = { createElement: () => createCanvas(2, 2) };
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.innerWidth = 1420;
  const gl = context(height, 4),
    data = (name) => new Uint8Array(load(name + '.bin'));
  const scene = garden({}, gl, data('bounce'), data('icon').buffer, data('light'));
  scene.resize(width, height, true);
  for (const [i, [x, y, z, yaw, pitch, fov]] of seats.entries()) {
    if (!pick(i)) continue;
    scene.render({ x, y, z, yaw, pitch, fov, gifts: [0, 0, 0, 0] }, 0, 0, true);
    const pixels = gl.result(width, height);
    if (!scene.valid() || gl.getError() || !pixels[3]) throw Error('Hall rendering failed');
    await sharp(pixels, { raw: { width, height, channels: 4 } })
      .flip()
      .removeAlpha()
      .webp({ quality: 96 })
      .toFile(saveAs(i));
    console.log('Hall', version, i);
  }
}
if (pick(4) || pick(5)) {
  const T = await get('three.module.js'),
    { cpu } = await get('bronze-cpu.js');
  const { modelFor, applyStudyLight } = await get('ensemble.js');
  const model = modelFor('yunyin');
  if (!applyStudyLight(model, load('studio/yunyin.ao.bin'))) throw Error('Stale studio lighting');
  let raw;
  const draw = cpu(T, model, false, {
    clientWidth: width,
    clientHeight: height,
    getContext: () => ({
      createImageData: (width, height) => ({
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4),
      }),
      putImageData: (f) => (raw = f),
    }),
  });
  for (const [j, [x, y, z, h, w, el, az]] of portraits.entries()) {
    const i = j + 4;
    if (!pick(i)) continue;
    const camera = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 60);
    camera.position.set(
      x + 15 * Math.sin(az) * Math.cos(el),
      y + 15 * Math.sin(el),
      z + 15 * Math.cos(az) * Math.cos(el)
    );
    camera.lookAt(x, y, z);
    camera.updateMatrixWorld(true);
    draw(camera, false, false, false);
    await sharp(raw.data, { raw: { width: raw.width, height: raw.height, channels: 4 } })
      .flatten({ background: '#170f0b' })
      .resize(width, height)
      .webp({ quality: 96 })
      .toFile(saveAs(i));
    console.log('Bronze', version, i);
  }
}
