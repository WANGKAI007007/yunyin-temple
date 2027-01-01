// Headless ES3 adapter for the subset of WebGL2 used in garden.js.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url),
  k = require('koffi');
export function context(size = 3072, samples = 4) {
  process.env.EGL_PLATFORM = 'surfaceless';
  process.env.LIBGL_ALWAYS_SOFTWARE = '1';
  process.env.LP_NUM_THREADS = process.env.LP_NUM_THREADS || '7';
  const egl = k.load('libEGL.so.1'),
    lib = k.load('libGLESv2.so.2');
  const P = 'void *',
    I = 'int',
    U = 'uint',
    F = 'float',
    V = 'void',
    S = 'str',
    B = 'uint8';
  const f = (name, r, args) => egl.func('egl' + name, r, args);
  let display = f('GetDisplay', P, [P])(null);
  if (!display || !f('Initialize', I, [P, P, P])(display, null, null)) throw Error('EGL setup');
  const one = Buffer.alloc(8),
    count = Buffer.alloc(4),
    seq = (...xs) => new Int32Array([...xs, 0x3038]);
  if (
    !f('ChooseConfig', I, [P, P, P, I, P])(
      display,
      seq(0x3033, 1, 0x3040, 64, 0x3024, 8, 0x3023, 8, 0x3022, 8),
      one,
      1,
      count
    ) ||
    !count.readInt32LE()
  )
    throw Error('config');
  let cfg = k.decode(one, 'void *');
  const ctx = f('CreateContext', P, [P, P, P, P])(display, cfg, null, seq(0x3098, 3));
  if (!ctx || !f('MakeCurrent', I, [P, P, P, P])(display, null, null, ctx)) throw Error('context');
  const g = {
    FRAMEBUFFER: 36160,
    RENDERBUFFER: 36161,
    TEXTURE_2D: 3553,
    VERTEX_SHADER: 35633,
    FRAGMENT_SHADER: 35632,
    COMPILE_STATUS: 35713,
    LINK_STATUS: 35714,
    ACTIVE_UNIFORMS: 35718,
    TEXTURE0: 33984,
    TEXTURE_MIN_FILTER: 10241,
    TEXTURE_MAG_FILTER: 10240,
    LINEAR: 9729,
    NEAREST: 9728,
    LINEAR_MIPMAP_LINEAR: 9987,
    TEXTURE_WRAP_S: 10242,
    TEXTURE_WRAP_T: 10243,
    CLAMP_TO_EDGE: 33071,
    REPEAT: 10497,
    DEPTH_COMPONENT24: 33190,
    DEPTH_COMPONENT: 6402,
    UNSIGNED_INT: 5125,
    DEPTH_ATTACHMENT: 36096,
    NONE: 0,
    RGBA8: 32856,
    RGBA: 6408,
    UNSIGNED_BYTE: 5121,
    COLOR_ATTACHMENT0: 36064,
    DEPTH_COMPONENT16: 33189,
    FRAMEBUFFER_COMPLETE: 36053,
    ARRAY_BUFFER: 34962,
    ELEMENT_ARRAY_BUFFER: 34963,
    STATIC_DRAW: 35044,
    FLOAT: 5126,
    MAX_TEXTURE_SIZE: 3379,
    DEPTH_BUFFER_BIT: 256,
    COLOR_BUFFER_BIT: 16384,
    BLEND: 3042,
    SRC_ALPHA: 770,
    ONE_MINUS_SRC_ALPHA: 771,
    ONE: 1,
    TRIANGLES: 4,
    DEPTH_TEST: 2929,
    NO_ERROR: 0,
  };
  const fn = (name, r, ...args) => lib.func('gl' + name, r, args);
  const intResult = (f, ...args) => {
    let a = Buffer.alloc(4);
    f(...args, a);
    return a.readInt32LE();
  };
  for (let type of ['Texture', 'Framebuffer', 'Renderbuffer', 'Buffer', 'VertexArray']) {
    let gen = fn('Gen' + type + 's', V, I, P),
      del = fn('Delete' + type + 's', V, I, P);
    g['create' + type] = () => intResult(gen, 1);
    g['delete' + type] = (a) => del(1, new Uint32Array([a]));
  }
  const methods = {
    activeTexture: [V, U],
    bindTexture: [V, U, U],
    createProgram: [U],
    createShader: [U, U],
    compileShader: [V, U],
    attachShader: [V, U, U],
    deleteShader: [V, U],
    linkProgram: [V, U],
    getUniformLocation: [I, U, S],
    texParameteri: [V, U, U, I],
    framebufferTexture2D: [V, U, U, U, U, I],
    readBuffer: [V, U],
    bindRenderbuffer: [V, U, U],
    renderbufferStorage: [V, U, U, I, I],
    framebufferRenderbuffer: [V, U, U, U, U],
    checkFramebufferStatus: [U, U],
    generateMipmap: [V, U],
    bindBuffer: [V, U, U],
    enableVertexAttribArray: [V, U],
    vertexAttribPointer: [V, U, I, U, B, I, 'intptr_t'],
    viewport: [V, I, I, I, I],
    clear: [V, U],
    enable: [V, U],
    depthMask: [V, B],
    blendFunc: [V, U, U],
    drawElements: [V, U, I, U, 'intptr_t'],
    disable: [V, U],
    clearColor: [V, F, F, F, F],
    useProgram: [V, U],
    drawArrays: [V, U, I, I],
    getError: [U],
    readPixels: [V, I, I, I, I, U, U, P],
    getString: [S, U],
  };
  for (let [n, a] of Object.entries(methods)) {
    const m = fn(n[0].toUpperCase() + n.slice(1), ...a);
    g[n] = (...v) => m(...v.map((t) => (t == null ? 0 : typeof t === 'boolean' ? +t : t)));
  }
  g.bindVertexArray = fn('BindVertexArray', V, U);
  const bindV = g.bindVertexArray;
  g.bindVertexArray = (n) => bindV(n || 0);
  let source = fn('ShaderSource', V, U, I, 'const char **', P);
  g.shaderSource = (n, s) => source(n, 1, [s], null);
  for (let t of ['Shader', 'Program']) {
    const iv = fn('Get' + t + 'iv', V, U, U, P),
      log = fn('Get' + t + 'InfoLog', V, U, I, P, P);
    g['get' + t + 'Parameter'] = (n, p) => intResult(iv, n, p);
    g['get' + t + 'InfoLog'] = (n) => {
      const b = Buffer.alloc(16000);
      log(n, 16000, null, b);
      return b.toString().split('\0')[0];
    };
  }
  const au = fn('GetActiveUniform', V, U, U, I, P, P, P, P);
  g.getActiveUniform = (n, i) => {
    let b = Buffer.alloc(512);
    au(n, i, 512, null, Buffer.alloc(4), Buffer.alloc(4), b);
    return { name: b.toString().split('\0')[0] };
  };
  const iv = fn('GetIntegerv', V, U, P),
    buf = fn('BufferData', V, U, 'intptr_t', P, U),
    im = fn('TexImage2D', V, U, I, I, I, I, I, U, U, P);
  g.getParameter = (n) => intResult(iv, n);
  g.bufferData = (a, b, c) => buf(a, b.byteLength, b, c);
  g.texImage2D = (...a) => {
    if (a.length === 6) {
      let [tag, l, id, fmt, ty, can] = a;
      const { width: w, height: h } = can;
      a = [tag, l, id, w, h, 0, fmt, ty, can.getContext('2d').getImageData(0, 0, w, h).data];
    }
    im(...a);
  };
  const dr = fn('DrawBuffers', V, I, P);
  g.drawBuffers = (a) => dr(a.length, new Uint32Array(a));
  for (let n of ['1i', '1f', '2f', '3f', '4f']) {
    const m = fn('Uniform' + n, V, I, ...Array(+n[0]).fill(n === '1i' ? I : F));
    g['uniform' + n] = (l, ...x) => {
      if (l != null) m(l, ...x);
    };
  }
  const mat = fn('UniformMatrix4fv', V, I, I, B, P);
  g.uniformMatrix4fv = (l, t, a) => {
    if (l != null) mat(l, 1, +t, new Float32Array(a));
  };
  g.isContextLost = () => false;
  const bind = fn('BindFramebuffer', V, U, U),
    mult = fn('RenderbufferStorageMultisample', V, U, I, U, I, I),
    blit = fn('BlitFramebuffer', V, I, I, I, I, I, I, I, I, U, U);
  function make(ms) {
    const id = g.createFramebuffer();
    bind(g.FRAMEBUFFER, id);
    for (const [target, fmt] of [
      [g.COLOR_ATTACHMENT0, g.RGBA8],
      [g.DEPTH_ATTACHMENT, g.DEPTH_COMPONENT24],
    ]) {
      const r = g.createRenderbuffer();
      g.bindRenderbuffer(g.RENDERBUFFER, r);
      mult(g.RENDERBUFFER, ms, fmt, size, size);
      g.framebufferRenderbuffer(g.FRAMEBUFFER, target, g.RENDERBUFFER, r);
    }
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw Error('MSAA');
    return id;
  }
  const main = make(samples),
    resolved = samples ? make(0) : main;
  g.bindFramebuffer = (t, n) => bind(t, n ?? main);
  g.result = (w, h) => {
    if (samples) {
      bind(0x8ca8, main);
      bind(0x8ca9, resolved);
      blit(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
    }
    bind(g.FRAMEBUFFER, resolved);
    let d = Buffer.alloc(w * h * 4);
    g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d);
    return d;
  };
  console.log(g.getString(7937), g.getParameter(g.MAX_TEXTURE_SIZE), g.getError());
  return g;
}
