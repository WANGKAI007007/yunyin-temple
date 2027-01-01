import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../web/proportions.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
const flush = () => new Promise((resolve) => setImmediate(resolve));

function open(url = '', decode = () => Promise.resolve()) {
  const location = new URL('https://example.org/yunyin-temple/proportions.html' + url);
  function element() {
    return {
      children: [],
      style: {},
      setAttribute(k, v) {
        this[k] = v;
      },
      replaceChildren(...children) {
        this.children = children;
      },
      click() {
        this.onclick();
      },
      focus() {},
      setPointerCapture() {},
      getBoundingClientRect() {
        return { bottom: 420, height: 400 };
      },
      get valueAsNumber() {
        return Number(this.value);
      },
    };
  }
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map((m) => [m[1], element()]));
  ids.guide.hidden = true;
  for (const group of ['works', 'angles']) {
    const markup = html.split('id="' + group + '"')[1].split('</div>')[0];
    ids[group].children = [...markup.matchAll(/<button data-en="([^"]+)">([^<]+)<\/button>/g)].map(
      ([, en, zh]) => Object.assign(element(), { textContent: zh, dataset: { en } })
    );
  }
  runInNewContext(script, {
    URL,
    URLSearchParams,
    location,
    history: {
      replaceState(_, __, next) {
        location.href = next.href;
      },
    },
    document: {
      documentElement: {},
      getElementById: (id) => ids[id],
      createElement: element,
      querySelectorAll: () => [...ids.works.children, ...ids.angles.children],
    },
    window: { addEventListener() {} },
    Image: class {
      decode() {
        return decode(this.src);
      }
    },
  });
  return ids;
}

test('The four full figures share three camera angles and retain the selected work across links', async () => {
  const ids = open('?work=king3&lang=en&angle=1');
  assert.equal(ids.name.textContent, 'Vaishravana');
  assert.equal(ids.lang.href, '?lang=zh-Hans&angle=1#king3');
  for (let k = 0; k < 4; k++) {
    ids.works.children[k + 1].click();
    for (let a = 0; a < 3; a++) {
      ids.angles.children[a].click();
      await flush();
      assert.equal(ids.message.hidden, true);
      assert.deepEqual(
        ids.images.children.map((img) => img.src),
        [17, 18].map((v) => './pairs/v18/king' + k + '-' + v + '-' + a + '.webp')
      );
      assert.equal(ids.inspect.href, './bronze.html?work=king' + k + '&view=full&lang=en');
      assert.equal(ids.archive.href, './portraits.html?lang=en#king' + k);
      assert.ok(ids.home.href.endsWith('&statue=king' + k + '&lang=en'));
    }
  }
});

test('Both Buddha links open seated views, including the right hall, guide and archive', async () => {
  const ids = open('?lang=en&angle=2#yunyin');
  assert.equal(ids.name.textContent, 'Seated Shakyamuni');
  assert.match(ids.hall.textContent, /Main Hall/);
  assert.equal(ids.lang.href, '?lang=zh-Hans&angle=2#yunyin');
  assert.equal(ids.home.href, './?start=hall&look=detail&lang=en');
  assert.equal(ids.inspect.href, './bronze.html?work=yunyin&view=full&lang=en');
  assert.equal(ids.archive.href, './portraits15.html?lang=en#yunyin');
  for (const [index, button] of ids.angles.children.entries()) {
    button.click();
    await flush();
    assert.deepEqual(
      ids.images.children.map((img) => img.src),
      [17, 18].map((v) => './pairs/v18/yunyin-' + v + '-' + index + '.webp')
    );
  }
  ids.toggle.click();
  assert.match(ids.note.textContent, /chin/);
  ids.works.children[1].click();
  assert.match(ids.note.textContent, /armour/);
  assert.equal(ids.lang.href, '?lang=zh-Hans&angle=2#king0');
  const zh = open('?work=yunyin');
  assert.equal(zh.name.textContent, '释迦牟尼坐像');
  assert.equal(zh.home.href, './?start=hall&look=detail&lang=zh-Hans');
  assert.equal(zh.archive.href, './portraits15.html#yunyin');
  zh.toggle.click();
  assert.match(zh.note.textContent, /手印/);
});

test('Late, failed and retried image loads never show an unmatched pair', async () => {
  let finish,
    fail = true;
  const ids = open('?angle=9#unknown', (src) => {
    if (src.endsWith('king0-17-0.webp'))
      return new Promise((r) => {
        finish = r;
      });
    if (src.endsWith('king1-18-0.webp') && fail) return Promise.reject(new Error('offline'));
    return Promise.resolve();
  });
  ids.works.children[1].onkeydown({ key: 'ArrowRight', preventDefault() {} });
  await flush();
  assert.equal(ids.images.children.length, 0);
  fail = false;
  ids.message.children[0].click();
  await flush();
  finish();
  await flush();
  assert.equal(ids.images.children.length, 2);
  assert.ok(ids.images.children.every((img) => img.src.includes('king1-')));
  assert.equal(ids.message.hidden, true);
});

test('The guide stays at the same height when switching views and supports keyboard dismissal', () => {
  const ids = open();
  assert.equal(ids.name.textContent, '持国天王 · 琵琶');
  assert.equal(ids.works.children[1]['aria-pressed'], 'true');
  ids.toggle.click();
  const pointer = { isPrimary: true, button: 0, pointerId: 1, clientY: 120, preventDefault() {} };
  ids.height.onpointerdown(pointer);
  ids.height.onpointerup(pointer);
  ids.height.onpointermove({ ...pointer, clientY: 300 });
  ids.angles.children[0].onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(ids.angles.children[2]['aria-pressed'], 'true');
  assert.equal(ids.line.style.bottom, '75%');
  ids.height.onkeydown({ key: 'Escape' });
  assert.equal(ids.guide.hidden, true);
  assert.equal(ids.toggle['aria-pressed'], 'false');
});
