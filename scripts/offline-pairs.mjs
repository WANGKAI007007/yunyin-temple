// Build a self-contained comparison page from the exact matching frames.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const [target, host = 'http://127.0.0.1:8080/'] = process.argv.slice(2);
if (!target?.endsWith('.html')) throw Error('Specify a new HTML file');
const url = new URL(host);
if (url.username || url.password || !/^https?:$/.test(url.protocol))
  throw Error('Use a public HTTP(S) URL');
url.search = url.hash = '';
if (!url.pathname.endsWith('/')) url.pathname += '/';
const embedded = Object.create(null);
function add(path) {
  const bytes = readFileSync(new URL('../web/' + path, import.meta.url));
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  embedded['./' + path] = 'data:image/webp;base64,' + bytes.toString('base64');
}
for (let k = 0; k < 4; k++) {
  add('studio/king' + k + '.webp');
  for (const v of [16, 17])
    for (let a = 0; a < 6; a++) add('pairs/v' + v + '/king' + k + '-' + v + '-' + a + '.webp');
}
const page = readFileSync(new URL('../web/portraits.html', import.meta.url), 'utf8')
  .replace(/img\.src = ('.+?\.webp');/g, 'img.src = embedded[$1];')
  .replace(
    /\.\/(bronze|portraits15|portraits16)\.html/g,
    (_, s) => url.href.replaceAll("'", '%27') + s + '.html'
  )
  .replace('<script>', () => '<script>const embedded = ' + JSON.stringify(embedded) + ';');
assert.equal((page.match(/img\.src = embedded\[/g) || []).length, 2);
assert.equal((page.match(/data:image\/webp;base64,/g) || []).length, 52);
writeFileSync(target, page, { flag: 'wx' });
