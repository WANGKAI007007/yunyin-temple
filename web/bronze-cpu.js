// Orthographic software fallback. A stereographic light map lets us reuse the
// studio lights while dragging, including the highlights near the silhouette.
const maps = [];
function studio(sideLamp = false) {
  const light = new Float32Array(256 * 256 * 8);
  const reflection = new Float32Array(256 * 256 * 3);
  const srgb = new Uint8ClampedArray(4096);
  for (let k = 0; k < srgb.length; k++) {
    const v = (1.23 * k) / (1024 + 0.91 * k);
    srgb[k] = 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  }
  for (let i = 0; i < 65536; i++) {
    const x = ((i & 255) - 127.5) / 127.5,
      y = ((i >> 8) - 127.5) / 127.5;
    const f = 2 / (1 + x * x + y * y),
      u = x * f,
      v = y * f,
      w = Math.max(0, f - 1);
    const a = sideLamp
      ? 1.35 * Math.max(0, 0.937 * u + 0.28 * v + 0.211 * w)
      : Math.max(0, -0.687 * u + 0.548 * v + 0.476 * w);
    const b = Math.max(0, 0.857 * u + 0.145 * v + 0.496 * w) * (sideLamp ? 0.43 : 1);
    const c = Math.max(0, 0.67 * u + 0.534 * v - 0.516 * w) * (sideLamp ? 0.36 : 1);
    const rx = 2 * u * w,
      ry = 2 * v * w,
      rz = 2 * w * w - 1;
    const key = sideLamp
      ? 0.937 * rx + 0.28 * ry + 0.211 * rz - 1
      : -0.687 * rx + 0.548 * ry + 0.476 * rz - 1;
    const silk = 0.34 * 2 ** (5.3 * key) + 1.43 * 2 ** (34 * key);
    const panel = (sideLamp ? 0.22 : 0.59) * 2 ** (13 * (0.857 * rx + 0.145 * ry + 0.496 * rz - 1));
    const edge = (sideLamp ? 0.42 : 1.34) * 2 ** (9 * (0.67 * rx + 0.534 * ry - 0.516 * rz - 1));
    const low = 2 ** (6 * (-0.282 * rx - 0.941 * ry + 0.188 * rz - 1));
    const rim = (1 - w) ** 3 * (0.16 + 0.6 * a + 0.6 * c);
    const k = 8 * i,
      bounce = 0.029 * v + 0.405 * c;
    // Direct light high at camera left. The far cheek picks up a narrow rim.
    light[k] = 0.056 + bounce + 0.845 * a + 0.043 * b;
    light[k + 1] = 0.91 * (0.042 + bounce + 0.709 * a + 0.061 * b);
    light[k + 2] = 0.81 * (0.031 + bounce + 0.558 * a + 0.094 * b);
    light[k + 3] = silk + 0.41 * panel + edge + 0.105 * low + 0.51 * rim;
    light[k + 4] = 0.6 * silk + 0.33 * panel + 0.702 * edge + 0.063 * low + 0.35 * rim;
    light[k + 5] = 0.214 * silk + 0.18 * panel + 0.32 * edge + 0.027 * low + 0.14 * rim;
    light[k + 6] = 0.19 + 0.11 * v + 0.94 * a + 0.25 * b + 0.62 * c + 0.082 * 2 ** (4 * key);
    light[k + 7] = 0.5 + a + b;
    // Reflected door bays, side lattice with timber sill and the low lamp rail.
    // Cache in normal space once so the mobile fallback has no per-pixel rays.
    const aperture = Math.min(1, Math.max(0, (rz - 0.08) / 0.54));
    const gate = aperture * aperture * (3 - 2 * aperture);
    const tall = Math.exp(-144 * (rx + 0.543) ** 2 - 6 * (ry - 0.164) ** 2);
    const soft = Math.exp(-22 * (rx + 0.369) ** 2 - 34 * (ry - 0.163) ** 2);
    const cross = (0.82 + 0.18 * Math.cos(31 * ry)) * (0.85 + 0.15 * Math.cos(47 * rx));
    const narrow = Math.exp(-128 * (rx - 0.65) ** 2 - 10 * (ry + 0.07) ** 2);
    const window = gate * (0.28 * tall * cross + 0.49 * soft + 0.17 * narrow) * (sideLamp ? 0.09 : 1);
    const rail = gate * Math.exp(-81 * (ry + 0.493) ** 2) * (0.5 + 0.5 * Math.cos(19 * rx));
    const lamp = 0.31 * rail + 0.19 * 2 ** (21 * (0.108 * rx - 0.609 * ry + 0.785 * rz - 1));
    reflection[3 * i] = window + lamp;
    reflection[3 * i + 1] = 0.659 * window + 0.383 * lamp;
    reflection[3 * i + 2] = 0.285 * window + 0.083 * lamp;
  }
  const noise = new Float32Array(65536);
  let seed = 91;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = seed / 4294967296 - 0.5;
  }
  function grainAt(x, y, z) {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z);
    const a = x - i,
      b = y - j,
      c = z - k;
    const tx = a * a * (3 - 2 * a),
      ty = b * b * (3 - 2 * b),
      tz = c * c * (3 - 2 * c);
    const w = i + 157 * j + 113 * k;
    const low =
      (1 - ty) * ((1 - tx) * noise[w & 65535] + tx * noise[(w + 1) & 65535]) +
      ty * ((1 - tx) * noise[(w + 157) & 65535] + tx * noise[(w + 158) & 65535]);
    const high =
      (1 - ty) * ((1 - tx) * noise[(w + 113) & 65535] + tx * noise[(w + 114) & 65535]) +
      ty * ((1 - tx) * noise[(w + 270) & 65535] + tx * noise[(w + 271) & 65535]);
    return low + (high - low) * tz;
  }
  return { light, reflection, srgb, grainAt };
}

// Convert packed, normalised or interleaved attributes just once.
function triples(attr) {
  if (!attr.normalized && attr.itemSize === 3 && !attr.isInterleavedBufferAttribute) return attr.array;
  const values = new Float32Array(attr.count * 3);
  for (let i = 0; i < attr.count; i++) {
    values[3 * i] = attr.getX(i);
    values[3 * i + 1] = attr.getY(i);
    values[3 * i + 2] = attr.getZ(i);
  }
  return values;
}

export function cpu(T, group, scan, canvas) {
  const ctx = canvas.getContext('2d');
  let light, reflection, srgb, grainAt;
  const mvp = new T.Matrix4(),
    mv = new T.Matrix4(),
    normal = new T.Matrix3();
  group.updateMatrixWorld(true);
  const pieces = group.children
    .filter((m) => m.isMesh && m.visible)
    .map((mesh) => {
      const g = mesh.geometry;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.boundingSphere) g.computeBoundingSphere();
      const { position, normal, color, uv, recess } = g.attributes;
      const count = position.count;
      let tint;
      if (!scan && color) tint = triples(color);
      else {
        tint = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          const ao = recess?.getX(i) ?? 1;
          tint[3 * i] = 0.84 * ao;
          tint[3 * i + 1] = 0.453 * ao;
          tint[3 * i + 2] = 0.125 * ao;
        }
      }
      return {
        mesh,
        p: triples(position),
        n: triples(normal),
        tint,
        polychrome: !scan && uv?.getX(0) >= 8,
        wear: !scan && uv ? uv.array : null,
        index: g.index?.array ?? Uint32Array.from({ length: count }, (_, i) => i),
        lacquer: !scan && uv?.getX(0) === 3,
        grain: scan ? 345 / (g.boundingSphere.radius || 1) : 124,
        projected: Array.from({ length: 6 }, () => new Float32Array(count)),
      };
    });
  let frame, depth, hit, weights;

  return function draw(camera, clay, moving, sideLamp = false) {
    ({ light, reflection, srgb, grainAt } = maps[+sideLamp] ??= studio(sideLamp));
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const scale = (moving ? 450 : 1080) / Math.max(cw, ch);
    const width = Math.max(1, Math.round(cw * scale)),
      height = Math.max(1, Math.round(ch * scale));
    if (
      !frame ||
      frame.width !== width ||
      frame.height !== height ||
      canvas.width !== width ||
      canvas.height !== height
    ) {
      canvas.width = width;
      canvas.height = height;
      frame = ctx.createImageData(width, height);
      // Keep the larger working buffers across a drag/release cycle.
      if (!depth || depth.length < width * height) {
        depth = new Float32Array(width * height);
        hit = new Uint32Array(width * height);
        weights = new Uint16Array(2 * width * height);
      }
    } else frame.data.fill(0);
    depth.fill(1, 0, width * height);
    hit.fill(0, 0, width * height);
    const pixels = frame.data;
    for (let j = 0; j < pieces.length; j++) {
      const { mesh, p, n, index, projected } = pieces[j];
      project(mesh, p, n, projected, camera, width, height);
      raster(index, projected, width, height, j);
    }
    shade(pixels, clay, moving);
    ctx.putImageData(frame, 0, 0);
  };

  function project(mesh, p, n, projected, camera, width, height) {
    const [x, y, z, nx, ny, nz] = projected;
    mv.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
    const m = mvp.multiplyMatrices(camera.projectionMatrix, mv).elements;
    const t = normal.getNormalMatrix(mv).elements;
    for (let i = 0; i < x.length; i++) {
      const j = 3 * i,
        px = p[j],
        py = p[j + 1],
        pz = p[j + 2],
        a = n[j],
        b = n[j + 1],
        c = n[j + 2];
      x[i] = 0.5 * width * (1 + m[0] * px + m[4] * py + m[8] * pz + m[12]) - 0.5;
      y[i] = 0.5 * height * (1 - m[1] * px - m[5] * py - m[9] * pz - m[13]) - 0.5;
      z[i] = m[2] * px + m[6] * py + m[10] * pz + m[14];
      nx[i] = t[0] * a + t[3] * b + t[6] * c;
      ny[i] = t[1] * a + t[4] * b + t[7] * c;
      nz[i] = t[2] * a + t[5] * b + t[8] * c;
    }
  }

  // Store the nearest triangle and two normalised barycentric coordinates.
  // Shade only visible points, even when the camera looks through layered robes.
  function raster(index, projected, width, height, meshId) {
    const [x, y, z] = projected;
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2];
      const ax = x[a],
        bx = x[b],
        cx = x[c],
        ay = y[a],
        by = y[b],
        cy = y[c];
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        x1 = Math.min(width - 1, Math.max(ax, bx, cx));
      if (x1 < x0) continue;
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        y1 = Math.min(height - 1, Math.max(ay, by, cy));
      if (y1 < y0) continue;
      const u = bx - ax,
        v = by - ay,
        w = cx - ax,
        h = cy - ay,
        det = u * h - v * w;
      if (Math.abs(det) < 1e-8) continue;
      const inv = 1 / det;
      const dxB = h * inv,
        dxC = -v * inv,
        dyB = -w * inv,
        dyC = u * inv;
      for (let row = y0; row <= y1; row++) {
        const dy = row - ay,
          offB = dy * dyB,
          offC = dy * dyC;
        for (let q = x0; q <= x1; q++) {
          const B = (q - ax) * dxB + offB;
          if (B < 0 || B > 1) continue;
          const C = (q - ax) * dxC + offC,
            A = 1 - B - C;
          if (A < 0 || C < 0) continue;
          const pos = row * width + q,
            d = A * z[a] + B * z[b] + C * z[c];
          if (d < -1 || d > depth[pos]) continue;
          depth[pos] = d;
          hit[pos] = 1 + i * pieces.length + meshId;
          weights[2 * pos] = B * 65535;
          weights[2 * pos + 1] = C * 65535;
        }
      }
    }
  }

  function shade(pixels, clay, moving) {
    for (let pos = 0; pos < pixels.length / 4; pos++) {
      const h = hit[pos] - 1;
      if (h < 0) continue;
      const meshId = h % pieces.length;
      const part = pieces[meshId],
        p = part.p,
        tint = part.tint,
        index = part.index,
        grain = part.grain,
        lacquer = part.lacquer;
      const nx = part.projected[3],
        ny = part.projected[4],
        nz = part.projected[5];
      const i = (h - meshId) / pieces.length,
        a = index[i],
        b = index[i + 1],
        c = index[i + 2],
        ia = 3 * a,
        ib = 3 * b,
        ic = 3 * c;
      const B = weights[2 * pos] / 65535,
        C = weights[2 * pos + 1] / 65535,
        A = 1 - B - C;
      // Both windings are visible. Fold the normal into the eye hemisphere.
      const xx = nx[a] * A + nx[b] * B + nx[c] * C,
        yy = ny[a] * A + ny[b] * B + ny[c] * C,
        zz = nz[a] * A + nz[b] * B + nz[c] * C;
      const len =
        (zz < 0 ? -127.5 : 127.5) / (Math.sqrt(xx * xx + yy * yy + zz * zz + 1e-14) + Math.abs(zz));
      const k = 8 * (((128 + xx * len) | 0) + 256 * ((128 + yy * len) | 0));
      const red = A * tint[ia] + B * tint[ib] + C * tint[ic];
      const ao = Math.min(1, Math.max(0, red * 1.15));
      const aged = part.wear;
      const wear = aged ? A * aged[a * 2 + 1] + B * aged[b * 2 + 1] + C * aged[c * 2 + 1] : 0;
      const gloss = part.polychrome ? A * aged[2 * a] + B * aged[2 * b] + C * aged[2 * c] - 8 : 1;
      let loss = 0.4 * wear;
      let gain = 1024,
        tarnish = 1;
      if (!moving) {
        // Fine grain is anchored to the casting, not to the screen.
        const sx = (A * p[ia] + B * p[ib] + C * p[ic]) * grain;
        const sy = (A * p[ia + 1] + B * p[ib + 1] + C * p[ic + 1]) * grain;
        const sz = (A * p[ia + 2] + B * p[ib + 2] + C * p[ic + 2]) * grain;
        const stain = grainAt(sx * 0.04, sy * 0.04, sz * 0.04),
          fleck = grainAt(sx * 0.397, sy * 0.397, sz * 0.397);
        const micro = grainAt(sx, sy, sz);
        gain = 1024 * (1 + (clay ? 0.23 : 1) * (stain * 0.184 + fleck * 0.152 + 0.115 * micro));
        if (!clay && !scan) {
          const bare = Math.min(
            1,
            Math.max(0, (wear + 0.225 * stain + 0.365 * fleck + 0.247 * micro - 0.455) / 0.236)
          );
          const pit = Math.min(1, Math.max(0, (fleck + 0.47 * micro + 0.27 * stain - 0.31) / 0.18));
          loss = Math.min(
            1,
            loss + 0.73 * bare * bare * (3 - 2 * bare) + (0.235 + 0.6 * wear) * pit * pit * (3 - 2 * pit)
          );
        }
        tarnish = Math.max(0.34, 1 + fleck * 0.55 + stain * 0.28 + micro * 0.42);
      }
      let r, g, bv;
      if (clay) {
        const body =
          light[k + 6] *
          (part.polychrome
            ? 0.94 - 0.11 * wear
            : lacquer
              ? 0.86
              : 0.58 + 0.42 * Math.min(1, ao / (1 - 0.58 * wear)));
        r = 0.668 * body;
        g = 0.48 * body;
        bv = 0.335 * body;
      } else {
        const green = A * tint[ia + 1] + B * tint[ib + 1] + C * tint[ic + 1];
        const blue = A * tint[ia + 2] + B * tint[ib + 2] + C * tint[ic + 2];
        let foil = (lacquer ? 0.089 : 0.12 + 0.88 * ao) * tarnish * gloss;
        if (!scan) {
          const x = (Math.abs(A * p[ia] + B * p[ib] + C * p[ic]) - 0.185) / 0.151;
          const y = (A * p[ia + 1] + B * p[ib + 1] + C * p[ic + 1] - 4.326) / 0.134;
          if (x * x + y * y < 6 && A * p[ia + 2] + B * p[ib + 2] + C * p[ic + 2] > 0.4)
            foil *= 1 - 0.57 * Math.exp(-(x * x + y * y));
        }
        const diffuse = (1 - gloss) * (0.58 + 0.42 * Math.min(1, light[k + 6]));
        const glow = lacquer ? light[k + 7] : 0;
        const side = 3 * (k >> 3);
        const stain = scan ? 1 : Math.min(1, Math.max(0, (green / Math.max(0.004, red) - 0.17) / 0.24));
        const pigment = 1 - stain * stain * (3 - 2 * stain);
        r =
          red * (light[k] + 0.155 * diffuse) * (1 - 0.63 * loss) +
          foil *
            (1 - 0.77 * loss) *
            (1 - 0.3 * pigment) *
            (light[k + 3] + (scan ? 0 : reflection[side])) +
          0.014 * glow;
        g =
          green * (light[k + 1] + 0.123 * diffuse) * (1 - 0.775 * loss) +
          foil *
            (1 - 0.84 * loss) *
            (1 - 0.72 * pigment) *
            (light[k + 4] + (scan ? 0 : reflection[side + 1])) +
          0.016 * glow;
        bv =
          blue * (light[k + 2] + 0.109 * diffuse) * (1 - 0.835 * loss) +
          foil *
            (1 - 0.895 * loss) *
            (1 - 0.81 * pigment) *
            (light[k + 5] + (scan ? 0 : reflection[side + 2])) +
          0.023 * glow;
      }
      if (!clay && !scan) {
        // Protect reds and mineral pigments from the spill of specular gold.
        const sat = Math.max(0, Math.min(1, gloss * 1.37 - 0.29));
        const luma = 0.305 * r + 0.577 * g + 0.118 * bv;
        const pigment = (1 - sat) * 0.235;
        r = (r + (luma - r) * pigment) * 1.06;
        g = (g + (luma - g) * pigment) * (0.979 - 0.045 * sat);
        bv = (bv + (luma - bv) * pigment) * (0.965 - 0.179 * sat);
      }
      const j = pos * 4;
      pixels[j] = srgb[Math.min(4095, r * gain) | 0];
      pixels[j + 1] = srgb[Math.min(4095, g * gain) | 0];
      pixels[j + 2] = srgb[Math.min(4095, bv * gain) | 0];
      pixels[j + 3] = 255;
    }
  }
}
