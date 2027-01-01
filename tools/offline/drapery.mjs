// Contact prints from the paired, orthographic renders. No generative imagery.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFile, readFile } from 'node:fs/promises';
const out = process.argv[2];
if (!out) throw Error('Choose an output directory');
const frame = async (key, v, angle = 0) =>
  loadImage(
    await readFile(
      new URL('../../web/pairs/v19/' + key + '-' + v + '-' + angle + '.webp', import.meta.url)
    )
  );
const sheet = createCanvas(1560, 2400);
const p = sheet.getContext('2d');
const gold = '#efd4a0',
  pale = '#fff1d9',
  muted = '#c0a685';
function paint(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function label(s, x, y, sz, color = gold, align = 'center', face = 'Noto Serif CJK SC') {
  p.font = sz + 'px "' + face + '",serif';
  p.fillStyle = color;
  p.textAlign = align;
  p.fillText(s, x, y);
}
function rule(x, y, w, h = 1) {
  paint(p, x, y, w, h, '#725338');
}
paint(p, 0, 0, 1560, 2400, '#170f0b');
label('云隐寺   /   造像近观', 57, 86, 48, pale, 'left');
label('同一机位   ·   同一比例', 1504, 82, 28, muted, 'right');
rule(57, 124, 1446);
rule(780, 165, 1, 1412);
for (const [i, v] of [18, 19].entries()) {
  const x = 390 + 780 * i;
  label('BETA   ' + v, x, 192, 35, i ? gold : muted, 'center', 'Noto Serif CJK SC');
  p.drawImage(await frame('yunyin', v), 0, 95, 720, 891, x - 354, 217, 708, 876.15);
  p.drawImage(await frame('yunyin', v, 3), 0, 298, 720, 485, x - 340, 1110, 680, 458.05);
}
rule(57, 1604, 1446);
label('四大天王', 57, 1683, 43, pale, 'left');
label('BETA   19', 1503, 1681, 28, gold, 'right');
const strip = createCanvas(2160, 810);
const g = strip.getContext('2d');
paint(g, 0, 0, 2160, 810, '#341f13');
for (let i = 0; i < 4; i++) {
  const f = await frame('king' + i, 19);
  const x = 195 + 390 * i;
  g.drawImage(f, 540 * i, 0, 540, 810);
  p.drawImage(f, x - 195, 1713, 390, 585);
  label(['持国', '增长', '广目', '多闻'][i], x, 2341, 32);
}
await writeFile(out + '/guardians-19.jpg', strip.toBuffer('image/jpeg', 95));
await writeFile(out + '/Yunyin-Beta19.jpg', sheet.toBuffer('image/jpeg', 96));
