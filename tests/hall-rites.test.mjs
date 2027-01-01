import test from 'node:test';
import assert from 'node:assert/strict';
import { createHallRites, riteBook, riteLimits, scrollLeaves } from '../web/hall-rites.js';
import { riteWords } from '../web/rite-words.js';
import { text as sutra } from '../web/copybook.js';

test('The hall scroll reuses the complete 260-character copybook in ten intact readings', () => {
  assert.equal(scrollLeaves.length, 10);
  assert.ok(scrollLeaves.every((leaf) => leaf.length > 0));
  assert.equal(scrollLeaves.join(''), sutra);
  assert.ok(scrollLeaves[2].startsWith('舍利子是'));
  assert.ok(scrollLeaves.at(-1).startsWith('故说般若'));
  assert.deepEqual(Object.keys(riteWords).sort(), ['en', 'ja', 'th', 'zh-Hans', 'zh-Hant']);
  for (const text of Object.values(riteWords)) {
    assert.deepEqual(Object.keys(text), Object.keys(riteWords.en));
    assert.ok(Object.values(text).every((s) => s.trim()));
    for (const hall of Object.keys(riteLimits)) assert.ok(text[hall]);
  }
});

test('Each offering is bounded and reset leaves neighbouring halls unchanged', () => {
  const gifts = [],
    book = riteBook((hall, n) => gifts.push([hall, n]));
  for (const hall of ['maitreya', 'medicine', 'guanyin', 'manjusri', 'zen', 'plum']) {
    assert.equal(book.visit(hall).step, 0);
    for (let i = 1; i <= riteLimits[hall]; i++) {
      assert.equal(book.advance(hall), true);
      assert.deepEqual(gifts.at(-1), [hall, i]);
    }
    assert.equal(book.advance(hall), false);
  }
  book.reset('medicine');
  assert.deepEqual(gifts.at(-1), ['medicine', 0]);
  assert.equal(book.visit('medicine').step, 0);
  assert.equal(book.visit('maitreya').step, 3);
  assert.throws(() => book.advance('__proto__'), RangeError);
});

test('The guardian activity does not award a step to a wrong or repeated emblem', () => {
  const book = riteBook();
  for (const emblem of ['lute', 'sword', 'dragon', 'parasol']) {
    assert.equal(book.advance('kings', 'flower'), false);
    assert.equal(book.advance('kings', emblem), true);
    assert.equal(book.advance('kings', emblem), false);
  }
  assert.equal(book.visit('kings').step, 4);
});

// A minimal DOM mounts the actual action handlers, not a separate test flow.
// Canvas image quality and articulation are covered by devotee.test.mjs.
function fixture(t, shared = true) {
  class Element {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.dataset = {};
      this.style = {};
      this.attrs = {};
      this.classList = { add() {}, remove() {}, toggle() {} };
    }
    get lastElementChild() {
      return this.children.at(-1);
    }
    get firstElementChild() {
      return this.children[0];
    }
    append(...children) {
      this.children.push(...children);
    }
    prepend(...children) {
      this.children.unshift(...children);
    }
    replaceChildren(...children) {
      this.children = children;
    }
    setAttribute(key, value) {
      this.attrs[key] = String(value);
    }
    addEventListener(type, handler) {
      this['on' + type] = handler;
    }
    showModal() {
      this.open = true;
    }
    close() {
      this.open = false;
    }
    focus() {}
    get elements() {
      return [this, ...this.children.flatMap((child) => child.elements)];
    }
  }
  const body = new Element('body');
  const before = globalThis.document;
  globalThis.document = {
    body,
    documentElement: { hasAttribute: (key) => key === 'data-sitting-room' && shared },
    createElement: (tag) => new Element(tag),
    createElementNS: (_, tag) => new Element(tag),
  };
  t.after(() => {
    if (before === undefined) delete globalThis.document;
    else globalThis.document = before;
  });
  const gifts = [],
    actions = [];
  const app = createHallRites({
    lang: () => 'zh-Hans',
    reduce: false,
    onGift: (...args) => gifts.push(args),
    onPractice: (type) => actions.push(type),
    onClose: () => actions.push('close'),
  });
  const find = (tag) => body.elements.find((el) => el.tag === tag);
  const button = (label) =>
    body.elements.find(
      (el) =>
        el.tag === 'button' &&
        (el.attrs['aria-label'] === label || el.lastElementChild?.textContent === label)
    );
  function tap(label) {
    const el = button(label);
    assert.ok(el && !el.disabled, 'Expected an enabled ' + label);
    el.onclick();
  }
  return { app, actions, gifts, find, tap, button };
}

test('The wish is cleared on exit, remains literal text and never reaches the offering callback', (t) => {
  const { app, gifts, find, tap, button } = fixture(t);
  app.open('guanyin');
  tap('供一朵莲');
  assert.ok(button('收起愿文').disabled);
  const draft = find('textarea');
  draft.value = '<private>wish</private>';
  draft.oninput();
  tap('收起');
  tap('展开');
  assert.equal(find('textarea').value, draft.value);
  tap('离开');
  assert.equal(app.active, false);
  app.open('guanyin');
  assert.equal(find('textarea').value, '');
  const fresh = find('textarea');
  fresh.value = '<private>again</private>';
  fresh.oninput();
  tap('收起愿文');
  assert.equal(find('textarea'), undefined);
  assert.deepEqual(gifts, [
    ['guanyin', 1],
    ['guanyin', 2],
  ]);
  tap('重新开始');
  tap('供一朵莲');
  tap('默念');
  assert.deepEqual(gifts.slice(-3), [
    ['guanyin', 0],
    ['guanyin', 1],
    ['guanyin', 2],
  ]);
  app.close();
});

test('The pavilion remembers its page and hands off to tracing after the dialog exits', (t) => {
  const { app, tap, actions, find, button } = fixture(t);
  app.open('manjusri');
  tap('展卷读经');
  assert.ok(button('上页').disabled);
  for (let i = 1; i < 10; i++) {
    tap('下页');
    assert.equal(find('article').textContent, scrollLeaves[i]);
  }
  assert.ok(button('下页').disabled);
  tap('合卷');
  tap('展卷读经');
  assert.equal(find('article').textContent, scrollLeaves.at(-1));
  tap('抄经');
  assert.deepEqual(actions, ['close', 'ink']);
  assert.equal(app.active, false);
});

test('Walking away cancels practice and all retreat routes close cleanly before switching', (t) => {
  const { app, tap, actions, gifts, find } = fixture(t);
  app.open('zen');
  tap('随息一回');
  app.draw(null, 400, 800, false, 0);
  find('dialog').oncancel({ preventDefault() {} });
  app.draw(null, 400, 800, false, 10);
  assert.equal(gifts.length, 0);
  app.open('zen');
  tap('随息一回');
  app.draw(null, 400, 800, false, 20);
  app.draw(null, 400, 800, false, 30);
  assert.deepEqual(gifts, [['zen', 1]]);
  tap('独坐');
  app.open('zen');
  tap('同坐');
  app.open('zen');
  tap('拨念珠');
  assert.deepEqual(actions, ['close', 'close', 'sit', 'close', 'together', 'close', 'count']);
});

test('Static builds omit online seating and each of the six halls permits an independent bow', (t) => {
  const { app, button, tap } = fixture(t, false);
  for (const id of ['maitreya', 'medicine', 'kings', 'manjusri', 'guanyin', 'zen']) {
    app.open(id);
    if (id === 'zen') assert.equal(button('同坐'), undefined);
    tap('礼拜一次');
    tap('离开');
    assert.equal(app.active, false);
  }
});

test('Fruit, lights, blossoms and guardian prompts keep separate progress between visits', (t) => {
  const { app, tap, button, gifts } = fixture(t);
  app.open('maitreya');
  tap('敬供 苹果');
  tap('离开');
  app.open('medicine');
  for (let n = 1; n <= 7; n++) {
    tap('点一盏灯');
    assert.deepEqual(gifts.at(-1), ['medicine', n]);
  }
  assert.equal(button('点一盏灯'), undefined);
  tap('离开');
  app.open('plum');
  for (let n = 0; n < 3; n++) tap('再看一朵');
  assert.deepEqual(gifts.at(-1), ['plum', 3]);
  tap('离开');
  app.open('maitreya');
  tap('敬供 蜜橘');
  tap('敬供 寿桃');
  assert.deepEqual(gifts.at(-1), ['maitreya', 3]);
  tap('离开');
  app.open('kings');
  tap('龙');
  assert.deepEqual(gifts.at(-1), ['maitreya', 3]);
  for (const title of ['琵琶', '宝剑', '龙', '宝伞']) tap(title);
  tap('合掌祈愿');
  assert.equal(button('合掌祈愿'), undefined);
  assert.deepEqual(
    gifts.slice(-4),
    [1, 2, 3, 4].map((n) => ['kings', n])
  );
  app.close();
});
