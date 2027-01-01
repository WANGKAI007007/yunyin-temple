import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (name) => readFileSync(new URL('../web/' + name, import.meta.url), 'utf8');
const html = read('presence.html');
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const host = 'https://example.test/temple/';
const paint = () => new Promise((resolve) => setImmediate(resolve));

function open(query = '', decode = () => Promise.resolve()) {
  const el = () => ({
    children: [],
    style: {
      setProperty(k, v) {
        this[k] = v;
      },
    },
    setAttribute(k, v) {
      this[k] = v;
    },
    replaceChildren(...children) {
      this.children = children;
    },
    get valueAsNumber() {
      return Number(this.value);
    },
    click() {
      this.onclick();
    },
    focus() {},
    setPointerCapture() {},
    getBoundingClientRect() {
      return { height: 400, width: 600, bottom: 420 };
    },
  });
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, el()]));
  ids.name.textContent = '释迦牟尼坐像';
  ids.name.dataset = { en: 'Seated Shakyamuni' };
  ids.guide.hidden = true;
  const controls = html.split('id="angles"')[1].split('</div>')[0];
  ids.angles.children = [...controls.matchAll(/<button data-en="([^"]+)">([^<]+)<\/button>/g)].map(
    ([, en, zh]) => Object.assign(el(), { textContent: zh, dataset: { en } })
  );
  const location = new URL('presence.html' + query, host);
  runInNewContext(src, {
    URL,
    URLSearchParams,
    location,
    history: {
      replaceState(_, __, url) {
        location.href = url.href;
      },
    },
    document: {
      documentElement: {},
      getElementById: (key) => ids[key],
      createElement: el,
      querySelectorAll: () => [...ids.angles.children, ids.name],
    },
    Image: class {
      decode() {
        return decode(this.src);
      }
    },
  });
  return { ids, angles: ids.angles.children, location };
}

test('The five dual views keep the same sculpture and angle in both languages', async () => {
  for (const lang of ['', '&lang=en']) {
    const { ids, angles, location } = open('?angle=4' + lang);
    assert.equal(angles.length, 5);
    assert.equal(angles[4]['aria-pressed'], 'true');
    const modes = ['full', 'full&angle=1', 'full&angle=2', 'altar', 'face'];
    for (const [i, mode] of modes.entries()) {
      angles[i].click();
      await paint();
      assert.equal(ids.inspect.href, './bronze.html?work=yunyin&view=' + mode + lang);
      assert.equal(ids.archive.href, './proportions.html?angle=' + (i < 3 ? i : 0) + lang + '#yunyin');
      assert.equal(location.searchParams.get('angle'), String(i));
      assert.equal(ids.lang.href, '?lang=' + (lang ? 'zh-Hans' : 'en') + '&angle=' + i);
      assert.ok(ids.home.href.endsWith('look=detail&lang=' + (lang ? 'en' : 'zh-Hans')));
      assert.equal(ids.message.hidden, true);
      assert.deepEqual(
        ids.images.children.map((c) => c.children[0].src),
        [19, 20].map((v) => './pairs/v20/yunyin-' + v + '-' + i + '.webp')
      );
      assert.match(ids.images.children[1].children[0].alt, lang ? /Shakyamuni/ : /释迦牟尼/);
    }
    angles[4].onkeydown({ key: 'ArrowRight', preventDefault() {} });
    assert.equal(angles[0]['aria-pressed'], 'true');
  }
});
test('The guide can be moved independently of the two synchronised images', async () => {
  const { ids, angles } = open('?angle=99');
  await paint();
  assert.equal(angles[0]['aria-pressed'], 'true');
  ids.toggle.click();
  const pointer = {
    isPrimary: true,
    button: 0,
    pointerId: 1,
    clientX: 193,
    clientY: 120,
    preventDefault() {},
  };
  ids.height.onpointerdown(pointer);
  ids.height.onpointerup(pointer);
  assert.equal(ids.line.style.bottom, '75%');
  ids.zoom.click();
  ids.images.onpointerdown(pointer);
  ids.images.onpointermove({ ...pointer, clientX: 133, clientY: 160 });
  assert.equal(ids.images.style['--focus-x'], '70%');
  assert.equal(ids.images.style['--focus-y'], '25%');
  assert.equal(ids.line.style.bottom, '75%');
  ids.zoom.onkeydown({ key: 'Escape' });
  assert.equal(ids.images['data-zoom'], '1');
  ids.height.onkeydown({ key: 'Escape' });
  assert.equal(ids.guide.hidden, true);
});
test('A slow or missing image cannot leave a comparison showing two different views', async () => {
  let release;
  const slow = new Promise((resolve) => {
    release = resolve;
  });
  let failed = false;
  const { ids, angles } = open('', (src) => {
    if (src.endsWith('20-0.webp')) return slow;
    if (src.endsWith('20-4.webp') && !failed) {
      failed = true;
      throw Error('Missing');
    }
  });
  assert.equal(ids.zoom.disabled, true);
  angles[4].click();
  await paint();
  assert.equal(ids.message.hidden, false);
  assert.equal(ids.images.children.length, 0);
  ids.message.children[0].click();
  await paint();
  release();
  await paint();
  assert.equal(ids.images.children.length, 2);
  assert.ok(ids.images.children.every((c) => c.children[0].src.endsWith('-4.webp')));
});
test('3D honours the comparison angle and the hosted base of an offline viewer', () => {
  const source = read('bronze.js');
  const detail = source.slice(
    source.indexOf('function presenceLink('),
    source.indexOf("all('[data-angle]')")
  );
  for (const [view, bodyAngle, camera] of [
    [1, 0, 0],
    [1, 1, 1],
    [1, 2, 2],
    [4, 0, 3],
    [0, 0, 4],
    [5, 0, 4],
    [1, 3, 0],
  ]) {
    const ids = Object.fromEntries(
      [...read('bronze.html').matchAll(/id="([^"]+)"/g)].map(([, id]) => [
        id,
        { classList: { toggle() {} }, setAttribute() {} },
      ])
    );
    ids.compareNew.href = host + 'portraits.html?lang=en#yunyin';
    runInNewContext(detail + '\ndetailUI();', {
      works: [{ key: 'yunyin' }],
      work: 0,
      URL,
      quiet: false,
      view,
      bodyAngle,
      en: 1,
      detail: 0,
      studies: [],
      $: (id) => ids[id],
      detailsFor: () => [],
      hasBodyViews: () => true,
      select() {},
      text: (_, en) => en,
    });
    assert.equal(ids.presence.href, host + 'presence.html?angle=' + camera + '&lang=en');
    if (view === 1) {
      assert.equal(ids.bodyPair.href, bodyAngle === 3 ? ids.compareNew.href : ids.presence.href);
      assert.equal(new URL(ids.compareNew.href).pathname, '/temple/proportions.html');
    }
  }
});
