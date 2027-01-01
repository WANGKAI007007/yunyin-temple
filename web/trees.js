// Garden trees. Indexed meshes share their three materials and atlases across the scene.
import * as T from './three.module.js';
const TAU = 2 * Math.PI;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const axis = (a, len = 1, h = 0) => v(Math.cos(a) * len, h, Math.sin(a) * len);
const range =
  (seed) =>
  (a = 0, b = 1) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return a + ((b - a) * seed) / 4294967296;
  };
const shared = {};
function texture(w, h, paint) {
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  paint(surface.getContext('2d'));
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 2;
  return map;
}
function bark(ctx) {
  const r = range(423);
  ctx.fillStyle = '#684636';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 900; i++) {
    const x = r(0, 256),
      y = r(0, 512),
      len = r(12, 255),
      width = r(0.8, 5);
    const slope = r(-0.06, 0.06),
      phase = r(0, TAU);
    const dark = r() > 0.45;
    ctx.strokeStyle = dark ? 'rgba(29,16,23,.29)' : 'rgba(226,164,119,.15)';
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let j = 0; j <= len; j += 6) {
      const a = x + j * slope + Math.sin(phase + j / 32) * 3 + r(-0.75, 0.75);
      for (let dy of [0, -512]) {
        const b = y + j + dy;
        ctx.moveTo(a, b);
        ctx.lineTo(x + (j + 6) * slope + Math.sin(phase + (j + 6) / 32) * 3, b + 7);
      }
    }
    ctx.stroke();
  }
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = r() > 0.5 ? '#b18a6655' : '#281b1855';
    ctx.fillRect(r(0, 256), r(0, 512), r(1, 7), r(1, 2));
  }
}
function foliage(ctx, pine) {
  const r = range(pine ? 121 : 73573);
  const disk = (x, y, r, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  const dots = pine
    ? ['#192f27', '#224032', '#365941', '#4f7540', '#88994d', '#bdb660']
    : ['#933e56', '#b95672', '#ec98a1', '#ffbbbf', '#ffded9', '#fffaf0'];
  for (let sheet = 0; sheet < 2; sheet++) {
    ctx.save();
    ctx.translate(256 + 512 * sheet, 256);
    const lumps = [];
    for (let i = 0; i < 56; i++) {
      let t = i * 2.4,
        d = 173 * Math.sqrt(r());
      const amp = 0.92 + 0.09 * Math.cos(t * 5 + sheet) + 0.07 * Math.sin(t * 3 - 0.8);
      const x = d * amp * Math.cos(t),
        y = d * amp * Math.sin(t);
      lumps.push({ x, y: y + (sheet ? 0.18 : -0.1) * x, s: r(28, 59) });
    }
    lumps.sort((a, b) => b.y - a.y);
    for (const { x, y, s } of lumps) {
      const lit = r(-0.6, 0.9) - y / 110;
      disk(x, y, s * 0.6, dots[lit > 0 ? 1 : 0]);
      for (let k = 0; k < (pine ? 32 : 63); k++) {
        const a = r(0, TAU),
          d = s * Math.sqrt(r());
        let px = x + d * Math.cos(a),
          py = y + d * Math.sin(a);
        if (Math.hypot(px, py) > 225) continue;
        const idx = Math.min(
          5,
          Math.max(0, Math.floor(lit + 1.85 + k / 40 - (py - y) / s + r(-0.65, 1.1)))
        );
        const c = dots[idx];
        if (pine) {
          const t = Math.atan2(py - y - 11, px - x),
            rad = r(10, 29);
          ctx.strokeStyle = c;
          ctx.lineWidth = r(1.04, 2.4);
          ctx.beginPath();
          for (let j = 0; j < 9; j++) {
            const b = t + r(-0.95, 0.95),
              m = r(0.5, 1.1) * rad;
            ctx.moveTo(px, py);
            ctx.lineTo(px + m * Math.cos(b), py + m * Math.sin(b));
          }
          ctx.stroke();
        } else {
          const rad = r(4, 13);
          const sides = k > 31 ? 5 : 1;
          if (sides === 1) {
            disk(px, py, rad, c);
            continue;
          }
          ctx.fillStyle = c;
          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            const t = a + (p * TAU) / 5;
            const xx = px + Math.cos(t) * rad * 0.52,
              yy = py + Math.sin(t) * rad * 0.52;
            ctx.moveTo(xx + rad * 0.45, yy);
            ctx.arc(xx, yy, rad * 0.45, 0, TAU);
          }
          ctx.fill();
          disk(px, py, rad * 0.24, '#ce557c');
          if (rad > 8) disk(px + 1.2, py - 0.6, rad * 0.13, '#ffd788');
        }
      }
    }
    // Break up the circular silhouette with forked twigs. The needle
    // fans and buds extend into the empty margins of this atlas tile.
    const accent = range((pine ? 631 : 8947) + sheet);
    const line = (x, y, x2, y2, width, c) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = width;
      ctx.strokeStyle = c;
      ctx.stroke();
    };
    for (let k = 0; k < 56; k++) {
      const theta = k * 2.4,
        dx = Math.cos(theta),
        dy = Math.sin(theta);
      let root = null,
        best = -Infinity;
      for (const l of lumps) {
        const score = dx * l.x + dy * l.y - 0.5 * Math.abs(dy * l.x - dx * l.y);
        if (score > best) {
          best = score;
          root = l;
        }
      }
      const tx = root.x + dx * root.s * 0.42,
        ty = root.y + dy * root.s * 0.42,
        reach = Math.min(242, Math.hypot(tx, ty) + accent(22, 64));
      const x = dx * reach,
        y = dy * reach;
      const mx = (tx + x) * 0.5 + accent(-7, 7),
        my = (ty + y) * 0.5 + accent(-7, 7);
      line(tx, ty, mx, my, 1.75, pine ? '#3e4533' : '#61322d');
      line(mx, my, x, y, 1.28, pine ? '#344831' : '#663330');
      for (let h = 0; h < 4; h++) {
        const f = accent(0.19, 0.98);
        const px = (1 - f) * mx + x * f,
          py = (1 - f) * my + y * f;
        const ang = theta + (h % 2 ? 1 : -1) * accent(0.41, 1.08);
        const ex = px + Math.cos(ang) * accent(4, 14),
          ey = py + Math.sin(ang) * accent(3, 12);
        if (Math.max(Math.abs(ex), Math.abs(ey)) > 230) continue;
        line(px, py, ex, ey, 1.1, pine ? '#495533' : '#7c463e');
        if (pine) {
          const tint = Math.floor(accent(0, 2) + (dy < 0 ? 1 : 0));
          for (let j = 0; j < 3; j++) {
            ctx.beginPath();
            ctx.strokeStyle = dots[j + tint];
            ctx.lineWidth = 1.62 - j * 0.19;
            for (let n = 0; n < 7; n++) {
              const a = ang + accent(-1.37, 1.37),
                b = accent(6, 21);
              ctx.moveTo(ex, ey);
              ctx.lineTo(ex + b * Math.cos(a), ey + b * Math.sin(a));
            }
            ctx.stroke();
          }
        } else {
          for (let n = 0; n < 5; n++) {
            const a = ang + (n * TAU) / 5,
              rad = accent(2.4, 4.5);
            disk(
              ex + Math.cos(a) * rad * 0.93,
              ey + Math.sin(a) * rad * 0.93,
              rad,
              dots[2 + Math.floor(accent(0, 4))]
            );
          }
          disk(ex, ey, 1.9, '#b64459');
          disk(ex + 1.1, ey - 1.2, 1.3, '#ffdf89');
        }
      }
    }
    ctx.restore();
  }
}
function batch() {
  const pos = [],
    nor = [],
    rgb = [],
    tex = [],
    ix = [];
  return {
    add(p, n, c, u = 0, t = 0) {
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      rgb.push(c.r, c.g, c.b);
      tex.push(u, t);
      return pos.length / 3 - 1;
    },
    quad(a, b, c, d) {
      ix.push(a, b, c, a, c, d);
    },
    mesh(mat, name) {
      const g = new T.BufferGeometry();
      for (const [k, a, l] of [
        ['position', pos, 3],
        ['normal', nor, 3],
        ['color', rgb, 3],
        ['uv', tex, 2],
      ]) {
        g.setAttribute(k, new T.Float32BufferAttribute(a, l));
      }
      g.setIndex(ix);
      const m = new T.Mesh(g, mat);
      m.name = name;
      return m;
    },
  };
}
export function tree(kind = 'sakura', seed = 1) {
  const pine = kind === 'pine',
    r = range((seed + 17) * 8173 + (pine ? 7 : 1)),
    group = new T.Group();
  const wood = batch(),
    leaves = batch(),
    petals = batch();
  const white = new T.Color(0xffffff),
    rose = new T.Color(0xffb9c9),
    bloom = new T.Color(0xffeee5);
  group.name = kind;
  const woodMat = (shared.bark ||= new T.MeshLambertMaterial({
    vertexColors: true,
    map: texture(256, 512, bark),
    side: T.DoubleSide,
  }));
  const leafMat = (shared[kind] ||= new T.MeshLambertMaterial({
    vertexColors: true,
    map: texture(1024, 512, (c) => foliage(c, pine)),
    alphaTest: 0.42,
    side: T.DoubleSide,
    alphaToCoverage: true,
  }));
  const petalMat = (shared.petal ||= new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  }));
  function bough(path, width, tip, N) {
    let radial = v(0.76, 0, 0.63),
      dist = 0;
    const knots = Array.from({ length: N }, () => r(0.81, 1.18));
    const shade = Array.from({ length: N }, () => r(0.6, 1.17));
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        u = i / (path.length - 1);
      const d = path[Math.min(i + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(i - 1, 0)])
        .normalize();
      const side = d.clone().cross(radial).normalize();
      radial = side.clone().cross(d);
      if (i) dist += p.distanceTo(path[i - 1]);
      for (let k = 0; k <= N; k++) {
        const a = (TAU * k) / N + 0.28 * u;
        const n = radial.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
        const radius = (tip + (width - tip) * Math.pow(1 - u, 1.22)) * knots[k % N];
        const c = white
          .clone()
          .multiplyScalar(shade[k % N] * (0.55 + 0.45 * Math.min(p.y, 0.9)) * (width < 0.1 ? 0.72 : 1));
        const j = wood.add(
          p.clone().addScaledVector(n, radius),
          n,
          c,
          (k / N) * (width > 0.25 ? 2 : 1),
          dist / (width > 0.25 ? 3 : 1.5)
        );
        if (k && i) wood.quad(j - N - 2, j - N - 1, j, j - 1);
      }
    }
  }
  function crown(o, w) {
    const tilt = r(0, TAU),
      depth = (pine ? 0.29 : 0.57) * w;
    const shade = Math.max(0.51, Math.min(1.05, 0.45 + o.y * 0.07)) * r(0.83, 1.14);
    const tint = pine ? new T.Color(0xf6ffdb) : white.clone().lerp(rose, r(0, 0.34));
    const pieces = pine ? 6 : 7;
    for (let i = 0; i < pieces; i++) {
      const a = tilt + i * 2.4;
      const angle = i < 3 ? r(0.02, 0.51) : r(0.68, 1.44),
        dir = axis(a, Math.cos(angle), Math.sin(angle));
      const right = axis(a - Math.PI / 2),
        top = dir.clone().cross(right);
      const core = o.clone().add(axis(a, r(0.03, 0.24) * w, r(-0.32, 0.28) * depth));
      const wide = r(0.7, 1.05) * w,
        high = r(0.83, 1.21) * (depth + (w - depth) * Math.sin(angle));
      const sheet = Math.floor(r(0, 2)),
        flip = r() > 0.5;
      let last;
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const p = core
          .clone()
          .addScaledVector(right, x * wide * 0.5)
          .addScaledVector(top, y * high * 0.5);
        const n = dir
          .clone()
          .addScaledVector(right, x * 0.34)
          .addScaledVector(top, y * 0.38)
          .normalize();
        const c = tint.clone().multiplyScalar(shade * (pine ? 1.34 : 1.18) * (0.96 + 0.14 * y));
        last = leaves.add(p, n, c, (sheet + (x > 0 !== flip ? 1 : 0)) * 0.5, (y + 1) * 0.5);
      }
      leaves.quad(last - 3, last - 2, last - 1, last);
    }
    if (!pine)
      for (let j = 0; j < 2; j++) {
        const t = r(0, TAU),
          o2 = o.clone().add(axis(t, 0.34 * w, r(-0.36, 0.4) * depth));
        const n = axis(t, 1, r(-0.5, 0.5)).normalize(),
          side = axis(t + Math.PI / 2),
          up = n.clone().cross(side);
        const s = r(0.028, 0.052);
        for (let k = 0; k < 5; k++) {
          const a = (TAU * k) / 5,
            forward = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
          const wing = n.clone().cross(forward);
          const q = o2.clone().addScaledVector(forward, s * 0.69);
          const la = petals.add(o2, n, rose);
          petals.add(q.clone().addScaledVector(wing, -0.38 * s), n, bloom);
          petals.add(
            o2
              .clone()
              .addScaledVector(forward, s)
              .addScaledVector(n, s * 0.25),
            n,
            bloom
          );
          petals.add(q.addScaledVector(wing, 0.38 * s), n, rose);
          petals.quad(la, la + 1, la + 2, la + 3);
        }
      }
  }
  const spin = r(0, TAU),
    bend = axis(spin),
    drift = axis(spin + Math.PI / 2);
  const top = pine ? r(8.45, 9) : r(7.4, 8.2);
  const trunk = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    trunk.push(
      v(0, top * u - 0.06, 0)
        .addScaledVector(bend, 0.7 * Math.sin(8 * u) + 0.67 * u)
        .addScaledVector(drift, 0.34 * Math.sin(11 * u))
    );
  }
  bough(trunk, pine ? 0.53 : 0.59, 0.066, 10);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + spin;
    bough(
      [
        trunk[1],
        axis(a, 0.5, 0.21),
        axis(a + 0.21, r(0.8, 1.1), 0.05),
        axis(a + 0.15, r(1.2, 1.7), -0.09),
      ],
      r(0.21, 0.33),
      0.03,
      5
    );
  }
  const arms = pine ? 11 : 9;
  for (let i = 0; i < arms; i++) {
    const u = i / (arms - 1);
    const k = Math.round((pine ? 5 : 6) + u * (pine ? 8 : 7));
    const o = trunk[k],
      a = spin + i * 2.399 + r(-0.24, 0.24);
    const width = (pine ? 2.53 : 3.53) * (1 - 0.65 * Math.pow(u, 2)) * r(0.83, 1.07);
    const rise = pine ? r(0.07, 0.73) : r(1.33, 2.1) * (1 - 0.52 * u);
    const limb = [];
    const curve = r(-0.54, 0.54);
    for (let j = 0; j < 7; j++) {
      const s = j / 6;
      const h = rise * s + (pine ? -0.32 : 0.23) * Math.sin(s * Math.PI);
      limb.push(
        o.clone().add(axis(a + curve * Math.sin(s * 5) * 0.48, s * width, h + (j ? r(-0.15, 0.15) : 0)))
      );
    }
    bough(limb, (pine ? 0.15 : 0.23) * (1 - 0.62 * u), 0.035, 5);
    for (let j = 0; j < 4; j++) {
      const root = limb[j + 3],
        theta = a + (j % 2 === 1 ? -1 : 1) * r(0.45, 1.22) * (j === 3 ? 0.37 : 1);
      const spread = r(0.65, 1.13) * (pine ? 0.81 : 1.17);
      const h = pine ? r(0.14, 0.5) : r(0.34, 0.95);
      const arm = [
        root,
        root.clone().add(axis(theta + 0.25, spread * 0.32, h * 0.23)),
        root.clone().add(axis(theta - 0.13, spread * 0.62, h * 0.46)),
        root.clone().add(axis(theta, spread * 0.83, h * 0.77)),
        root.clone().add(axis(theta, spread, h)),
      ];
      bough(arm, pine ? 0.058 : 0.078, 0.018, 4);
      if (j < 2) {
        const start = limb[j + 2],
          end = arm[3].clone().add(axis(theta - 0.8, 0.32, -0.03));
        const elbow = start
          .clone()
          .lerp(end, 0.47)
          .add(axis(theta - 0.48, spread * 0.24, 0.035));
        const wrist = elbow
          .clone()
          .lerp(end, 0.68)
          .add(axis(theta + 0.45, 0.14, 0.03));
        bough([start, elbow, wrist, end], 0.067, 0.018, 4);
        const hook = wrist.clone().add(axis(theta - 0.73, 0.32, 0.15));
        bough([elbow, hook, hook.clone().add(axis(theta, 0.2, 0.21))], 0.033, 0.009, 3);
      }
      for (let f = 0; f < (pine ? 2 : 3); f++) {
        const from = arm[f + 2];
        const phi = theta + (f === 0 ? -1 : f === 1 ? 1 : 0) * r(0.81, 1.86);
        const to = from.clone().add(axis(phi, r(0.28, 0.71), pine ? r(0.03, 0.24) : r(0.1, 0.58)));
        bough(
          [
            from,
            from
              .clone()
              .lerp(to, 0.53)
              .add(axis(phi + 1.57, 0.08, -0.07)),
            to,
          ],
          0.024,
          0.008,
          3
        );
        crown(to, (pine ? 1.73 : 2.02) * r(0.76, 1.18));
      }
    }
  }
  crown(trunk[14], pine ? 2.6 : 2.2);
  const trunkMesh = wood.mesh(woodMat, 'Bark');
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  group.add(trunkMesh, leaves.mesh(leafMat, 'Crown'));
  if (!pine) group.add(petals.mesh(petalMat, 'Blooms'));
  for (const m of group.children)
    m.geometry.scale(pine ? 0.885 : 0.91, pine ? 0.94 : 0.885, pine ? 0.885 : 0.91);
  return group;
}
