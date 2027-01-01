import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (name) => readFileSync(new URL('../web/' + name, import.meta.url), 'utf8');
const html = read('visage.html');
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
      return { height: 400, width: 600, left: 20, bottom: 420 };
    },
  });
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, el()]));
  ids.name.textContent = '释迦牟尼坐像';
  ids.name.dataset = { en: 'Seated Shakyamuni' };

  const controls = html.split('id="angles"')[1].split('</div>')[0];
  ids.angles.children = [...controls.matchAll(/<button data-en="([^"]+)">([^<]+)<\/button>/g)].map(
    ([, en, zh]) => Object.assign(el(), { textContent: zh, dataset: { en } })
  );
  const location = new URL('visage.html' + query, host);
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

test('A slow or missing image cannot leave a comparison showing two different views', async () => {
  let release;
  const slow = new Promise((resolve) => {
    release = resolve;
  });
  let failed = false;
  const { ids, angles } = open('', (src) => {
    if (src.endsWith('20-0.webp')) return slow;
    if (src.endsWith('21-4.webp') && !failed) {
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
const pointer = (clientX, clientY = 120, pointerId = 1) => ({
  isPrimary: true,
  button: 0,
  pointerId,
  clientX,
  clientY,
  preventDefault() {},
});
test('Wiping reaches either edge, cancels safely, and keeps native keyboard support', async () => {
  const { ids, angles } = open('?angle=-1');
  await paint();
  assert.equal(angles[0]['aria-pressed'], 'true');
  assert.equal(ids.zoom.hidden, true);
  assert.equal(ids.frame.style['--cut'], '50%');
  ids.old.click();
  assert.equal(ids.frame.style['--cut'], '100%');
  ids.new.click();
  assert.equal(ids.frame.style['--cut'], '0%');
  ids.wipe.onpointerdown(pointer(170));
  assert.equal(ids.frame.style['--cut'], '25%');
  ids.wipe.onpointermove(pointer(850));
  assert.equal(ids.frame.style['--cut'], '100%');
  ids.wipe.onpointermove(pointer(-100));
  assert.equal(ids.frame.style['--cut'], '0%');
  ids.wipe.onpointercancel(pointer(-100));
  ids.wipe.onpointermove(pointer(320));
  assert.equal(ids.frame.style['--cut'], '0%');
  ids.wipe.value = '64';
  ids.wipe.oninput();
  assert.equal(ids.frame.style['--cut'], '64%');
  assert.equal(ids.wipe['aria-valuetext'], 'Beta 20 64% · Beta 21 36%');
  ids.wipe.onkeydown({ key: 'Escape' });
  assert.equal(ids.frame.style['--cut'], '50%');
  angles[0].onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(angles[5]['aria-pressed'], 'true');
});
test('Paired mode zooms and pans together, then resets for a new angle or a wipe', async () => {
  const { ids, angles, location } = open('?angle=3');
  await paint();
  ids.both.click();
  assert.equal(ids.pair['data-pair'], 'true');
  assert.equal(ids.guide.hidden, true);
  assert.equal(ids.zoom.hidden, false);
  assert.equal(location.searchParams.get('mode'), 'pair');
  ids.zoom.click();
  ids.images.onpointerdown(pointer(210));
  ids.images.onpointermove(pointer(90, 60, 2));
  assert.equal(ids.images.style['--focus-x'], '50%');
  ids.images.onpointermove(pointer(90, 60));
  assert.equal(ids.images.style['--focus-x'], '90%');
  assert.equal(ids.images.style['--focus-y'], '65%');
  ids.images.onpointerup(pointer(90, 60));
  ids.images.onpointermove(pointer(220, 0));
  assert.equal(ids.images.style['--focus-x'], '90%');
  angles[1].click();
  await paint();
  assert.equal(ids.images['data-zoom'], '1');
  assert.equal(ids.images.style['--focus-x'], '50%');
  assert.equal(ids.pair['data-pair'], 'true');
  ids.zoom.click();
  ids.slide.click();
  assert.equal(ids.images['data-zoom'], '1');
  assert.equal(ids.pair['data-pair'], 'false');
  assert.equal(ids.guide.hidden, false);
  assert.equal(location.searchParams.has('mode'), false);
});
test('Six bilingual studies preserve the subject, material, angle, layout and matching archive', async () => {
  for (const lang of ['', '&lang=en']) {
    const { ids, angles, location } = open('?mode=pair&angle=4' + lang);
    assert.equal(angles.length, 6);
    assert.equal(angles[4]['aria-pressed'], 'true');
    for (const [i, button] of angles.entries()) {
      button.click();
      await paint();
      assert.equal(location.searchParams.get('angle'), String(i));
      assert.equal(ids.message.hidden, true);
      assert.equal(ids.lang.href, '?lang=' + (lang ? 'zh-Hans' : 'en') + '&angle=' + i + '&mode=pair');
      assert.equal(ids.archive.href, './presence.html?angle=' + [4, 1, 3, 4, 4, 1][i] + lang);
      assert.deepEqual(
        ids.images.children.map((c) => c.children[0].src),
        [20, 21].map((v) => './pairs/v21/yunyin-' + v + '-' + i + '.webp')
      );
      assert.match(ids.images.children[1].children[0].alt, lang ? /Shakyamuni/ : /释迦牟尼/);
      const url = new URL(ids.inspect.href, host);
      assert.equal(url.pathname, '/temple/bronze.html');
      const q = url.searchParams;
      assert.equal(q.get('work'), 'yunyin');
      assert.equal(q.get('study'), String(i));
      assert.equal(q.get('view'), ['face', 'face', 'altar', 'eyes', 'face', 'face'][i]);
      assert.equal(q.get('finish'), i === 5 ? 'clay' : null);
      assert.equal(q.get('pair'), '1');
      assert.equal(q.get('lang'), lang ? 'en' : null);
    }
  }
});
// Exercise camera selection and the return link using the same numeric presets
// as the two offline renders. No image download, WebGL or live site is required.
test('3D studies retain their measured camera framing and route back via the hosted base', async () => {
  const bronze = read('bronze.js');
  const camera = bronze.slice(
    bronze.indexOf('const faceCameras ='),
    bronze.indexOf('function presenceLink(')
  );
  const back = bronze.slice(
    bronze.indexOf('function linkFaceStudy('),
    bronze.indexOf('function openCatalog(')
  );
  const renderer = readFileSync(new URL('../scripts/visage21.mjs', import.meta.url), 'utf8');
  const paired = runInNewContext(
    renderer.slice(renderer.indexOf('const key ='), renderer.indexOf('let render,')) + '\n views;'
  );
  const { ids, angles } = open('?mode=pair&lang=en');
  for (const [i, b] of angles.entries()) {
    b.click();
    const url = new URL(ids.inspect.href, host);
    const params = url.searchParams;
    const env = {
      params,
      URL,
      init: 0,
      work: 0,
      works: [{ key: 'yunyin' }],
      quiet: false,
      view: [0, 0, 4, 5, 0, 0][i],
      en: 1,
      bodyAngle: 0,
      clay: i === 5,
    };
    const links = { compareNew: { href: host + 'portraits.html' }, visage: {}, visageLink: {} };
    env.$ = (id) => links[id];
    const result = runInNewContext(camera + back + '\n linkFaceStudy(); pose();', env);
    assert.deepEqual(Array.from(result), Array.from(paired[i]).slice(1));
    assert.equal(links.visage.href, host + 'visage.html?angle=' + i + '&lang=en&mode=pair');
    assert.equal(links.visageLink.href, links.visage.href);
    assert.equal(links.visageLink.hidden, false);
  }
});
