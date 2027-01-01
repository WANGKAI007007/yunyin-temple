import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const asset = (p) => readFileSync(new URL('../web/' + p, import.meta.url));
const html = String(asset('portraits.html'));
const js = html.match(/<script>([\s\S]+?)<\/script>/)[1];

// The offline page must run without a framework or web server.
function openPage(script = js, query = '?angle=2', hash = '#king0') {
  const events = {};
  function el() {
    return {
      children: [],
      style: {
        setProperty(k, v) {
          this[k] = v;
        },
      },
      classList: {
        toggle(k, v) {
          this[k] = v;
        },
      },
      append(...children) {
        this.children.push(...children);
      },
      setAttribute(k, v) {
        this[k] = v;
      },
      focus() {},
      setPointerCapture() {},
      decode() {
        return Promise.resolve();
      },
      getBoundingClientRect() {
        return { left: 0, top: 0, width: 400, height: 400 };
      },
      get valueAsNumber() {
        return Number(this.value);
      },
    };
  }
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map((m) => [m[1], el()]));
  const views = Array.from({ length: 6 }, el);
  ids.wipe.value = '36';
  const location = new URL('https://example.org/yunyin-temple/portraits.html' + query + hash);
  runInNewContext(script, {
    URL,
    URLSearchParams,
    Image: el,
    location,
    history: {
      replaceState(_, __, url) {
        location.href = url.href;
      },
    },
    document: {
      getElementById: (k) => ids[k],
      createElement: el,
      querySelectorAll: (q) => (q === '.views button' ? views : []),
      documentElement: {},
    },
    window: {
      addEventListener(k, v) {
        events[k] = v;
      },
    },
  });
  return { ids, views, events, location };
}

test('All 24 comparison views resolve to distinct 920 px frames from both source versions', async () => {
  const { ids, views } = openPage();
  const unique = new Set();
  for (let k = 0; k < 4; k++) {
    ids.grid.children[k].onclick();
    for (let a = 0; a < 6; a++) {
      views[a].onclick();
      for (const [img, v] of [
        [ids.older, 16],
        [ids.newer, 17],
      ]) {
        assert.equal(img.src, './pairs/v' + v + '/king' + k + '-' + v + '-' + a + '.webp');
        const bytes = asset(img.src);
        assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8 ');
        for (const p of [26, 28]) assert.equal(bytes.readUInt16LE(p) & 16383, 920);
        unique.add(createHash('sha256').update(bytes).digest('hex'));
      }
      assert.ok(ids.prevEdition.href.endsWith('?angle=' + a + '#king' + k));
    }
  }
  await new Promise((r) => setImmediate(r));
  assert.equal(ids.message.hidden, true);
  assert.equal(unique.size, 48);
});
test('Zoom keeps the clip separate while panning, scrubbing, resetting and changing angles', () => {
  const { ids, views, events } = openPage();
  const { frame, wipe } = ids;
  const pointer = (x, y) => ({
    clientX: x,
    clientY: y,
    isPrimary: true,
    button: 0,
    pointerId: 1,
    preventDefault() {},
  });
  ids.zoom.onclick();
  assert.equal(frame.style['--scale'], '2');
  wipe.onpointerdown(pointer(350, 230));
  wipe.onpointerup(pointer(250, 110));
  assert.equal(frame.style['--x'], '75%');
  assert.equal(frame.style['--y'], '80%');
  assert.equal(frame.style['--div'], '36%');
  wipe.onpointerdown(pointer(144, 120));
  wipe.onpointermove(pointer(320, 120));
  wipe.onpointerup(pointer(320, 120));
  assert.equal(frame.style['--div'], '80%');
  assert.equal(frame.style['--x'], '75%');
  ids.after.onclick();
  wipe.onpointerdown(pointer(350, 230));
  wipe.onpointerup(pointer(-100, -220));
  assert.equal(frame.style['--x'], '100%');
  assert.equal(frame.style['--div'], '0%');
  events.keydown({ key: 'Escape', target: wipe });
  assert.equal(frame.style['--scale'], '1');
  ids.zoom.onclick();
  views[3].onclick();
  assert.equal(frame.style['--scale'], '1');
  assert.equal(frame.style['--x'], '50%');
  assert.equal(ids.inspect.href, './bronze.html?work=king0&view=robe&detail=1');
});
test('English deep link retains hand framing, language and previous edition when switching guardians', () => {
  const { ids } = openPage(js, '?angle=2&lang=en', '#king2');
  ids.next.onclick();
  assert.equal(ids.inspect.href, './bronze.html?work=king3&lang=en&view=hands&detail=2');
  assert.equal(ids.prevEdition.href, './portraits16.html?angle=2&lang=en#king3');
  ids.zoom.onclick();
  assert.equal(ids.zoom.textContent, 'Reset 1×');
});
