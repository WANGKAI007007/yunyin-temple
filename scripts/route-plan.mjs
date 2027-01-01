import { plan } from './capture-plan.mjs';
import { stations } from '../web/precinct.js';
// Distinct prefixes protect the original altar masks and gift layers.
export function extension() {
  const out = [];
  for (const shot of plan(stations)) {
    const { id, camera, night } = shot;
    if (id < 7) continue;
    const face = shot.name.at(-6),
      stem = 'r' + id;
    const large = face === '0' || (id === 7 && face === '3') || (id === 9 && ['1', '3'].includes(face));
    // Only the directions facing a sculpture receive extra resolution.
    const icon = [8, 12, 13, 14, 15].includes(id) && face === '0';
    const guardian = id === 9 && (face === '1' || face === '3');
    const side = icon ? 2048 : guardian ? 1536 : large ? 1216 : 624;
    out.push({ ...shot, side, name: 'route/' + stem + night + face + '.webp' });
    if (!night && [7, 11, 16, 17, 18, 19, 20, 21, 22].includes(id))
      out.push({
        ...shot,
        side: 480,
        camera: { ...camera, seasonIndex: 5 },
        name: 'route/m' + id + '-' + face + '.webp',
      });
  }
  return out;
}
