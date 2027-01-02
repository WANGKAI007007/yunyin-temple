import { createWalker } from './walker.js';
import { lightField, leafField, surfaceField, mapWidth, mapHeight } from './surfaces.js';
import { partition } from './tiles.js';
import * as T from './three.module.js';
import { build } from './world.js';
import * as src from './shaders.js';

// Waterline heights must agree with the pond plane and the upper face of
// the gate stream. The two regions share one colour target. Skip the extra
// scene pass when neither surface is visible or when exporting a weather mask.
const pond = new T.Box3(new T.Vector3(-13.1, -0.35, 7.9), new T.Vector3(13.1, -0.33, 20.1));
const brook = new T.Box3(new T.Vector3(12.2, 0, 63.9), new T.Vector3(19.8, 0.024, 76.1));
export function waterPlane(c, frustum) {
  if (c.seasonIndex !== 5) {
    if (c.z > -16 && c.z < 37 && frustum.intersectsBox(pond)) return -0.34;
    if (c.x > 7 && c.z > 60 && frustum.intersectsBox(brook)) return 0.023;
  }
  return null;
}

export function garden(canvas, gl, bounce, scan, lightData) {
  const { cos, sin, PI } = Math;
  const G = gl,
    bind = (i, tex) => {
      G.activeTexture(G.TEXTURE0 + i);
      G.bindTexture(G.TEXTURE_2D, tex);
    };
  const prefix =
    '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  function program(v, f) {
    let p = G.createProgram();
    for (let [type, str] of [
      [G.VERTEX_SHADER, v],
      [G.FRAGMENT_SHADER, f],
    ]) {
      let s = G.createShader(type);
      G.shaderSource(s, prefix + str);
      G.compileShader(s);
      if (!G.getShaderParameter(s, G.COMPILE_STATUS)) throw new Error(G.getShaderInfoLog(s));
      G.attachShader(p, s);
      G.deleteShader(s);
    }
    G.linkProgram(p);
    if (!G.getProgramParameter(p, G.LINK_STATUS)) throw new Error(G.getProgramInfoLog(p));
    let u = {};
    for (let i = 0; i < G.getProgramParameter(p, G.ACTIVE_UNIFORMS); i++) {
      let name = G.getActiveUniform(p, i).name;
      u[name] = G.getUniformLocation(p, name);
    }
    return { p, u };
  }
  const P = program(src.vert, src.frag),
    D = program(src.vert, src.depth),
    S = program(src.skyvert, src.skyfrag);
  function tex2d(smooth = true) {
    let tex = G.createTexture();
    bind(0, tex);
    for (let para of [G.TEXTURE_MIN_FILTER, G.TEXTURE_MAG_FILTER])
      G.texParameteri(G.TEXTURE_2D, para, smooth ? G.LINEAR : G.NEAREST);
    for (let para of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T])
      G.texParameteri(G.TEXTURE_2D, para, G.CLAMP_TO_EDGE);
    return tex;
  }
  function target(w, h, z = false) {
    let tex = tex2d(!z),
      fb = G.createFramebuffer(),
      rb;
    G.bindFramebuffer(G.FRAMEBUFFER, fb);
    if (z) {
      G.texImage2D(
        G.TEXTURE_2D,
        0,
        G.DEPTH_COMPONENT24,
        w,
        h,
        0,
        G.DEPTH_COMPONENT,
        G.UNSIGNED_INT,
        null
      );
      G.framebufferTexture2D(G.FRAMEBUFFER, G.DEPTH_ATTACHMENT, G.TEXTURE_2D, tex, 0);
      G.drawBuffers([G.NONE]);
      G.readBuffer(G.NONE);
    } else {
      G.texImage2D(G.TEXTURE_2D, 0, G.RGBA8, w, h, 0, G.RGBA, G.UNSIGNED_BYTE, null);
      G.framebufferTexture2D(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, G.TEXTURE_2D, tex, 0);
      rb = G.createRenderbuffer();
      G.bindRenderbuffer(G.RENDERBUFFER, rb);
      G.renderbufferStorage(G.RENDERBUFFER, G.DEPTH_COMPONENT16, w, h);
      G.framebufferRenderbuffer(G.FRAMEBUFFER, G.DEPTH_ATTACHMENT, G.RENDERBUFFER, rb);
    }
    if (G.checkFramebufferStatus(G.FRAMEBUFFER) !== G.FRAMEBUFFER_COMPLETE)
      throw Error('offscreen buffer');
    return {
      fb,
      tex,
      w,
      h,
      free() {
        G.deleteTexture(tex);
        G.deleteFramebuffer(fb);
        if (rb) G.deleteRenderbuffer(rb);
      },
    };
  }
  const white = tex2d();
  G.texImage2D(
    G.TEXTURE_2D,
    0,
    G.RGBA,
    1,
    1,
    0,
    G.RGBA,
    G.UNSIGNED_BYTE,
    new Uint8Array([255, 255, 255, 255])
  );
  function reliefTexture(data, w, h, repeat) {
    let tex = tex2d();
    G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, w, h, 0, G.RGBA, G.UNSIGNED_BYTE, data);
    G.generateMipmap(G.TEXTURE_2D);
    G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR);
    if (repeat)
      for (const p of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T]) G.texParameteri(G.TEXTURE_2D, p, G.REPEAT);
    return tex;
  }
  const packed = build(bounce, scan);
  const field = lightField(lightData, packed);
  const floorMap = field ? reliefTexture(field, mapWidth, mapHeight, false) : white;
  const relief = surfaceField();
  const reliefMap = reliefTexture(relief, 256, 256, true);
  const goldLeaf = reliefTexture(leafField(relief), 256, 256, true);
  const batches = packed.map((b) => {
    const regions = partition(b);
    const vao = G.createVertexArray();
    G.bindVertexArray(vao);
    for (let [kind, buf] of [
      [G.ARRAY_BUFFER, b.pack],
      [G.ELEMENT_ARRAY_BUFFER, b.idx],
    ]) {
      let handle = G.createBuffer();
      G.bindBuffer(kind, handle);
      G.bufferData(kind, buf, G.STATIC_DRAW);
    }
    for (let i = 0; i < 5; i++) {
      G.enableVertexAttribArray(i);
      G.vertexAttribPointer(i, [3, 3, 3, 2, 1][i], G.FLOAT, false, 48, [0, 12, 24, 36, 44][i]);
    }
    let tex = white;
    if (b.im) {
      tex = tex2d();
      G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, G.RGBA, G.UNSIGNED_BYTE, b.im);
      G.generateMipmap(G.TEXTURE_2D);
      G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR);
      for (let para of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T])
        G.texParameteri(G.TEXTURE_2D, para, G.REPEAT);
    }
    let count = b.idx.length;
    b.pack = b.idx = b.im = null;
    return { key: b.key, tex, vao, count, regions };
  });
  const phone = matchMedia('(pointer:coarse)').matches || innerWidth < 740;
  const sun = new T.OrthographicCamera(-80, 80, 78, -78, 0.01, 246);
  sun.position.set(0.82, 0.91, 0.53).normalize().multiplyScalar(118);
  sun.position.z += 1;
  sun.lookAt(0, 0, 1);
  sun.updateMatrixWorld();
  const light = sun.projectionMatrix.clone().multiply(sun.matrixWorldInverse);
  const size = Math.min(phone ? 1536 : 2560, G.getParameter(G.MAX_TEXTURE_SIZE)),
    shadow = target(size, size, true);
  const setm = (u, M) => G.uniformMatrix4fv(u, false, M.elements);
  const pass = (buf) => {
    G.bindFramebuffer(G.FRAMEBUFFER, buf.fb);
    G.viewport(0, 0, buf.w, buf.h);
    G.clear(G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT);
  };
  const frustum = new T.Frustum(),
    eye = new T.Vector3();
  function draw(u, mode, transparent = false) {
    for (let b of batches) {
      if (mode !== 2 && (b.key === 'water' || b.key === 'glow') !== transparent) continue;
      if ((mode && b.key === 'water') || (mode && b.key === 'swim') || (mode === 2 && b.key === 'glow'))
        continue;
      if (b.key === 'water' || b.key === 'glow') {
        G.enable(G.BLEND);
        G.depthMask(false);
        if (b.key === 'water') G.blendFunc(G.SRC_ALPHA, G.ONE_MINUS_SRC_ALPHA);
        else G.blendFunc(G.ONE, G.ONE);
      }
      bind(0, b.tex);
      G.uniform1i(u.painted, b.tex === white ? 0 : 1);
      G.bindVertexArray(b.vao);
      if (b.regions && mode !== 2) {
        const radius = eye.y > 17 ? 128 : mode ? 42 : 69;
        for (const reg of b.regions) {
          if (frustum.intersectsBox(reg.bounds) && reg.bounds.distanceToPoint(eye) < radius)
            G.drawElements(G.TRIANGLES, reg.count, G.UNSIGNED_INT, reg.offset);
        }
      } else G.drawElements(G.TRIANGLES, b.count, G.UNSIGNED_INT, 0);
    }
    G.depthMask(true);
    G.disable(G.BLEND);
    G.bindVertexArray(null);
  }
  G.enable(G.DEPTH_TEST);
  G.clearColor(0.2, 0.27, 0.3, 1);
  pass(shadow);
  G.useProgram(D.p);
  let du = D.u;
  setm(du.vp, light);
  G.uniform1i(du.decal, 0);
  G.uniform1f(du.t, 0);
  G.uniform1f(du.aspect, 1);
  G.uniform1f(du.mag, 1);
  draw(du, 2);
  bind(1, shadow.tex);
  const flip = new T.Matrix4().makeScale(1, -1, 1);
  const cam = new T.PerspectiveCamera(57, 1, 0.055, 166),
    vp = new T.Matrix4(),
    inv = new T.Matrix4(),
    matrix = new T.Matrix4();
  const main = { fb: null },
    u = P.u;
  let mirror,
    ratio = 1,
    previousPlane = null,
    lastReflect = -1000;
  // Exact pixel sizes are reserved for the offline panorama exporter.
  function resize(w, h, exact = false) {
    const d = exact
      ? 1
      : Math.min(
          window.devicePixelRatio || 1,
          phone ? 1.65 : 1.45,
          Math.sqrt((phone ? 1260000 : 2800000) / (w * h))
        ) * ratio;
    main.w = canvas.width = Math.max(2, Math.round(w * d));
    main.h = canvas.height = Math.max(2, Math.round(h * d));
    cam.aspect = w / h;
    if (mirror) mirror.free();
    mirror = target(Math.round(main.w * 0.45), Math.round(main.h * 0.45));
    lastReflect = -1000;
  }
  let walker;
  function render(c, t, night, changed, actor = null) {
    cam.fov = c.fov;
    cam.rotation.set(c.pitch, -c.yaw, 0, 'YXZ');
    cam.position.set(c.x, c.y, c.z);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = c.shift || 0;
    cam.updateMatrixWorld();
    matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const waterline = waterPlane(c, frustum);
    const reflect =
      waterline !== null && (changed || previousPlane !== waterline || t - lastReflect > 0.25);
    if (reflect) {
      flip.setPosition(0, 2 * waterline, 0);
      lastReflect = t;
    }
    previousPlane = waterline;
    for (let k = reflect ? 1 : 0; k >= 0; k--) {
      vp.copy(matrix);
      if (k) vp.multiply(flip);
      const y = k ? 2 * waterline - c.y : c.y,
        buf = k ? mirror : main;
      pass(buf);
      G.useProgram(P.p);
      bind(2, k ? white : mirror.tex);
      bind(3, floorMap);
      bind(4, reliefMap);
      bind(5, goldLeaf);
      G.uniform1i(u.goldLeaf, 5);
      G.uniform1i(u.floorMap, 3);
      G.uniform1i(u.reliefMap, 4);
      setm(u.vp, vp);
      setm(u.light, light);
      G.uniform3f(u.eye, c.x, y, c.z);
      G.uniform2f(u.res, buf.w, buf.h);
      G.uniform1f(u.mag, cam.projectionMatrix.elements[5]);
      G.uniform4f(u.offered, ...(c.gifts || [0, 0, 0, 0]));
      G.uniform1f(u.t, t);
      G.uniform1f(u.aspect, cam.aspect);
      G.uniform1i(u.decal, 0);
      G.uniform1i(u.shadowtex, 1);
      G.uniform1i(u.mirror, 2);
      G.uniform1f(u.night, night);
      G.uniform1i(u.season, c.seasonIndex || 0);
      G.uniform1f(u.px, 1 / size);
      G.uniform1i(u.flip, k);
      G.uniform1f(u.waterline, waterline ?? -100);
      frustum.setFromProjectionMatrix(vp);
      eye.set(c.x, y, c.z);
      draw(u, k);
      if (actor && c.seasonIndex !== 5) {
        walker ??= createWalker(G, { program, light, px: 1 / size });
        walker.draw(vp, actor, night, eye, !!k);
      }
      // Resolve the more expensive sky only on uncovered pixels. A second
      // pass draws the translucent pond and lamp halos over that background.
      G.useProgram(S.p);
      const su = S.u;
      setm(su.inv, inv.copy(vp).invert());
      G.uniform3f(su.eye, c.x, y, c.z);
      G.uniform1f(su.night, night);
      G.uniform1i(su.season, c.seasonIndex || 0);
      G.uniform1f(su.t, t);
      G.drawArrays(G.TRIANGLES, 0, 3);
      G.useProgram(P.p);
      draw(u, k, true);
    }
  }
  return {
    resize,
    render,
    lower() {
      if (ratio > 0.69) {
        ratio *= 0.82;
        resize(innerWidth, innerHeight);
      }
    },
    valid: () => !G.isContextLost() && G.getError() === G.NO_ERROR,
  };
}
