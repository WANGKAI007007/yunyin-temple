// A contact print of actual geometry renders. Never touch up either edition.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFile, readFile } from 'node:fs/promises';
const dest = process.argv[2];
if (!dest) throw Error('Choose an empty directory with existing write access');
const frame = async (k, view, v = 17) =>
  loadImage(
    await readFile(
      new URL('../../web/pairs/v' + v + '/king' + k + '-' + v + '-' + view + '.webp', import.meta.url)
    )
  );
const strip = createCanvas(1818, 450);
const g = strip.getContext('2d');
g.fillStyle = '#18110c';
g.fillRect(0, 0, 1818, 450);
for (let k = 0; k < 4; k++) g.drawImage(await frame(k, 0), k * 456, 0, 450, 450);
await writeFile(dest + '/guardians-17.jpg', strip.toBuffer('image/jpeg', 94));
const page = createCanvas(1224, 1780);
const ctx = page.getContext('2d');
ctx.fillStyle = '#19120e';
ctx.fillRect(0, 0, page.width, page.height);
ctx.fillStyle = '#f1d9b3';
ctx.font = '36px serif';
ctx.fillText('云隐寺   /   四大天王', 48, 68);
ctx.font = '21px serif';
ctx.textAlign = 'right';
ctx.fillStyle = '#c6a57b';
ctx.fillText('雨花殿     ·     同机位渲染', 1176, 64);
ctx.fillStyle = '#705139';
ctx.fillRect(48, 96, 1128, 1);
ctx.font = '26px serif';
ctx.textAlign = 'center';
for (const [i, v] of [16, 17].entries()) {
  const x = 48 + i * 570;
  ctx.fillStyle = i ? '#f1cc8f' : '#d1bda6';
  ctx.fillText('Beta  ' + v, x + 279, 145);
  for (const [j, [k, a, label]] of [
    [2, 0, '广目天王    ·    眉弓与眼睑'],
    [0, 2, '持国天王    ·    指节与护腕'],
    [3, 3, '多闻天王    ·    兽面与花钿'],
  ].entries()) {
    const y = 168 + j * 526;
    ctx.drawImage(await frame(k, a, v), 0, 95, 920, 738, x, y, 558, 448);
    if (i === 1) {
      ctx.fillStyle = '#debf95';
      ctx.fillText(label, 612, y + 494);
    }
  }
}
await writeFile(dest + '/Yunyin-Beta17-Details.jpg', page.toBuffer('image/jpeg', 95));
