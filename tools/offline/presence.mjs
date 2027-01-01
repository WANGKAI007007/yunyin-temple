// Contact sheet of the two tagged editions, using paired orthographic renders.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFile, writeFile } from 'node:fs/promises';
const dir = process.argv[2];
if (!dir) throw Error('Choose an output directory');
const load = async (v, i) =>
  loadImage(
    await readFile(new URL('../../web/pairs/v20/yunyin-' + v + '-' + i + '.webp', import.meta.url))
  );
const sheet = createCanvas(1560, 2440);
const p = sheet.getContext('2d');
function fill(x, y, w, h, c = '#765237') {
  p.fillStyle = c;
  p.fillRect(x, y, w, h);
}
function type(str, x, y, size, c = '#f6dfb3', align = 'center') {
  p.font = size + 'px "Noto Serif CJK SC", serif';
  p.fillStyle = c;
  p.textAlign = align;
  p.fillText(str, x, y);
}
fill(0, 0, 1560, 2440, '#170f0b');
type('云隐寺    /    释迦牟尼坐像', 57, 85, 49, '#f8e6c9', 'left');
type('大雄宝殿    ·    同机位对照', 1503, 83, 29, '#cfb38a', 'right');
fill(56, 121, 1448, 1);
fill(780, 157, 1, 2193);
for (const [i, v] of [19, 20].entries()) {
  const left = 56 + 740 * i;
  type('BETA   ' + v, left + 354, 188, 35, i ? '#ffda94' : '#c5ac8d');
  p.drawImage(await load(v, 3), 0, 102, 720, 846, left, 214, 708, 831.9);
  p.drawImage(await load(v, 1), 0, 106, 720, 714, left, 1080, 708, 702.1);
  p.drawImage(await load(v, 4), 0, 288, 720, 524, left, 1816, 708, 515.26);
}
fill(56, 2367, 1448, 1);
type('仰观    /    斜侧    /    面部', 780, 2419, 29, '#d6b98c');
await writeFile(dir + '/Yunyin-Beta20.jpg', sheet.toBuffer('image/jpeg', 96));
const paired = createCanvas(1446, 854),
  g = paired.getContext('2d');
g.fillStyle = '#372515';
g.fillRect(0, 0, 1446, 854);
for (const [j, v] of [19, 20].entries())
  g.drawImage(await load(v, 3), 0, 96, 720, 854, j * 726, 0, 720, 854);
await writeFile(dir + '/shakyamuni-20.jpg', paired.toBuffer('image/jpeg', 94));
