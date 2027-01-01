import { context } from './gl.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// Only write to an empty directory outside the served site. Keep existing
// panoramas until all replacement images have been checked.
const [dir, mode = 'stills', rx = '.'] = process.argv.slice(2);
if (!dir || !['pano', 'study', 'stills'].includes(mode))
  throw Error('Usage: node shoot.mjs <empty dir> [stills|pano|study] [filename regex]');
const root = fileURLToPath(new URL('../../', import.meta.url));
if (fs.existsSync(dir) && fs.readdirSync(dir).length)
  throw Error('Please choose an empty directory');
if (path.resolve(dir).startsWith(path.resolve(root, 'web') + path.sep))
  throw Error('Export outside web/');

const { studyLens } = await import(root + '/web/panorama.js');
const { garden } = await import(root + '/web/garden.js'),
  { extension } = await import(root + '/scripts/route-plan.mjs'),
  { plan, masks } = await import(root + '/scripts/capture-plan.mjs'),
  { views } = await import(root + '/web/positions.js'),
  { stations } = await import(root + '/web/precinct.js');
const require = createRequire(import.meta.url),
  { GlobalFonts, createCanvas } = require('@napi-rs/canvas'),
  sharp = require('sharp');
GlobalFonts.registerFromPath(root + '/web/ma.ttf', 'Temple');
GlobalFonts.registerFromPath(root + '/web/plaques.otf', 'Plaques');
globalThis.document = { createElement: () => createCanvas(2, 2) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.innerWidth = 1420;
const load = (n) => new Uint8Array(fs.readFileSync(root + '/web/' + n + '.bin'));
const w = Number(process.env.PB || 1280),
  h = Math.round(w * 0.625),
  gl = context(
    mode === 'pano' ? 3072 : mode === 'study' ? studyLens.side : w,
    +process.env.AA || 4
  );
let engine = garden({}, gl, load('bounce'), load('icon').buffer, load('light'));
const snap = (id, slug, c = {}, night = 0) => {
  const [x, y, z, yaw, pitch, fov] = stations[id];
  return {
    w,
    h,
    camera: { x, y, z, yaw, pitch, fov, gifts: [1, 3, 1, 0], ...c },
    name: slug + '.jpg',
    night,
  };
};
let jobs =
  mode === 'pano'
    ? [...plan(views), ...masks(views), ...extension()]
        .map((j) => ({
          ...j,
          w: j.side,
          h: j.side,
          name: j.name.startsWith('route/')
            ? j.name
            : j.name.startsWith('mask')
              ? 'masks/' + j.name.slice(4)
              : 'pano/' + j.name,
        }))
        .sort((a, b) => a.w - b.w)
    : [
        snap(1, 'robes', { pitch: 0.216, fov: 26, gifts: [0, 0, 0, 0] }),
        snap(1, 'wrist', {
          x: 2.12,
          y: 4.62,
          z: -5.85,
          yaw: -0.71,
          pitch: -0.217,
          fov: 18.5,
          gifts: [0, 0, 0, 0],
        }),
        snap(1, 'seal', { pitch: 0.086, fov: 12.8, gifts: [0, 0, 0, 0] }),
        snap(1, 'nightface', { pitch: 0.38, fov: 16.75 }, 1),
        snap(1, 'left', {
          x: -2.69,
          y: 5.06,
          z: -5.31,
          yaw: 0.625,
          pitch: 0.266,
          fov: 22,
          gifts: [0, 0, 0, 0],
        }),
        snap(1, 'brocade', {
          x: -2.4,
          y: 4.74,
          z: -5.55,
          yaw: 0.39,
          pitch: 0.072,
          fov: 26,
          gifts: [0, 0, 0, 0],
        }),
        snap(1, 'main', { fov: 16.75, pitch: 0.38 }),
        snap(1, 'majestic', { fov: 38, pitch: 0.245 }),
        snap(1, 'upright', { x: 0, y: 6.15, z: -5.2, pitch: 0.03, fov: 23 }),
        snap(1, 'kneeling', { x: 0, y: 2.43, z: -2.74, pitch: 0.364, fov: 40 }),
        snap(7, 'wall', { x: 14, z: 66.8, y: 1.6, pitch: 0.18, fov: 60 }),
        snap(17, 'treads', { x: 1.92, y: 4.32, z: -52, pitch: -0.28, fov: 62 }),
        snap(3, 'pond'),
        snap(7, 'north', { x: 18, y: 1.97, z: 68.6, pitch: -0.32, yaw: -0.31, fov: 59 }),
        snap(4, 'mount', { pitch: 0.075 }),
        snap(1, 'face', { fov: 16, pitch: 0.428 }),
        snap(1, 'shrine', { fov: 54, pitch: 0.099 }),
        snap(1, 'buddha', { pitch: 0.297, fov: 34 }),
        snap(1, 'profile', { x: 3.2, y: 4.6, z: -4.7, fov: 26, pitch: 0.36, yaw: -0.66 }),
        snap(1, 'night', { fov: 29, pitch: 0.32 }, 1),
        snap(1, 'hands', { pitch: 0.106, fov: 14 }),
        snap(7, 'gate'),
        snap(0, 'bridge'),
        snap(8, 'maitreya', { fov: 37, pitch: 0.131 }),
        snap(9, 'kings', { fov: 58, pitch: 0.08 }),
        snap(13, 'mercy', { fov: 39, pitch: 0.149 }),
        snap(12, 'medicine', { fov: 48, pitch: 0.109 }),
        snap(15, 'zen', { fov: 51, pitch: 0.089 }),
        snap(14, 'scroll', { fov: 47, pitch: 0.12 }),
        snap(17, 'ascent', { fov: 66, pitch: 0.293 }),
        snap(7, 'gate-night', {}, 1),
        snap(4, 'aerial', { fov: 49, pitch: -0.453 }),
        snap(7, 'lintel', { pitch: 0.205, fov: 30 }),
        snap(8, 'offer', { pitch: -0.085, fov: 42 }),
        snap(11, 'plum'),
        snap(16, 'entry'),
        snap(17, 'bamboo', { yaw: -1.21, pitch: 0.08, fov: 60 }),
        snap(0, 'bank', { yaw: -0.83, pitch: 0.08, fov: 63 }),
      ];
if (mode === 'study') {
  jobs = [0, 1].map((night) => {
    const { side, pitch, fov } = studyLens;
    const job = snap(1, 'study' + night, { pitch, fov, gifts: [0, 0, 0, 0] }, night);
    return { ...job, w: side, h: side, name: 'study' + night + '.webp' };
  });
}
const re = new RegExp(rx);
let last = 0;
for (const { camera, w, h, name, night } of jobs.filter((j) => re.test(j.name))) {
  console.time(name);
  fs.mkdirSync(path.dirname(dir + '/' + name), { recursive: true });
  if (w !== last) {
    engine.resize(w, h, true);
    last = w;
  }
  engine.render(camera, 0, night, true);
  if (!engine.valid()) throw Error('GL error');
  const data = gl.result(w, h);
  if (gl.getError() || !data[3]) throw Error('Read error');
  let im = sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .flip()
    .removeAlpha();
  if (['shrine', 'hands', 'buddha', 'night'].includes(name.split('.')[0])) {
    const { altarEffects } = await import(root + '/web/offerings.js');
    const layer = createCanvas(w, h);
    altarEffects(layer.getContext('2d'), camera, 3.25, true, night, false);
    im = im.composite([{ input: layer.toBuffer('image/png') }]);
  }
  if (name.endsWith('webp'))
    im = im.webp({
      quality:
        mode === 'study' ? 94 : w === 3072 ? 89 : w === 624 ? 78 : w === 480 || w === 768 ? 92 : 86,
    });
  else im = im.jpeg({ quality: 95, chromaSubsampling: '4:4:4' });
  await im.toFile(dir + '/' + name);
  console.timeEnd(name);
}
