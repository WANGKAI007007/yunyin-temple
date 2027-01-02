import { follower, hallStops, perspective, walkText } from './follow.js';
import { getAppearance } from './devotee.js';
import { drawTraveler } from './traveler-lite.js';
import { avatarEditor } from './avatar.js';
import { createSanctuary } from './quiet.js';
import { projection, loadPano } from './panorama.js';
import {
  stations as views,
  route,
  worship,
  byView,
  ids,
  canWalk as walkable,
  placeAt,
  heightAt,
} from './precinct.js';
import { atlas, actionAt, travel } from './pilgrim.js';
import { createHallRites } from './hall-rites.js';
import { drawHallGifts } from './local-gifts.js';
import { ambient, strike, soundWeather, prepareSounds, silenceStrikes } from './sound.js';
import { drawSeason } from './seasons.js';
import { skies, skyMenu, initialSky, skyText } from './climate.js';
import { createJourney, altarEffects } from './journey.js';
import { chooseLocale } from './content.js';
import { closeupPose, hallStudy, hallVantages } from './closeup.js';
import { useBakedShading } from './scene-settings.js';
const $ = (id) => document.getElementById(id),
  on = (el, type, fn, opt) => el.addEventListener(type, fn, opt);
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>',
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const { PI, sin, cos, abs, hypot, max, min } = Math,
  now = () => performance.now(),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export { walkable };

// A stalled model request must not hold the visitor behind the loading screen.
export function withDeadline(operation, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Scene load timed out')), ms);
  });
  return Promise.race([operation, timeout]).finally(() => clearTimeout(timer));
}
const codeFor = (n, isNight) => (n >= 7 ? 'r' : '') + n + (isNight ? '1' : '0');

export function start(available, settings) {
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches,
    coarse = matchMedia('(pointer:coarse)').matches;
  const params = new URLSearchParams(location.search);
  const pano = $('panorama'),
    walk = $('walk'),
    real = $('real'),
    guide = $('guide'),
    pad = $('pad');
  let saved, lastSky, savedView;
  try {
    saved = localStorage.getItem('yunyin-language');
    lastSky = localStorage.getItem('yunyin-sky');
    savedView = localStorage.getItem('yunyin-perspective');
  } catch {}
  const follow = follower();
  let third = perspective(params, savedView);
  let w = innerWidth,
    h = innerHeight,
    locale = chooseLocale(Object.keys(available), settings.defaultLocale, params.get('lang'), saved);
  let tr = available[locale].tour,
    night = params.get('night') === '1',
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
    season = initialSky(params.get('season'), lastSky),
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
  c.seasonIndex = skies.indexOf(season);
  const weather = skyMenu(season, (sky) => {
    season = sky;
    c.seasonIndex = skies.indexOf(sky);
    lastPos = '';
    soundWeather(worship.includes(active) ? 'clear' : sky);
    try {
      localStorage.setItem('yunyin-sky', sky);
    } catch {}
    hideHint();
  });
  if ('requestIdleCallback' in window) window.requestIdleCallback(prepareSounds, { timeout: 3500 });
  else setTimeout(prepareSounds, 1800);
  let auto = null,
    destination = null,
    suspended = false;
  const gifts4 = {};
  const atlasUI = atlas({
    lang: () => locale,
    live: () => !!live,
    walkEnabled: () => !reduce,
    select: navigate,
    interrupt: stopWalking,
  });
  const rites = createHallRites({
    lang: () => locale,
    reduce,
    sound: () => sound,
    onGift(id, value) {
      gifts4[id] = value;
    },
    onClose() {
      locate(current);
      setLabels();
    },
    onPractice(mode) {
      suspended = true;
      soundWeather('clear');
      quiet.practice(mode);
    },
  });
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
  let launched = false;
  const quiet = createSanctuary({
    lang: () => locale,
    night: () => night,
    sound: () => sound,
    exit: async (toRitual, onlyBows = false) => {
      quiet.hide();
      soundWeather(season);
      if (!launched) {
        $('boot').hidden = false;
        $('boot').style.opacity = '1';
        $('boot').style.pointerEvents = 'auto';
        current = toRitual ? 1 : 7;
        launched = true;
        await init();
      }
      if (!ready) return;
      if (toRitual) {
        suspended = false;
        await ritual(onlyBows);
      } else {
        if (!suspended && current !== 7) await go(7);
        if (suspended && !live && faceID !== codeFor(current, night)) await go(current, true);
        setActive(active);
        suspended = false;
        hint();
      }
    },
  });
  const profile = avatarEditor({
    lang: () => locale,
    beforeOpen() {
      if (journey.active || rites.active || lock || detail) return false;
      stopWalking();
      weather.close();
      menu(false);
      keys.clear();
      fingers.clear();
      resetPad();
      hideHint();
      move = 0;
      return true;
    },
  });
  $('quiet-open').onclick = () => {
    if (lock || journey.active || rites.active) return;
    stopWalking();
    suspended = true;
    weather.close();
    keys.clear();
    fingers.clear();
    resetPad();
    move = 0;
    menu(false);
    hideHint();
    soundWeather('clear');
    quiet.show();
  };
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
      if (!quiet.active) hint();
    };
    $('languages').append(btn);
  }
  function label(id, i, ic) {
    let el = $(id);
    el.setAttribute('aria-label', tr[i]);
    el.title = tr[i];
    if (ic) el.querySelector('use').setAttribute('href', '#' + ic);
  }
  const terms = () => walkText[locale] || walkText.en;
  function walkControls() {
    const words = terms(), button = $('perspective');
    $('walk-controls').hidden = current === 4;
    button.setAttribute('aria-pressed', String(third));
    button.title = words[4] + ' · C';
    button.querySelector('span').textContent = words[Number(third)];
    button.setAttribute('aria-label', words[4] + ' · ' + words[Number(third)]);
    const hall = $('walk-hall');
    hall.hidden = reduce || !!auto || active === 1 || !hallStops.includes(active);
    hall.querySelector('span').textContent = live ? words[2] : words[3];
    document.body.classList.toggle('following', third && current !== 4);
  }
  function toggleView() {
    if (!ready || lock || observing || current === 4 || quiet.active || rites.active || journey.active) return;
    third = !third;
    follow.reset(c);
    zoom = 1;
    c.fov = defaultFov;
    lastPos = '';
    hideHint();
    try { localStorage.setItem('yunyin-perspective', third ? 'third' : 'first'); } catch {}
    walkControls();
    tip(terms()[Number(third)]);
  }
  $('perspective').onclick = toggleView;
  $('walk-hall').onclick = () => navigate(1, true);
  function setActive(n) {
    active = n;
    walkControls();
    $('action').hidden = !!auto;
    const indoors = worship.includes(n);
    $('weather').hidden = indoors;
    $('closeup').hidden = !indoors || !!auto;
    $('closeup').querySelector('span').textContent =
      tr.closeup || available.en?.tour.closeup || 'View statue';
    if (indoors) weather.close();
    soundWeather(quiet.active || indoors ? 'clear' : season);
    const verb = atlasUI.update(n, destination) || journey.label;
    $('verb').textContent = verb;
    $('ritual').setAttribute('aria-label', verb);
    $('ritual').title = verb;
    $('ritual')
      .querySelector('use')
      .setAttribute('href', '#' + ({ 7: 'arch', 2: 'gong', 10: 'barrel', 4: 'hill' }[n] || 'flower'));
    label('bell', 'ring');
  }
  function setLabels() {
    document.documentElement.lang = locale;
    quiet.labels();
    profile.labels();
    const skyLabels = weather.labels(locale);
    $('drum').title = skyLabels[6];
    $('drum').setAttribute('aria-label', skyLabels[6]);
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
    setActive(active);
    for (let b of $('languages').children) b.setAttribute('aria-pressed', String(b.lang === locale));
    guide.querySelector('h2').textContent = tr.help;
    $('resume').textContent = tr.resume;
    $('observe').textContent = tr.observe || available.en?.tour.observe || 'Hide controls';
    $('instructions').innerHTML =
      '<p>' +
      tr.look +
      '</p><p>' +
      (live ? tr.walk : tr.walkPanorama) +
      '</p><p>' +
      terms()[live ? 5 : 6] +
      '</p><p>' +
      skyLabels[8] +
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
    if (quiet.active) return quiet.about();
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
    if (!sound) silenceStrikes();
    ambient(sound, night);
    setLabels();
  };
  $('time').onclick = async () => {
    if (lock) return;
    night = !night;
    setLabels();
    if (sound) ambient(true, night);
    if (!live && !quiet.active) await go(current, true);
  };
  function tip(msg, duration = 1650) {
    clearTimeout(tipT);
    $('tip').textContent = msg;
    $('tip').style.opacity = 1;
    tipT = setTimeout(() => ($('tip').style.opacity = 0), duration);
  }
  let observing = false,
    detail = null;
  const study = $('study');
  const crops = [...study.querySelectorAll('[data-view]')];
  const captions = ['studyFace', 'studyHands', 'studyRobe', 'studyGroup'];
  function frameStudy(view) {
    if (!detail) return;
    if (active === 9 && !/^king[0-3]$/.test(view))
      view = /^king[0-3]$/.test(params.get('statue')) ? params.get('statue') : 'king0';
    const matched = active === 1 && Object.hasOwn(hallVantages, view);
    const cropName = matched ? (view === 'doorway' || view === 'nave' ? 'group' : 'detail') : view;
    if (!live) view = cropName;
    const pose = closeupPose(active, w / h, view);
    if (!pose) return;
    detail.view = view;
    Object.assign(c, pose);
    defaultFov = pose.fov;
    zoom = 1;
    lastPos = '';
    if (!worship.includes(active)) return;
    study.hidden = false;
    study.setAttribute('aria-label', tr.closeup || 'View statue');
    $('study-exit').setAttribute('aria-label', tr.resume);
    const studio = $('studio-link');
    if (studio) {
      const lang = locale.startsWith('zh') ? 'zh-Hans' : 'en';
      const crop = { detail: 'face', hands: 'hands', robe: 'robe', group: 'full' }[cropName] || 'face';
      const subject = active === 1 ? 'yunyin' : active === 9 ? view : ids[active];
      studio.href = './bronze.html?work=' + subject + '&lang=' + lang + '&view=' + crop;
      studio.textContent = active === 1 || active === 9 ? '3D' : lang === 'en' ? '3D study' : '三维近观';
      studio.title = lang === 'en' ? 'Rotate the sculptures in 3D' : '三维造像近观与馆藏对照';
      studio.setAttribute('aria-label', studio.title);
    }
    crops.forEach((button, i) => {
      button.hidden = active !== 1 && active !== 9;
      if (active === 9) {
        button.textContent = (
          locale.startsWith('zh') ? ['持国', '增长', '广目', '多闻'] : ['I', 'II', 'III', 'IV']
        )[i];
        button.setAttribute('aria-pressed', String(view === 'king' + i));
        return;
      }
      const key = captions[i];
      button.textContent = tr[key] || available.en?.tour[key] || ['Face', 'Hands', 'Robe', 'Hall'][i];
      button.setAttribute('aria-pressed', String(button.dataset.view === cropName));
    });
  }
  crops.forEach((button, i) => {
    button.onclick = () => frameStudy(active === 9 ? 'king' + i : button.dataset.view);
  });
  $('study-exit').onclick = () => observe(false);
  function viewStatue(view = 'detail') {
    const pose = closeupPose(active, w / h, view);
    if (
      !pose ||
      !ready ||
      lock ||
      observing ||
      auto ||
      rites.active ||
      journey.active ||
      quiet.active ||
      atlasUI.opened
    )
      return;
    detail = { view, camera: { ...c }, current, active, zoom, defaultFov, aspect: w / h };
    observe(true);
    current = active;
    strolling = false;
    frameStudy(view);
  }
  $('closeup').onclick = () => viewStatue();

  function observe(value) {
    if (!ready || lock || journey.active || quiet.active || rites.active || atlasUI.opened) return;
    if (guide.open) guide.close();
    stopWalking();
    resetPad();
    keys.clear();
    fingers.clear();
    move = 0;
    weather.close();
    menu(false);
    hideHint();
    observing = value;
    document.body.classList.toggle('observing', observing);
    if (value) {
      walk.setAttribute('tabindex', '0');
      walk.setAttribute(
        'aria-label',
        tr.restoreUI || available.en?.tour.restoreUI || 'Tap to show controls'
      );
      walk.focus({ preventScroll: true });
      tip(tr.restoreUI || available.en?.tour.restoreUI || 'Tap to show controls', 2900);
    } else {
      study.hidden = true;
      walk.removeAttribute('tabindex');
      walk.removeAttribute('aria-label');
      $('tip').style.opacity = 0;
      if (detail) {
        const saved = detail;
        detail = null;
        current = saved.current;
        Object.assign(c, saved.camera);
        defaultFov = saved.aspect === w / h ? saved.defaultFov : fov(current);
        zoom = saved.zoom;
        c.fov = defaultFov * zoom;
        setActive(saved.active);
        lastPos = '';
        $('closeup').focus({ preventScroll: true });
      } else $('help').focus({ preventScroll: true });
    }
  }
  $('observe').onclick = () => observe(true);
  function hint() {
    if (observing || auto) return;
    if (third && current !== 4) {
      hideHint();
      if (!live) tip(atlasUI.label(16), 2400);
      return;
    }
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
    let mobile = [78, 83, 84, 76, 76, 84, 89][idx] ?? (idx === 9 ? 91 : 81),
      desk = views[idx][5];
    return desk + (mobile - desk) * clamp((1.12 - a) / 0.63, 0, 1) + max(0, 0.47 - a) * 42;
  }
  function locate(idx) {
    c.shift = 0;
    [c.x, c.y, c.z, c.yaw, c.pitch] = views[idx];
    if (idx === 1 && params.get('start') === 'altar' && !ready) {
      c.pitch = 0.055;
    }
    if (idx === 0 && w / h < 0.77) c.pitch = 0.12;
    zoom = 1;
    c.fov = defaultFov = fov(idx);
    if (idx === 1 && params.get('start') === 'altar' && !ready)
      c.fov = defaultFov = w / h < 0.8 ? 75 : 49;
    move = 0;
    follow.reset(c);
    setActive(idx);
  }
  function resize() {
    w = innerWidth;
    h = innerHeight;
    defaultFov = detail ? closeupPose(active, w / h, detail.view).fov : fov(current);
    // A zoom that fits a landscape screen can exceed the limits in portrait.
    if (detail) zoom = min(zoom, 102 / defaultFov);
    c.fov = defaultFov * zoom;
    if (live) live.resize(w, h);
    const fx = $('petals');
    fx.width = w;
    fx.height = h;
    lastPos = '';
  }
  on(window, 'resize', resize);
  const projector = projection(pano);
  function rotateCube(camera) {
    if (cube) projector(cube, camera, true);
  }
  async function fetchCube(index, isNight) {
    const code = codeFor(index, isNight);
    return faceID === code && cube ? cube : withDeadline(loadPano(code), 18000);
  }
  function showCube(next) {
    cube = next;
    faceID = next.code;
    pano.hidden = false;
    projector(cube, viewFrame(0).camera, false);
  }
  function exitBoot() {
    if (ready) return;
    ready = true;
    $('boot').style.opacity = 0;
    $('boot').style.pointerEvents = 'none';
    setTimeout(() => ($('boot').hidden = true), 620);
    const look = params.get('look');
    if (active === 1 && (hallStudy.includes(look) || Object.hasOwn(hallVantages, look)))
      viewStatue(look);
    else if (params.get('look') === 'detail' && worship.includes(active)) viewStatue();
    else if (params.get('look') === '1') observe(true);
    else if (!reduce && active === 7 && params.get('to') === 'hall') navigate(1, true);
    else hint();
  }
  async function go(index, keep = false, touring = false) {
    if (!ready) return;
    if (!touring) stopWalking();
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
        const { camera, actor } = viewFrame(0);
        live.render(camera, now() / 1000, nightAmount, true, actor);
      } else if (next) showCube(next);
      if (index === 4 && !keep && live) tip(tr.aerialHint, 2400);
    } catch {
      if (touring) stopWalking();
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
    let i = route.indexOf(current);
    go(route[(Math.max(i, 0) + route.length + dir) % route.length]);
  }
  function stopWalking() {
    if (!auto) return;
    auto = null;
    destination = null;
    move = 0;
    strolling = false;
    setActive(live ? placeAt(c.x, c.z) : current);
  }
  function navigate(index, walking = false) {
    if (lock || !ready || journey.active || rites.active || quiet.active) return;
    stopWalking();
    hideHint();
    move = 0;
    keys.clear();
    fingers.clear();
    resetPad();
    if (!walking || current === 4 || index === 4 || reduce) return go(index);
    if (!live) {
      if (index !== 1 || !hallStops.includes(current) || current === index) return go(index);
      // The panorama contains renders of fixed stations. Do not synthesize
      // travel through the spaces between them or advance while a view loads.
      let elapsed = 0;
      auto = (dt) => {
        if (current === index) return true;
        elapsed += dt;
        if (elapsed > 2.65) {
          elapsed = 0;
          go(hallStops[hallStops.indexOf(current) + 1], false, true);
        }
        return false;
      };
    } else auto = travel(c, index);
    if (!auto) {
      tip(tr.fail);
      return;
    }
    destination = index;
    setActive(active);
    tip(atlasUI.label(live ? 22 : 16));
  }
  async function ritual(onlyBows = false) {
    if (!ready || lock || journey.active || quiet.active) return;
    hideHint();
    weather.close();
    keys.clear();
    fingers.clear();
    resetPad();
    move = 0;
    await go(1);
    if (current !== 1 || lock || quiet.active) return;
    $('tip').style.opacity = 0;
    journey.open(onlyBows === true);
  }
  for (const id of ['bell', 'drum']) {
    const b = $(id);
    let last = -1000;
    b.onclick = async () => {
      if (now() - last < (id === 'drum' ? 380 : 600)) return;
      last = now();
      b.classList.remove('hit');
      void b.offsetWidth;
      b.classList.add('hit');
      const ok = await strike(id === 'drum' ? 'drum' : 'gong');
      if (!ok && !document.hidden && !quiet.active) tip((skyText[locale] || skyText.en)[7]);
    };
  }
  $('action').onclick = async () => {
    if (!ready || lock || journey.active || rites.active || quiet.active) return;
    stopWalking();
    const n = active;
    if (n === 2 || n === 10) {
      $(n === 2 ? 'bell' : 'drum').click();
      return;
    }
    if (n === 11 || byView.has(n)) {
      hideHint();
      weather.close();
      resetPad();
      keys.clear();
      fingers.clear();
      move = 0;
      await go(n);
      if (current === n && !lock && !quiet.active) rites.open(ids[n]);
      return;
    }
    if ([1, 0, 3, 5, 6].includes(n)) return ritual();
    if (actionAt[n] != null) return navigate(actionAt[n], true);
  };
  function tap(x, y) {
    if (observing) {
      observe(false);
      return;
    }
    if (current === 4) {
      go(7);
      return;
    }
    if (!live) {
      visitStep(cos(c.yaw - views[current][3]) < -0.3 ? -1 : 1);
      return;
    }
    const aim = third ? follow.update(c, 0, w / h, zoom, getAppearance(), reduce).camera : c;
    const a = Math.atan(((x / w * 2 - 1 + aim.shift) * w / h) * Math.tan(aim.fov * PI / 360));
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
    zoom = clamp(z, detail ? 0.62 : observing ? 0.34 : 0.54, min(detail ? 2.5 : 1.4, 102 / defaultFov));
    c.fov = defaultFov * zoom;
  }
  on(walk, 'pointerdown', (e) => {
    if (!ready || lock || e.button > 0) return;
    if (auto) {
      stopWalking();
      return;
    }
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
    stopWalking();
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
    if (profile.open || rites.active || atlasUI.opened) return;
    if (quiet.active) {
      if (e.key === 'Escape') menu(false);
      return;
    }
    if (journey.active) {
      if (e.key === 'Escape' && !e.isComposing) journey.close();
      return;
    }
    if (e.key === 'Escape') menu(false);
    if (guide.open || e.ctrlKey || e.metaKey || e.altKey) return;
    let code = e.code;
    if (detail && (active === 1 || active === 9) && /^Digit[1-4]$/.test(code)) {
      e.preventDefault();
      const i = Number(code.slice(-1)) - 1;
      frameStudy(active === 9 ? 'king' + i : hallStudy[i]);
      return;
    }
    if (study.contains(e.target) && (code === 'Enter' || code === 'Space')) return;
    if (code === 'KeyH' || (observing && ['Escape', 'Enter', 'Space'].includes(code))) {
      e.preventDefault();
      if (!e.repeat) observe(!observing);
      return;
    }
    if (code === 'KeyC' && !e.repeat) {
      toggleView();
      return;
    }
    if (code === 'KeyV' && !e.repeat) {
      if (detail) observe(false);
      else if (!observing) viewStatue();
      return;
    }
    if (detail) {
      if (code.startsWith('Arrow')) {
        e.preventDefault();
        c.yaw += 0.032 * ((code === 'ArrowRight') - (code === 'ArrowLeft'));
        c.pitch = clamp(c.pitch + 0.032 * ((code === 'ArrowUp') - (code === 'ArrowDown')), -1.43, 1.43);
      }
      return;
    }
    if (/^Key[WASD]$|^Arrow/.test(code)) {
      e.preventDefault();
      stopWalking();
      keys.add(code);
      hideHint();
      if (!live && !e.repeat && /Key[WS]|Up|Down/.test(code)) visitStep(/KeyW|Up/.test(code) ? 1 : -1);
    }
    if (/^Digit[1-5]$/.test(code)) go(Number(code.slice(-1)) - 1);
  });
  on(window, 'keyup', (e) => keys.delete(e.code));
  on(window, 'blur', () => {
    weather.close();
    keys.clear();
    fingers.clear();
    resetPad();
    move = 0;
  });
  on(document, 'visibilitychange', () => {
    prev = now();
    if (document.hidden) silenceStrikes();
    if (sound) ambient(!document.hidden, night);
  });

  const key = (a, b) => Number(keys.has(a) || keys.has(b));
  let strolling = false,
    clock = 0;
  function motion(dt, time) {
    if (detail || lock || profile.open || guide.open || atlasUI.opened) return;
    if (auto) {
      if (auto(dt, third ? 1.78 : 5.35)) {
        const n = destination;
        destination = null;
        auto = null;
        current = n;
        locate(n);
        tip(atlasUI.name(n));
      } else if (live) {
        const next = placeAt(c.x, c.z);
        if (active !== next) setActive(next);
      }
      return;
    }
    let f = sy + key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'),
      side = sx + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    if (!live || current === 4) {
      c.yaw += side * dt * 1.19;
      if (!live && abs(sy) > 0.55 && time - lastStep > 980) visitStep(Math.sign(sy));
      if (current === 4 && live) c.pitch = clamp(c.pitch + f * dt * 0.56, -1.45, 1.25);
      return;
    }
    let a = c.yaw,
      amt = dt * (third ? 1.66 : 3.82);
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
      const pieces = Math.max(1, Math.ceil(hypot(dx, dz) / 0.09));
      for (let p = 0; p < pieces; p++) {
        if (walkable(c.x + dx / pieces, c.z)) c.x += dx / pieces;
        if (walkable(c.x, c.z + dz / pieces)) c.z += dz / pieces;
      }
      if (!strolling) strolling = true;
      clock += dt * 9.4;
      const next = placeAt(c.x, c.z);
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
  function viewFrame(dt) {
    if (!third || current === 4 || detail || rites.active || journey.active)
      return { camera: c, actor: null };
    const appearance = getAppearance();
    if (!live) {
      // The fixed first-person hall plate ends at the altar apron on wide
      // screens. Widen the lens so the figure stands on the floor in front.
      const atAltar = current === 1;
      const camera = atAltar ? { ...c, fov: min(102, max(88, defaultFov) * zoom), pitch: c.pitch - 0.055 } : c;
      return { camera, actor: { yaw: views[current][3] - c.yaw, appearance, atAltar } };
    }
    return follow.update(c, dt, w / h, zoom, appearance, reduce);
  }
  function floaters(time, camera, actor) {
    if (time - lastFx < (live || journey.active || rites.active ? 32 : 55)) return;
    lastFx = time;
    fx.clearRect(0, 0, w, h);
    const t = time * 0.001;
    const darkness = live ? nightAmount : Number(night);
    if (!live && actor) drawTraveler(fx, w, h, actor, darkness);
    if (byView.has(active) || active === 11) {
      if (active === 11) drawSeason(fx, camera, t, season, darkness, reduce, active, !!live);
      drawHallGifts(fx, camera, active, gifts4[ids[active]] || 0, reduce ? 1 : t);
      if (rites.active) rites.draw(fx, w, h, night, t);
      return;
    }
    if (active !== 1) {
      drawSeason(fx, camera, t, season, darkness, reduce, active, !!live);
      return;
    }
    altarEffects(fx, camera, reduce ? 1 : t, !!live, darkness, coarse);
    if (journey.active) journey.drawFigure(fx, w, h, night);
    if (reduce) return;

    for (let [a, b, s, r] of dust) {
      if ((w < 700 || journey.active) && r > 57) break;
      let x =
        ((((a + 0.023 * t * s - 0.18 * camera.yaw) % 1) + 1) % 1) * (w + 70) - 35 + 24 * sin(r + t * 0.51);
      let y = ((((b + -0.022 * t * s + 0.24 * camera.pitch) % 1) + 1) % 1) * (h + 50) - 25;

      fx.save();
      fx.translate(x, y);
      fx.globalAlpha = (0.44 + 0.27 * sin(t * 1.7 + r)) * s;
      fx.drawImage(mote, -8 * s, -8 * s, 16 * s, 16 * s);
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
    if (!ready || document.hidden || quiet.active) return;
    if (rites.active) {
      const v = current === 9 ? min(3, gifts4.kings || 0) : 0;
      const yaw =
        current === 9
          ? Math.atan2(v < 2 ? -5.05 : 5.05, c.z - (v % 2 ? 35.75 : 40.25))
          : views[current][3];
      const gain = reduce ? 1 : min(1, dt * 7);
      const settle = (now, goal) => (Math.abs(now - goal) < 0.00035 ? goal : now + (goal - now) * gain);
      c.yaw = settle(c.yaw, yaw);
      c.pitch = settle(
        c.pitch,
        current === 11 ? 0.25 : current === 9 ? -0.04 : w / h < 0.9 ? -0.072 : -0.044
      );
      if (current === 9) c.fov = settle(c.fov, w / h < 0.9 ? 84 : 58);
    } else if (journey.active) journey.tick(c, realDt, !!live);
    // A fixed-view tour should linger for the same time on a slow phone.
    else motion(!live && auto ? realDt : dt, time);
    const { camera, actor } = viewFrame(dt);
    floaters(time, camera, actor);
    const token = [
      camera.x, camera.z, camera.y, camera.yaw, camera.pitch, camera.fov, camera.shift,
      ...(live && actor ? [actor.phase, actor.stride, actor.yaw, actor.opacity, JSON.stringify(actor.appearance)] : []),
      nightAmount,
      c.seasonIndex,
      ...(live ? c.gifts : c.gifts.map(Math.ceil)),
    ].join('/');
    const changed = lastPos !== token;
    lastPos = token;
    if (live) {
      if (!changed && time - lastFrame < (coarse ? 48 : 34)) return;
      nightAmount = clamp(nightAmount + Math.sign(Number(night) - nightAmount) * dt * 1.1, 0, 1);
      live.render(camera, time * 0.001, nightAmount, changed, actor);
      if (changed && time - lastFrame > 70 && time - lastFrame < 330) bad++;
      else bad = max(0, bad - 1);
      if (bad > 14) {
        live.lower();
        bad = 0;
      }
      lastFrame = time;
    } else if (changed) rotateCube(camera);
  }
  async function fallback() {
    if (detail) observe(false);
    if (live && ready && !rites.active && !journey.active && current !== 4) current = placeAt(c.x, c.z);
    live = null;
    real.style.opacity = 0;
    stopWalking();
    const id = ++revision;
    try {
      if (!ready)
        $('boot-state').textContent = locale.startsWith('zh')
          ? '正在载入轻量全景…'
          : 'Loading panorama…';
      const obj = await fetchCube(current, night);
      if (revision !== id || live) return;
      locate(current);
      showCube(obj);
      setLabels();
      exitBoot();
      lock = false;
      walk.classList.remove('fade');
    } catch {
      if (live || revision !== id) return;
      $('boot-state').textContent = tr.fail;
      $('reload-entry').textContent = tr.reload;
      $('boot').classList.add('problem');
      $('boot').hidden = false;
      $('boot').style.opacity = 1;
      $('boot').style.pointerEvents = 'auto';
    }
  }
  async function init() {
    const lite = new URL(location.href);
    lite.searchParams.set('view', 'panorama');
    lite.searchParams.set('start', ids[current]);
    lite.searchParams.set('lang', locale);
    if (night) lite.searchParams.set('night', '1');
    else lite.searchParams.delete('night');
    $('light-entry').href = lite.href;
    $('light-entry').hidden = params.get('view') === 'panorama';
    $('boot-state').textContent = locale.startsWith('zh') ? '正在载入寺院…' : 'Opening the temple…';
    locate(current);
    resize();
    setLabels();
    requestAnimationFrame(frame);
    const opening = revision;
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
      const [lib, , bounce, scan, lightData] = await withDeadline(
        Promise.all([
          import('./garden.js'),
          document.fonts.load('32px Temple', '大雄宝殿'),
          useBakedShading
            ? fetch('./bounce.bin')
                .then((r) => r.arrayBuffer())
                .then((b) => new Uint8Array(b))
                .catch(() => null)
            : null,
          fetch('./icon.bin').then((r) => {
            if (!r.ok) throw Error('Statue unavailable');
            return r.arrayBuffer();
          }),
          useBakedShading
            ? fetch('./light.bin')
                .then((r) => (r.ok ? r.arrayBuffer() : null))
                .then((b) => (b ? new Uint8Array(b) : null))
                .catch(() => null)
            : null,
          document.fonts.load('32px Plaques', '弥勒殿'),
        ]),
        12000
      );
      if (opening !== revision) return;
      const scene = lib.garden(real, gl, bounce, scan, lightData);
      scene.resize(w, h);
      nightAmount = Number(night);
      const initial = third && current !== 4
        ? follow.update(c, 0, w / h, zoom, getAppearance(), reduce) : { camera: c };
      scene.render(initial.camera, 0, nightAmount, true, initial.actor);
      if (!scene.valid()) throw Error('3D renderer unavailable');
      live = scene;
      locate(current);
      setLabels();
      real.style.opacity = 1;
      exitBoot();
    } catch (error) {
      console.warn(error);
      if (opening === revision) await fallback();
    }
  }
  if (params.get('start') === 'altar') {
    launched = true;
    current = 1;
    c.gifts.splice(0, 4, 1, 3, 1, 0);
    init();
  } else if (ids.includes(params.get('start'))) {
    current = ids.indexOf(params.get('start'));
    launched = true;
    init();
  } else if (
    params.get('start') === 'walk' ||
    (params.get('view') === 'panorama' && !params.has('start'))
  ) {
    current = params.has('season') ? 0 : 7;
    launched = true;
    init();
  } else {
    soundWeather('clear');
    quiet.show();
    setLabels();
    $('boot').hidden = true;
    if (params.get('profile') === '1') profile.show();
    else quiet.deepLink(params.get('start'));
  }
}
