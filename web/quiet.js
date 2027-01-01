import { mountSitting, groupFromHash } from './sitting.js';
import { hallLabels } from './hall-labels.js';
export { breathPhase, minuteClock, roomToken } from './practice.js';
import { quietWords } from './quiet-words.js';
import { mountStatue } from './sculpture.js';
import { mountCopybook } from './copybook.js';
import { beadTap, strike } from './sound.js';

const $ = (id) => document.getElementById(id);
const make = (tag, cls, label) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (label !== undefined) el.textContent = label;
  return el;
};
function button(text, func, style = 'q-cta') {
  const b = make('button', style, text);
  b.onclick = func;
  return b;
}
const statueHelp = {
  'zh-Hans': [
    '拖动佛像，或点「漫游」入寺',
    '三维佛像未能载入',
    '重新载入',
    '正在载入佛像 · 可点「漫游」入寺',
  ],
  'zh-Hant': [
    '拖動佛像，或點「漫遊」入寺',
    '三維佛像未能載入',
    '重新載入',
    '正在載入佛像 · 可點「漫遊」入寺',
  ],
  en: ['Drag to rotate or tap Explore', '3D view unavailable', 'Retry', 'Loading… Tap Explore to enter'],
  ja: ['ドラッグで回転 · 「散策」で入山', '仏像を読み込めません', '再試行', '読込中 · 「散策」で境内へ'],
  th: ['ลากเพื่อหมุน หรือแตะเดินชม', 'โหลดภาพสามมิติไม่ได้', 'ลองอีกครั้ง', 'กำลังโหลด · แตะเดินชมเพื่อเข้าวัด'],
};

export function stepBead(n) {
  return (n % 108) + 1;
}
export function createSanctuary(state) {
  const hall = $('sanctuary'),
    dialog = $('q-dialog'),
    content = $('q-content');
  const words = () => quietWords[state.lang()] || quietWords.en;
  let clear = null,
    beads = 0,
    statue;
  const help = make('div', 'q-help'),
    message = make('span'),
    retry = button('', () => statue.retry(), 'q-retry');
  help.setAttribute('role', 'status');
  help.hidden = true;
  help.append(message, retry);
  hall.append(help);
  let phase = 'loading',
    guided = false,
    hintTimer;
  function paintHelp() {
    const [hint, fail, again, loading] = statueHelp[state.lang()] || statueHelp.en;
    const failed = phase === 'error';
    message.textContent = failed ? fail : phase === 'ready' ? hint : loading;
    retry.textContent = again;
    retry.hidden = !failed;
    help.hidden = guided && phase === 'ready';
  }
  function dismissHint() {
    guided = true;
    clearTimeout(hintTimer);
    if (phase !== 'error') help.hidden = true;
  }
  hall.addEventListener('pointerdown', dismissHint, { once: true });
  hall.addEventListener('keydown', dismissHint, { once: true });
  function status(next) {
    phase = next;
    paintHelp();
    if (phase === 'ready' && !guided) hintTimer = setTimeout(dismissHint, 7500);
  }
  const buttons = Array.from(hall.querySelectorAll('[data-q]'));
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI * 2) / 13,
      x = 20 + 14 * Math.sin(a),
      y = 19 + 14 * Math.cos(a);
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', i === 0 ? 3.6 : 2.35);
    $('q-circle').append(circle);
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    for (let i = 0; i < 45; i++) {
      const star = make('i');
      star.style.cssText =
        'top:' +
        Math.random() * 92 +
        '%;left:' +
        Math.random() * 100 +
        '%;animation-duration:' +
        (8 + Math.random() * 9) +
        's;animation-delay:-' +
        Math.random() * 19 +
        's';
      hall.querySelector('.q-motes').append(star);
    }
  function labels() {
    const t = words();
    paintHelp();
    $('quiet-open').querySelector('span').textContent = t.hall;
    $('quiet-open').setAttribute('aria-label', t.return);
    $('q-caption').querySelector('span').textContent = t.face;
    $('q-caption').title = t.spin;
    $('icon-model').setAttribute('aria-label', t.face + ' · ' + t.spin);
    $('q-x').setAttribute('aria-label', t.close);
    $('q-modes').setAttribute('aria-label', t.hall);
    buttons.forEach((b) => (b.querySelector('span').textContent = t[b.dataset.q]));
    if (hall.classList.contains('dusk') !== state.night()) {
      hall.classList.toggle('dusk', state.night());
      statue?.refresh();
    }
  }
  function show() {
    document.body.classList.add('inside');
    hall.hidden = false;
    document.querySelector('.stamp').textContent = '靜心';
    labels();
    if (!statue)
      statue = mountStatue($('icon-model'), { night: state.night, active: () => !hall.hidden, status });
    else statue.refresh();
  }
  function hide() {
    hall.hidden = true;
    document.querySelector('.stamp').textContent = '山門';
    document.body.classList.remove('inside');
  }
  function release() {
    clear?.();
    clear = null;
    content.replaceChildren();
  }
  let returnToVisit = false;
  function close() {
    release();
    dialog.close();
    if (returnToVisit) {
      returnToVisit = false;
      state.exit(false);
    }
  }
  $('q-x').onclick = close;
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) close();
  };
  addEventListener('pagehide', () => {
    if (dialog.open) close();
  });
  function open(type, title) {
    release();
    dialog.dataset.kind = type;
    $('q-title').textContent = title;
    if (!dialog.open) dialog.showModal();
    content.scrollTop = 0;
  }
  function about() {
    const t = words();
    open('about', t.face);
    content.append(
      make('p', null, t.about),
      button(t.again, () => {
        statue.reset();
        close();
      })
    );
  }
  $('q-caption').onclick = about;
  function count() {
    const t = words();
    open('count', t.beads);
    const ring = make('button', 'q-string'),
      number = make('b'),
      slot = make('span', 'q-nums');
    ring.setAttribute('aria-label', t.beads);
    slot.setAttribute('aria-live', 'polite');
    slot.append(number, make('small', null, '108'));
    const markers = [];
    for (let j = 0; j < 27; j++) {
      const a = (2 * Math.PI * j) / 27,
        bead = make('i');
      bead.style.left = 50 - 44 * Math.sin(a) + '%';
      bead.style.top = 50 - 44 * Math.cos(a) + '%';
      ring.append(bead);
      markers.push(bead);
    }
    const note = make('p', 'q-note');
    function paint() {
      markers.forEach((b, i) => (b.className = i === beads % 27 ? 'current' : i === 0 ? 'marker' : ''));
      number.textContent = beads;
      note.textContent = beads === 108 ? t.done : t.pull;
    }
    function advance() {
      beads = stepBead(beads);
      if (state.sound()) (beads === 108 ? strike : beadTap)();
      paint();
    }
    let grip = null,
      slid = false;
    ring.onpointerdown = (e) => {
      if (grip || e.button > 0) return;
      slid = false;
      grip = { id: e.pointerId, y: e.clientY };
      ring.setPointerCapture(e.pointerId);
    };
    ring.onpointermove = (e) => {
      if (e.pointerId !== grip?.id || slid) return;
      if (e.clientY - grip.y > 24) {
        slid = true;
        advance();
      }
    };
    ring.onlostpointercapture = () => (grip = null);
    ring.onclick = (e) => {
      if (!slid || !e.detail) advance();
      slid = false;
    };
    ring.append(slot);
    content.append(
      ring,
      note,
      button(
        t.reset,
        () => {
          beads = 0;
          paint();
        },
        'q-secondary'
      )
    );
    paint();
    ring.focus();
  }
  function sit(shared = false) {
    const labels = hallLabels[state.lang()] || hallLabels.en;
    open('sit', labels.room);
    clear = mountSitting({ content, t: words(), labels, close, state, shared });
  }
  function deepLink(start) {
    if (start === 'bow') state.exit(true, true);
    else if (start === 'sit' || start === 'together' || groupFromHash(location.hash)) {
      sit(start === 'together' || !!groupFromHash(location.hash));
    }
  }
  for (const b of buttons)
    b.onclick = () => {
      const key = b.dataset.q;
      if (key === 'ink') {
        const titles = {
          'zh-Hans': '抄写心经',
          'zh-Hant': '抄寫心經',
          ja: '般若心経',
          th: 'คัดปรัชญาปารมิตาหฤทัยสูตร',
          en: 'Heart Sutra',
        };
        open('ink', titles[state.lang()] || titles.en);
        clear = mountCopybook(content, state.lang(), close);
      } else if (key === 'count') count();
      else if (key === 'sit') sit();
      else state.exit(key === 'bow');
    };
  return {
    show,
    practice(mode) {
      show();
      returnToVisit = true;
      if (mode === 'sit' || mode === 'together') sit(mode === 'together');
      else
        Array.from(buttons)
          .find((b) => b.dataset.q === mode)
          .click();
    },
    deepLink,
    hide,
    about,
    labels,
    get active() {
      return !hall.hidden;
    },
  };
}
