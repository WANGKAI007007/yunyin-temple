// Generate both sides against their own source, meshes and baked lighting.
// node scripts/guardians19.mjs ../beta18 18
// node scripts/guardians19.mjs . 19
// Same plinth baseline, physical scale, perspective and light for every angle.
import { readFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const [source, version, ...subjects] = process.argv.slice(2);
if (!source || !['18', '19'].includes(version))
  throw Error('Provide a source directory and a version (18 or 19)');
const root = resolve(source, 'web');
const there = (f) => pathToFileURL(join(root, f)).href;
const T = await import(there('three.module.js'));
const { modelFor, applyStudyLight } = await import(there('ensemble.js'));

const { cpu } = await import(there('bronze-cpu.js'));
const web = fileURLToPath(new URL('../web', import.meta.url));
const dir = join(web, 'pairs', 'v19');
mkdirSync(dir, { recursive: true });
const keys = ['king0', 'king1', 'king2', 'king3', 'yunyin'];
for (const key of subjects.length ? subjects : keys) {
  if (!keys.includes(key)) throw Error('Unknown subject');
  const views = [0, -Math.PI / 4, -Math.PI / 2].map((yaw) =>
    key === 'yunyin' ? [key, 0, 2.57, 0, 7.08, 4.72, 0, yaw] : [key, 0, 1.806, 0.07, 4.02, 2.68, 0, yaw]
  );
  views.push(
    key === 'yunyin'
      ? [key, 0, 1.94, 0.8, 3.54, 2.36, 0.255, -0.14]
      : [key, 0, 1.13, 0.08, 2.62, 2.62 / 1.5, 0.048, -0.15]
  );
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
    // Keep the exact published WebPs for the three existing views of Beta 18.
    if (version === '18' && index < 3) {
      const file = key + '-18-' + index + '.webp';
      copyFileSync(join(root, 'pairs', 'v18', file), join(dir, file));
      continue;
    }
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
}
