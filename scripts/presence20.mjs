// Generate both sides against their own source, meshes and baked lighting.
// node scripts/presence20.mjs ../beta19 19
// node scripts/presence20.mjs . 20
// Same plinth baseline, physical scale, perspective and light for every angle.
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const [source, version, ...angles] = process.argv.slice(2);
if (!source || !['19', '20'].includes(version))
  throw Error('Provide a source directory and a version (19 or 20)');
const root = resolve(source, 'web');
const there = (f) => pathToFileURL(join(root, f)).href;
const T = await import(there('three.module.js'));
const { modelFor, applyStudyLight } = await import(there('ensemble.js'));

const { cpu } = await import(there('bronze-cpu.js'));
const web = fileURLToPath(new URL('../web', import.meta.url));
const dir = join(web, 'pairs', 'v20');
mkdirSync(dir, { recursive: true });
// The first view preserves the seated whole. Study the profile at a
// closer distance and the low view against the shrine's own mandorla.
const key = 'yunyin';
const views = [
  [key, 0, 2.57, 0, 6.93, 4.62, 0, 0],
  [key, 0, 3.56, 0.022, 4.14, 2.76, -0.045, -Math.PI / 4],
  [key, 0, 3.48, 0.14, 4.08, 2.72, 0, -Math.PI / 2],
  ['shrine', 0, 3.68, 0.038, 4.18, 4.18 / 1.5, -0.366, 0],
  [key, 0, 4.393, 0.19, 2.2125, 1.475, -0.206, 0],
];
let render, prev, output;
const canvas = {
  clientWidth: 720,
  clientHeight: 1080,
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
  render(camera, false, false, false);
  console.log(key, version, index);
}
