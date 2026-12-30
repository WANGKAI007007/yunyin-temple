// CPU path for browsers without WebGL2. Perspective-correct sampling of six
// square renders, with bilinear reconstruction once the camera settles.
export function projection(container) {
  const display = document.createElement('canvas'),
    out = display.getContext('2d', { alpha: false });
  display.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(display);
  let timer, frame;
  function paint(cube, c, drag) {
    if (cube.altar) cube.altar(c.gifts);
    const w = innerWidth,
      h = innerHeight;
    const d = Math.min(drag ? 1 : devicePixelRatio || 1, Math.sqrt((drag ? 312000 : 2090000) / (w * h)));
    const W = Math.max(1, Math.round(w * d)),
      H = Math.max(1, Math.round(h * d));
    if (display.width !== W || display.height !== H || !frame) {
      display.width = W;
      display.height = H;
      frame = out.createImageData(W, H);
    }
    const dst = new Uint32Array(frame.data.buffer);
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
        const a = data[id],
          n = id === 0 ? cube.front : edge,
          mid = n / 2,
          last = n - 1.001;
        if (id === 0) s *= n / edge;
        if (drag) {
          dst[i++] = a[Math.min(n - 1, (mid + u * s) | 0) + Math.min(n - 1, (mid + v * s) | 0) * n];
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
        const G = ((p & 65280) * k + (q & 65280) * l + (j & 65280) * m + (g & 65280) * r + 128) & 65280;
        const B =
          ((p & 16711680) * k + (q & 16711680) * l + (j & 16711680) * m + (g & 16711680) * r + 32768) &
          16711680;
        dst[i++] = 0xff000000 | R | G | B;
      }
    }
    out.putImageData(frame, 0, 0);
  }
  return function update(cube, c, quick) {
    clearTimeout(timer);
    paint(cube, c, quick);
    if (quick) timer = setTimeout(() => paint(cube, c, false), 130);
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
      (gifts[0] > 0 ? 1 : 0) | ((gifts[1] & 3) << 1) | (gifts[2] > 0 ? 8 : 0) | (gifts[3] > 0 ? 16 : 0);
    if (next === shown) return;
    for (const { bit, x, y, w, h, on, off } of areas) {
      if (!((next ^ shown) & bit)) continue;
      const src = next & bit ? on : off;
      for (let j = 0; j < h; j++) face.set(src.subarray(j * w, (j + 1) * w), (y + j) * n + x);
    }
    shown = next;
  };
}
export async function loadPano(code) {
  const hall = code === '10' || code === '11',
    low = innerWidth < 580 && navigator.deviceMemory && navigator.deviceMemory < 4;
  const ids = [0, 1, 2, 3, 4, 5];
  if (hall) ids.push('0a');
  const images = await Promise.all(
    ids.map(
      (i) =>
        new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = reject;
          im.src = 'pano/' + code + i + '.webp';
        })
    )
  );
  const N = low ? 896 : images[1].naturalWidth;
  const large = innerWidth >= 870 && (!navigator.deviceMemory || navigator.deviceMemory >= 4);
  const front = hall ? Math.min(images[0].naturalWidth, low ? 1280 : large ? 3072 : 2048) : N;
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
  buf.width = buf.height = 1;
  return { code, size: N, front, faces, altar: layers?.bind(null, faces[0]) };
}
