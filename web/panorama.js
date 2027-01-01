// CPU path for browsers without WebGL2. Perspective-correct sampling of six
// square renders, with bilinear reconstruction once the camera settles.
// Geometry-derived masks share the exact perspective of the static faces.
// They are immutable, so spinning the camera and switching back never build up tint.
export function weatherPixel(pixel, mask, season, night) {
  const a = mask & 255,
    roof = (mask >> 8) & 255,
    ground = (mask >> 16) & 255;
  if (season < 2 || (a < 14 && roof < 14 && ground < 14)) return pixel;
  const r = pixel & 255,
    g = (pixel >> 8) & 255,
    b = (pixel >> 16) & 255;
  const weight = night ? 0.48 : 1;
  let R = r,
    G = g,
    B = b;
  if (a > 13) {
    const l = r * 0.63 + g * 0.27 + b * 0.1;
    const k = Math.min(1, (a - 13) / 214);
    let x, y, z;
    if (season === 2) {
      x = l * 0.48;
      y = l * 0.74;
      z = l * 0.38;
    } else if (season === 3) {
      x = l * 1.18;
      y = l * (0.18 + (0.41 * g) / 214);
      z = l * 0.133;
    } else {
      x = l * 0.81 + weight * 35;
      y = l * 0.86 + weight * 41;
      z = l * 0.9 + weight * 49;
    }
    R += (x - r) * k;
    G += (y - g) * k;
    B += (z - b) * k;
  }
  if (season === 4) {
    const snow = Math.max(0, (Math.max(roof, ground * 0.56) - 13) / 245);
    R += (weight * 191 - R * 0.71) * snow;
    G += (weight * 201 - G * 0.71) * snow;
    B += (weight * 216 - B * 0.71) * snow;
  } else if (season === 2) {
    const rain = Math.max(0, (Math.max(roof * 0.42, ground) - 13) / 255);
    R += (weight * 10 - R * 0.22) * rain;
    G += (weight * 24 - G * 0.18) * rain;
    B += (weight * 35 - B * 0.15) * rain;
  }
  return 0xff000000 | (Math.min(255, B) << 16) | (Math.min(255, G) << 8) | Math.min(255, R);
}
// Extra samples from the *same* optical centre as the hall cube. Pitch
// the square toward the statue to spend pixels on the face, not the floor.
export const studyLens = { side: 2048, pitch: 0.29, fov: 35 };
const cs = Math.cos(studyLens.pitch),
  sn = Math.sin(studyLens.pitch);
const spread = Math.tan((studyLens.fov * Math.PI) / 360);
export function studyDepth(x, y, z, hasGifts) {
  if (z >= 0 || (hasGifts && y < -0.093 * z)) return 0;
  const depth = sn * y - cs * z;
  return Math.max(Math.abs(x), Math.abs(cs * y + sn * z)) < depth * spread ? depth : 0;
}

async function loadStudy(cube) {
  const photo = new Image();
  photo.src = cube.code === '11' ? 'study1.webp' : 'study0.webp';
  await photo.decode();
  const n = Math.min(
    photo.naturalWidth,
    cube.front < 1800 ? 960 : innerWidth < 600 ? 1536 : studyLens.side
  );
  const buf = document.createElement('canvas');
  buf.width = buf.height = n;
  const ctx = buf.getContext('2d', { alpha: false, willReadFrequently: true });
  ctx.drawImage(photo, 0, 0, n, n);
  const pixels = new Uint32Array(ctx.getImageData(0, 0, n, n).data.buffer);
  buf.width = buf.height = 1;
  return { pixels, n };
}

export function projection(container) {
  const display = document.createElement('canvas'),
    out = display.getContext('2d', { alpha: false });
  display.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(display);
  let timer, frame, current, busy;
  function paint(cube, c, drag) {
    if (cube.altar) cube.altar(c.gifts);
    const w = innerWidth,
      h = innerHeight;
    const d = Math.min(
      drag ? 1 : devicePixelRatio || 1,
      Math.sqrt((drag ? 312000 : 2090000) / (w * h))
    );
    const W = Math.max(1, Math.round(w * d)),
      H = Math.max(1, Math.round(h * d));
    if (display.width !== W || display.height !== H || !frame) {
      display.width = W;
      display.height = H;
      frame = out.createImageData(W, H);
    }
    const dst = new Uint32Array(frame.data.buffer);
    const patch = !drag && c.fov <= 51 && cube.study;
    const hasGifts = patch && c.gifts?.some((g) => g > 0);
    const masks = c.seasonIndex > 1 && cube.masks;
    const dark = cube.code?.slice(-1) === '1';
    const side = masks ? Math.sqrt(masks[0].length) : 0;
    const sinY = Math.sin(c.yaw),
      cosY = Math.cos(c.yaw),
      sinP = Math.sin(c.pitch),
      cosP = Math.cos(c.pitch);
    const rate = (Math.tan((c.fov * Math.PI) / 360) * 2) / H,
      incX = rate * cosY,
      incZ = rate * sinY;
    const edge = cube.size,
      half = edge / 2,
      data = cube.faces;
    const offset = (W * (1 - (c.shift || 0)) - 1) * 0.5;
    let i = 0;
    for (let row = 0; row < H; row++) {
      const b = (H * 0.5 - row - 0.5) * rate,
        along = cosP - b * sinP;
      const y = sinP + b * cosP,
        ay = Math.abs(y);
      let x = sinY * along - offset * incX,
        z = -cosY * along - offset * incZ;
      for (let col = 0; col < W; col++, x += incX, z += incZ) {
        const ax = Math.abs(x),
          az = Math.abs(z);
        let u, v, s, id;
        if (az >= ax && az >= ay) {
          id = z < 0 ? 0 : 2;
          u = z < 0 ? x : -x;
          v = -y;
          s = half / az;
        } else if (ax >= ay) {
          id = x > 0 ? 1 : 3;
          u = x > 0 ? z : -z;
          v = -y;
          s = half / ax;
        } else {
          id = y > 0 ? 4 : 5;
          u = x;
          v = y > 0 ? -z : z;
          s = half / ay;
        }
        let a = data[id],
          n = id === 0 ? cube.front : edge;
        const depth = patch && id === 0 && studyDepth(x, y, z, hasGifts);
        if (depth) {
          a = patch.pixels;
          n = patch.n;
          v = -(cs * y + sn * z);
          s = n / (2 * depth * spread);
        } else if (id === 0) s *= n / edge;
        const mid = n / 2,
          last = n - 1.001;
        const coverage = masks
          ? masks[id][
              Math.min(side - 1, (((mid + u * s) * side) / n) | 0) +
                Math.min(side - 1, (((mid + v * s) * side) / n) | 0) * side
            ]
          : 0;
        if (drag) {
          const raw =
            a[Math.min(n - 1, (mid + u * s) | 0) + Math.min(n - 1, (mid + v * s) | 0) * n];
          dst[i++] = coverage ? weatherPixel(raw, coverage, c.seasonIndex, dark) : raw;
          continue;
        }
        u = Math.max(0, Math.min(last, mid - 0.5 + u * s));
        v = Math.max(0, Math.min(last, mid - 0.5 + v * s));
        const ix = u | 0,
          iy = v | 0,
          o = ix + iy * n,
          fr = u - ix,
          ft = v - iy;
        const k = (1 - fr) * (1 - ft),
          l = fr * (1 - ft),
          m = (1 - fr) * ft,
          r = fr * ft;
        const p = a[o],
          q = a[o + 1],
          j = a[o + n],
          g = a[o + n + 1];
        const R = ((p & 255) * k + (q & 255) * l + (j & 255) * m + (g & 255) * r + 0.5) | 0;
        const G =
          ((p & 65280) * k + (q & 65280) * l + (j & 65280) * m + (g & 65280) * r + 128) & 65280;
        const B =
          ((p & 16711680) * k +
            (q & 16711680) * l +
            (j & 16711680) * m +
            (g & 16711680) * r +
            32768) &
          16711680;
        const raw = 0xff000000 | R | G | B;
        dst[i++] = coverage ? weatherPixel(raw, coverage, c.seasonIndex, dark) : raw;
      }
    }
    out.putImageData(frame, 0, 0);
  }
  return function update(cube, c, quick) {
    clearTimeout(timer);
    current = cube;
    busy = quick;
    paint(cube, c, quick);
    if (quick)
      timer = setTimeout(() => {
        busy = false;
        paint(cube, c, false);
      }, 130);
    // A network or decode failure leaves the ordinary panorama available.
    if (cube.altar && c.fov <= 51 && cube.study === undefined) {
      cube.study = null;
      loadStudy(cube)
        .then((tile) => {
          cube.study = tile;
          if (cube === current && !busy && c.fov <= 51) paint(cube, c, false);
        })
        .catch(() => {});
    }
  };
}
// The hall's two front renders share a camera. Cache just the six changing
// regions in both states so moving between steps doesn't decode another image.
function altarLayers(ctx, front, full, n) {
  const scale = (x) => Math.round((x * n) / 1536);
  const areas = [
    [1, 736, 704, 800, 868], // incense
    [2, 620, 788, 736, 940],
    [4, 800, 788, 916, 940], // left and right lamps
    [8, 448, 704, 620, 864],
    [8, 916, 704, 1088, 864], // flowers
    [16, 736, 928, 800, 1112], // wooden tag
  ].map(([bit, ...box]) => {
    const [x, y, right, bottom] = box.map(scale);
    return { bit, x, y, w: right - x, h: bottom - y };
  });
  for (const image of [front, full]) {
    ctx.drawImage(image, 0, 0, n, n);
    for (const a of areas) {
      a[image === front ? 'off' : 'on'] = new Uint32Array(
        ctx.getImageData(a.x, a.y, a.w, a.h).data.buffer
      );
    }
  }
  let shown = 0;
  return (face, gifts = []) => {
    const next =
      (gifts[0] > 0 ? 1 : 0) |
      ((gifts[1] & 3) << 1) |
      (gifts[2] > 0 ? 8 : 0) |
      (gifts[3] > 0 ? 16 : 0);
    if (next === shown) return;
    for (const { bit, x, y, w, h, on, off } of areas) {
      if (!((next ^ shown) & bit)) continue;
      const src = next & bit ? on : off;
      for (let j = 0; j < h; j++) face.set(src.subarray(j * w, (j + 1) * w), (y + j) * n + x);
    }
    shown = next;
  };
}
// Lantern glows are projected camera-facing quads. In the hall their
// occlusion can differ slightly between the side and zenith cameras.
// Interpolate just the additive glow at decode time, never the altar.
export function softenHallLanterns(faces, n) {
  const roof = faces[4];
  const width = Math.max(4, Math.round(n / 100));
  // Probe just beyond the front lip where the flare is no longer clipped.
  const sample = Math.max(2, Math.round(width * 0.33));
  const ramp = Float32Array.from(
    { length: width },
    (_, d) => 0.5 - 0.5 * Math.sin((Math.PI * 0.5 * d) / width)
  );
  const clamp = (v) => Math.min(255, Math.max(0, Math.round(v)));
  const tone = (pixel, delta) => {
    const r = clamp((pixel & 255) + delta),
      g = clamp(((pixel >> 8) & 255) + 0.42 * delta),
      b = clamp(((pixel >> 16) & 255) + 0.06 * delta);
    return (pixel & 0xff000000) | (b << 16) | (g << 8) | r;
  };
  // Distance from the bronze glow colour in the fragment shader, allowing
  // for small compression differences. Skip silhouettes and painted trim.
  const mismatch = (a, b, red) =>
    Math.max(
      Math.abs(((a >> 8) & 255) - ((b >> 8) & 255) - red * 0.42),
      Math.abs(((a >> 16) & 255) - ((b >> 16) & 255) - red * 0.06)
    );
  for (const right of [true, false]) {
    const wall = faces[right ? 1 : 3],
      step = right ? -1 : 1;
    // +X touches the right edge of +Y in reverse, -X touches its left edge.
    for (let i = Math.floor(n * 0.6); i < n; i++) {
      const x = right ? i : n - 1 - i,
        off = (n - 1 - i) * n + (right ? n - 1 : 0);
      const top = roof[off],
        bottom = wall[sample * n + x];
      const glow = (bottom & 255) - (top & 255);
      if (Math.abs(glow) < 5 || Math.abs(glow) > 93 || mismatch(bottom, top, glow) > 16) continue;
      // The roof and wall meet halfway. Compensate for the variable
      // occlusion at the lip, then fade back into each original face.
      for (let d = 0; d < width; d++) {
        const u = off + d * step,
          v = x + d * n;
        const upper = roof[u],
          lower = wall[v];
        const gain = (lower & 255) - (upper & 255);
        if (
          Math.abs((upper & 255) - (top & 255)) > 24 ||
          mismatch(lower, upper, gain) > 20 ||
          gain < Math.min(0, glow) - 17 ||
          gain > Math.max(0, glow) + 17
        )
          break;
        const half = glow * ramp[d];
        roof[u] = tone(upper, half);
        wall[v] =
          d === 0 ? roof[u] : tone(lower, -half + (glow - gain) * Math.min(1, 2.5 * ramp[d]));
      }
    }
  }
}

export async function loadPano(code) {
  const extra = code[0] === 'r',
    station = Number(code.slice(1, -1));
  const hall = code === '10' || code === '11',
    low = innerWidth < 580 && navigator.deviceMemory && navigator.deviceMemory < 4;
  const ids = [0, 1, 2, 3, 4, 5];
  if (hall) ids.push('0a');
  const maskPromise =
    hall || (extra && ![7, 11, 16, 17, 18, 19, 20, 21, 22].includes(station))
      ? null
      : Promise.all(
          ids.map(
            (i) =>
              new Promise((resolve, reject) => {
                const im = new Image();
                im.onload = () => resolve(im);
                im.onerror = reject;
                im.src = extra
                  ? 'route/m' + station + '-' + i + '.webp'
                  : 'masks/' + code[0] + i + '.webp';
              })
          )
        ).catch(() => null);
  const images = await Promise.all(
    ids.map(
      (i) =>
        new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = reject;
          im.src = (extra ? 'route/' : 'pano/') + code + i + '.webp';
        })
    )
  );
  const N = extra
    ? low
      ? 570
      : station === 9
        ? 1216
        : station === 7
          ? 984
          : 624
    : low
      ? 896
      : images[1].naturalWidth;
  const large = innerWidth >= 870 && (!navigator.deviceMemory || navigator.deviceMemory >= 4);
  const front = extra
    ? low
      ? 896
      : Math.min(images[0].naturalWidth, large ? 2048 : 1696)
    : hall
      ? Math.min(images[0].naturalWidth, low ? 1280 : large ? 3072 : 2048)
      : N;
  const buf = document.createElement('canvas');
  buf.width = buf.height = front;
  const ctx = buf.getContext('2d', { alpha: false, willReadFrequently: true });
  const layers = hall ? altarLayers(ctx, images[0], images.pop(), front) : null;
  const faces = images.map((im, i) => {
    const s = i === 0 ? front : N;
    if (i === 1 && front !== N) buf.width = buf.height = N;
    ctx.drawImage(im, 0, 0, s, s);
    return new Uint32Array(ctx.getImageData(0, 0, s, s).data.buffer);
  });
  if (hall) softenHallLanterns(faces, N);
  const planes = await maskPromise;
  const masks = planes?.map((im) => {
    const n = low ? 384 : im.naturalWidth;
    buf.width = buf.height = n;
    ctx.drawImage(im, 0, 0, n, n);
    return new Uint32Array(ctx.getImageData(0, 0, n, n).data.buffer);
  });
  buf.width = buf.height = 1;
  return { code, size: N, front, faces, masks, altar: layers?.bind(null, faces[0]) };
}
