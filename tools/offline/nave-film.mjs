// node tools/offline/nave-film.mjs ../film [preview]
// One continuous orbit around the seated figure, with its nimbus and lotus.
// Requires ffmpeg and ffprobe for video or ImageMagick for a contact sheet.
import { readFileSync, renameSync, mkdirSync, readdirSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
const web = new URL('../../web/', import.meta.url);
const T = await import(new URL('three.module.js', web));
const { cpu } = await import(new URL('bronze-cpu.js', web));
const { modelFor, applyStudyLight } = await import(new URL('ensemble.js', web));

const out = process.argv[2];
if (!out) throw Error('Specify an empty output directory');
mkdirSync(out, { recursive: true });
if (readdirSync(out).length) throw Error('Choose an empty directory');
const mode = process.argv[3] || 'full';
if (!['full', 'preview'].includes(mode)) throw Error('Use preview or full');
const W = 864,
  H = 1080,
  fps = 24,
  finalW = 720,
  finalH = 900;
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 60);
let pixels;
const ctx = {
  createImageData: (width, height) => ({
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  }),
  putImageData: ({ data }) => {
    pixels = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  },
};
const canvas = { clientWidth: W, clientHeight: H, getContext: () => ctx };
const bg = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const g = Math.exp(-4.1 * ((x / W - 0.4) ** 2 + (y / H - 0.34) ** 2));
    const i = (y * W + x) * 4;
    bg[i] = 17 + 45 * g;
    bg[i + 1] = 11 + 30 * g;
    bg[i + 2] = 10 + 17 * g;
    bg[i + 3] = 255;
  }

const ease = (p) => 0.5 - 0.5 * Math.cos(Math.PI * p);
const mix = (a, b, t) => a + (b - a) * t;
const zoom = (a, b, t) => a * Math.pow(b / a, t);
// Ease the lens on a logarithmic scale. Moving the pivot in proportion
// to the span keeps the forehead and chin in view without a vertical jump.
const clamp = (x) => Math.min(1, Math.max(x, 0));
const shots = [
  {
    key: 'shrine',
    frames: 288,
    review: [0, 48, 82, 110, 134, 160, 197, 226, 258, 287],
    at(p) {
      const t = p * 12,
        push = ease(clamp(t / 5.65));
      const turn = clamp((t - 4.35) / 7.65);
      const side = Math.sin(turn * Math.PI) ** 2;
      const settle = ease(clamp((t - 7.4) / 4.6));
      const span = zoom(6.98, 1.74, push) + 0.19 * side + 0.53 * settle;
      const travel = (6.98 - span) / (6.98 - 1.74);
      const angle = -0.951 * side;
      const pitch = mix(-0.119, -0.358, push) + 0.067 * side - 0.019 * settle;
      const focus = mix(3.055, 4.431, travel) - 0.048 * settle;
      return [angle, focus, mix(0.01, 0.205, push) - 0.03 * side, pitch, span];
    },
  },
];
const frames = shots.reduce((n, s) => n + s.frames, 0);
const tmp = join(out, 'encoding.mp4'),
  target = join(out, 'Yunyin-Beta22.mp4');
let encoder, exit;
if (mode === 'full') {
  encoder = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-nostdin',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-video_size',
      W + 'x' + H,
      '-framerate',
      String(fps),
      '-i',
      'pipe:0',
      '-an',
      '-vf',
      'scale=' + finalW + ':' + finalH + ':flags=lanczos:out_color_matrix=bt709,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-threads',
      '2',
      '-preset',
      'veryfast',
      '-crf',
      '15',
      '-g',
      '48',
      '-movflags',
      '+faststart',
      tmp,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] }
  );
  exit = once(encoder, 'close');
}
const checks = [];
try {
  for (const { key, frames: count, review, at } of shots) {
    const model = modelFor(key);
    const light = readFileSync(new URL('studio/' + key + '.ao.bin', web));
    if (!applyStudyLight(model, light)) throw Error('Stale baked illumination for ' + key);
    const draw = cpu(T, model, false, canvas);
    for (const f of mode === 'preview' ? review : Array.from({ length: count }, (_, f) => f)) {
      const [a, y, z, tilt, h] = at(f / (count - 1));
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.right = 0.4 * h;
      camera.left = -0.4 * h;
      camera.position.set(
        15 * Math.sin(a) * Math.cos(tilt),
        y + 15 * Math.sin(tilt),
        z + 15 * Math.cos(a) * Math.cos(tilt)
      );
      camera.lookAt(0, y, z);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      draw(camera, false, false, false);
      if (pixels.length !== W * H * 4) throw Error('Incorrect frame dimensions');
      for (let i = 0; i < pixels.length; i += 4)
        if (!pixels[i + 3]) {
          pixels[i] = bg[i];
          pixels[i + 1] = bg[i + 1];
          pixels[i + 2] = bg[i + 2];
          pixels[i + 3] = 255;
        }
      if (!encoder) {
        const name = join(out, key + '-' + f + '.jpg');
        checks.push(name);
        execFileSync(
          'convert',
          ['-size', W + 'x' + H, '-depth', '8', 'rgba:-', '-resize', '720x900', '-quality', '96', name],
          { input: pixels }
        );
      } else {
        // Respect backpressure before reusing the software renderer's pixel buffer.
        if (!encoder.stdin.write(pixels)) await once(encoder.stdin, 'drain');
      }
      if (f % 24 === 0 || f === count - 1 || !encoder) console.log(key, f + 1, '/', count);
    }
  }
} finally {
  if (encoder) encoder.stdin.end();
}
if (encoder) {
  const [code] = await exit;
  if (code !== 0) throw Error('ffmpeg failed: ' + code);
  const { streams } = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'stream=codec_type,codec_name,width,height,duration,avg_frame_rate,nb_frames,pix_fmt',
        '-of',
        'json',
        tmp,
      ],
      { encoding: 'utf8' }
    )
  );
  const [s] = streams;
  if (
    streams.length !== 1 ||
    s.codec_type !== 'video' ||
    s.codec_name !== 'h264' ||
    s.pix_fmt !== 'yuv420p' ||
    s.width !== finalW ||
    s.height !== finalH ||
    s.avg_frame_rate !== fps + '/1' ||
    Number(s.duration) !== frames / fps ||
    Number(s.nb_frames) !== frames
  )
    throw Error(JSON.stringify(streams));
  renameSync(tmp, target);
  console.log(target, s);
} else {
  execFileSync('montage', [
    ...checks,
    '-tile',
    '5x2',
    '-background',
    '#170f0b',
    '-geometry',
    '260x325+2+2',
    '-quality',
    '95',
    join(out, 'preview.jpg'),
  ]);
}
