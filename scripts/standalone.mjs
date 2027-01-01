import { gallery } from '../web/ensemble.js';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
// Bundle the offline study. A host URL only supplies links back to
// the full temple, which is separate from this self-contained viewer.
const [output, host = 'http://127.0.0.1:8080/', start = 'yunyin'] = process.argv.slice(2);
if (!output || !output.endsWith('.html')) throw Error('Choose a new .html output path');
const url = new URL(host);
if (!['https:', 'http:'].includes(url.protocol)) throw Error('Expected http(s) site');
if (url.username || url.password) throw Error('Use a public site URL without credentials');
if (start && !gallery.some((w) => w.key === start)) throw Error('Unknown sculpture');
url.search = url.hash = '';
if (!url.pathname.endsWith('/')) url.pathname += '/';
const prefix = url.href.replaceAll('&', '&amp;').replaceAll('$', '$$$$');
const get = (f, enc = 'utf8') => readFileSync('web/' + f, enc);
const b64 = (f) => get(f, 'base64');
const script = (id, s) => '<script id="' + id + '" type="application/octet-stream">' + s + '</script>';
const js = execFileSync(
  'esbuild',
  ['web/bronze.js', '--bundle', '--format=iife', '--minify', '--define:import.meta.url=location.href'],
  { encoding: 'utf8', maxBuffer: 4194304 }
);
new Function(js);
const assets =
  gallery
    .map(
      (w) =>
        script('art-' + w.cover, 'data:image/webp;base64,' + b64('studio/' + w.cover + '.webp')) +
        (w.size
          ? script('mesh-' + w.key, b64('studio/' + w.key + '.bin'))
          : w.key === 'zen'
            ? script('mesh-zen', b64('icon.bin'))
            : script('mesh-' + w.key + '.ao', b64('studio/' + w.key + '.ao.bin')))
    )
    .join('\n') + script('mesh-shrine.ao', b64('studio/shrine.ao.bin'));
const terms = ['LICENSE.txt', 'LICENSE-three.txt', 'LICENSE-sansa.txt', 'CREDITS.txt']
  .map((f) => get(f))
  .join('\n');

const src = get('bronze.html')
  .replace('<body>', start ? '<body data-start="' + start + '">' : '<body>')
  .replace(
    /<link rel="stylesheet" href=".\/bronze.css"\s*\/>/,
    () => '<style>' + get('bronze.css') + '</style>'
  )
  .replace('src="./lotus.svg"', 'src="data:image/svg+xml;base64,' + b64('lotus.svg') + '"')
  .replaceAll('href="./?start', 'href="' + prefix + '?start')
  .replace('href="./portraits.html"', 'href="' + prefix + 'portraits.html"')
  .replace(
    /<script type="module" src=".\/bronze.js"><\/script>/,
    () =>
      assets +
      '\n' +
      script('copyright', terms) +
      '<script>' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>'
  );
assert.equal((src.match(/id="art-/g) || []).length, 15);
assert.equal((src.match(/id="mesh-/g) || []).length, 16);
assert(!/<(?:link|script|img)[^>]* (src|href)="\./.test(src));
for (const m of src.matchAll(
  /<script id="(art|mesh)-([a-z0-9.-]+)" type="application\/octet-stream">([^<]+)<\/script>/g
)) {
  let f =
    m[1] === 'art'
      ? 'studio/' + m[2] + '.webp'
      : m[2] === 'zen'
        ? 'icon.bin'
        : 'studio/' + m[2] + '.bin';
  assert.equal(m[3].split(',').at(-1), b64(f));
}
writeFileSync(output, src, { flag: 'wx' });
console.log('standalone', src.length);
