// Arrange the matched frames without relighting, stretching or retouching.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const dir = process.argv[2];
if (!dir) throw Error('Choose an output directory');
const W = 1740,
  H = 3192;
const paper = createCanvas(W, H),
  g = paper.getContext('2d');
function rect(x, y, w, h, c = '#745536') {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function label(s, x, y, n, c = '#eedbbc', align = 'left', font = 'Noto Serif CJK SC') {
  g.fillStyle = c;
  g.font = n + 'px "' + font + '", serif';
  g.textAlign = align;
  g.fillText(s, x, y);
}
rect(0, 0, W, H, '#19120e');
label('殿中仰观', 62, 99, 67, '#f3dfba');
label('云隐寺　·　大雄宝殿　/　释迦牟尼坐像', W - 62, 93, 33, '#ceac7d', 'right');
rect(62, 140, W - 124, 2);
const guide = createCanvas(1692, 960),
  book = guide.getContext('2d');
book.fillStyle = '#211913';
book.fillRect(0, 0, 1692, 960);
const rows = [
  [1, 243, 0, 0, 840, 940],
  [2, 1240, 121, 24, 598, 484],
  [5, 1995, 0, 0, 840, 888],
];
for (const [j, v] of [21, 22].entries()) {
  const left = 62 + 820 * j;
  label('BETA   ' + v, left + 398, 207, 37, j ? '#ffda95' : '#d3bfa6', 'center', 'Noto Sans CJK SC');
  for (const [i, y, x, t, w, h] of rows) {
    const image = await loadImage(
      await readFile(new URL('../../web/pairs/v22/yunyin-' + v + '-' + i + '.webp', import.meta.url))
    );
    g.drawImage(image, x, t, w, h, left, y, 796, Math.round((796 * h) / w));
    if (i === 2) book.drawImage(image, 852 * j, 0);
  }
}
for (const [y, name] of [
  [1186, '蒲团前　·　仰看双眼'],
  [1939, '侧面　·　下颌与颈纹'],
]) {
  rect(62, y - 11, 555, 1);
  rect(1123, y - 11, 555, 1);
  label(name, 870, y, 33, '#d6b27b', 'center');
}
rect(62, 2893, W - 124, 2);
label('殿门视角', 62, 2970, 33, '#d6b27b');
label('脸宽占两膝外缘间距的比例由 21.7% 调至 24.0%，肩宽与盘膝保持原样。', 280, 2970, 32);
label('蒲团视角', 62, 3046, 33, '#d6b27b');
label('主尊略收下颌，眼仁藏在上睑下方。从低处仰望，双眼仍微微睁开。', 280, 3046, 32);
label(
  '两列均为同机位三维渲染，比例取自模型投影。造像参考天台国清寺实拍，未经现场测绘。',
  62,
  3137,
  28,
  '#b89f82'
);
await writeFile(join(dir, 'Yunyin-Beta22.jpg'), paper.toBuffer('image/jpeg', 95));
await writeFile(join(dir, 'shakyamuni-22.jpg'), guide.toBuffer('image/jpeg', 92));
