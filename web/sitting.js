import { seatedPortrait } from './visitor-model.js';
import { roomToken, minuteClock, breathPhase } from './practice.js';
import { strike } from './sound.js';

const seats = Array.from({ length: 12 }, (_, i) => i + 1);
export function groupFromHash(hash) {
  return /^#room=[0-9a-f]{24}$/.test(hash) ? hash.slice(6) : '';
}
export function invitation(location, group) {
  const link = new URL(location);
  link.search = '';
  link.hash = groupFromHash('#room=' + group) ? 'room=' + group : '';
  return link.href;
}
export function selectSeat(preferred, occupied) {
  return seats.includes(preferred) && !occupied.includes(preferred)
    ? preferred
    : seats.find((n) => !occupied.includes(n)) || 0;
}
export function seatProgress(person, now) {
  return Math.min(1, Math.max(0, (now - person.startedAt) / (60000 * person.minutes)));
}
const el = (tag, cls, str) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (str !== undefined) node.textContent = str;
  return node;
};
const button = (cls, label, action) => {
  const node = el('button', cls, label);
  node.type = 'button';
  node.onclick = action;
  return node;
};
const press = (node, pressed) => node.setAttribute('aria-pressed', String(pressed));

export function mountSitting({ content, t, labels: l, close, state, shared }) {
  const available = document.documentElement.hasAttribute('data-sitting-room');
  let group = groupFromHash(location.hash),
    together = available && (shared || !!group),
    selected = 1,
    duration = 3,
    gone = false,
    session = null,
    revision = 0,
    poll,
    ticker,
    heartbeat,
    offset = 0,
    mode = 'select',
    loading = false,
    checking = false,
    error = false,
    people = [],
    assigned = 0;
  const shell = el('div', 'sit-shell');
  const scenic = el('div', 'sit-scene');
  const sky = el('div', 'sit-sky');
  const matGrid = el('div', 'sit-grid');
  const breathing = el('div', 'sit-breath');
  const solo = el('div', 'sit-solo');
  const floor = el('div', 'sit-floor');
  const title = el('div', 'sit-caption');
  const controls = el('div', 'sit-controls');
  const off = el('p', 'sit-meta');
  const switcher = el('div', 'sit-switch');
  const aloneBtn = button('', t.alone, () => change(false));
  const roomBtn = button('', t.together, () => change(true));
  switcher.append(aloneBtn, roomBtn);
  switcher.hidden = !available;
  const inviteRow = el('div', 'sit-links');
  const newGroup = button('', l.create, () => swapGroup(group ? '' : roomToken().slice(0, 24)));
  const copy = button('', l.copy, copyLink);
  const fallback = el('input', 'sit-url');
  fallback.type = 'text';
  fallback.readOnly = true;
  fallback.hidden = true;
  fallback.setAttribute('aria-label', l.copy);
  inviteRow.append(newGroup, copy);
  const status = el('p', 'sit-note');
  status.setAttribute('role', 'status');
  const times = el('div', 'sit-length');
  const timeTitle = el('div', 'sit-time-label', l.length);
  const timer = el('div', 'sit-clock');
  timer.setAttribute('role', 'timer');
  const start = button('q-cta sit-begin', t.begin, enter);
  const end = button('q-secondary', t.leave, close);
  const retry = button('sit-retry', l.retry, () => refresh(true));
  const soloMat = el('div', 'sit-cushion');
  // Only our own seat uses the saved appearance. Never send it to the room.
  const portrait = seatedPortrait();
  const soloVisitor = el('div', 'sit-guest');
  if (portrait) soloVisitor.style.backgroundImage = portrait;
  solo.append(soloMat, soloVisitor);
  floor.append(solo, matGrid);
  scenic.append(sky, title, breathing, floor);
  controls.append(
    switcher,
    off,
    timeTitle,
    times,
    timer,
    status,
    retry,
    start,
    end,
    inviteRow,
    fallback
  );
  shell.append(scenic, controls);
  content.append(shell);
  const lengths = [1, 3, 5, 10].map((n) => {
    const b = button('', n + ' ' + t.minutes, () => {
      duration = n;
      paint();
    });
    times.append(b);
    return b;
  });
  const mats = seats.map((n) => {
    const b = button('sit-seat', undefined, () => {
      if (mode === 'select') {
        selected = n;
        paint();
      }
    });
    const cushion = el('div', 'sit-cushion');
    const person = el('div', 'sit-guest');
    const no = el('span', 'sit-number', String(n));
    b.append(cushion, person, no);
    matGrid.append(b);
    return b;
  });

  function paint() {
    if (gone) return;
    const select = mode === 'select',
      complete = mode === 'done',
      active = mode === 'active';
    shell.dataset.mode = mode;
    shell.classList.toggle('shared', together);
    press(aloneBtn, !together);
    press(roomBtn, together);
    switcher.hidden = !select || !available;
    lengths.forEach((b, i) => {
      press(b, duration === [1, 3, 5, 10][i]);
      b.disabled = loading;
    });
    times.hidden = timeTitle.hidden = !select;
    roomBtn.disabled = aloneBtn.disabled = loading;
    timer.hidden = !active;
    start.hidden = active;
    end.hidden = select;
    end.textContent = complete ? t.return : t.leave;
    start.textContent = complete ? l.again : loading ? t.syncing : together ? l.ready : t.begin;
    start.disabled = select && (loading || (together && (error || !selected || checking)));
    retry.hidden = !select || !together || !error;
    inviteRow.hidden = !together || complete || loading || error;
    newGroup.hidden = !select;
    newGroup.textContent = group ? l.main : l.create;
    copy.hidden = !group;
    fallback.hidden = inviteRow.hidden || !group || !fallback.value;
    solo.hidden = together && !complete;
    matGrid.hidden = !together || complete;
    breathing.hidden = !active;
    title.textContent = complete
      ? t.rested
      : active
        ? ''
        : together
          ? group
            ? l.group
            : l.hall
          : t.alone;
    title.hidden = active;
    if (complete) {
      off.textContent = duration + ' ' + t.minutes;
      status.textContent = t.rested;
      return;
    }
    if (together) {
      const live = people.length + ' / 12';
      off.textContent = error
        ? l.network
        : checking
          ? '…'
          : (active ? t.join : group ? l.group : l.hall) + '  ·  ' + live;
      const text = active
        ? l.mine + ' ' + assigned
        : !selected
          ? t.full
          : l.choose + '  ·  ' + l.selected + ' ' + selected;
      status.textContent = error
        ? ''
        : checking
          ? ''
          : text + (select ? '\n' + (group ? l.groupInfo : l.private) : '');
      mats.forEach((b, i) => {
        const n = i + 1,
          p = people.find((x) => x.seat === n);
        const mine = assigned === n;
        b.classList.toggle('used', !!p);
        b.classList.toggle('mine', mine);
        if (portrait) b.querySelector('.sit-guest').style.backgroundImage = mine ? portrait : '';
        b.disabled = !select || !!p || loading || error || checking;
        press(b, select && selected === n);
        const label = t.seat + ' ' + n + (mine ? ' · ' + l.mine : p ? ' · ' + l.taken : '');
        b.setAttribute('aria-label', label);
        b.title = label;
        b.querySelector('.sit-number').textContent = mine ? '✓' : p ? '' : n;
        if (p) b.style.setProperty('--progress', seatProgress(p, Date.now() + offset) * 100 + '%');
      });
    } else {
      off.textContent = active ? t.alone : l.room;
      status.textContent = error ? t.lost : available ? t.music : t.noRoom;
    }
  }
  async function copyLink() {
    const url = invitation(location.href, group);
    try {
      await navigator.clipboard.writeText(url);
      if (gone) return;
      copy.textContent = l.copied;
      setTimeout(() => {
        if (!gone) copy.textContent = l.copy;
      }, 2400);
    } catch {
      if (gone) return;
      fallback.hidden = false;
      fallback.value = url;
      fallback.focus();
      fallback.select();
      copy.textContent = l.copyManually;
    }
  }
  function swapGroup(next) {
    group = next;
    selected = 1;
    const url = new URL(location.href);
    url.hash = next ? 'room=' + next : '';
    try {
      history.replaceState(null, '', url);
    } catch {}
    change(true);
  }
  function change(value) {
    revision++;
    together = value && available;
    error = false;
    loading = false;
    mode = 'select';
    assigned = 0;
    clearTimeout(poll);
    fallback.value = '';
    copy.textContent = l.copy;
    people = [];
    checking = together;
    if (together) refresh(true);
    else paint();
  }
  // Use the group captured at request time, including when leaving during a slow join.
  async function request(action, current, token = group) {
    const url = new URL('./api/sitting', document.baseURI);
    if (token) url.searchParams.set('room', token);
    const res = await fetch(url, {
      cache: 'no-store',
      mode: 'same-origin',
      referrerPolicy: 'same-origin',
      signal: AbortSignal.timeout(4800),
      ...(action
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
            body: JSON.stringify({
              action,
              id: current.id,
              seat: current.seat,
              minutes: current.minutes,
            }),
          }
        : {}),
    });
    if (!res.ok) throw Error('Service unavailable');
    const data = await res.json();
    if (!Array.isArray(data.participants) || !Number.isFinite(data.now)) throw Error('Invalid status');
    return data;
  }
  function update(data) {
    people = data.participants;
    offset = data.now - Date.now();
    selected = selectSeat(selected, data.seats);
  }
  async function refresh(first = false) {
    const v = ++revision;
    clearTimeout(poll);
    if (first) {
      checking = true;
      error = false;
      paint();
    }
    try {
      const data = await request();
      if (gone || revision !== v) return;
      update(data);
      error = false;
    } catch {
      if (gone || revision !== v) return;
      error = true;
      people = [];
    }
    checking = false;
    paint();
    if (!error) poll = setTimeout(refresh, 6000);
  }
  function release() {
    clearInterval(heartbeat);
    if (session) request('leave', session, session.room).catch(() => {});
    session = null;
    assigned = 0;
  }
  function localOnly() {
    release();
    together = false;
    error = true;
    people = [];
    paint();
  }
  async function pulse() {
    const current = session;
    if (!current) return;
    try {
      const data = await request('pulse', current, current.room);
      if (gone || current !== session) return;
      if (data.seat !== assigned) throw Error('Seat expired');
      update(data);
      paint();
    } catch {
      if (!gone && session === current) localOnly();
    }
  }
  async function enter() {
    if (gone || loading || start.disabled) return;
    if (mode === 'done') {
      change(together);
      return;
    }
    const v = ++revision;
    clearTimeout(poll);
    loading = true;
    paint();
    let elapsed = 0;
    if (together) {
      const newSeat = { seat: selected, id: roomToken(), minutes: duration, room: group };
      try {
        const data = await request('join', newSeat, newSeat.room);
        if (gone || v !== revision) {
          if (data.seat) request('leave', newSeat, newSeat.room).catch(() => {});
          return;
        }
        update(data);
        if (!data.seat) {
          loading = false;
          paint();
          poll = setTimeout(refresh, 5000);
          return;
        }
        assigned = data.seat;
        newSeat.seat = assigned;
        session = newSeat;
        const entry = people.find((person) => person.seat === assigned);
        elapsed = entry ? Math.max(0, data.now - entry.startedAt) : 0;
        heartbeat = setInterval(pulse, 8000);
      } catch {
        if (gone || v !== revision) return;
        loading = false;
        error = true;
        paint();
        return;
      }
    }
    mode = 'active';
    loading = false;
    const begun = performance.now() - elapsed;
    const ends = begun + duration * 60000;
    paint();
    function tick() {
      const now = performance.now(),
        remaining = ends - now;
      if (gone || mode !== 'active') return;
      if (remaining <= 0) {
        clearInterval(ticker);
        release();
        mode = 'done';
        paint();
        if (state.sound()) strike();
        return;
      }
      const phase = breathPhase(session ? Date.now() + offset : now - begun);
      breathing.style.setProperty('--beat', phase.scale);
      const word = phase.inhaling ? t.breatheIn : t.breatheOut;
      if (breathing.textContent !== word) breathing.textContent = word;
      const time = minuteClock(remaining);
      if (timer.textContent !== time) timer.textContent = time;
    }
    ticker = setInterval(tick, 90);
    tick();
  }
  change(together);
  return () => {
    gone = true;
    revision++;
    clearTimeout(poll);
    clearInterval(ticker);
    release();
  };
}
