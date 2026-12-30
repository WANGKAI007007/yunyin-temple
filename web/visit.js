import { projection, loadPano } from './panorama.js';
import { views } from './positions.js';
import { ambient, strike } from './sound.js';
import { createJourney, altarEffects } from './journey.js';
import { chooseLocale } from './content.js';
import { useBakedShading } from './scene-settings.js';
const $ = (id) => document.getElementById(id),
  on = (el, type, fn, opt) => el.addEventListener(type, fn, opt);
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>',
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const { PI, sin, cos, abs, hypot, max, min } = Math,
  now = () => performance.now(),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function walkable(x, z) {
  const a = abs(x);
  if (a > 17.1 || z > 26.62 || z < -4.84) return false;
  if (z > 7.68 && z < 20.04 && a > 1.76 && a < 13.33) return false;
  if (z < 4.04 && a > 3.58 && a < 11.81) return false;
  if (z < -3.76 && a > 1.31) return false;
  if (z < 0.8 && a > 2.53 && a < 11.85) return false;
  if (z <= 4.04 && z >= 0.8 && a > 3.58 && a < 11.85) return false;
  if (z < 0.56 && a > 11.81 && a < 12.08) return false;
  if (hypot(x + 13, z - 1.2) < 1.53 || hypot(x - 14, z - 2.5) < 0.39) return false;
  if (x < -10.94 && x > -12.36 && abs(z - 1.2) < 0.57) return false;
  if (x > 11.4 && x < 16.58 && abs(a - 14) > 1.37 && abs(z - 2.5) < 2.5) return false;
  for (let [X, Z, D] of [
    [3.19, 20.75, 0.82],
    [3.19, 7.4, 0.79],
    [4.86, 4.02, 0.81],
    [5.94, 6.7, 1.36],
    [9.6, 22.36, 1.65],
    [12, 25, 0.89],
    [11.6, 5.9, 1.17],
    [14, -7, 0.83],
  ]) {
    if (hypot(a - X, z - Z) < D) return false;
  }
  for (let dx of [-2.68, 2.68])
    for (let dz of [-2.68, 2.68])
      if (hypot(x + 13 + dx, z - 1.2 + dz) < 0.66 || hypot(x - 14 + dx, z - 2.5 + dz) < 0.66)
        return false;
  return true;
}
export function start(available, settings) {
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches,
    coarse = matchMedia('(pointer:coarse)').matches;
  const params = new URLSearchParams(location.search);
  const pano = $('panorama'),
    walk = $('walk'),
    real = $('real'),
    guide = $('guide'),
    pad = $('pad');
  let saved;
  try {
    saved = localStorage.getItem('yunyin-language');
  } catch {}
  let w = innerWidth,
    h = innerHeight,
    locale = chooseLocale(Object.keys(available), settings.defaultLocale, params.get('lang'), saved);
  let tr = available[locale].tour,
    night = false,
    sound = false,
    live = null,
    current = 0,
    active = 0,
    lock = false,
    revision = 0,
    tipT,
    hintT,
    nightAmount = 0,
    cube = null,
    faceID = '',
    lastPos = '',
    ringStart = 0,
    ready = false;
  const c = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 60, shift: 0 },
    keys = new Set(),
    fingers = new Map();
  let defaultFov = 60,
    zoom = 1,
    move = 0,
    sx = 0,
    sy = 0,
    lastStep = 0;
  const journey = createJourney({
    available,
    settings,
    language: () => locale,
    reduce,
    onLeave: () => {
      locate(1);
      setLabels();
      $('ritual').focus({ preventScroll: true });
    },
    chime: () => {
      if (sound) strike();
    },
  });
  c.gifts = journey.gifts;
  const links = ['arch', 'hall', 'tower', 'flower', 'hill'].map((ic, i) => {
    const b = document.createElement('button');
    b.innerHTML = icon(ic) + '<span></span>';
    b.onclick = () => go(i);
    $('places').append(b);
    return b;
  });
  for (let lang in available) {
    const btn = document.createElement('button');
    btn.textContent = available[lang].tour.name;
    btn.lang = lang;
    btn.onclick = () => {
      locale = lang;
      tr = available[lang].tour;
      try {
        localStorage.setItem('yunyin-language', lang);
      } catch {}
      menu(false);
      setLabels();
      hint();
    };
    $('languages').append(btn);
  }
  function label(id, i, ic) {
    let el = $(id);
    el.setAttribute('aria-label', tr[i]);
    el.title = tr[i];
    if (ic) el.querySelector('use').setAttribute('href', '#' + ic);
  }
  function setActive(n) {
    active = n;
    links.forEach((b, i) => b.setAttribute('aria-current', String(i === n)));
    $('verb').textContent = journey.label;
    $('ritual').setAttribute('aria-label', journey.label);
    $('ritual').title = journey.label;
    label('bell', 'ring');
  }
  function setLabels() {
    document.documentElement.lang = locale;
    label('time', night ? 'day' : 'night', night ? 'sun' : 'moon');
    label('audio', sound ? 'soundOff' : 'soundOn', sound ? 'sound' : 'muted');
    $('audio').setAttribute('aria-pressed', String(sound));
    label('language', 'language');
    $('lang').textContent = tr.short;
    label(
      'expand',
      document.fullscreenElement ? 'exitFullscreen' : 'fullscreen',
      document.fullscreenElement ? 'shrink' : 'full'
    );
    $('expand').hidden = !document.fullscreenEnabled;
    label('help', 'help');
    label('close', 'close');
    label('pad', 'move');
    $('places').setAttribute('aria-label', tr.locations);
    links.forEach(
      (b, i) =>
        (b.lastElementChild.textContent = tr[['bridge', 'hall', 'bellTower', 'pond', 'aerial'][i]])
    );
    setActive(active);
    for (let b of $('languages').children) b.setAttribute('aria-pressed', String(b.lang === locale));
    guide.querySelector('h2').textContent = tr.help;
    $('resume').textContent = tr.resume;
    $('instructions').innerHTML =
      '<p>' +
      tr.look +
      '</p><p>' +
      (live ? tr.walk : tr.walkPanorama) +
      '</p><p>' +
      journey.guide +
      '</p><small>' +
      (live ? tr.live : tr.panorama) +
      '</small>';
  }
  function menu(open) {
    $('languages').hidden = !open;
    $('language').setAttribute('aria-expanded', String(open));
  }
  $('language').onclick = () => menu($('languages').hidden);
  on(document, 'pointerdown', (e) => {
    if (!e.target.closest('#language,#languages')) menu(false);
  });
  $('help').onclick = () => {
    keys.clear();
    resetPad();
    setLabels();
    guide.showModal();
  };
  $('resume').onclick = $('close').onclick = () => guide.close();
  guide.onclick = (e) => {
    const r = guide.getBoundingClientRect();
    if (
      e.target === guide &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      guide.close();
  };
  $('expand').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('expand').hidden = true;
    }
  };
  on(document, 'fullscreenchange', setLabels);
  $('audio').onclick = () => {
    sound = !sound;
    ambient(sound, night);
    setLabels();
  };
  $('time').onclick = async () => {
    if (lock) return;
    night = !night;
    setLabels();
    if (sound) ambient(true, night);
    if (!live) await go(current, true);
  };
  function tip(msg, duration = 1650) {
    clearTimeout(tipT);
    $('tip').textContent = msg;
    $('tip').style.opacity = 1;
    tipT = setTimeout(() => ($('tip').style.opacity = 0), duration);
  }
  function hint() {
    clearTimeout(hintT);
    $('hint').innerHTML =
      icon(coarse ? 'drag' : 'mouse') +
      (live ? (coarse ? tr.hintTouch : tr.hintDesktop) : tr.hintPanorama);
    $('hint').style.opacity = 1;
    hintT = setTimeout(hideHint, 7300);
  }
  function hideHint() {
    $('hint').style.opacity = 0;
  }
  function fov(idx) {
    const a = w / h;
    let mobile = [78, 83, 84, 76, 76, 84, 89][idx],
      desk = views[idx][5];
    return desk + (mobile - desk) * clamp((1.12 - a) / 0.63, 0, 1) + max(0, 0.47 - a) * 42;
  }
  function locate(idx) {
    c.shift = 0;
    [c.x, c.y, c.z, c.yaw, c.pitch] = views[idx];
    if (live && idx === 0 && w / h < 0.77) c.z = 25.65;
    if (idx === 0 && w / h < 0.77) c.pitch = 0.12;
    zoom = 1;
    c.fov = defaultFov = fov(idx);
    move = 0;
    setActive(idx >= 5 ? 0 : idx);
  }
  function resize() {
    w = innerWidth;
    h = innerHeight;
    defaultFov = fov(current);
    c.fov = defaultFov * zoom;
    if (live) live.resize(w, h);
    const fx = $('petals');
    fx.width = w;
    fx.height = h;
    lastPos = '';
  }
  on(window, 'resize', resize);
  const projector = projection(pano);
  function rotateCube() {
    if (cube) projector(cube, c, true);
  }
  async function fetchCube(index, isNight) {
    const code = '' + index + (isNight ? 1 : 0);
    return faceID === code && cube ? cube : loadPano(code);
  }
  function showCube(next) {
    cube = next;
    faceID = next.code;
    pano.hidden = false;
    projector(cube, c, false);
  }
  function exitBoot() {
    if (ready) return;
    ready = true;
    $('boot').style.opacity = 0;
    $('boot').style.pointerEvents = 'none';
    setTimeout(() => ($('boot').hidden = true), 620);
    hint();
  }
  async function go(index, keep = false) {
    if (!ready) return;
    const id = ++revision;
    lock = true;
    move = 0;
    hideHint();
    let view = live ? null : fetchCube(index, night);
    const busy = setTimeout(() => {
      if (id === revision) tip(tr.entering + '…', 12000);
    }, 440);
    try {
      const next = await view;
      if (id !== revision) return;
      if (!reduce) {
        walk.classList.add('fade');
        await sleep(235);
      }
      if (id !== revision) return;
      current = index;
      strolling = false;
      if (!keep) locate(index);
      if (live) {
        nightAmount = night ? 1 : 0;
        live.render(c, now() / 1000, nightAmount, true);
      } else if (next) showCube(next);
      if (index === 4 && !keep && live) tip(tr.aerialHint, 2400);
    } catch {
      if (keep) {
        night = !night;
        if (sound) ambient(true, night);
        setLabels();
      }
      tip(tr.fail);
    } finally {
      clearTimeout(busy);
      if (id === revision) {
        lock = false;
        walk.classList.remove('fade');
        if ($('tip').textContent === tr.entering + '…') $('tip').style.opacity = 0;
      }
    }
  }
  function visitStep(dir) {
    if (lock || now() - lastStep < 490) return;
    lastStep = now();
    let order = [0, 5, 6, 1],
      n = order.indexOf(current);
    if (n === -1) go(dir > 0 ? 1 : 0);
    else if ((n === 3 && dir > 0) || (n === 0 && dir < 0)) {
      if (n === 3) ritual();
      else go(3);
    } else go(order[n + dir]);
  }
  async function ritual() {
    if (!ready || lock || journey.active) return;
    hideHint();
    keys.clear();
    fingers.clear();
    resetPad();
    move = 0;
    await go(1);
    if (current !== 1 || lock) return;
    $('tip').style.opacity = 0;
    journey.open();
  }
  $('bell').onclick = () => {
    if (now() - ringStart < 540 && ringStart) return;
    strike();
    ringStart = now();
    $('bell').classList.remove('hit');
    void $('bell').offsetWidth;
    $('bell').classList.add('hit');
  };
  $('action').onclick = ritual;
  function tap(x, y) {
    if (!live) {
      visitStep(cos(c.yaw) < -0.3 ? -1 : 1);
      return;
    }
    if (current === 4) {
      go(0);
      return;
    }
    const a = Math.atan((((x / w - 0.5) * 2 * w) / h) * Math.tan((c.fov * PI) / 360));
    stepYaw = c.yaw + a;
    move = 2.65;
  }
  let stepYaw = 0,
    dragged = false,
    startX = 0,
    startY = 0,
    pinch = 0;
  function distTouches() {
    let [a, b] = fingers.values();
    return hypot(a.x - b.x, a.y - b.y);
  }
  function setZoom(z) {
    zoom = clamp(z, 0.54, min(1.4, 102 / defaultFov));
    c.fov = defaultFov * zoom;
  }
  on(walk, 'pointerdown', (e) => {
    if (!ready || lock || e.button > 0) return;
    hideHint();
    walk.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    move = 0;
    if (fingers.size === 1) {
      dragged = false;
      startX = e.clientX;
      startY = e.clientY;
    } else {
      dragged = true;
      pinch = distTouches();
    }
  });
  on(walk, 'pointermove', (e) => {
    let p = fingers.get(e.pointerId);
    if (!p) return;
    let dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (fingers.size > 1) {
      let d = distTouches();
      if (d > 1 && pinch > 1) setZoom((zoom * pinch) / d);
      pinch = d;
      return;
    }
    if (!dragged && hypot(startX - p.x, startY - p.y) < 5) return;
    dragged = true;
    const mult = ((coarse ? 1.58 : 1.19) * c.fov * PI) / (180 * h);
    c.yaw -= dx * mult;
    c.pitch = clamp(c.pitch + dy * mult, -1.43, 1.43);
  });
  for (let name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(walk, name, (e) => {
      if (!fingers.delete(e.pointerId)) return;
      if (!dragged && name === 'pointerup') tap(e.clientX, e.clientY);
    });
  on(
    walk,
    'wheel',
    (e) => {
      e.preventDefault();
      hideHint();
      setZoom(zoom * Math.exp(clamp(e.deltaY, -150, 150) * 0.0011));
    },
    { passive: false }
  );
  let grab;
  function push(e) {
    const r = pad.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    let d = max(0.295, hypot(x, y));
    sx = x / d;
    sy = -y / d;
    $('nub').style.transform = 'translate(' + sx * 83 + '%,' + -sy * 83 + '%)';
  }
  function resetPad() {
    sx = sy = 0;
    grab = null;
    $('nub').style.transform = 'none';
  }
  on(pad, 'pointerdown', (e) => {
    if (grab != null) return;
    hideHint();
    grab = e.pointerId;
    pad.setPointerCapture(grab);
    push(e);
    if (!live && abs(sy) > 0.47) visitStep(Math.sign(sy));
  });
  on(pad, 'pointermove', (e) => {
    if (e.pointerId === grab) push(e);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(pad, n, (e) => {
      if (e.pointerId === grab) resetPad();
    });
  on(window, 'keydown', (e) => {
    if (journey.active) {
      if (e.key === 'Escape' && !e.isComposing) journey.close();
      return;
    }
    if (e.key === 'Escape') menu(false);
    if (guide.open || e.ctrlKey || e.metaKey || e.altKey) return;
    let code = e.code;
    if (/^Key[WASD]$|^Arrow/.test(code)) {
      e.preventDefault();
      keys.add(code);
      hideHint();
      if (!live && !e.repeat && /Key[WS]|Up|Down/.test(code)) visitStep(/KeyW|Up/.test(code) ? 1 : -1);
    }
    if (/^Digit[1-5]$/.test(code)) go(Number(code.slice(-1)) - 1);
  });
  on(window, 'keyup', (e) => keys.delete(e.code));
  on(window, 'blur', () => {
    keys.clear();
    fingers.clear();
    resetPad();
    move = 0;
  });
  on(document, 'visibilitychange', () => {
    prev = now();
    if (sound) ambient(!document.hidden, night);
  });

  // Navigation is restricted to paving, steps, bridge and the aisle inside the hall.
  function heightAt(x, z) {
    if (z >= 8 && z <= 20 && abs(x) < 2) return 0.76 * (1 - ((z - 14) / 6) ** 2);
    if (z < 4 && abs(x) < 4) return clamp((3.97 - z) * 0.43, 0, 1.57);
    if (max(abs(x + 13), abs(z - 1.2)) < 3.85 || max(abs(x - 14), abs(z - 2.5)) < 3.85) return 0.42;
    return 0;
  }
  const key = (a, b) => Number(keys.has(a) || keys.has(b));
  let strolling = false,
    clock = 0;
  function motion(dt, time) {
    if (lock || guide.open) return;
    let f = sy + key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'),
      side = sx + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    if (!live || current === 4) {
      c.yaw += side * dt * 1.19;
      if (!live && abs(sy) > 0.55 && time - lastStep > 980) visitStep(Math.sign(sy));
      if (current === 4 && live) c.pitch = clamp(c.pitch + f * dt * 0.56, -1.45, 1.25);
      return;
    }
    let a = c.yaw,
      amt = dt * 3.82;
    if (f || side) move = 0;
    if (move > 0) {
      a = stepYaw;
      amt = min(move, amt);
      move -= amt;
      f = 1;
    }
    let mag = max(1, hypot(f, side));
    amt /= mag;
    const dx = (sin(a) * f + cos(a) * side) * amt,
      dz = (-cos(a) * f + sin(a) * side) * amt;
    if (dx || dz) {
      if (walkable(c.x + dx, c.z)) c.x += dx;
      if (walkable(c.x, c.z + dz)) c.z += dz;
      if (!strolling) strolling = true;
      clock += dt * 9.4;
      let next =
        abs(c.x) < 4 && c.z < 0.55
          ? 1
          : c.x < -8.41 && c.z < 7.5
            ? 2
            : c.z > 7.6 && c.z < 21.3 && abs(c.x) > 2.2
              ? 3
              : 0;
      if (active !== next) setActive(next);
    }
    if (strolling) {
      let aim = 1.78 + heightAt(c.x, c.z) + (reduce || !(dx || dz) ? 0 : 0.031 * sin(clock));
      c.y += (aim - c.y) * min(1, dt * 6.3);
      if (!dx && !dz && abs(aim - c.y) < 0.006) {
        c.y = aim;
        strolling = false;
      }
    }
  }
  const mote = document.createElement('canvas');
  mote.width = mote.height = 32;
  {
    const b = mote.getContext('2d'),
      g = b.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#ffefc4');
    g.addColorStop(0.2, '#ffe1a0');
    g.addColorStop(0.26, '#ffb8345c');
    g.addColorStop(1, '#fba82400');
    b.fillStyle = g;
    b.fillRect(0, 0, 32, 32);
  }
  const fx = $('petals').getContext('2d'),
    dust = Array.from({ length: 65 }, (_, i) => [
      Math.random(),
      Math.random(),
      0.3 + 0.77 * Math.random(),
      i * 1.65,
    ]);
  let lastFx = 0;
  function floaters(time) {
    if (time - lastFx < 32) return;
    lastFx = time;
    fx.clearRect(0, 0, w, h);
    const t = time * 0.001;
    if (active === 1) altarEffects(fx, c, reduce ? 1 : t, !!live);
    if (reduce) return;
    const golden = active === 1 || night;
    for (let [a, b, s, r] of dust) {
      if ((w < 700 || journey.active) && r > 57) break;
      let x =
        ((((a + 0.023 * t * s - 0.18 * c.yaw) % 1) + 1) % 1) * (w + 70) - 35 + 24 * sin(r + t * 0.51);
      let y = ((((b + (golden ? -0.022 : 0.066) * t * s + 0.24 * c.pitch) % 1) + 1) % 1) * (h + 50) - 25;
      if (!golden && active !== 4 && abs(x - w * 0.5) < w * 0.16 && s < 0.6) continue;
      fx.save();
      fx.translate(x, y);
      fx.globalAlpha = (0.44 + 0.27 * sin(t * 1.7 + r)) * s;
      if (golden) {
        fx.drawImage(mote, -8 * s, -8 * s, 16 * s, 16 * s);
      } else {
        fx.rotate(r + t * 0.77);
        fx.fillStyle = s > 0.63 ? '#ffb4bf' : '#fff3d9';
        fx.beginPath();
        fx.ellipse(0, 0, 4.25 * s, 1.83 * s * abs(cos(r + t * 0.8)) + 0.36, 0.36, 0, 2 * PI);
        fx.fill();
      }
      fx.restore();
    }
  }
  let prev = now(),
    lastFrame = 0,
    bad = 0;
  function frame(time) {
    requestAnimationFrame(frame);
    const realDt = clamp((time - prev) / 1000, 0, 1),
      dt = min(realDt, 0.06);
    prev = time;
    if (!ready || document.hidden) return;
    if (journey.active) journey.tick(c, realDt, !!live);
    else motion(dt, time);
    floaters(time);
    const token = [
      c.x,
      c.z,
      c.y,
      c.yaw,
      c.pitch,
      c.fov,
      c.shift,
      nightAmount,
      ...(live ? c.gifts : c.gifts.map(Math.ceil)),
    ].join('/');
    const changed = lastPos !== token;
    lastPos = token;
    if (live) {
      if (!changed && time - lastFrame < (coarse ? 48 : 34)) return;
      nightAmount = clamp(nightAmount + Math.sign(Number(night) - nightAmount) * dt * 1.1, 0, 1);
      live.render(c, time * 0.001, nightAmount, changed);
      if (changed && time - lastFrame > 70 && time - lastFrame < 330) bad++;
      else bad = max(0, bad - 1);
      if (bad > 14) {
        live.lower();
        bad = 0;
      }
      lastFrame = time;
    } else if (changed) rotateCube();
  }
  async function fallback() {
    live = null;
    real.style.opacity = 0;
    const id = ++revision;
    try {
      const obj = await fetchCube(current, night);
      if (revision !== id || live) return;
      locate(current);
      showCube(obj);
      setLabels();
      exitBoot();
      lock = false;
      walk.classList.remove('fade');
    } catch {
      if (live) return;
      $('boot').innerHTML = '<p>' + tr.fail + '</p><button id="reload">' + tr.reload + '</button>';
      $('boot').hidden = false;
      $('boot').style.opacity = 1;
      $('boot').style.pointerEvents = 'auto';
      $('reload').onclick = () => location.reload();
    }
  }
  async function init() {
    locate(0);
    resize();
    setLabels();
    requestAnimationFrame(frame);
    let gl = null;
    try {
      if (params.get('view') !== 'panorama')
        gl = real.getContext('webgl2', {
          antialias: !coarse,
          alpha: false,
          depth: true,
          stencil: false,
          preserveDrawingBuffer: false,
          powerPreference: 'high-performance',
        });
    } catch {}
    if (!gl) {
      await fallback();
      return;
    }
    on(real, 'webglcontextlost', (e) => {
      e.preventDefault();
      fallback();
    });
    try {
      const [lib, , bounce] = await Promise.all([
        import('./garden.js'),
        document.fonts.load('32px Temple', '大雄宝殿'),
        useBakedShading
          ? fetch('./bounce.bin')
              .then((r) => r.arrayBuffer())
              .then((b) => new Uint8Array(b))
              .catch(() => null)
          : null,
      ]);
      const scene = lib.garden(real, gl, bounce);
      scene.resize(w, h);
      scene.render(c, 0, 0, true);
      if (!scene.valid()) throw Error('3D renderer unavailable');
      live = scene;
      locate(0);
      setLabels();
      real.style.opacity = 1;
      exitBoot();
    } catch (error) {
      console.warn(error);
      await fallback();
    }
  }
  init();
}
