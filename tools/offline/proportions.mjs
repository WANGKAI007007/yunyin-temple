// Contact prints of the unchanged full-figure projections.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFile, readFile } from 'node:fs/promises';
const out = process.argv[2];
if (!out) throw Error('Choose an output directory');
const frame = async (k, v) =>
  loadImage(await readFile(new URL('../../web/pairs/v18/' + k + '-' + v + '-0.webp', import.meta.url)));
const strip = createCanvas(1848, 690);
const gallery = strip.getContext('2d');
gallery.fillStyle = '#4b3525';
gallery.fillRect(0, 0, strip.width, strip.height);
for (let i = 0; i < 4; i++) gallery.drawImage(await frame('king' + i, 18), 462 * i + 1, 0, 460, 690);
await writeFile(out + '/guardians-18.jpg', strip.toBuffer('image/jpeg', 95));
const page = createCanvas(1400, 2060);
const p = page.getContext('2d');
p.fillStyle = '#170f0b';
p.fillRect(0, 0, page.width, page.height);
function caption(str, x, y, size, color = '#eac993', align = 'center') {
  p.font = size + 'px serif';
  p.fillStyle = color;
  p.textAlign = align;
  p.fillText(str, x, y);
}
p.fillStyle = '#3c2b1e';
p.fillRect(700, 178, 1, 1787);
caption('云隐寺    ·    全身造像', 58, 78, 44, '#f2ddbb', 'left');
caption('正面    /    同机位    同比例', 1342, 76, 27, '#c9ad87', 'right');
p.fillStyle = '#70523b';
for (const y of [112, 1129, 1968]) p.fillRect(58, y, 1284, 1);
for (const [i, version] of [17, 18].entries()) {
  const x = 350 + 700 * i;
  caption('BETA  ' + version, x, 174, 34, i === 0 ? '#baa48b' : '#f2cd8e');
  p.drawImage(await frame('king0', version), x - 299, 185, 598, 897);
  p.drawImage(await frame('yunyin', version), 0, 86, 720, 908, x - 313, 1158, 626, 789.46);
}
caption('雨花殿    ·    持国天王', 700, 1103, 30);
caption('大雄宝殿    ·    释迦牟尼坐像', 700, 2026, 30);
await writeFile(out + '/Yunyin-Beta18.jpg', page.toBuffer('image/jpeg', 96));
