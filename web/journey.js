import { art } from './art.js';
import { offerings as products, selection, plan, nextLamp } from './content.js';

const $ = (s) => document.getElementById(s);
const { min, max, abs, hypot, PI, sin, cos, atan, tan, exp } = Math;
const range = (x) => min(1, max(0, x)),
  ease = (x) => range(x) ** 2 * (3 - 2 * range(x));
const money = (n) => '¥' + n.toFixed(2);
const mark = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>';
const lotus = '<svg class="seal" aria-hidden="true"><use href="#flower"/></svg>';

const button = (id, label, cls = 'primary') =>
  '<button type="button" class="' + cls + '" data-do="' + id + '">' + label + '</button>';
const row = (left, right) =>
  '<div class="detail"><span>' + left + '</span><span>' + right + '</span></div>';
const title = (t) => '<h2>' + t + '</h2>';
const note = (t) => '<p class="muted">' + t + '</p>';
const centers = [
  [0, 2.905, -5.69],
  [-0.65, 2.968, -5.76],
  [0.65, 2.968, -5.76],
  [-1.24, 2.94, -6.04],
  [1.24, 2.94, -6.04],
];
function screen(c, x, y, z) {
  x -= c.x;
  y -= c.y;
  z -= c.z;
  const a = x * sin(c.yaw) - z * cos(c.yaw),
    dep = a * cos(c.pitch) + y * sin(c.pitch);
  if (dep < 0.24) return [-2000, -2000, 0];
  const k = (innerHeight * 0.5) / tan((c.fov * PI) / 360) / dep;
  return [
    (innerWidth / 2) * (1 - (c.shift || 0)) + (x * cos(c.yaw) + z * sin(c.yaw)) * k,
    innerHeight / 2 - (y * cos(c.pitch) - a * sin(c.pitch)) * k,
    k,
  ];
}

export function createJourney({ available, settings, language, reduce, onLeave, chime }) {
  const prices = products.map((id) => settings.demoAmounts[id]);
  const { bowCount, showSimulatedCheckout } = settings;
  const root = $('ceremony'),
    surface = $('surface'),
    targets = $('targets'),
    course = $('course');
  const gifts = [0, 0, 0, 0],
    t = () => available[language()].ritual;
  let state = 'pick',
    selected = selection(settings),
    seq = [],
    wish = '',
    bows = 0,
    paused = false,
    paid = false;
  let receipt = '',
    wait = null,
    elapsed = 0,
    chain = false,
    held = 0,
    notice = 0,
    stamp = '',
    spots = [];
  const currentPlan = () => plan(settings, selected);
  const total = () => currentPlan().amount;
  const picklist = () =>
    products.map((p, i) => (selected[i] ? row(t()[p], money(prices[i])) : '')).join('');
  const steps = () => currentPlan().steps;
  function clean() {
    state = 'pick';
    selected = selection(settings);
    seq = [];
    wish = '';
    bows = 0;
    paid = false;
    receipt = '';
    stamp = '';
    wait = null;
    elapsed = 0;
    chain = false;
    notice = 0;
    held = 0;
    gifts.fill(0);
  }
  function open() {
    if (!paused) clean();
    paused = false;
    document.body.classList.add('praying');
    root.hidden = false;
    render();
  }
  function leave() {
    if (root.hidden) return;
    paused = state !== 'finish';
    if (wait === 'bow') {
      wait = null;
      chain = false;
      elapsed = 0;
    }
    if (wait === 'next') {
      if (state === 0 || state === 2) gifts[state] = 1;
      wait = null;
      elapsed = 0;
      state = seq[seq.indexOf(state) + 1];
    }
    root.hidden = true;
    document.body.classList.remove('praying');
    surface.replaceChildren();
    targets.replaceChildren();
    $('notice').textContent = '';
    notice = 0;
    if (!paused) wish = '';
    onLeave();
  }
  $('leave').onclick = leave;
  function inform(message) {
    $('notice').textContent = message;
    notice = 1.7;
  }
  function start(sim) {
    seq = steps();
    paid = sim && currentPlan().checkout;
    if (paid) {
      receipt = 'DEMO-' + Date.now().toString(36).slice(-6).toUpperCase();
      inform('✓  ' + t().paid + '  ·  ' + money(total()));
    }
    state = seq[0];
    render();
  }
  function progress() {
    const list = seq.length ? seq : steps(),
      pos = state === 'finish' ? list.length : list.indexOf(state);
    course.innerHTML = list
      .map(
        (n, i) =>
          '<div class="' +
          (i === pos ? 'now' : i < pos ? 'past' : '') +
          '"><i>' +
          (i < pos ? mark : i + 1) +
          '</i><span>' +
          t()['steps' + n] +
          '</span></div>'
      )
      .join('');
    course.hidden = typeof state !== 'number';
  }
  function setSpot(i, desc) {
    const b = document.createElement('button');
    b.className = 'spot';
    b.dataset.do = 'tap' + i;
    b.setAttribute('aria-label', desc);
    b.tabIndex = -1;
    targets.append(b);
    spots.push([b, i]);
  }
  function drawChoices() {
    const u = t();
    for (let [i, b] of [...surface.querySelectorAll('.item')].entries()) {
      b.setAttribute('aria-pressed', String(selected[i]));
    }
    $('sum').textContent = currentPlan().checkout
      ? u.buy + '  ·  ' + money(total())
      : total()
        ? u.enter
        : u.direct;
    $('comp').hidden = !currentPlan().checkout;
    progress();
  }
  function render() {
    const u = t(),
      side = typeof state !== 'number' || state === 3;
    root.className = side ? 'paper' : 'stage';
    root.dataset.stage = state;
    $('leave').querySelector('span').textContent = state === 'finish' ? u.return : u.exit;
    $('leave').setAttribute('aria-label', state === 'finish' ? u.return : u.exit);
    targets.replaceChildren();
    spots = [];
    progress();
    let html = '';
    if (state === 'pick') {
      html =
        title(u.prepare) +
        note(u.intro) +
        '<div class="items">' +
        products
          .map(
            (k, i) =>
              '<button type="button" data-do="choice' +
              i +
              '" class="item"><i>' +
              mark +
              '</i>' +
              art(i) +
              '<span>' +
              u[k] +
              '</span>' +
              (showSimulatedCheckout ? '<b>¥' + prices[i] + '</b>' : '') +
              '</button>'
          )
          .join('') +
        '</div><button id="sum" class="primary" data-do="checkout"></button><div id="comp">' +
        button('free', u.free, 'secondary') +
        '</div>' +
        (showSimulatedCheckout ? note(u.demo) : '');
    } else if (state === 'pay') {
      html =
        title(u.confirm) +
        '<div class="ledger">' +
        picklist() +
        '<hr>' +
        row(u.cost, '<strong>' + money(total()) + '</strong>') +
        '</div>' +
        '<div class="wallet"><svg viewBox="0 0 24 24"><path d="M19 9V6H4q-3 0-1 3v10h17v-4M4 6l13-4v4M21 10h-5a2 2 0 0 0 0 4h5Z"/></svg>' +
        u.wallet +
        '</div>' +
        note(u.demo) +
        button('pay', u.pay) +
        button('back', u.back, 'secondary');
    } else if (state === 3) {
      html =
        title(u.wishText) +
        '<div class="entry"><textarea id="wish" maxlength="120" autocomplete="off" spellcheck="false" autocorrect="off" aria-label="' +
        u.wishText +
        '" placeholder="' +
        u.placeholder +
        '"></textarea><small id="size"></small></div>' +
        '<div class="seeds">' +
        u.wishes.map((phrase, i) => button('seed' + i, phrase, 'seed')).join('') +
        '</div>' +
        note(u.privacy) +
        button('write', u.write) +
        button('silent', u.silent, 'secondary');
    } else if (state === 'finish') {
      html =
        '<div class="fleur">' +
        lotus +
        '</div>' +
        title(u.finish) +
        note(u.blessing) +
        '<div class="finished">' +
        seq
          .map((n) => '<span>' + mark + u['steps' + n] + (n === 4 ? ' × ' + bowCount : '') + '</span>')
          .join('') +
        '</div>' +
        (wish ? '<blockquote id="dedication" dir="auto"></blockquote>' : '') +
        '<div class="record">' +
        (paid ? u.paid + ' · ' + money(total()) : u.free) +
        '<br><small>' +
        stamp +
        (paid ? '　' + receipt : '') +
        '</small></div>' +
        button('leave', u.return) +
        button('repeat', u.repeat, 'secondary');
    } else if (state === 4) {
      html =
        '<div class="counter">' +
        u.count +
        '<b>' +
        bows +
        ' / ' +
        bowCount +
        '</b></div><div class="pair">' +
        button('bow', u.bow) +
        (bows < bowCount - 1 ? button('auto', u.auto, 'outline') : '') +
        '</div>';
    } else {
      let txt = u.act0;
      if (state === 0) setSpot(0, txt);
      if (state === 1) {
        txt = gifts[1] & 1 ? u.actR : u.actL;
        if (!(gifts[1] & 1)) setSpot(1, u.actL);
        if (!(gifts[1] & 2)) setSpot(2, u.actR);
      }
      if (state === 2) {
        txt = u.act2;
        setSpot(3, txt);
        setSpot(4, txt);
      }
      html = '<p class="invitation">' + u['hint' + state] + '</p>' + button('offer', txt);
    }
    surface.innerHTML = html;
    surface.scrollTop = 0;
    if (state === 'pick') drawChoices();
    if (state === 3) {
      const input = $('wish');
      input.value = wish;
      input.oninput = () => {
        wish = input.value;
        $('size').textContent = wish.length + ' / 120';
        surface.querySelector('[data-do="write"]').disabled = !wish.trim();
        for (const b of surface.querySelectorAll('.seed'))
          b.setAttribute('aria-pressed', String(wish === b.textContent));
      };
      input.oninput();
    }
    if (state === 'finish' && wish) $('dedication').textContent = wish;
    surface.setAttribute(
      'aria-label',
      typeof state === 'number'
        ? u['steps' + state]
        : state === 'finish'
          ? u.finish
          : state === 'pay'
            ? u.confirm
            : u.prepare
    );
    if (!root.hidden) surface.focus({ preventScroll: true });
  }
  function next(message) {
    wait = 'next';
    elapsed = 0;
    root.className = 'stage';
    targets.replaceChildren();
    spots = [];
    surface.innerHTML = '<div class="completed">' + mark + message + '</div>';
    if (state === 3) chime();
  }
  function bow(auto) {
    wait = 'bow';
    elapsed = 0;
    chain = auto;
    held = -1;
    surface.innerHTML =
      '<div class="counter"><span></span><b>' + (bows + 1) + ' / ' + bowCount + '</b></div>';
  }
  function offer(spot) {
    if (state === 0 || state === 2) gifts[state] = reduce ? 1 : 0.001;
    if (state === 1) {
      gifts[1] = nextLamp(gifts[1], spot);
      if (gifts[1] !== 3) {
        render();
        return;
      }
    }
    next(t()['done' + state]);
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (!b || b.disabled || wait || root.hidden) return;
    const a = b.dataset.do,
      n = Number(a.slice(-1));
    if (a.startsWith('choice')) {
      selected[n] = !selected[n];
      drawChoices();
      return;
    }
    if (a === 'checkout') {
      if (!currentPlan().checkout) {
        start(false);
        return;
      }
      state = 'pay';
      render();
      return;
    }
    if (a === 'back') {
      state = 'pick';
      render();
      return;
    }
    if (a === 'pay' || a === 'free') {
      start(a === 'pay');
      return;
    }
    if (a.startsWith('tap') || a === 'offer') {
      offer(n);
      return;
    }
    if (a.startsWith('seed')) {
      const el = $('wish');
      el.value = b.textContent;
      el.oninput();
      return;
    }
    if (a === 'write' || a === 'silent') {
      wish = a === 'write' ? wish.trim() : '';
      gifts[3] = 1;
      next(t().sealed);
      return;
    }
    if (a === 'bow' || a === 'auto') {
      bow(a === 'auto');
      return;
    }
    if (a === 'leave') leave();
    if (a === 'repeat') {
      clean();
      render();
    }
  });
  function tick(c, dt, live) {
    const w = innerWidth,
      h = innerHeight,
      a = w / h;
    if (notice > 0 && (notice -= dt) <= 0) $('notice').textContent = '';
    let bend = 0,
      sink = 0;
    elapsed += dt;
    if (wait === 'next') {
      if (state === 0 || state === 2) gifts[state] = reduce ? 1 : max(0.001, ease(elapsed / 0.76));
      if (elapsed > (state === 3 ? 1.78 : 1.51)) {
        wait = null;
        elapsed = 0;
        state = seq[seq.indexOf(state) + 1];
        render();
      }
    } else if (wait === 'bow') {
      const duration = reduce ? 1.8 : 3.65,
        p = range(elapsed / duration);
      const phase = p < 0.22 ? 0 : p < 0.61 ? 1 : 2;
      if (held !== phase) {
        held = phase;
        surface.querySelector('.counter span').textContent = t()[['kneel', 'low', 'higher'][phase]];
      }
      sink = ease(p / 0.28) * ease((1 - p) / 0.26);
      bend = ease((p - 0.15) / 0.3) * ease((0.86 - p) / 0.28);
      if (p >= 1) {
        bows++;
        if (bows === bowCount) {
          stamp = new Intl.DateTimeFormat(language(), {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }).format(new Date());
          wait = null;
          state = 'finish';
          chime();
          render();
        } else if (chain) bow(true);
        else {
          wait = null;
          render();
        }
      }
    }
    let fov = 62,
      yaw = 0,
      shift = 0,
      pitch = 0.14,
      y = 3.34,
      z = -1.84;
    const fit = (q) => (atan(q / a) * 360) / PI;
    const wide = matchMedia(
      '(min-width:800px) and (aspect-ratio > 103/100), (max-height:520px) and (min-width:620px)'
    ).matches;
    if (root.className === 'paper') {
      if (wide) {
        fov = 63;
        shift = min(
          0.49,
          ((h <= 520 ? min(365, w * 0.48) : min(425, w * 0.44)) + min(w * 0.048, 76)) / w
        );
        pitch = h <= 520 ? 0.156 : 0.124;
      } else {
        fov = min(100, max(84, fit(0.44)));
        pitch = state === 3 ? -0.111 : -0.134;
      }
    } else if (state === 0) {
      pitch = -0.083;
      fov = max(32, fit(0.175));
    } else if (state === 1) {
      fov = max(33, fit(0.267));
      pitch = -0.112;
    } else if (state === 2) {
      fov = max(39, fit(0.432));
      pitch = -0.097;
    } else if (state === 3) {
      fov = max(33, fit(0.225));
      pitch = -0.323;
    } else {
      fov = max(62, fit(0.395));
      pitch = 0.128;
      if (reduce) {
        pitch -= bend * 0.045;
      } else {
        pitch -= 0.25 * sink + (live ? 0.72 : 0.79) * bend;
        if (live) {
          y -= 0.77 * sink + 0.55 * bend;
          z -= 0.31 * sink + 0.87 * bend;
        }
        fov -= (live ? 9 : 22) * bend;
      }
    }
    const k = reduce ? 1 : 1 - exp(-dt * (wait === 'bow' ? 21 : 6.15));
    for (const [key, v] of Object.entries({ x: 0, y, z, pitch, yaw, shift, fov })) {
      c[key] = abs(v - c[key]) < (key === 'fov' ? 0.03 : 0.00024) ? v : c[key] + (v - c[key]) * k;
    }
    for (const [el, index] of spots) {
      const [x, y] = screen(c, ...centers[index]);
      el.style.transform =
        'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-50%)';
    }
  }
  return {
    open,
    close: leave,
    tick,
    gifts,
    get active() {
      return !root.hidden;
    },
    get label() {
      return paused ? t().resume : t().enter;
    },
    get guide() {
      return t().guide;
    },
  };
}

// The same camera transform is used by live geometry and by the six-face player.
export function altarEffects(ctx, c, t, live) {
  const [incense, lamps, , tag] = c.gifts;
  if (!incense && !lamps && !tag) return;
  const w = innerWidth,
    h = innerHeight;
  function visible(x, y, r) {
    return x > -r && x < w + r && y > -r && y < h + r;
  }
  function halo(x, y, r, color, power) {
    if (r < 1 || !visible(x, y, r)) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + color + ',' + power + ')');
    g.addColorStop(0.26, 'rgba(' + color + ',' + power * 0.39 + ')');
    g.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (incense)
    for (let j = -1; j <= 1; j++) {
      const [x, y, r] = screen(c, j * 0.093, 3.552 + (live ? 0.33 * (1 - incense) : 0), -5.69);
      if (r <= 0 || !visible(x, y, r * 1.3)) continue;
      halo(x, y, 0.059 * r, '255,87,15', 0.85 + 0.14 * sin(4 * t + j * 1.4));
      halo(x, y, 0.017 * r, '255,213,117', 0.88);
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const m = i / 9,
          phase = t * 0.94 + j * 0.42;
        const L = r * (0.65 + 0.68 * m + 0.07 * sin(t * 0.8 + i));
        const g = ctx.createLinearGradient(x, y, x, y - L);
        g.addColorStop(0, 'rgba(230,220,216,.016)');
        g.addColorStop(0.072, 'rgba(220,224,233,.064)');
        g.addColorStop(0.51, 'rgba(192,196,216,.027)');
        g.addColorStop(1, 'rgba(233,233,245,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = max(0.7, r * (0.008 + 0.018 * m));
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let p = 1; p <= 20; p++) {
          const b = p / 20,
            s = (b * L) / r;
          const wav =
            0.08 * sin(s * 6 - phase) +
            0.034 * sin(13 * s - 1.3 * t + i * 0.071) +
            0.032 * sin(8 * s + t * 0.61) +
            0.115 * m -
            0.024;
          ctx.lineTo(x + wav * r * s * (1 + sin(t * 0.34) * 0.28), y - b * L);
        }
        ctx.stroke();
      }
    }
  for (let side of [-1, 1]) {
    if (!(lamps & (side < 0 ? 1 : 2))) continue;
    const [x, y, r] = screen(c, 0.65 * side, 3.035, -5.76);
    if (!r || !visible(x, y, r * 0.52)) continue;
    const flicker = 1 + sin(7 * t + side) * 0.06 + sin(12.3 * t) * 0.05;
    halo(x, y, r * 0.43 * flicker, '255,107,15', 0.35);
    halo(x, y, r * 0.14 * flicker, '255,166,41', 0.65);
    ctx.fillStyle = 'rgba(255,241,199,.85)';
    ctx.beginPath();
    ctx.ellipse(x, y + 0.024 * r, 0.014 * r, 0.047 * r * flicker, 0.12 * sin(t * 6), 0, 2 * PI);
    ctx.fill();
  }
  if (tag) {
    const [x, y, r] = screen(c, 0, 2.2, -5.362);
    halo(x, y, 0.14 * r, '255,141,40', 0.17 + 0.052 * sin(t * 2.35));
  }
  ctx.restore();
}
