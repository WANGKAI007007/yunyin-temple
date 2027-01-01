import { makeZip } from './zip.mjs';
// Face order and texture orientation are shared with web/panorama.js.
// yaw, pitch in radians. The zenith has +Z up and the nadir has -Z up.
const half = Math.PI / 2;
export const directions = [
  [0, 0],
  [half, 0],
  [Math.PI, 0],
  [-half, 0],
  [0, half],
  [0, -half],
];

export function plan(views) {
  const jobs = [];
  for (const [id, [x, y, z]] of views.entries()) {
    for (const night of [0, 1]) {
      for (const [face, [yaw, pitch]] of directions.entries()) {
        const hallFront = id === 1 && face === 0;
        const side = hallFront ? 3072 : id < 2 ? 1536 : 1192;
        const stem = '' + id + night + face;
        for (const suffix of hallFront ? ['', 'a'] : ['']) {
          const gifts = suffix ? [1, 3, 1, 1] : [0, 0, 0, 0];
          const camera = { x, y, z, yaw, pitch, fov: 90, gifts };
          jobs.push({ name: stem + suffix + '.webp', id, night, side, camera });
        }
      }
    }
  }
  return jobs;
}

export function masks(views) {
  return plan(views)
    .filter((j) => !j.night && j.id !== 1)
    .map((job) => ({
      ...job,
      name: 'mask' + job.id + job.name[2] + '.webp',
      side: 768,
      camera: { ...job.camera, seasonIndex: 5 },
    }));
}
export function archive(images) {
  const paths = new Map();
  for (const [name, bytes] of images) {
    if (/^route\/(?:r(?:[7-9]|1\d|2[0-2])[01][0-5]|m(?:7|11|1[6-9]|2[0-2])-[0-5])\.webp$/.test(name)) {
      paths.set(name, bytes);
      continue;
    }
    if (/^mask[023456][0-5]\.webp$/.test(name)) {
      paths.set('masks/' + name.slice(4), bytes);
      continue;
    }
    if (!/^[0-9][01][0-5]a?\.webp$/.test(name)) throw Error('Invalid panorama entry');
    paths.set('pano/' + name, bytes);
  }
  return makeZip(paths);
}
