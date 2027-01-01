import * as T from './three.module.js';
import { gallery as works, modelFor, applyStudyLight, shrinePose } from './ensemble.js';
import { library, museum, scanMesh, views, framing, ming, field } from './bronze-models.js';
import { finish } from './bronze-light.js';
import { guardianPose, detailsFor, studies } from './guardian-views.js';
import { cpu } from './bronze-cpu.js';

const $ = (id) => document.getElementById(id);
const all = (q) => [...document.querySelectorAll(q)];
const params = new URLSearchParams(location.search);
const hasBodyViews = (key) => key === 'yunyin' || /^king[0-3]$/.test(key);
const initialWork = document.body.dataset.start;
if (initialWork && !params.has('work')) {
  params.set('work', initialWork);
  if (!params.has('view')) params.set('view', hasBodyViews(initialWork) ? 'full' : 'face');
}
const en = Number(params.get('lang') === 'en');
const text = (zh, eng) => (en ? eng : zh);
const frame = $('frame'),
  status = $('loading');
let canvas = frame.querySelector('canvas');
const catalog = $('catalog'),
  source = $('source');
const init = Math.max(
  0,
  works.findIndex((w) => w.key === params.get('work'))
);
const defaultShrine = location.protocol === 'file:' && !params.has('mode') && !params.has('view');
let quiet = (defaultShrine || params.get('mode') === 'shrine') && !!works[init].hall;
const pilgrimage = works.map((w, i) => (w.hall ? i : -1)).filter((i) => i >= 0);
const angles = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 60);
const scene = new T.Scene();
// The four comparison angles live under Full. Keep the six common views
// available on every sculpture, including the museum scans.
const stance = params.get('view') === 'stance';
let work = -1,
  view = stance ? 1 : Math.max(0, views.indexOf(params.get('view')));
let bodyAngle = stance ? 3 : /^[1-3]$/.test(params.get('angle')) ? Number(params.get('angle')) : 0;
let detail = ['1', '2'].includes(params.get('detail')) ? Number(params.get('detail')) : 0;
$('details').setAttribute('aria-label', text('局部近观', 'Detail views'));
$('bodyViews').setAttribute('aria-label', text('全身观察角度', 'Full figure angles'));
// Frame each face study at its original pivot and angle. Preserve the
// subject when a different screen ratio requires extra room at the sides.
const faceCameras = [
  [0, 4.405, 0.19, 1.608, 1.407, -0.207, 0],
  [0, 4.387, 0.168, 1.584, 1.386, -0.166, -0.68],
  [0, 4.193, 0.111, 2.032, 1.778, -0.39, 0],
  [0.131, 4.339, 0.603, 0.7, 0.6125, -0.225, 0.11],
  [0, 4.064, 0.578, 0.766, 0.67025, -0.29, -0.33],
  [0, 4.387, 0.168, 1.584, 1.386, -0.166, 0.51],
];
const requestedStudy = params.get('study');
let faceStudy =
  !quiet &&
  works[init].key === 'yunyin' &&
  /^[0-5]$/.test(requestedStudy) &&
  [0, 0, 4, 5, 0, 0][requestedStudy] === view
    ? Number(requestedStudy)
    : null;
// The first four camera presets translate the perspective hall views into
// full-figure or low-angle studies in the orthographic sculpture viewer.
const hallCameras = [
  [0, 2.54, 0, 5.94, 4.96, 0, 0],
  [0, 2.54, 0, 5.94, 4.96, -0.154, 0],
  [0, 3.8, 0.07, 3.32, 2.905, -0.39, 0],
  [0, 3.8, 0.07, 3.32, 2.905, -0.39, 0.4],
  [0, 4.423, 0.21, 1.64, 1.435, -0.39, 0],
  [0, 4.339, 0.12, 1.952, 1.708, -0.075, -1.395],
];
const hallView = params.get('hallview');
let hallStudy =
  faceStudy === null &&
  !quiet &&
  works[init].key === 'yunyin' &&
  /^[0-5]$/.test(hallView) &&
  [1, 1, 4, 4, 0, 0][hallView] === view
    ? Number(hallView)
    : null;
function pose() {
  const item = works[work];
  if (quiet) return shrinePose(item, view === 1);
  if (faceStudy !== null) return faceCameras[faceStudy];
  if (hallStudy !== null) return hallCameras[hallStudy];
  if (bodyAngle === 3)
    return item.key === 'yunyin'
      ? [0, 1.94, 0.8, 3.54, 2.36, 0.255, -0.14]
      : [0, 1.13, 0.08, 2.62, 1.747, 0.048, -0.15];
  const camera = guardianPose(item.key, view, detail) || framing(item, view);
  if (bodyAngle) camera[6] = (-bodyAngle * Math.PI) / 4;
  return camera;
}
function presenceLink(key) {
  // The standalone viewer supplies a hosted base URL for comparison pages.
  const presence = new URL('presence.html', $('compareNew').href);
  let comparisonAngle = 0;
  if (key === 'yunyin' && !quiet) {
    if (view === 4) comparisonAngle = 3;
    else if (view === 0 || view === 5) comparisonAngle = 4;
    else if (bodyAngle < 3) comparisonAngle = bodyAngle;
  }
  presence.searchParams.set('angle', comparisonAngle);
  if (en) presence.searchParams.set('lang', 'en');
  $('presence').href = presence.href;
  return presence;
}
function detailUI() {
  const key = works[work].key;
  const choices = quiet ? [] : detailsFor(key, view);
  const fullPair = !quiet && view === 1 && hasBodyViews(key);
  if (!fullPair) bodyAngle = 0;
  $('bodyViews').hidden = !fullPair;
  if (!choices.length) detail = 0;
  $('details').hidden = !choices.length;
  $('compass').hidden = fullPair || !!choices.length;
  $('space').classList.toggle('macro', fullPair || !!choices.length);
  if (choices.length) {
    all('[data-detail]').forEach((b, i) => {
      b.textContent = choices[i][en];
    });
    select('detail', detail);
  }
  const link = new URL($('compareNew').href);
  const presence = presenceLink(key);
  const path = fullPair ? 'proportions.html' : 'portraits.html';
  link.pathname = link.pathname.replace(/[^/]+$/, path);
  $('compareNew').textContent = fullPair
    ? text('全身对照 · Beta 18 与 19', 'Full figures · Beta 18 and 19')
    : text('历版造像 · 局部对照', 'Earlier details');
  const crop = studies.findIndex(([v, d]) => v === view && d === detail);
  if (fullPair) {
    select('angle', bodyAngle);
    const label =
      key === 'yunyin'
        ? text('局部 · 盘膝与垂袖', 'Detail · Lap and sleeves')
        : text('局部 · 天王站姿', 'Detail · Stance');
    $('stance').title = label;
    $('stance').setAttribute('aria-label', label);
    link.searchParams.set('angle', bodyAngle);
    // The folded lap and all guardian poses belong to the Beta 19 study.
    const latest = key === 'yunyin' && bodyAngle < 3;
    $('bodyPair').href = latest ? presence.href : link.href;
    $('bodyPair').title = latest
      ? text('主尊造像 · Beta 19 与 20', 'Seated Shakyamuni · Beta 19 and 20')
      : $('compareNew').textContent;
  } else if (key.startsWith('king') && crop > 0) link.searchParams.set('angle', crop);
  else link.searchParams.delete('angle');
  $('compareNew').href = link.href;
}
all('[data-angle]').forEach(
  (b) =>
    (b.onclick = () => {
      hallStudy = null;
      bodyAngle = Number(b.dataset.angle);
      preset();
    })
);
all('[data-detail]').forEach(
  (b) =>
    (b.onclick = () => {
      detail = Number(b.dataset.detail);
      preset();
    })
);
const profile = !quiet && works[init].key === 'yunyin' && params.get('angle') === 'profile';
let azimuth = profile ? 0.976 : -0.092,
  tilt = profile ? -0.138 : -0.19,
  zoom = 1,
  panX = 0,
  panY = 0;
let group,
  surface,
  renderer,
  software,
  request = 0,
  abort,
  queued = false,
  settle,
  moving = false;
let rake = params.get('light') === 'side';
let clay = params.has('finish')
  ? params.get('finish') === 'clay'
  : !!works[init].size && works[init].key !== '1973.85.a';
const fingers = new Map();
if (en) {
  document.documentElement.lang = 'en';
  document.title = 'Sculptures · Yunyin Temple';
  all('[data-en]').forEach((el) => (el.textContent = el.dataset.en));
  $('lang').textContent = '中文';
  $('rake').title = 'Toggle raking light from the right';
  $('home').href = $('home').href.replace('zh-Hans', 'en');
  ['plus', 'reset', 'minus'].forEach((el, i) => {
    $(el).title = ['Zoom in', 'Reset', 'Zoom out'][i];
    $(el).setAttribute('aria-label', $(el).title);
  });
  catalog.querySelector('button').setAttribute('aria-label', 'Close');
  frame.setAttribute(
    'aria-label',
    'Drag or use arrow keys to rotate. Scroll or pinch to zoom. Press 0 to reset.'
  );
}
function studyURL(language) {
  const url = new URL(location.href);
  const key = works[work < 0 ? init : work].key;
  url.searchParams.set('lang', language);
  url.searchParams.set('work', key);
  url.searchParams.delete('list');
  if (faceStudy === null) url.searchParams.delete('study');
  else url.searchParams.set('study', faceStudy);
  if (hallStudy === null) url.searchParams.delete('hallview');
  else url.searchParams.set('hallview', hallStudy);
  if (bodyAngle === 1 || bodyAngle === 2) url.searchParams.set('angle', bodyAngle);
  else if (key !== 'yunyin' || quiet || view || azimuth !== 0.976) url.searchParams.delete('angle');
  if (quiet) url.searchParams.set('mode', 'shrine');
  else url.searchParams.delete('mode');
  url.searchParams.set('view', bodyAngle === 3 ? 'stance' : views[view]);
  if (!quiet && detail) url.searchParams.set('detail', String(detail));
  else url.searchParams.delete('detail');
  url.searchParams.set('finish', clay ? 'clay' : 'gilt');
  if (rake) url.searchParams.set('light', 'side');
  else url.searchParams.delete('light');
  if (catalog.open) url.searchParams.set('catalog', 'ming');
  else url.searchParams.delete('catalog');
  return url;
}
function sync() {
  if (location.protocol !== 'file:')
    try {
      history.replaceState(null, '', studyURL(en ? 'en' : 'zh-Hans'));
    } catch {}
}
$('lang').onclick = () => {
  location.href = studyURL(en ? 'zh-Hans' : 'en');
};
function link(parent, label, description, url) {
  const item = document.createElement('a'),
    note = document.createElement('small');
  item.href = url;
  item.target = '_blank';
  item.rel = 'noopener noreferrer';
  item.textContent = label;
  note.textContent = description;
  item.append(note);
  $(parent).append(item);
}
link(
  'credits',
  text('天台国清寺 · 现场照片', 'Guoqing Temple · Photographs'),
  text('云隐寺主尊的殿内布置和手印参考', 'Reference for the main hall and hand gesture'),
  'https://loloto.pixnet.net/blog/posts/44597761'
);
link(
  'credits',
  text('不空成就佛 · 公开扫描', 'Amoghasiddhi · Open scan'),
  text('明尼阿波利斯艺术博物馆 · CC0', 'Minneapolis Institute of Art · CC0'),
  'https://sketchfab.com/3d-models/chinese-amoghasiddhi-buddha-1403-1424-ce-33699be99fd64375bf0371c0e0c12f70'
);
works
  .filter((w) => w.size)
  .forEach((w) =>
    link(
      'credits',
      w.name[en] + ' · ' + w.key,
      w.era[en] + ' · ' + text('克利夫兰艺术博物馆', 'Cleveland Museum of Art'),
      museum + w.key
    )
  );
for (const [id, list] of Object.entries({ ming, field })) {
  for (const entry of list) link(id, entry[en], entry[2 + en], entry[4]);
}
for (const entry of library) link('library', entry[en], entry[2 + en], entry[4]);
function linkHallStudy() {
  const subject = works[work < 0 ? init : work].key === 'yunyin' && !quiet;
  const url = new URL('reverence.html', $('compareNew').href);
  url.searchParams.set('angle', subject ? (hallStudy ?? 2) : 2);
  if (en) url.searchParams.set('lang', 'en');
  if (params.get('pair') === '1') url.searchParams.set('mode', 'pair');
  $('reverence').href = url.href;
  $('reverenceLink').hidden = !subject || faceStudy !== null;
  $('reverenceLink').href = url.href;
}
function linkFaceStudy() {
  const subject = works[work < 0 ? init : work].key === 'yunyin' && !quiet;
  const url = new URL('visage.html', $('compareNew').href);
  const angle = faceStudy ?? (view === 5 ? 3 : view === 4 ? 2 : clay ? 5 : bodyAngle === 1 ? 1 : 0);
  url.searchParams.set('angle', subject ? angle : 0);
  if (en) url.searchParams.set('lang', 'en');
  if (params.get('pair') === '1') url.searchParams.set('mode', 'pair');
  $('visage').href = url.href;
  $('visageLink').hidden = !subject;
  $('visageLink').href = url.href;
}
function openCatalog() {
  linkFaceStudy();
  linkHallStudy();
  if (work < 0) presenceLink(works[init].key);
  catalog.showModal();
  catalog.scrollTop = 0;
  if (work >= 0) sync();
}
$('references').onclick = openCatalog;
catalog.onclose = () => {
  if (work >= 0) sync();
};
catalog.onclick = (e) => {
  if (e.target === catalog) {
    const r = catalog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      catalog.close();
  }
};
function select(attr, value) {
  all('[data-' + attr + ']').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset[attr] === String(value)))
  );
}
// Motion is opt-in even for first visits. Leave devotional, linked detail
// and reduced-motion views still until the visitor explicitly starts it.
const spin = $('spin');
let spinning = false,
  timer,
  previous = 0,
  pendingFrame = false;
function spinState(active) {
  spinning = active;
  spin.setAttribute('aria-pressed', String(active));
  spin.querySelector('span').textContent = active
    ? text('暂停旋转', 'Pause')
    : text('自动旋转', 'Rotate');
  clearTimeout(timer);
  if (active) {
    previous = performance.now();
    schedule(true);
  } else schedule();
}
function stopSpin() {
  if (spinning) spinState(false);
}
spin.onclick = () => {
  if (!quiet && group && status.hidden) spinState(!spinning);
};
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!spin.contains(e.target)) stopSpin();
  },
  true
);
document.addEventListener(
  'keydown',
  (e) => {
    if (e.target !== spin || !['Enter', ' '].includes(e.key)) stopSpin();
  },
  true
);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSpin();
});
window.addEventListener('blur', stopSpin);
function failed(index) {
  stopSpin();
  pendingFrame = false;
  spin.hidden = true;
  status.hidden = false;
  status.textContent = text('暂时无法显示这尊造像。', 'Could not display this sculpture.');
  const retry = document.createElement('button');
  retry.textContent = text('重新载入', 'Retry');
  retry.onclick = () => choose(index);
  status.append(retry);
}
function fallback() {
  stopSpin();
  try {
    renderer?.dispose();
  } catch {}

  renderer = null;
  const empty = document.createElement('canvas');
  canvas.replaceWith(empty);
  canvas = empty;
  if (group) {
    try {
      software = cpu(T, group, !!works[work]?.size, canvas);
      if (status.hidden) {
        status.hidden = false;
        pendingFrame = true;
        status.textContent = text('正在切换兼容显示…', 'Switching display mode…');
      }
    } catch {
      failed(work);
      return;
    }
  }
  schedule();
}
try {
  if (params.get('render') !== 'cpu') {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (context) {
      renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
      canvas.addEventListener('webglcontextlost', fallback, { once: true });
      renderer.debug.onShaderError = () => {
        if (renderer)
          requestAnimationFrame(() => {
            if (renderer) fallback();
          });
      };
    }
  }
} catch {
  fallback();
}
function schedule(drag = false) {
  moving = drag;
  clearTimeout(settle);
  if (drag && !spinning) {
    settle = setTimeout(() => schedule(), 140);
  }
  if (queued || !group) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    try {
      const now = performance.now();
      if (spinning) {
        azimuth = (azimuth + Math.min(230, now - previous) * 0.00032) % (2 * Math.PI);
        previous = now;
      }
      if (!draw()) return;
      if (pendingFrame) {
        status.hidden = true;
        pendingFrame = false;
        spin.hidden = quiet;
      }
      if (spinning) {
        // Wait for the previous paint. The software path must leave the
        // main thread free to handle touch gestures between frames.
        clearTimeout(timer);
        timer = setTimeout(
          () => {
            if (spinning) schedule(true);
          },
          renderer ? 20 : 135
        );
      }
    } catch {
      if (renderer) fallback();
      else failed(work);
    }
  });
}
function draw() {
  const w = frame.clientWidth,
    h = frame.clientHeight;
  if (!w || !h || !group) return;
  const [x, y, z, vspan, width] = pose();
  const compact =
    window.matchMedia?.('(max-width:740px) and (max-aspect-ratio:6/5),(max-aspect-ratio:4/5)')
      ?.matches ?? w < 740;
  const reserve = quiet ? 0 : compact ? Math.min(60, h * 0.21) : 0;
  const span = Math.max((vspan * h) / (h - reserve), (width * h) / w) / zoom;
  const shift = (span * reserve) / (2 * h);
  angles.left = (-span * w) / (2 * h) + panX * span;
  angles.right = angles.left + (span * w) / h;
  angles.top = span / 2 + shift + panY * span;
  angles.bottom = angles.top - span;
  angles.position.set(
    x + 15 * Math.sin(azimuth) * Math.cos(tilt),
    y + 15 * Math.sin(tilt),
    z + 15 * Math.cos(azimuth) * Math.cos(tilt)
  );
  angles.lookAt(x, y, z);
  angles.updateProjectionMatrix();
  angles.updateMatrixWorld(true);
  const angle = Math.round((azimuth * 180) / Math.PI);
  $('angle').textContent = (((angle % 360) + 360) % 360) + '°';
  if (renderer) {
    const ratio = Math.min(window.devicePixelRatio || 1, (moving ? 970 : 2440) / Math.max(w, h));
    const rw = Math.max(1, Math.round(w * ratio)),
      rh = Math.max(1, Math.round(h * ratio));
    if (canvas.width !== rw || canvas.height !== rh) renderer.setSize(rw, rh, false);
    try {
      if (renderer.getContext().isContextLost()) throw Error('WebGL context lost');
      renderer.render(scene, angles);
    } catch {
      fallback();
      return false;
    }
  } else software(angles, clay, moving, rake);
  return true;
}
function preset(keepAngle = false) {
  if (work < 0) return;
  zoom = 1;
  panX = panY = 0;
  detailUI();
  linkFaceStudy();
  linkHallStudy();
  if (!keepAngle) {
    const frame = pose();
    azimuth = frame[6] || 0;
    tilt = frame[5];
  }
  select('view', view);
  schedule();
  if (work >= 0) sync();
}
function apply() {
  linkFaceStudy();
  linkHallStudy();
  select('clay', Number(clay));
  surface?.setClay(clay);
  surface?.setRake(rake);
  $('rake').setAttribute('aria-pressed', String(rake));
  schedule();
  if (work >= 0) sync();
}
async function readScan(w, signal) {
  const local = $('mesh-' + w.key);
  if (local) {
    const binary = atob(local.textContent.trim());
    const data = new Uint8Array(binary.length);
    for (let i = 0; i < data.length; i++) data[i] = binary.charCodeAt(i);
    return data.buffer;
  }
  const res = await fetch(w.key === 'zen' ? './icon.bin' : './studio/' + w.key + '.bin', { signal });
  if (!res.ok) throw Error('Invalid response');
  return res.arrayBuffer();
}
function release() {
  if (!group) return;
  scene.remove(group);
  surface.dispose();
  for (const obj of group.children) {
    obj.geometry.dispose();
    obj.material.dispose();
  }
  software = null;
  group = null;
}
async function choose(index) {
  stopSpin();
  spin.hidden = true;
  pendingFrame = false;
  const id = ++request;
  abort?.abort();
  const controller = (abort = new AbortController());
  const slow = setTimeout(() => {
    if (id === request) status.textContent = text('仍在载入，请稍候…', 'Still loading…');
  }, 3600);
  const timeout = setTimeout(
    () => controller.abort(),
    works[index].size || works[index].key === 'zen' ? 22000 : 8000
  );
  const w = works[index];
  const hush = quiet && !!w.hall;
  const geometryKey = hush && w.key === 'yunyin' ? 'shrine' : w.key;
  status.hidden = false;
  status.textContent = text('载入造像…', 'Loading sculpture…');
  try {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (id !== request) return;
    const mesh = w.size || w.key === 'zen' ? await readScan(w, abort.signal) : null;
    if (id !== request) return;
    const shadow =
      (w.eyes || w.relief) && w.key !== 'zen'
        ? await readScan({ key: geometryKey + '.ao' }, abort.signal).catch(() => null)
        : null;
    if (id !== request) return;
    clearTimeout(slow);
    status.textContent = text('正在塑造细节…', 'Preparing details…');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (id !== request) return;
    const next = w.size ? scanMesh(T, mesh, w) : modelFor(geometryKey, mesh);
    if (shadow) applyStudyLight(next, new Uint8Array(shadow));
    if (id !== request) return;
    const light = finish(T, next, !!w.size);
    const sw = renderer ? null : cpu(T, next, !!w.size, canvas);
    const first = work < 0;
    release();
    work = index;
    quiet = hush;
    if (quiet || w.key !== 'yunyin') {
      faceStudy = null;
      hallStudy = null;
    }
    quietLayout();
    group = next;
    surface = light;
    software = sw;
    scene.add(group);
    $('name').textContent = w.name[en];
    $('num').textContent = String(work + 1).padStart(2, '0');
    $('notes').textContent = w.note[en];
    $('era').textContent = w.era[en];
    const n = group.children.reduce((s, m) => s + m.geometry.index.count / 3, 0);
    $('count').textContent = n.toLocaleString('en-US') + text(' 三角面', ' triangles');
    const hall = new URL($('home').href);
    const comparison = new URL($('compareNew').href);
    comparison.hash = w.key === 'yunyin' || w.key.startsWith('king') ? w.key : 'yunyin';
    if (en) comparison.searchParams.set('lang', 'en');
    $('compareNew').href = comparison.href;
    hall.searchParams.set('start', w.hall || 'hall');
    hall.searchParams.delete('statue');
    if (w.hall === 'kings') hall.searchParams.set('statue', w.key);
    hall.searchParams.set('look', w.key === 'young' || w.key === 'elder' ? 'group' : 'detail');
    $('home').href = hall.href;
    $('home').querySelector('span').textContent =
      w.hall && w.hall !== 'hall' ? text('回到殿堂', 'Temple') : text('大雄宝殿', 'Main hall');
    source.href = w.size ? museum + w.key : hall.href;
    source.textContent = w.size ? text('馆藏原件', 'Museum record') : text('入殿参拜', 'Visit hall');
    source.target = w.size ? '_blank' : '_self';
    const guardian = w.key.startsWith('king');
    document.querySelector('[data-view="0"]').textContent = guardian
      ? text('神态', 'Face')
      : text('宝相', 'Face');
    document.querySelector('[data-view="3"]').textContent = guardian
      ? text('甲胄', 'Armour')
      : text('衣纹', 'Robes');
    document.querySelector('[data-view="2"]').textContent = guardian
      ? text('双手', 'Hands')
      : text('手印', 'Hands');
    document.querySelector('[data-clay="0"]').textContent =
      w.hall && !['hall', 'zen'].includes(w.hall) ? text('彩绘', 'Color') : text('贴金', 'Gilt');
    deck(work);
    source.rel = 'noopener noreferrer';
    select('work', work);
    apply();
    const directFace = w.key === 'yunyin' && params.get('view') === 'face' && !profile;
    if (quiet || guardian || view === 1 || (first && (view !== 0 || directFace))) preset();
    else preset(true);
    pendingFrame = true;
    status.textContent = text('正在绘制…', 'Rendering…');
  } catch (error) {
    if (id === request) failed(index);
  } finally {
    clearTimeout(slow);
    clearTimeout(timeout);
  }
}
function zoomTo(value, drag = false) {
  zoom = Math.min(4.8, Math.max(0.54, value));
  schedule(drag);
}
function rotate(dx, dy) {
  azimuth -= dx;
  tilt = Math.max(-1.41, Math.min(1.41, tilt + dy));
  schedule(true);
}
$('reset').onclick = () => preset();
$('plus').onclick = () => zoomTo(zoom * 1.22);
$('minus').onclick = () => zoomTo(zoom / 1.22);
const collection = $('collection');
function quietLayout() {
  document.body.classList.toggle('shrine', quiet);
  spin.hidden = quiet || !status.hidden;
  $('still').hidden = !works[work].hall;
  $('still').setAttribute('aria-pressed', String(quiet));
  $('stillLabel').textContent = quiet ? text('退出静观', 'Exit') : text('静观', 'Still');
  $('stillBar').hidden = !quiet;
  $('stillName').textContent = works[work].name[en].split(' · ')[0];
  $('stillCrop').textContent = view === 1 ? text('半身', 'Bust') : text('全身', 'Full');
}
function enterStill() {
  if (work < 0 || !works[work].hall || !status.hidden) return;
  quiet = !quiet;
  if (quiet) {
    clay = false;
    rake = false;
  }
  view = 0;
  // The main figure needs its three-dimensional mandorla. The other
  // sculptures keep their own geometry, so resizing needs no reload.
  if (works[work].key === 'yunyin') choose(work);
  else {
    quietLayout();
    preset();
    apply();
  }
}
$('still').onclick = enterStill;
$('stillCrop').onclick = () => {
  view = view === 1 ? 0 : 1;
  quietLayout();
  preset();
};
$('stillName').onclick = () => {
  collection.showModal();
  collection.scrollTop = 0;
};
function stepFigure(n) {
  if (work < 0 || !status.hidden) return;
  choose(pilgrimage[(pilgrimage.indexOf(work) + n + pilgrimage.length) % pilgrimage.length]);
}
$('stillPrev').onclick = () => stepFigure(-1);
$('stillNext').onclick = () => stepFigure(1);

function thumb(i, full = false) {
  const item = works[i],
    button = document.createElement('button'),
    portrait = document.createElement('img'),
    label = document.createElement('span');
  button.dataset.work = i;
  button.title = item.name[en];
  button.setAttribute('aria-label', item.name[en]);
  portrait.src = $('art-' + item.cover)?.textContent.trim() || 'studio/' + item.cover + '.webp';
  portrait.alt = '';
  label.textContent = full ? item.name[en].split(' · ')[0] : item.short[en];
  button.append(portrait, label);
  button.onclick = () => {
    if (collection.open) collection.close();
    choose(i);
  };
  return button;
}
function deck(index) {
  const list = $('choices');
  const hadFocus = list.contains(document.activeElement);
  const start = Math.max(0, Math.min(index - 1, works.length - 4));
  list.replaceChildren(...Array.from({ length: 4 }, (_, n) => thumb(start + n)));
  if (hadFocus) list.querySelector('[data-work="' + index + '"]').focus({ preventScroll: true });
}
works.forEach((entry, index) => $(entry.size ? 'museumWorks' : 'localWorks').append(thumb(index, true)));
$('allWorks').onclick = () => {
  collection.showModal();
  collection.scrollTop = 0;
};
$('allWorks').setAttribute('aria-label', text('查看全部十五件造像', 'Browse all fifteen sculptures'));
$('closeWorks').setAttribute('aria-label', text('关闭', 'Close'));
collection.addEventListener('click', (e) => {
  if (e.target !== collection) return;
  const r = collection.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    collection.close();
});
deck(init);
$('rake').onclick = () => {
  rake = !rake;
  apply();
};
all('[data-clay]').forEach(
  (b) =>
    (b.onclick = () => {
      clay = !!+b.dataset.clay;
      apply();
    })
);
all('[data-view]').forEach(
  (b) =>
    (b.onclick = () => {
      faceStudy = null;
      hallStudy = null;
      view = +b.dataset.view;
      detail = 0;
      bodyAngle = 0;
      preset();
    })
);
frame.addEventListener(
  'wheel',
  (e) => {
    stopSpin();
    e.preventDefault();
    zoomTo(zoom * Math.exp(-Math.sign(e.deltaY) * Math.min(0.22, Math.abs(e.deltaY) * 0.002)), true);
  },
  { passive: false }
);
frame.oncontextmenu = (e) => e.preventDefault();
frame.onpointerdown = (e) => {
  if (status.contains(e.target)) return;
  frame.setPointerCapture?.(e.pointerId);
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
};
frame.onpointermove = (e) => {
  const old = fingers.get(e.pointerId);
  if (!old) return;
  const next = [e.clientX, e.clientY],
    x = next[0] - old[0],
    y = next[1] - old[1];
  fingers.set(e.pointerId, next);
  if (fingers.size === 1 && !e.shiftKey && e.buttons !== 2) {
    const speed = 4.6 / Math.max(250, Math.min(frame.clientHeight, frame.clientWidth));
    rotate(x * speed, y * speed);
  } else {
    const size = frame.clientHeight * fingers.size;
    panX = Math.max(-1.8, Math.min(1.8, panX - x / size));
    panY = Math.max(-1.8, Math.min(1.8, panY + y / size));
    const ref = [...fingers.values()].find((v) => v !== next);
    const distance = (a) => Math.max(10, Math.hypot(a[0] - ref[0], a[1] - ref[1]));
    if (ref) zoomTo((zoom * distance(next)) / distance(old), true);
    else schedule(true);
  }
};
frame.onlostpointercapture =
  frame.onpointerup =
  frame.onpointercancel =
    (e) => {
      fingers.delete(e.pointerId);
      schedule();
    };
frame.ondblclick = () => preset();
window.addEventListener('keydown', (e) => {
  if (catalog.open || collection.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (quiet && e.key === 'Escape') {
    enterStill();
    return;
  }
  if (quiet && (e.key === 'PageUp' || e.key === 'PageDown')) {
    stepFigure(e.key === 'PageUp' ? -1 : 1);
    e.preventDefault();
    return;
  }
  switch (e.key) {
    case 'ArrowLeft':
      rotate(0.16, 0);
      break;
    case 'ArrowRight':
      rotate(-0.16, 0);
      break;
    case 'ArrowDown':
      rotate(0, -0.1);
      break;
    case 'ArrowUp':
      rotate(0, 0.1);
      break;
    case '+':
    case '=':
      zoomTo(zoom * 1.2);
      break;
    case '-':
      zoomTo(zoom / 1.2);
      break;
    case '0':
      preset();
      break;
    default:
      return;
  }
  e.preventDefault();
});
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => schedule(spinning)).observe(frame);
} else {
  window.addEventListener('resize', () => schedule(spinning));
  window.addEventListener('orientationchange', () => schedule(spinning));
}
if (params.get('catalog') === 'ming') openCatalog();
else if (params.get('list') === 'all') {
  collection.showModal();
  collection.scrollTop = 0;
}
choose(init);
