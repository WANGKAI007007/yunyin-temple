// Each visit has its own draft and progress. No wish is copied into the record,
// callbacks, local storage, history or a URL. Closing the dialog clears the draft.
import { drawDevotee } from './devotee.js';
import { text as sutra } from './copybook.js';
import { beadTap } from './sound.js';
import { riteWords } from './rite-words.js';

const figures = {
  maitreya: 'budai',
  kings: 'guardians',
  medicine: 'healer',
  guanyin: 'white',
  manjusri: 'wisdom',
  zen: 'statue',
  plum: 'tree',
};
export const riteLimits = Object.freeze({
  maitreya: 3,
  kings: 4,
  medicine: 7,
  guanyin: 2,
  manjusri: 1,
  zen: 1,
  plum: 3,
});
// Match the ten original paragraphs in the existing simplified Chinese transcription.
const boundaries = [0, 25, 52, 72, 97, 124, 143, 173, 195, 229, sutra.length];
export const scrollLeaves = Object.freeze(
  boundaries.slice(1).map((end, i) => sutra.slice(boundaries[i], end))
);
const fruits = ['apple', 'orange', 'peach'];
const directions = ['east', 'south', 'west', 'north'];
const emblems = ['lute', 'sword', 'dragon', 'parasol'];
const stages = ['bud', 'bloom', 'branch'];
const newRecord = () => ({ step: 0, bows: 0, page: 0, reading: false, prayed: false });
export function riteBook(notify = () => {}) {
  const records = new Map();
  const visit = (id) => {
    if (!Object.prototype.hasOwnProperty.call(riteLimits, id)) throw RangeError('Unknown hall');
    if (!records.has(id)) records.set(id, newRecord());
    return records.get(id);
  };
  return {
    visit,
    advance(id, choice) {
      const r = visit(id);
      if (r.step >= riteLimits[id] || (id === 'kings' && choice !== emblems[r.step])) return false;
      r.step++;
      notify(id, r.step);
      return true;
    },
    reset(id) {
      Object.assign(visit(id), newRecord());
      notify(id, 0);
    },
  };
}

const glyphs = {
  exit: 'M8 8l16 16M24 8 8 24',
  hide: 'M6 12l10 10 10-10',
  show: 'M6 21l10-10 10 10',
  next: 'M12 6l10 10-10 10',
  prev: 'M20 6 10 16l10 10',
  tick: 'm5 17 7 7 15-16',
  apple:
    'M16 10C3 3 2 20 9 27Q12 30 16 28Q20 30 23 27C30 20 29 3 16 10ZM16 10q-1-5-5-7M17 8q6 0 7-6-7-1-7 6M9 17q0-3 3-4',
  orange:
    'M16 8C0 8 0 29 16 29S32 8 16 8ZM16 9q0-4-5-6m5 5q4-7 10-5-3 6-10 5m-4 5q4-2 8 0M10 19v1m3 2v1',
  peach: 'M16 28C-3 30 3 11 12 9Q17 7 18 2Q27 11 28 18Q29 26 16 28ZM9 27Q18 23 18 8M8 12L2 9q0 9 3 10',
  lute: 'M16 12 24 2l5 4-10 9C27 25 10 34 5 26S12 10 16 12ZM23 9 9 23m-1-2 4 5M21 5l-2-2m7 6 2 2',
  sword: 'm9 19 14-16 6-1-1 6-15 15m-8-8 12 12M10 22l-6 6m-2-2 4 4M16 16 26 5',
  dragon:
    'M18 9q-6-6-12 2l-3 3 8 2q13 0 6 4C-1 26 19 34 24 23c3-9-9-6-7-12q2-4 11-2M12 7 10 2m5 5 6-5M7 16l4 5m-1-10h1m13 12 5-6',
  parasol: 'M2 16q14-23 28 0Q16 12 2 16Zm6-2L16 5l7 9M16 2v4m0 8v15M4 16v4m6-6v4m12-4v4m6-2v4',
  lamp: 'M3 18Q16 22 29 18Q26 26 16 26T3 18ZM16 26v3M9 30h14M16 16Q10 15 16 4Q22 15 16 16Z',
  scroll:
    'M4 6h21q5 0 5 5H10Q9 3 4 6Q2 7 2 10v15q0 4 4 4h20q4 0 4-5H10c0 5-3 5-4 5M25 12v12M11 15h8m-8 4h11',
  lotus: 'M16 24Q4 17 16 3Q28 17 16 24ZM11 12 3 9q-2 13 13 15Q31 22 29 9l-8 3M1 19q4 15 15 5q11 10 15-5',
  bow: 'M14 3c1 13-4 15-6 20l-5-3M16 24V9M18 3c-1 13 4 15 6 20l5-3M14 3q2-2 2 6 0-8 2-6M8 23l-3 5m19-5 3 5M16 24l-3 6m3-6 3 6',
  bud: 'M14 13C-4 2 19-5 16 12C19-6 35 11 20 15C37 14 26 34 18 20C26 37 3 34 13 19C1 31-5 10 12 15ZM13 15a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  beads: 'M16 4a10 10 0 1 0 .1 0M16 23v7M13 29l3-5 3 5',
};
function icon(name) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 32 32');
  el.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', glyphs[name]);
  el.append(p);
  return el;
}
function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function control(label, fn, style = 'hr-btn', glyph, compact = false) {
  const b = node('button', style);
  b.type = 'button';
  b.onclick = fn;
  if (glyph) b.append(icon(glyph));
  if (compact) {
    b.title = label;
    b.setAttribute('aria-label', label);
  } else b.append(node('span', '', label));
  return b;
}
function row(...children) {
  const r = node('div', 'hr-row');
  r.append(...children);
  return r;
}
export function createHallRites({
  lang,
  reduce = false,
  sound = () => false,
  onGift,
  onClose = () => {},
  onPractice = () => {},
}) {
  const records = riteBook(onGift);
  const root = node('dialog');
  root.id = 'hall-rites';
  root.setAttribute('aria-labelledby', 'hr-name');
  const head = node('div', 'hr-head'),
    caption = node('div', 'hr-title');
  const title = node('h2');
  title.id = 'hr-name';
  const figure = node('span');
  caption.append(title, figure);
  const leave = control('', close, 'hr-btn hr-exit', 'exit');
  head.append(caption, leave);
  const box = node('div', 'hr-box');
  box.tabIndex = -1;
  const body = node('div', 'hr-main'),
    foot = node('div', 'hr-foot');
  const feedback = node('div', 'hr-note');
  feedback.setAttribute('role', 'status');
  const toggle = control(
    '',
    () => {
      minimized = !minimized;
      render();
    },
    'hr-toggle'
  );
  const activity = node('div', 'hr-running');
  activity.setAttribute('role', 'status');
  box.append(toggle, body, feedback, foot);
  root.append(head, box, activity);
  document.body.append(root);

  let current = null,
    words = riteWords.en,
    record,
    draft = '',
    minimized = false,
    task = null,
    hint = '';
  function open(id) {
    const state = records.visit(id);
    if (current !== id) draft = '';
    current = id;
    record = state;
    words = riteWords[lang()] || riteWords.en;
    minimized = false;
    hint = '';
    task = null;
    root.dataset.hall = id;
    title.textContent = words[id];
    figure.textContent = words[figures[id]];
    leave.lastElementChild.textContent = words.exit;
    document.body.classList.add('praying', 'hall-visiting');
    if (!root.open) root.showModal();
    render();
  }
  function close() {
    if (!current) return;
    current = null;
    task = null;
    draft = '';
    root.close();
    body.replaceChildren();
    document.body.classList.remove('hall-visiting', 'praying');
    onClose();
  }
  root.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && e.isComposing) e.preventDefault();
  });
  function practice(mode) {
    close();
    onPractice(mode);
  }
  function soundTap() {
    if (sound()) beadTap();
  }
  function reset() {
    records.reset(current);
    draft = '';
    hint = '';
    minimized = false;
    render();
  }
  function offer(choice) {
    if (!records.advance(current, choice)) return;
    hint = '';
    soundTap();
    render();
  }
  function label(value) {
    body.append(node('p', 'hr-label', value));
  }
  function complete(value) {
    const msg = node('p', 'hr-success', value);
    msg.prepend(icon('tick'));
    body.append(msg);
  }
  function nextButton(name, fn, glyph) {
    return control(name, fn, 'hr-btn hr-gold', glyph);
  }
  function progress(kind, count) {
    const strip = node('div', 'hr-strip');
    const n = record.step;
    strip.setAttribute('role', 'progressbar');
    strip.setAttribute('aria-valuenow', n);
    strip.setAttribute('aria-valuemin', '0');
    strip.setAttribute('aria-valuemax', count);
    strip.setAttribute('aria-label', words[kind]);
    for (let i = 0; i < count; i++) {
      const g = kind === 'fruit' ? fruits[i] : kind === 'blossoms' ? 'bud' : 'lamp';
      const item = node('span', i < n ? 'hr-lit' : i === n ? 'hr-next' : '');
      item.dataset.mark = g;
      item.append(icon(g));
      strip.append(item);
    }
    return strip;
  }
  function giftRow() {
    const { step } = record;
    const fruit = current === 'maitreya',
      plum = current === 'plum',
      total = riteLimits[current];
    const key = fruit ? 'fruit' : plum ? 'blossoms' : 'lamps';
    const text = fruit ? words.fruit : plum ? words[stages[Math.min(step, 2)]] : words.lamps;
    label(text + '　' + step + ' / ' + total);
    body.append(progress(key, total));
    if (step === total) {
      complete(fruit ? words.fruitDone : plum ? words.plumDone : words.lampDone);
      return;
    }
    const action = fruit ? words.offer + ' ' + words[fruits[step]] : plum ? words.more : words.light;
    body.append(nextButton(action, () => offer()));
  }
  function kings() {
    const { step } = record;
    if (step === 4) {
      if (record.prayed) complete(words.prayed);
      label(words.rain);
      if (!record.prayed)
        body.append(
          nextButton(
            words.pray,
            () => {
              record.prayed = true;
              soundTap();
              render();
            },
            'bow'
          )
        );
      return;
    }
    label(words[directions[step]] + '　' + (step + 1) + ' / 4');
    const choices = row();
    choices.classList.add('hr-emblems');
    for (const i of [2, 0, 3, 1]) {
      const code = emblems[i];
      const b = control(
        words[code],
        () => {
          if (i === record.step) {
            offer(code);
            return;
          }
          hint = words[code] + ' · ' + words[directions[i]];
          feedback.textContent = hint;
        },
        'hr-btn hr-emblem',
        code
      );
      b.disabled = i < step;
      choices.append(b);
    }
    body.append(choices);
    hint = words.choose;
  }
  function lotus() {
    if (record.step === 0) {
      label(words.lotus);
      body.append(nextButton(words.giveLotus, () => offer(), 'lotus'));
      return;
    }
    if (record.step === 2) {
      complete(words.lotusDone);
      return;
    }
    const field = node('textarea', 'hr-draft');
    field.placeholder = words.write;
    field.setAttribute('aria-label', words.write);
    field.autocomplete = 'off';
    field.spellcheck = false;
    field.maxLength = 120;
    field.rows = 2;
    field.value = draft;
    const seal = () => {
      draft = '';
      field.value = '';
      offer();
    };
    const b = nextButton(words.seal, seal);
    field.oninput = () => {
      draft = field.value;
      b.disabled = !draft.trim();
    };
    field.oninput();
    body.append(field, node('p', 'hr-small', words.private), row(control(words.silent, seal), b));
  }
  function scroll() {
    if (!record.reading) {
      label(words.sutra);
      body.append(
        row(
          nextButton(
            words.unroll,
            () => {
              record.reading = true;
              if (!record.step) offer();
              else render();
            },
            'scroll'
          ),
          control(words.ink, () => practice('ink'))
        )
      );
      return;
    }
    const heading = node('p', 'hr-small', words.sutra + ' · ' + words.credit);
    const page = node('article', 'hr-page', scrollLeaves[record.page]);
    page.lang = 'zh-Hans';
    const prev = control(
        words.prevPage,
        () => {
          record.page--;
          render();
        },
        'hr-turn',
        'prev',
        true
      ),
      next = control(
        words.nextPage,
        () => {
          record.page++;
          render();
        },
        'hr-turn',
        'next',
        true
      );
    prev.disabled = record.page === 0;
    next.disabled = record.page === scrollLeaves.length - 1;
    const pageLabel = node('span', 'hr-small', record.page + 1 + ' / ' + scrollLeaves.length);
    body.append(
      heading,
      page,
      row(
        prev,
        pageLabel,
        next,
        control(words.roll, () => {
          record.reading = false;
          render();
        }),
        nextButton(words.ink, () => practice('ink'))
      )
    );
  }
  function retreat() {
    if (record.step) complete(words.calmDone);
    else label(words.calm);
    const buttons = row(nextButton(words.breath, () => begin('breath')));
    buttons.append(control(words.sit, () => practice('sit')));
    if (document.documentElement.hasAttribute('data-sitting-room'))
      buttons.append(control(words.together, () => practice('together')));
    buttons.append(control(words.count, () => practice('count')));
    buttons.classList.add('hr-retreat');
    body.append(buttons);
  }
  function render() {
    if (!current) return;
    root.dataset.busy = String(!!task);
    box.hidden = !!task;
    activity.hidden = !task;
    if (task) {
      const live = node('span', '', task.kind === 'bow' ? words.bowing : words.inhale);
      const bar = node('i');
      activity.replaceChildren(live, bar);
      leave.focus({ preventScroll: true });
      return;
    }
    body.replaceChildren();
    foot.replaceChildren();
    toggle.replaceChildren(icon(minimized ? 'show' : 'hide'));
    toggle.setAttribute('aria-expanded', String(!minimized));
    toggle.setAttribute('aria-label', minimized ? words.show : words.hide);
    toggle.title = minimized ? words.show : words.hide;
    box.classList.toggle('hr-min', minimized);
    body.hidden = foot.hidden = feedback.hidden = minimized;
    if (minimized) {
      toggle.focus({ preventScroll: true });
      return;
    }
    switch (current) {
      case 'maitreya':
      case 'medicine':
      case 'plum':
        giftRow();
        break;
      case 'kings':
        kings();
        break;
      case 'guanyin':
        lotus();
        break;
      case 'manjusri':
        scroll();
        break;
      case 'zen':
        retreat();
        break;
    }
    feedback.textContent = hint;
    const again = control(words.reset, reset, 'hr-reset');
    again.disabled = !(record.bows || record.step || draft || record.reading || hint);
    if (current !== 'plum') {
      foot.append(control(words.bow, () => begin('bow'), 'hr-btn hr-bow', 'bow'));
      if (record.bows) foot.append(node('span', 'hr-total', words.bowed + ' × ' + record.bows));
    }
    foot.append(again);
    box.focus({ preventScroll: true });
    box.scrollTop = 0;
  }
  function begin(kind) {
    if (task || !current) return;
    hint = '';
    task = { kind, began: null, duration: kind === 'bow' ? (reduce ? 1.25 : 4.8) : 9 };
    render();
  }
  function draw(ctx, w, h, night, t = performance.now() * 0.001) {
    if (!current || !task) return;
    const { kind, duration } = task;
    const now = Number.isFinite(t) ? t : performance.now() * 0.001;
    task.began ??= now;
    const p = Math.max(0, Math.min(1, (now - task.began) / duration));
    if (kind === 'bow') {
      const height = Math.min(w * 0.79, h * 0.39);
      const width = height * 0.8;
      drawDevotee(
        ctx,
        reduce ? 0.5 : p,
        {
          x: w * 0.5 - width * 0.8,
          y: h - height - Math.max(72, Math.min(110, h * 0.13)),
          width,
          height,
        },
        night
      );
    } else if (p >= 0.45 && activity.firstElementChild.textContent !== words.exhale) {
      activity.firstElementChild.textContent = words.exhale;
    }
    if (!reduce) activity.lastElementChild.style.transform = 'scaleX(' + p + ')';
    if (p < 1) return;
    if (kind === 'bow') record.bows++;
    else if (!record.step) records.advance(current);
    task = null;
    soundTap();
    render();
  }
  return {
    open,
    close,
    draw,
    get active() {
      return current !== null;
    },
  };
}
