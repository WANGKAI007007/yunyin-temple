import { guardianPose, studies } from '../web/guardian-views.js';
// Run from the project root with a clean unpacked previous version nearby.
// node scripts/guardians17.mjs ../Yunyin-Temple-2.0.0-beta.16 16
// node scripts/guardians17.mjs . 17
// Only the CPU renderer from the respective source tree shades the study.
// ImageMagick handles the final conversion from raw RGBA to WebP.
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const [source, version, ...subjects] = process.argv.slice(2);
if (!source || !/^\d+$/.test(version))
  throw Error('Provide a source directory and a numeric beta version');
const root = resolve(source, 'web');
const there = (f) => pathToFileURL(join(root, f)).href;
const T = await import(there('three.module.js'));
const { gallery, modelFor, applyStudyLight } = await import(there('ensemble.js'));

const { cpu } = await import(there('bronze-cpu.js'));
const web = fileURLToPath(new URL('../web', import.meta.url));
const dir = join(web, 'pairs', `v${version}`);
mkdirSync(dir, { recursive: true });
const keys = ['king0', 'king1', 'king2', 'king3'];
for (const key of subjects.length ? subjects : keys) {
  if (!keys.includes(key)) throw Error('Unknown subject');
  const work = gallery.find((w) => w.key === key);
  const views = studies.map(([view, detail]) => [key, ...guardianPose(key, view, detail)]);
  let render, prev, output;
  const canvas = {
    clientWidth: 1080,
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
            '-resize',
            '920',
            '-quality',
            '95',
            output,
          ],
          { input: Buffer.from(data) }
        ),
    }),
  };
  for (const [index, [id, x, y, z, h, w, el, az]] of views.entries()) {
    if (prev !== id) {
      const model = modelFor(id);
      const shade = readFileSync(join(root, 'studio', id + '.ao.bin'));
      if (!applyStudyLight(model, shade)) throw Error('Stale occlusion table ' + id);
      render = cpu(T, model, false, canvas);
      prev = id;
    }
    const span = Math.max(w, h) / 2,
      camera = new T.OrthographicCamera(-span, span, span, -span, 0.01, 60);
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
    if (index === 0 && version === '17' && resolve(web) === root)
      execFileSync('convert', [
        output,
        '-resize',
        '300x300',
        '-quality',
        '91',
        join(web, 'studio', work.cover + '.webp'),
      ]);
    console.log(key, version, index);
  }
}
