import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import * as T from '../web/three.module.js';
import * as models from '../web/bronze-models.js';
import * as guardians from '../web/guardian-views.js';
import { gallery, shrinePose } from '../web/ensemble.js';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const html = read('web/bronze.html');
const script = read('web/bronze.js').replace(/^import .*$/gm, '');

// Run the real gallery controls with a small DOM and empty geometry. This
// exercises URL state, camera selection and switching works without WebGL.
async function open(search, start) {
  const host = 'https://example.test/temple/';
  const location = new URL((start ? 'file:///study.html' : host + 'bronze.html') + search);
  function element() {
    return {
      dataset: {},
      clientWidth: 320,
      clientHeight: 400,
      classList: { toggle() {} },
      getContext: () => null,
      querySelector: element,
      addEventListener() {},
      contains: () => false,
      setAttribute(k, v) {
        this[k] = v;
      },
      append() {},
      replaceChildren() {},
    };
  }
  const ids = Object.fromEntries(
    [...html.matchAll(/id="([^"]+)"/g)].map(([, name]) => [name, element()])
  );
  ids.compareNew.href = host + 'portraits.html';
  ids.home.href = host + '?start=hall&lang=zh-Hans';
  const groups = {};
  for (const [, attr, value] of html.matchAll(/data-(angle|detail|view|clay)="(\d+)"/g)) {
    const b = element();
    b.dataset[attr] = value;
    (groups[attr] ??= []).push(b);
  }
  const sandbox = createContext({
    ...models,
    ...guardians,
    T,
    works: gallery,
    shrinePose,
    modelFor: () => new T.Group(),
    cpu: () => () => {},
    finish: () => ({ setRake() {}, setClay() {}, dispose() {} }),
    URL,
    URLSearchParams,
    location,
    AbortController,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: queueMicrotask,
    performance,
    fetch: async () => ({ ok: false }),
    history: {
      replaceState(_, __, url) {
        location.href = url.href;
      },
    },
    window: { addEventListener() {} },
    document: {
      documentElement: {},
      body: { ...element(), dataset: { start } },
      getElementById: (id) => ids[id],
      createElement: element,
      querySelectorAll: (q) => groups[q.slice(6, -1)] || [],
      querySelector: (q) => groups[q.slice(6, q.indexOf('='))][Number(q.at(-3))],
      addEventListener() {},
    },
  });
  await runInContext(script, sandbox);
  assert.equal(ids.loading.hidden, true, ids.loading.textContent);
  return {
    ids,
    groups,
    location,
    camera: () => Array.from(runInContext('pose()', sandbox)),
    choose: (key) => sandbox.choose(gallery.findIndex((w) => w.key === key)),
  };
}

test('Beta 19 detail opens the lap or stance and preserves the subject across comparisons', async () => {
  const { ids, groups, location, camera, choose } = await open('?work=yunyin&view=stance&lang=en');
  assert.deepEqual(camera(), [0, 1.94, 0.8, 3.54, 2.36, 0.255, -0.14]);
  assert.equal(groups.view[1]['aria-pressed'], 'true');
  assert.equal(ids.bodyViews.hidden, false);
  assert.match(ids.compareNew.textContent, /18 and 19/);
  assert.equal(new URL(ids.bodyPair.href).hash, '#yunyin');
  for (const key of ['king0', 'king1', 'king2', 'king3']) {
    await choose(key);
    assert.deepEqual(camera(), [0, 1.13, 0.08, 2.62, 1.747, 0.048, -0.15]);
    assert.equal(groups.angle[3]['aria-pressed'], 'true');
    assert.equal(location.searchParams.get('view'), 'stance');
    assert.equal(ids.bodyPair.href, ids.compareNew.href);
    const pair = new URL(ids.bodyPair.href);
    assert.equal(pair.pathname, '/temple/proportions.html');
    assert.equal(pair.hash, '#' + key);
    assert.equal(pair.searchParams.get('angle'), '3');
    assert.equal(pair.searchParams.get('lang'), 'en');
  }
  ids.lang.onclick();
  assert.equal(location.searchParams.get('view'), 'stance');
  assert.equal(location.searchParams.get('lang'), 'zh-Hans');
});

test('Front, oblique, side and detail round trip to the matching comparison', async () => {
  const { ids, groups, location, camera } = await open('?work=king2&view=full&angle=2');
  assert.equal(camera()[6], -Math.PI / 2);
  for (const a of [1, 2, 3, 0]) {
    groups.angle[a].onclick();
    assert.equal(new URL(ids.bodyPair.href).searchParams.get('angle'), String(a));
    assert.equal(groups.angle[a]['aria-pressed'], 'true');
    assert.equal(location.searchParams.get('view'), a === 3 ? 'stance' : 'full');
    assert.equal(location.searchParams.get('angle'), a === 1 || a === 2 ? String(a) : null);
    if (a !== 3) assert.equal(camera()[6], [0, -Math.PI / 4, -Math.PI / 2][a]);
  }
  groups.angle[3].onclick();
  groups.view[3].onclick();
  groups.detail[1].onclick();
  assert.equal(ids.bodyViews.hidden, true);
  assert.equal(ids.details.hidden, false);
  assert.deepEqual(camera(), guardians.guardianPose('king2', 3, 1));
  assert.match(ids.compareNew.href, /portraits\.html\?angle=3#king2$/);
  assert.equal(location.searchParams.get('view'), 'robe');
  assert.equal(location.searchParams.get('detail'), '1');
});

test('The offline default opens the seated full figure, with working shrine and language controls', async () => {
  const start = read('scripts/standalone.mjs').match(/start = '([^']+)'/)[1];
  assert.equal(start, 'yunyin');
  const { ids, groups, camera, location } = await open('', start);
  assert.deepEqual(camera(), models.framing(gallery[0], 1));
  assert.equal(ids.stillBar.hidden, true);
  groups.angle[3].onclick();
  assert.equal(new URL(ids.bodyPair.href).protocol, 'https:');
  ids.lang.onclick();
  assert.equal(location.searchParams.get('view'), 'stance');
  assert.equal(location.searchParams.get('work'), 'yunyin');
  const { ids: shrine, camera: quiet } = await open('?work=yunyin&mode=shrine&view=full');
  assert.equal(shrine.bodyViews.hidden, true);
  assert.deepEqual(quiet(), shrinePose(gallery[0], true));
  const other = await open('?work=elder&view=stance');
  assert.equal(other.ids.bodyViews.hidden, true);
  assert.equal(other.location.searchParams.get('view'), 'full');
  assert.deepEqual(
    other.camera(),
    models.framing(
      gallery.find((w) => w.key === 'elder'),
      1
    )
  );
});
