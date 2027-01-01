// Orthographic renderer for the CC0 Minneapolis Institute of Art scan.
// Same mesh on WebGL and panorama devices. Draw only when the viewer moves.
// See scripts/prepare-icon.mjs for the packed vertex and ambient occlusion data.
export function loadMesh(buffer) {
  const view = new DataView(buffer);
  const n = view.getUint32(0, true),
    len = view.getUint32(4, true);
  if (n !== 34783 || len !== 208704 || buffer.byteLength !== 8 + n * 10 + len * 2)
    throw Error('Incomplete mesh');
  const index = new Uint16Array(buffer, 8 + n * 10, len);
  const p = new Float32Array(n * 7);
  for (let i = 0; i < n; i++) {
    const off = 8 + 10 * i,
      t = i * 7;
    for (let k = 0; k < 3; k++) {
      p[t + k] = view.getInt16(off + 2 * k, true) / 65534;
      p[t + k + 3] = view.getInt8(off + k + 6) / 127;
    }
    p[t + 6] = view.getUint8(off + 9) / 255;
  }
  return { n, p, index, material: prepareBronze(p, n, index) };
}

// Keep the scan's positions and all its worn edges. Slightly filter only nearby
// normals, suppressing scan facets on the cheeks while preserving sharp folds.
function prepareBronze(p, n, index) {
  const finish = new Float32Array(n);
  const average = new Float32Array(n * 4);
  for (let j = 0; j < index.length; j += 3) {
    for (let e = 0; e < 3; e++) {
      const v = index[j + e],
        a = v * 7,
        b = index[j + ((e + 1) % 3)] * 7,
        k = v * 4;
      const dot = p[a + 3] * p[b + 3] + p[a + 4] * p[b + 4] + p[a + 5] * p[b + 5];
      const weight = Math.max(0, 1 - 4 * (1 - dot));
      for (let q = 0; q < 3; q++) average[k + q] += weight * p[b + 3 + q];
      average[k + 3] += weight;
    }
  }
  for (let i = 0; i < n; i++) {
    const k = 7 * i,
      off = 4 * i;
    const density = 0.62 / Math.max(average[off + 3], 1);
    let len = 0;
    for (let s = 0; s < 3; s++) {
      const component = p[k + 3 + s] + density * average[off + s];
      p[k + 3 + s] = component;
      len += component * component;
    }
    const unit = 1 / Math.sqrt(len || 1);
    for (let s = 0; s < 3; s++) p[k + 3 + s] *= unit;
    // Model-space variation follows the casting when the visitor turns it.
    const h = p[k + 1] + 0.5,
      visibility = p[k + 6];
    const raised = Math.max(0, Math.min(1, (h - 0.17) * 16));
    const face = Math.max(0, Math.min(1, (h - 0.66) * 23, (0.88 - h) * 39));
    const fleck = (((Math.imul(i, 0x9e3779b1) >>> 13) ^ i) & 255) / 255 - 0.5;
    finish[i] =
      (0.066 + 0.934 * visibility ** 1.19) *
      (0.88 + 0.102 * raised + 0.008 * face + fleck * (0.09 - 0.05 * face));
  }
  return finish;
}

// Two view-space reflection maps. Stereographic coordinates keep fine glints
// near the silhouette from jumping between texels as the statue rotates.
const maps = [];
function bronze(night) {
  const map = new Uint8ClampedArray(256 * 256 * 3);
  const expose = (v) => (253 * v) / (v + 0.41);
  const lobe = (x) => 1 / ((1 + x) * (1 + x));
  for (let i = 0; i < 65536; i++) {
    const u = ((i & 255) - 127.5) / 127.5,
      v = ((i >> 8) - 127.5) / 127.5;
    const f = 2 / (1 + u * u + v * v);
    const x = u * f,
      y = v * f,
      z = Math.max(0, f - 1);
    const panel = (cx, cy, w, h) => lobe((x - cx) * (x - cx) * w + (y - cy) * (y - cy) * h);
    const left = Math.max(0, -0.54 * x + 0.66 * y + 0.52 * z);
    const right = Math.max(0, 0.87 * x + 0.32 * y + 0.36 * z);
    const day = night ? 0.32 : 1;
    const rim = (1 - z) ** 4;
    const warm = 0.056 + 0.026 * day + 0.57 * left + 0.12 * right + 0.066 * z;
    const mantle = panel(-0.23, 0.33, 11, 12) * 0.61 + panel(0.5, 0.12, 12, 7) * 0.14;
    // Sun through high lattice windows, a cool doorway and a sliver of skylight.
    const windows =
      panel(-0.29, 0.36, 25, 39) * 1.09 +
      panel(-0.31, 0.39, 396, 96) * 8.5 +
      panel(-0.8, 0.24, 415, 45) * 4.1 +
      panel(-0.19, 0.37, 778, 87) * 2.67 +
      panel(-0.7, 0.22, 64, 8) * 2.6 +
      panel(0.85, 0.17, 116, 16) * 4.92;
    const skylight = panel(-0.15, 0.89, 3, 174) * 6.2 + panel(0.37, 0.53, 78, 425) * 1.53;
    const cool = panel(0.64, 0.16, 126, 7) * 1.65 + panel(-0.84, 0.16, 161, 7) * 0.94;
    // Warm reflections of the lamps on the floor and along the columns.
    const lamp =
      panel(0.32, -0.71, 99, 380) * 1.17 +
      panel(-0.35, -0.64, 104, 360) * 1.39 +
      panel(-0.67, -0.055, 144, 40) * 1.77 +
      panel(0.8, -0.08, 148, 78) * 1.14;
    const floor = panel(0.08, -0.79, 3, 78) * 0.25 + panel(-0.54, -0.51, 20, 21) * 0.18;
    const direct = warm * (night ? 0.79 : 1.21) + mantle * (night ? 0.68 : 0.84);
    const high = (windows + skylight) * (night ? 0.36 : 1.96);
    const blue = cool * (night ? 0.67 : 1.78);
    const candle =
      (lamp + floor + rim * 2.49) * (night ? 0.93 : 0.61) +
      (night ? panel(-0.35, 0.02, 61, 34) * 2.65 + panel(0.58, -0.03, 156, 68) * 1.46 : 0);
    const sun = night ? 0.89 : 1;
    map[i * 3] = expose(1.13 * direct + high * 1.64 + blue * 1.75 + candle * 1.51);
    map[i * 3 + 1] = expose(
      direct * 0.438 * sun +
        high * (night ? 0.453 : 0.56) +
        blue * 0.42 +
        candle * (night ? 0.367 : 0.37)
    );
    map[i * 3 + 2] = expose(
      direct * 0.127 * sun + high * (night ? 0.13 : 0.186) + blue * 0.306 + candle * 0.116
    );
  }
  return map;
}
// Reuse only projection buffers while dragging. Returned frames stay independent.
const projections = new WeakMap();
const dragSize = 395;
function workspace(mesh) {
  let buffers = projections.get(mesh);
  if (!buffers) {
    buffers = { vectors: Array.from({ length: 6 }, () => new Float32Array(mesh.n)) };
    projections.set(mesh, buffers);
  }
  return buffers;
}

export function raster(mesh, size, radians = 0, tilt = 0, night = false) {
  const palette = (maps[night ? 1 : 0] ??= bronze(night));
  const { p, n, index, material: ao } = mesh,
    tri = index.length;
  const buffers = workspace(mesh);
  const [x, y, z, nx, ny, nz] = buffers.vectors;
  const co = Math.cos(radians),
    si = Math.sin(radians),
    ct = Math.cos(tilt),
    st = Math.sin(tilt);
  const detail = size > dragSize;
  const depth = detail
    ? new Float32Array(size * size)
    : (buffers.dragDepth ??= new Float32Array(dragSize * dragSize));
  depth.fill(-2, 0, size * size);
  const img = new Uint8ClampedArray(size * size * 4);
  const scale = size * 0.933;
  for (let i = 0; i < n; i++) {
    const k = i * 7,
      v = p[k + 2] * co - p[k] * si;
    x[i] = (p[k] * co + p[k + 2] * si) * scale + size * 0.5;
    y[i] = (-p[k + 1] * ct + v * st) * scale + size * 0.5;
    z[i] = v * ct + p[k + 1] * st;
    nx[i] = p[k + 3] * co + p[k + 5] * si;
    const a = p[k + 5] * co - p[k + 3] * si;
    ny[i] = p[k + 4] * ct - a * st;
    nz[i] = p[k + 4] * st + a * ct;
  }
  for (let i = 0; i < tri; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2];
    const ax = x[a],
      ay = y[a],
      bx = x[b],
      by = y[b],
      cx = x[c],
      cy = y[c];
    const u = bx - ax,
      v = by - ay,
      w = cx - ax,
      h = cy - ay,
      det = u * h - v * w;
    // The closed scan has consistent winding. Screen y points down.
    if (det > -1e-6) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(size - 1, Math.max(ax, bx, cx));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(size - 1, Math.max(ay, by, cy));
    for (let r = y0; r <= y1; r++)
      for (let q = x0; q <= x1; q++) {
        const B = ((q - ax) * h - (r - ay) * w) / det,
          C = (u * (r - ay) - v * (q - ax)) / det,
          A = 1 - B - C;
        if (B < 0 || C < 0 || A < 0) continue;
        const pos = r * size + q,
          d = A * z[a] + B * z[b] + C * z[c];
        if (d <= depth[pos]) continue;
        depth[pos] = d;
        const xx = nx[a] * A + nx[b] * B + nx[c] * C,
          yy = ny[a] * A + ny[b] * B + ny[c] * C,
          zz = nz[a] * A + nz[b] * B + nz[c] * C;
        const l = 127.5 / (Math.sqrt(xx * xx + yy * yy + zz * zz + 1e-7) + Math.max(0, zz));
        const k = 3 * (((128 + xx * l) | 0) + 256 * ((128 + yy * l) | 0));
        let m = ao[a] * A + ao[b] * B + ao[c] * C;
        // Close view only. Tiny irregularities fixed in object coordinates so
        // the grain rotates with the surfaces instead of crawling on screen.
        if (detail) {
          const ia = 7 * a,
            ib = 7 * b,
            ic = 7 * c;
          const tx = (A * p[ia] + B * p[ib] + C * p[ic]) * 853;
          const ty = (A * p[ia + 1] + B * p[ib + 1] + C * p[ic + 1]) * 853;
          const tz = (A * p[ia + 2] + B * p[ib + 2] + C * p[ic + 2]) * 853;
          const bits = Math.imul(
            Math.imul(tx + 512, 8513) ^ Math.imul(ty + 512, 1193) ^ Math.imul(tz + 512, 439),
            0x9e3779b1
          );
          m *= 0.981 + (bits >>> 24) * 0.00015;
        }
        m = Math.min(1, m);
        img[4 * pos] = palette[k] * m;
        img[4 * pos + 1] = palette[k + 1] * m;
        img[4 * pos + 2] = palette[k + 2] * m;
        img[4 * pos + 3] = 255;
      }
  }
  return img;
}

export function mountStatue(canvas, state) {
  let angle = 0,
    tilt = 0,
    model,
    grip,
    timer,
    raf,
    dirty = true;
  const ctx = canvas.getContext('2d');
  let generation = 0;
  const redraw = (fast = false) => {
    if (!model || !state.active()) {
      dirty = true;
      return;
    }
    const size = Math.min(
      fast ? dragSize : 1280,
      Math.ceil(canvas.clientHeight * (fast ? 1 : Math.max(devicePixelRatio, 1.45)))
    );
    if (!size) return;
    const pixels = raster(model, size, angle, tilt, state.night());
    canvas.width = canvas.height = size;
    ctx.putImageData(new ImageData(pixels, size, size), 0, 0);
    if (!canvas.classList.contains('ready')) {
      canvas.classList.add('ready');
      canvas.parentElement.querySelector('img').hidden = true;
      state.status('ready');
    }
    dirty = false;
  };
  function update() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        redraw(true);
      });
    clearTimeout(timer);
    timer = setTimeout(() => redraw(false), 190);
  }
  function reset() {
    angle = 0;
    tilt = 0;
    update();
  }
  canvas.onpointerdown = (e) => {
    if (grip || e.button > 0) return;
    grip = { x: e.clientX, y: e.clientY, angle, tilt, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (grip?.id !== e.pointerId) return;
    angle = grip.angle + ((e.clientX - grip.x) / canvas.clientWidth) * 4;
    tilt = Math.min(0.23, Math.max(-0.2, grip.tilt + (e.clientY - grip.y) / canvas.clientHeight));
    update();
  };
  canvas.onlostpointercapture = () => (grip = null);
  canvas.ondblclick = reset;
  canvas.onkeydown = (e) => {
    if (e.key === 'Home' || e.key === 'Enter') reset();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      angle += e.key === 'ArrowLeft' ? -0.18 : 0.18;
      update();
    } else return;
    e.preventDefault();
  };
  addEventListener('resize', update);
  async function retry() {
    const current = ++generation;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    state.status('loading');
    const limit = setTimeout(() => {
      if (current !== generation) return;
      generation++;
      controller?.abort();
      state.status('error');
    }, 10000);
    try {
      if (!ctx) throw Error('Canvas unavailable');
      const response = await fetch(new URL('./icon.bin', import.meta.url), {
        signal: controller?.signal,
      });
      if (!response.ok) throw Error('Statue unavailable');
      const buffer = await response.arrayBuffer();
      if (current !== generation) return;
      model = loadMesh(buffer);
      redraw();
    } catch {
      if (current === generation) {
        model = null;
        state.status('error');
      }
    } finally {
      clearTimeout(limit);
    }
  }
  retry();
  return {
    retry,
    reset,
    refresh() {
      if (dirty || model) redraw();
    },
  };
}
