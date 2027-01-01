// Run with esbuild on PATH. Only the sculpture studio and gallery need a public host.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../web/content.js';
import { ids } from '../web/precinct.js';

const [output, host = 'http://127.0.0.1:8080/'] = process.argv.slice(2);
if (!output?.endsWith('.html')) throw Error('Specify a new HTML file');
const site = new URL(host);
if (site.username || site.password || !/^https?:$/.test(site.protocol))
  throw Error('Use a public HTTP(S) URL');
site.search = site.hash = '';
if (!site.pathname.endsWith('/')) site.pathname += '/';
const root = new URL('../web/', import.meta.url);
const read = (path, enc = 'utf8') => readFileSync(new URL(path, root), enc);
const types = {
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  otf: 'font/otf',
  bin: 'application/octet-stream',
  mp3: 'audio/mpeg',
  json: 'application/json',
};
function embed(path) {
  const type = types[path.split('.').pop()];
  assert(type, path);
  return 'data:' + type + ';base64,' + read(path, 'base64');
}
const { errors } = await loadContent((file) => JSON.parse(read(file)));
assert.deepEqual(errors, []);

// Put the media outside the executable script, so the JS parser never sees the base64.
const files = ['settings.json', 'icon.bin', 'study0.webp', 'study1.webp'];
for (const dir of ['locales', 'audio', 'masks', 'pano', 'route'])
  for (const f of readdirSync(new URL(dir + '/', root)).sort())
    if (/^[\w.-]+\.(webp|mp3|json)$/.test(f)) files.push(dir + '/' + f);
const media = files
  .map(
    (file) =>
      '<script type="application/octet-stream" id="walk-' + file + '">' + embed(file) + '</script>'
  )
  .join('\n');
for (let i = 0; i < ids.length; i++)
  for (const night of [0, 1])
    for (let face = 0; face < 6; face++) {
      const path = (i < 7 ? 'pano/' : 'route/r') + i + night + face + '.webp';
      assert(files.includes(path), path);
    }

for (let face = 0; face < 6; face++) {
  for (const index of [0, 2, 3, 4, 5, 6]) assert(files.includes('masks/' + index + face + '.webp'));
  for (const index of [7, 11, 16, 17, 18, 19, 20, 21, 22])
    assert(files.includes('route/m' + index + '-' + face + '.webp'));
}
for (const path of [
  'pano/100a.webp',
  'pano/110a.webp',
  'audio/gong.mp3',
  'audio/drum.mp3',
  'audio/rain.mp3',
])
  assert(files.includes(path), path);

const bundle = execFileSync(
  'esbuild',
  [
    'start.js',
    '--bundle',
    '--format=iife',
    '--minify',
    '--external:./garden.js',
    '--define:import.meta.url="https://offline.invalid/"',
    '--define:location.search=walkQuery',
    '--define:fetch=walkFetch',
    '--define:Image=walkImage',
  ],
  { cwd: fileURLToPath(root), encoding: 'utf8', maxBuffer: 4194304 }
)
  // This import is unreachable with the forced panorama view. Keep it out of the file.
  .replace(/import\(["']\.\/garden\.js["']\)/g, 'null')
  .replaceAll('./bronze.html', () => site.href.replaceAll("'", '%27') + 'bronze.html');
assert(!bundle.includes('garden.js'));
assert(bundle.includes('walkQuery') && bundle.includes('walkImage') && bundle.includes('walkFetch'));

// Scope the adapters to the bundled entry point. Leave native browser APIs untouched.
const script = `(() => {
  const query = new URLSearchParams(location.search);
  if (!query.has('start')) query.set('start', 'gate');
  query.set('view', 'panorama');
  const walkQuery = query.toString();
  function mediaURL(path) {
    const node = document.getElementById('walk-' + path);
    if (!node) throw Error('Missing offline asset: ' + path);
    return node.textContent;
  }
  async function walkFetch(url, options) {
    return fetch(mediaURL(new URL(url, 'https://offline.invalid/').pathname.slice(1)), options);
  }
  function walkImage() {
    const image = new Image();
    Object.defineProperty(image, 'src', {
      set(path) { image.setAttribute('src', mediaURL(path)); },
      get() { return image.getAttribute('src'); }
    });
    return image;
  }
  ${bundle}
})();`;
new Function(script);
const terms = readdirSync(root)
  .filter((f) => /^(LICENSE.*|CREDITS)\.txt$/.test(f))
  .sort()
  .map((f) => read(f))
  .join('\n');
const html = read('index.html')
  .replace(/<link rel="preload"[^>]+>/g, '')
  .replace(
    /<link rel="stylesheet" href="([\w-]+\.css)"[^>]*>/g,
    (_, file) =>
      '<style>' +
      read(file).replace(
        /url\(['"]?(?:\.\/)?([\w.-]+)['"]?\)/g,
        (_, path) => 'url(' + embed(path) + ')'
      ) +
      '</style>'
  )
  .replace(/(src|href)="(lotus.svg|icon.webp)"/g, (_, attr, f) => attr + '="' + embed(f) + '"')
  .replace(/href="\.\/(bronze|portraits)\.html"/g, (_, name) => 'href="' + site.href + name + '.html"')
  .replace('href="./"', 'href=""')
  .replace(
    /<script type="module" src="start\.js"><\/script>/,
    () =>
      '<template>' +
      terms.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template>\n' +
      media +
      '\n<script>' +
      script.replace(/<\/script/gi, '<\\/script') +
      '</script>'
  );
assert(html.includes('id="walk-route/r700.webp"'));
assert(!/<script[^>]+ src=|<link rel="stylesheet"|data-sitting-room\s*>/.test(html));
writeFileSync(output, html, { flag: 'wx' });
console.log(
  output,
  ids.length +
    ' stops, ' +
    files.length +
    ' embedded files, ' +
    (Buffer.byteLength(html) / 1048576).toFixed(1) +
    ' MiB'
);
