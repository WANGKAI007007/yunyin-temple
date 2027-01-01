import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const archive = 'proportions18.html',
  current = 'proportions.html';
const pages = Object.fromEntries(
  [archive, current].map((file) => {
    const html = readFileSync(new URL('../web/' + file, import.meta.url), 'utf8');
    return [file, { html, script: html.match(/<script>([\s\S]+?)<\/script>/)[1] }];
  })
);
const flush = () => new Promise((resolve) => setImmediate(resolve));

function open(url = '', decode = () => Promise.resolve(), page = archive) {
  const { html, script } = pages[page];
  const location = new URL('https://example.org/yunyin-temple/' + page + url);
  function element() {
    return {
      children: [],
      style: {
        setProperty(name, value) {
          this[name] = value;
        },
      },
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
        return { bottom: 420, height: 400, width: 600 };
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

const show = (url, decode) => open(url, decode, current);
const sources = (ids) => ids.images.children.map((half) => half.children[0].src);

test('Beta 19 opens on the seated Buddha and includes all twenty matched camera pairs', async () => {
  const ids = show();
  await flush();
  assert.equal(ids.name.textContent, '释迦牟尼坐像');
  assert.equal(ids.works.children[0]['aria-pressed'], 'true');
  assert.equal(ids.angles.children.length, 4);
  assert.deepEqual(sources(ids), ['./pairs/v19/yunyin-18-0.webp', './pairs/v19/yunyin-19-0.webp']);
  const visited = new Set();
  for (const [i, key] of ['yunyin', 'king0', 'king1', 'king2', 'king3'].entries()) {
    ids.works.children[i].click();
    for (const [a, button] of ids.angles.children.entries()) {
      button.click();
      await flush();
      assert.equal(ids.message.hidden, true);
      assert.equal(button['aria-pressed'], 'true');
      assert.deepEqual(
        sources(ids),
        [18, 19].map((v) => './pairs/v19/' + key + '-' + v + '-' + a + '.webp')
      );
      for (const src of sources(ids)) visited.add(src);
      assert.equal(
        ids.inspect.href,
        './bronze.html?work=' +
          key +
          '&view=' +
          (a === 3 ? 'stance' : 'full') +
          (a === 1 || a === 2 ? '&angle=' + a : '')
      );
      assert.equal(ids.archive.href, './proportions18.html?angle=' + (a === 3 ? 0 : a) + '#' + key);
      assert.equal(ids.lang.href, '?lang=en&angle=' + a + '#' + key);
      if (a === 3) assert.match(ids.note.textContent, i === 0 ? /衣褶/ : /靴尖/);
    }
  }
  assert.equal(visited.size, 40);
});
test('Beta 19 detail deep links preserve the chosen sculpture, gallery, language and hall', async () => {
  const ids = show('?work=king2&angle=3&lang=en');
  await flush();
  assert.equal(ids.name.textContent, 'Virupaksha');
  assert.equal(ids.angles.children[3].textContent, 'Detail');
  assert.match(ids.note.textContent, /knees/);
  assert.equal(ids.inspect.href, './bronze.html?work=king2&view=stance&lang=en');
  assert.equal(ids.archive.href, './proportions18.html?angle=0&lang=en#king2');
  assert.equal(ids.home.href, './?start=kings&look=detail&statue=king2&lang=en');
  assert.equal(ids.lang.href, '?lang=zh-Hans&angle=3#king2');
  ids.works.children[0].click();
  assert.equal(ids.inspect.href, './bronze.html?work=yunyin&view=stance&lang=en');
  assert.equal(ids.home.href, './?start=hall&look=detail&lang=en');
  ids.angles.children[3].onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(ids.inspect.href, './bronze.html?work=yunyin&view=full&angle=2&lang=en');
  assert.equal(ids.archive.href, './proportions18.html?angle=2&lang=en#yunyin');
  const prior = open(ids.archive.href.slice(ids.archive.href.indexOf('?')));
  assert.equal(prior.name.textContent, 'Seated Shakyamuni');
  assert.equal(prior.angles.children[2]['aria-pressed'], 'true');
  const unknown = show('?angle=4#unrelated');
  assert.equal(unknown.name.textContent, '释迦牟尼坐像');
  assert.equal(unknown.angles.children[0]['aria-pressed'], 'true');
});
test('Beta 19 2× pan is shared, bounded, keyboard accessible, and resets when changing views', async () => {
  const ids = show('?angle=3#king1');
  await flush();
  assert.equal(ids.zoom.disabled, false);
  ids.zoom.click();
  assert.equal(ids.images['data-zoom'], '2');
  assert.equal(ids.scale.textContent, '1×');
  const pointer = {
    pointerId: 2,
    isPrimary: true,
    button: 0,
    clientX: 400,
    clientY: 180,
    preventDefault() {},
  };
  ids.images.onpointerdown(pointer);
  ids.images.onpointermove({ ...pointer, pointerId: 9, clientX: 640 });
  assert.equal(ids.images.style['--focus-x'], '50%');
  ids.images.onpointermove({ ...pointer, clientX: 475, clientY: -60 });
  assert.equal(ids.images.style['--focus-x'], '25%');
  assert.equal(ids.images.style['--focus-y'], '100%');
  ids.images.onpointerup(pointer);
  ids.images.onpointermove({ ...pointer, clientX: 640 });
  assert.equal(ids.images.style['--focus-x'], '25%');
  ids.zoom.onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(ids.images.style['--focus-x'], '20%');
  ids.zoom.onkeydown({ key: 'Escape' });
  assert.equal(ids.images['data-zoom'], '1');
  ids.zoom.click();
  ids.toggle.click();
  ids.angles.children[3].onkeydown({ key: 'ArrowRight', preventDefault() {} });
  assert.equal(ids.angles.children[0]['aria-pressed'], 'true');
  assert.equal(ids.images['data-zoom'], '1');
  assert.equal(ids.images.style['--focus-x'], '50%');
  assert.equal(ids.guide.hidden, false);
  assert.match(ids.note.textContent, /水平线/);
});
test('Beta 19 blocks zoom until both images are ready and discards stale or failed pairs', async () => {
  let complete,
    offline = true;
  const ids = show('?angle=3#yunyin', (src) => {
    if (src.endsWith('yunyin-18-3.webp'))
      return new Promise((r) => {
        complete = r;
      });
    if (offline && src.endsWith('king0-19-3.webp')) return Promise.reject(new Error('missing'));
    return Promise.resolve();
  });
  ids.works.children[1].click();
  await flush();
  assert.equal(ids.zoom.disabled, true);
  assert.equal(ids.images.children.length, 0);
  offline = false;
  ids.message.children[0].click();
  await flush();
  complete();
  await flush();
  assert.equal(ids.zoom.disabled, false);
  assert.deepEqual(
    sources(ids),
    [18, 19].map((v) => './pairs/v19/king0-' + v + '-3.webp')
  );
});
