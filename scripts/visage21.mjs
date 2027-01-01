// Generate both sides against their own source, meshes and baked lighting.
// node scripts/visage21.mjs ../beta20 20
// node scripts/visage21.mjs . 21
// Same plinth baseline, physical scale, perspective and light for every angle.
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const [source, version, ...angles] = process.argv.slice(2);
if (!source || !['20', '21'].includes(version))
  throw Error('Provide a source directory and a version (20 or 21)');
const root = resolve(source, 'web');
const there = (f) => pathToFileURL(join(root, f)).href;
const T = await import(there('three.module.js'));
const { modelFor, applyStudyLight } = await import(there('ensemble.js'));

const { cpu } = await import(there('bronze-cpu.js'));
const web = fileURLToPath(new URL('../web', import.meta.url));
const dir = join(web, 'pairs', 'v21');
mkdirSync(dir, { recursive: true });
// The same camera follows the two editions. Include a clay study so
// the turn of the cheek can be checked independently of the gilding.
const key = 'yunyin';
const views = [
  [key, 0, 4.405, 0.19, 1.608, 1.407, -0.207, 0],
  [key, 0, 4.387, 0.168, 1.584, 1.386, -0.166, -0.68],
  ['shrine', 0, 4.193, 0.111, 2.032, 1.778, -0.39, 0],
  [key, 0.131, 4.339, 0.603, 0.7, 0.6125, -0.225, 0.11],
  [key, 0, 4.064, 0.578, 0.766, 0.67025, -0.29, -0.33],
  [key, 0, 4.387, 0.168, 1.584, 1.386, -0.166, 0.51],
];
let render, prev, output;
const canvas = {
  clientWidth: 840,
  clientHeight: 960,
  getContext: () => ({
    createImageData: (width, height) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
    putImageData: ({ width, height, data }) =>
      execFileSync(
        'convert',
        [
          '-size',
          width + 'x' + height,
          '-depth',
          '8',
          'rgba:-',
          '-background',
          '#170f0b',
          '-alpha',
          'remove',
          '-resize',
          '840x960!',
          '-quality',
          '95',
          output,
        ],
        { input: Buffer.from(data) }
      ),
  }),
};
for (const [index, [id, x, y, z, h, w, el, az]] of views.entries()) {
  if (angles.length && !angles.includes(String(index))) continue;
  if (prev !== id) {
    const model = modelFor(id);
    const shade = readFileSync(join(root, 'studio', id + '.ao.bin'));
    if (!applyStudyLight(model, shade)) throw Error('Stale occlusion table ' + id);
    render = cpu(T, model, false, canvas);
    prev = id;
  }
  const span = h / 2,
    camera = new T.OrthographicCamera(-w / 2, w / 2, span, -span, 0.01, 60);
  camera.position.set(
    x + 15 * Math.sin(az) * Math.cos(el),
    y + 15 * Math.sin(el),
    z + 15 * Math.cos(az) * Math.cos(el)
  );
  camera.lookAt(x, y, z);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  output = join(dir, key + '-' + version + '-' + index + '.webp');
  render(camera, index === 5, false, false);
  console.log(key, version, index);
}
