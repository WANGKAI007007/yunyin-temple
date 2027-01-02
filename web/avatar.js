import { avatarWords } from './avatar-words.js';
import { drawVisitor, robeColors, setVisitor, skinColors } from './visitor-model.js';
import { validPassword, validUsername } from './identity-rules.js';
import { createPreview } from './avatar-preview.js';
import {
  accountCall, fittingSlot, getLook, guestSlot, identityKey, putLook, sameLook, startingLook,
} from './avatar-client.js';

const $ = id => document.getElementById(id);
const panels = {
  features: ['age', 'face', 'hair', 'skin', 'build'],
  outfit: ['robe', 'color', 'trim', 'beads'],
};
const sections = Object.keys(panels);
const panelIcons = {
  features: 'M4 21c0-4 2-7 5-7m6 0c3 0 5 3 5 7M6 7c1-7 11-7 12 0v2c0 8-12 8-12 0zM6 8q5-1 6-4 1 3 6 4M7 15l7 6m3-6-5 4',
  outfit: 'M8 3h8l6 5-3 4-2-1v10H7V11l-2 1-3-4zM8 3l7 7M16 3 7 14m0 1h10',
};
const trimPatterns = [
  'M2 10h20M2 14h20',
  'M5 16c-5 0-4-7 1-7 1-7 12-7 13 0 5 0 5 7 0 7h-7c-6 0-5-8 0-8s5 6 1 5M3 19h15',
  'M12 19C7 15 8 8 12 4c4 4 5 11 0 15zM9 11 3 8q0 10 9 11 9-1 9-11l-6 3',
];
function emblem(d) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}
const chips = { skin: skinColors, color: robeColors };
const guestLook = () => getLook('localStorage', guestSlot);
const messageKeys = ['invalid_username', 'invalid_password', 'username_taken',
  'invalid_credentials', 'rate_limited', 'invalid_avatar'];

export function avatarEditor({ lang, beforeOpen }) {
  const root = $('appearance'), entry = $('avatar-open'), sheet = $('av-options');
  const login = $('av-login'), site = $('av-site'), auth = $('av-auth');
  const form = $('av-form'), tabs = auth.querySelectorAll('.av-tabs button');
  const { username, password } = form.elements;
  const info = document.documentElement.dataset;
  const hosted = info.identity === 'hosted';
  const enabled = info.identity !== undefined;
  const text = () => avatarWords[lang()] || avatarWords.en;
  const buttonImage = entry.querySelector('canvas');
  const sectionBar = document.createElement('div');
  sectionBar.className = 'av-sections';
  sectionBar.setAttribute('role', 'tablist');
  sheet.before(sectionBar);
  let currentSection = 'features';
  let person = null, mode = 'edit', busy = false, offline = false, loaded = !enabled;
  let saved = guestLook(), draft = { ...(saved || startingLook) }, initial = { ...draft };
  let note = '', error = false, rowFocus, refreshId = 0;
  const preview = createPreview(root, () => draft);
  const dirty = () => !sameLook(draft, initial);
  const isAuth = () => mode === 'register' || mode === 'login';

  function apply(user) {
    person = user;
    saved = user ? user.avatar : guestLook();
    setVisitor(saved || startingLook);
    entry.querySelector('svg').style.display = saved ? 'none' : '';
    buttonImage.hidden = !saved;
    entry.classList.toggle('av-personal', !!saved);
    if (saved) {
      const ctx = buttonImage.getContext('2d');
      ctx.clearRect(0, 0, 100, 100);
      drawVisitor(ctx, saved, { width: 100, height: 100 }, { closeup: true, angle: 0.16 });
    }
  }
  function begin(tryOn, resetSection = true) {
    if (resetSection) selectSection('features');
    initial = { ...(saved || startingLook) };
    draft = { ...(tryOn || initial) };
    mode = 'edit';
    form.reset();
    note = '';
    error = false;
    sync();
    if (resetSection) preview.open();
    else preview.invalidate();
  }
  function message(key, bad = false) {
    note = key;
    error = bad;
    sync();
  }
  function selectSection(name, focus = false) {
    currentSection = name;
    for (const button of sectionBar.children) {
      const active = button.dataset.section === name;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (focus && active) button.focus({ preventScroll: true });
    }
    for (const panel of sheet.children) panel.hidden = panel.dataset.section !== name;
    sheet.scrollTop = 0;
    if (focus) preview.change(name);
  }
  function drawOptions() {
    const words = text();
    sectionBar.setAttribute('aria-label', words.edit);
    sectionBar.replaceChildren();
    sheet.replaceChildren();
    for (const [index, name] of sections.entries()) {
      const button = document.createElement('button');
      const panel = document.createElement('div');
      button.id = 'av-tab-' + name;
      panel.id = 'av-panel-' + name;
      button.dataset.section = panel.dataset.section = name;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', panel.id);
      button.append(emblem(panelIcons[name]), words[name]);
      button.onclick = () => selectSection(name, true);
      button.onkeydown = e => {
        const next = {
          ArrowRight: (index + 1) % sections.length,
          ArrowLeft: (index + sections.length - 1) % sections.length,
          Home: 0,
          End: sections.length - 1,
        }[e.key];
        if (!Number.isInteger(next)) return;
        e.preventDefault();
        selectSection(sections[next], true);
      };
      panel.className = 'av-panel';
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', button.id);
      for (const field of panels[name]) panel.append(makeRow(field, words));
      sectionBar.append(button);
      sheet.append(panel);
    }
    selectSection(currentSection);
  }
  function makeRow(field, words) {
    const row = document.createElement('div');
    row.className = 'av-line av-' + field;
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', words[field]);
    const heading = document.createElement('div');
    heading.className = 'av-label';
    heading.textContent = words[field];
    const choices = document.createElement('div');
    choices.className = 'av-picks';
    words.options[field].forEach((name, index) => {
      const el = document.createElement('button');
      el.dataset.field = field;
      el.dataset.index = String(index);
      el.title = name;
      el.setAttribute('aria-label', name);
      if (chips[field]) {
        const pigment = document.createElement('i');
        pigment.style.backgroundColor = chips[field][index];
        el.append(pigment);
      } else {
        if (field === 'trim') el.append(emblem(trimPatterns[index]));
        el.append(name);
      }
      el.onclick = () => {
        if (busy) return;
        draft[field] = index;
        preview.change(field);
        message(field === 'age' ? 'ageNote' : '');
      };
      choices.append(el);
    });
    if (chips[field]) {
      const swatch = document.createElement('small');
      swatch.dataset.selection = field;
      choices.append(swatch);
    }
    row.append(heading, choices);
    return row;
  }
  function sync() {
    const t = text(), edit = mode === 'edit', checking = busy || !loaded;
    root.dataset.panel = mode;
    root.setAttribute('aria-busy', String(checking));
    $('av-name').textContent = !loaded ? t.busy : person?.username || (person ? t.signed : t.guest);
    login.hidden = !edit || !enabled || (hosted && !offline);
    login.textContent = offline ? t.retry : person ? t.logout : t.signin + ' / ' + t.signup;
    login.disabled = checking;
    site.hidden = !edit || !hosted || offline || checking;
    if (!site.hidden) {
      site.href = person ? info.logout : info.login;
      site.textContent = person ? t.logout : t.chatLogin;
    }
    sectionBar.hidden = sheet.hidden = !edit;
    $('av-actions').hidden = !edit;
    $('av-confirm').hidden = mode !== 'confirm';
    $('av-auth').hidden = !isAuth();
    tabs[0].setAttribute('aria-pressed', String(mode === 'login'));
    tabs[1].setAttribute('aria-pressed', String(mode === 'register'));
    $('av-rules').hidden = mode !== 'register';
    $('av-rules').textContent = t.invalid_username + ' ' + t.invalid_password;
    $('av-secret-label').textContent = mode === 'register' ? t.newPassword : t.password;
    password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    $('av-submit').textContent = mode === 'register' ? t.create : t.signin;
    $('av-save').textContent = person ? t.save : t.useLocal;
    $('av-save').disabled = checking || (offline && !!person);
    $('av-reset').disabled = checking;
    for (const option of sheet.querySelectorAll('button')) {
      option.setAttribute('aria-pressed', String(draft[option.dataset.field] === Number(option.dataset.index)));
      option.disabled = checking;
    }
    for (const item of sheet.querySelectorAll('small')) {
      const key = item.dataset.selection;
      item.textContent = t.options[key][draft[key]];
    }
    for (const el of auth.querySelectorAll('button,input')) el.disabled = busy;
    const output = $('av-note');
    output.className = error || offline ? 'av-error' : note && note !== 'ageNote' ? 'av-success' : '';
    output.textContent = checking ? t.busy : t[note] || (offline ? t.offline :
      person ? t.privacy : enabled ? t.accountNote : t.localNote);
  }
  function labels() {
    const t = text();
    entry.title = t.entry;
    entry.setAttribute('aria-label', t.entry);
    entry.querySelector('span').textContent = t.entry;
    for (const el of root.querySelectorAll('[data-av]')) el.textContent = t[el.dataset.av];
    for (const [id, name] of [['close', 'close'], ['left', 'turnLeft'], ['right', 'turnRight'], ['canvas', 'drag']]) {
      $('av-' + id).setAttribute('aria-label', t[name]);
    }
    drawOptions();
    sync();
  }
  function fitting() {
    const look = getLook('sessionStorage', fittingSlot);
    putLook('sessionStorage', fittingSlot, null);
    return look;
  }
  async function refresh() {
    if (!enabled || busy) return;
    const id = ++refreshId;
    try {
      const user = await accountCall('me');
      if (id !== refreshId) return;
      const changed = identityKey(person) !== identityKey(user);
      const updated = !sameLook(saved, user ? user.avatar : guestLook());
      const wasReady = loaded;
      offline = false;
      if (note === 'busy') note = '';
      loaded = true;
      apply(user);
      if (root.open && (changed || !wasReady || (updated && !dirty() && mode === 'edit'))) {
        begin(hosted && user && !wasReady ? fitting() : null);
        if (wasReady && changed && !user) message('expired', true);
      } else sync();
    } catch {
      if (id !== refreshId) return;
      loaded = true;
      offline = true;
      message('offline', true);
    }
  }
  async function act(action, data) {
    if (busy) return;
    ++refreshId;
    busy = true;
    sync();
    try {
      const expected = action === 'avatar' || action === 'logout' ? identityKey(person) : '';
      const user = await accountCall(action, data, expected);
      const pending = action === 'register' || action === 'login' ? draft : null;
      if (action === 'avatar' && !sameLook(user.avatar, draft)) throw Error('saveFailed');
      offline = false;
      apply(user);
      begin(pending && (!user.avatar || dirty()) ? pending : null, action !== 'avatar');
      if (action === 'avatar') message('saved');
      else if (action === 'logout') message('signedOut');
      else if (dirty()) message('unsaved');
    } catch (issue) {
      const code = issue.message;
      if (code === 'unauthorized' || code === 'account_changed') {
        apply(null);
        begin();
        message('expired', true);
      } else {
        message(messageKeys.includes(code) ? code : action === 'avatar' ? 'saveFailed' : 'unavailable', true);
      }
    } finally {
      busy = false;
      sync();
      if (note === 'expired') refresh();
    }
  }

  function show() {
    if (root.open || !beforeOpen()) return;
    rowFocus = document.activeElement;
    if (!enabled) apply(null);
    root.showModal();
    begin(hosted && loaded && person ? fitting() : null);
    if (loaded && enabled && !offline) refresh();
  }
  entry.onclick = show;
  function requestClose() {
    if (busy) return;
    if (isAuth()) return back();
    if (mode === 'confirm') return keep();
    if (dirty()) {
      mode = 'confirm';
      message('');
      $('av-keep').focus();
    } else root.close();
  }
  $('av-close').onclick = requestClose;
  root.oncancel = e => { e.preventDefault(); requestClose(); };
  root.onclose = () => {
    preview.stop();
    form.reset();
    rowFocus?.focus?.({ preventScroll: true });
  };
  root.onclick = e => {
    if (e.target !== root) return;
    const r = root.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      requestClose();
  };
  const keep = () => { mode = 'edit'; message(''); $('av-save').focus(); };
  $('av-keep').onclick = keep;
  $('av-discard').onclick = () => root.close();
  $('av-reset').onclick = () => {
    draft = { ...startingLook };
    message('');
    preview.change(currentSection);
  };
  $('av-save').onclick = () => {
    if (person) return act('avatar', { avatar: draft });
    if (!putLook('localStorage', guestSlot, draft)) return message('saveFailed', true);
    apply(null);
    initial = { ...draft };
    message('applied');
  };
  function enter(next) {
    mode = next;
    password.value = '';
    message('');
    username.focus();
  }
  function back() {
    form.reset();
    mode = 'edit';
    message('');
    login.focus();
  }
  login.onclick = () => {
    if (offline) { message('busy'); return refresh(); }
    if (person) return act('logout', {});
    enter('login');
  };
  site.onclick = () => {
    if (!person) putLook('sessionStorage', fittingSlot, dirty() ? draft : null);
  };
  tabs[0].onclick = () => enter('login');
  tabs[1].onclick = () => enter('register');
  $('av-back').onclick = back;
  form.onsubmit = e => {
    e.preventDefault();
    if (!isAuth() || busy) return;
    if (!validUsername(username.value)) return message('invalid_username', true);
    if (!validPassword(password.value)) return message('invalid_password', true);
    act(mode, { username: username.value.trim(), password: password.value });
  };
  window.addEventListener('storage', e => {
    if (!person && !root.open && (e.key === guestSlot || e.key === null)) apply(null);
  });
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !root.open) refresh();
  });
  apply(null);
  if (enabled) refresh();
  return { labels, show, get open() { return root.open; } };
}
