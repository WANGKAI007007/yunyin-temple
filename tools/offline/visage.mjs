// Render the actual comparison panels with no retouching or relighting.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const dir = process.argv[2];
if (!dir) throw Error('Choose an output directory');
const load = async (v, i) =>
  loadImage(
    await readFile(new URL('../../web/pairs/v21/yunyin-' + v + '-' + i + '.webp', import.meta.url))
  );
const canvas = createCanvas(1680, 2500);
const g = canvas.getContext('2d');
function rect(x, y, w, h, color = '#634832') {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function label(text, x, y, size, color = '#efd6a9', align = 'left', font = 'Noto Serif CJK SC') {
  g.fillStyle = color;
  g.font = size + 'px "' + font + '", serif';
  g.textAlign = align;
  g.fillText(text, x, y);
}
rect(0, 0, 1680, 2500, '#1b130f');
label('大雄宝殿   ·   释迦牟尼坐像', 58, 90, 53, '#f4e4c9');
label('云 隐 寺     /     宝 相 对 照', 1622, 87, 31, '#c6a272', 'right');
rect(58, 125, 1564, 2);
const front = createCanvas(1684, 960),
  f = front.getContext('2d');
f.fillStyle = '#35271a';
f.fillRect(0, 0, 1684, 960);
for (const [j, v] of [20, 21].entries()) {
  const l = 58 + 790 * j;
  label('BETA    ' + v, l + 387, 194, 39, j ? '#f7d291' : '#ccbbaa', 'center', 'Noto Sans CJK SC');
  const face = await load(v, 0);
  g.drawImage(face, l, 230, 774, 885);
  f.drawImage(face, j * 844, 0);
}
const sections = [
  [3, '眉弓与眼睑', 193, 505, 1192],
  [4, '鼻翼与唇角', 202, 552, 1734],
];
for (const [i, title, top, height, y] of sections) {
  rect(58, y - 41, 605, 1);
  rect(1017, y - 41, 605, 1);
  label(title, 840, y - 29, 33, '#d3b183', 'center');
  for (const [j, v] of [20, 21].entries()) {
    g.drawImage(
      await load(v, i),
      0,
      top,
      840,
      height,
      58 + 790 * j,
      y,
      774,
      Math.round((height * 774) / 840)
    );
  }
}
rect(58, 2290, 1564, 2);
label('观像', 58, 2360, 36, '#d3b183');
label('先看上眼睑如何掩住眼仁，再沿鼻翼向下，看嘴角如何收进面颊。', 207, 2360, 34, '#ead6b9');
label(
  '两版取自同一机位的三维渲染，光照与画幅相同。造像依照片塑形，未经实物扫描。',
  207,
  2430,
  30,
  '#b5a089'
);
await writeFile(join(dir, 'Yunyin-Beta21.jpg'), canvas.toBuffer('image/jpeg', 96));
await writeFile(join(dir, 'shakyamuni-21.jpg'), front.toBuffer('image/jpeg', 93));
