import { drawVisitor } from './visitor-model.js';

// Keep the camera state separate from the saved appearance. Rasterise only when
// a control changes or the single preview bow is running.
export function createPreview(root, current) {
  const canvas = root.querySelector('#av-canvas');
  const ctx = canvas.getContext('2d');
  const views = root.querySelectorAll('.av-views button');
  let mode = 'full', faceZoom = false, angle = 0.32, pointer, frame = 0, started = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = canvas.parentElement;

  function paint(time) {
    frame = 0;
    if (!root.open) return;
    const bow = mode === 'preview';
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const progress = bow ? (reduced ? 0.48 : Math.min(1, (time - started) / 4400)) : 0;
    const scale = Math.min(1.4, ((bow && !reduced) || pointer ? 230 : 555) / Math.max(w, h));
    const width = Math.round(w * scale), height = Math.round(h * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.clearRect(0, 0, width, height);
    drawVisitor(ctx, current(), { width, height }, {
      closeup: mode === 'portrait' ? (faceZoom ? true : 'bust') : false,
      angle: bow ? 1.24 : angle, progress,
    });
    if (bow && !reduced) {
      if (progress === 1) setView('full');
      else invalidate();
    }
  }
  function invalidate() {
    if (!frame && root.open) frame = requestAnimationFrame(paint);
  }
  function setView(next, zoom = false) {
    faceZoom = zoom;
    mode = next;
    stage.dataset.mode = mode;
    started = performance.now();
    for (const b of views) b.setAttribute('aria-pressed', String(b.dataset.preview === mode));
    invalidate();
  }
  function turn(delta) {
    if (mode === 'preview') setView('full');
    angle += delta;
    invalidate();
  }
  for (const b of views) b.onclick = () => {
    angle = nextAngle(b.dataset.preview);
    setView(mode === 'preview' && b.dataset.preview === mode ? 'full' : b.dataset.preview);
  };
  function nextAngle(next) {
    if (mode === 'preview' || mode === next) return 0.19;
    return angle;
  }
  root.querySelector('#av-left').onclick = () => turn(-Math.PI / 6);
  root.querySelector('#av-right').onclick = () => turn(Math.PI / 6);
  canvas.onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -0.25 : 0.25);
    }
  };
  canvas.onpointerdown = e => {
    if (pointer || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX };
  };
  canvas.onpointermove = e => {
    if (pointer?.id !== e.pointerId) return;
    turn((e.clientX - pointer.x) * Math.PI * 2 / Math.max(220, canvas.clientWidth));
    pointer.x = e.clientX;
  };
  canvas.onlostpointercapture = () => { pointer = null; invalidate(); };
  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(invalidate);
    resize.observe(canvas);
  } else window.addEventListener('resize', invalidate);

  return {
    invalidate,
    open() { angle = 0.32; setView('portrait'); },
    change(field) {
      const zoom = ['face', 'age', 'skin'].includes(field);
      const next = ['outfit', 'robe', 'color', 'build'].includes(field) ? 'full' : 'portrait';
      if (field === 'hair') angle = 0.95;
      else if (field === 'beads' || field === 'trim') angle = 0.42;
      else if (mode !== next || zoom || field === 'features') angle = 0.19;
      setView(next, zoom);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
    },
  };
}
