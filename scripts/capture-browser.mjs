import { archive, plan, masks } from './capture-plan.mjs';
import { extension } from './route-plan.mjs';

const $ = (id) => document.getElementById(id);
const say = (message) => {
  $('status').textContent = message;
};
const canvas = $('view');
let running = false;
let cancelled = false;
let output;
let renderer, gl;

async function init() {
  const { garden } = await import('../web/garden.js');
  const { useBakedShading } = await import('../web/scene-settings.js');
  gl = canvas.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) throw Error('需要 WebGL 2。请开启浏览器图形加速。');
  const limit = Math.min(
    ...gl.getParameter(gl.MAX_VIEWPORT_DIMS),
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    gl.getParameter(gl.MAX_TEXTURE_SIZE)
  );
  if (limit < 3072) throw Error('图形设备无法生成 3072 像素的正面图。');
  for (const [family, path] of [
    ['Temple', 'ma.ttf'],
    ['Plaques', 'plaques.otf'],
  ]) {
    const font = new FontFace(family, 'url(/web/' + path + ')');
    document.fonts.add(await font.load());
  }
  const icon = await fetch('/web/icon.bin');
  if (!icon.ok) throw Error('未能读取 icon.bin');
  const scan = await icon.arrayBuffer();
  let bounce = null;
  if (useBakedShading) {
    const response = await fetch('/web/bounce.bin');
    if (!response.ok) throw Error('未能读取 bounce.bin');
    bounce = new Uint8Array(await response.arrayBuffer());
  }
  let lightData;
  if (useBakedShading) {
    const res = await fetch('/web/light.bin');
    if (!res.ok) throw Error('未能读取 light.bin');
    lightData = new Uint8Array(await res.arrayBuffer());
  }
  return garden(canvas, gl, bounce, scan, lightData);
}

function encode(quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.type === 'image/webp') resolve(blob.arrayBuffer());
        else reject(Error('未能导出 WebP。请使用支持 WebP 编码的浏览器。'));
      },
      'image/webp',
      quality
    );
  });
}

async function capture(hallOnly) {
  if (running) return;
  running = true;
  cancelled = false;
  $('start').disabled = $('hall').disabled = true;
  $('cancel').disabled = false;
  $('save').hidden = true;
  if (output) URL.revokeObjectURL(output);
  say('准备模型及字体…');
  try {
    const { views } = await import('../web/positions.js');
    const jobs = plan(views).filter((job) => !hallOnly || job.id === 1);
    if (!hallOnly) jobs.push(...masks(views), ...extension());
    // Resize the WebGL framebuffer only once per resolution.
    jobs.sort((a, b) => a.side - b.side);
    const images = new Map();
    renderer ??= await init();
    $('meter').max = jobs.length;
    $('meter').value = 0;
    let lastSize = 0;
    for (const { name, side, camera, night } of jobs) {
      if (cancelled) break;
      say('正在渲染 ' + name + '　' + side + ' × ' + side);
      if (side !== lastSize) renderer.resize(side, side, true);
      lastSize = side;
      if (gl.drawingBufferWidth !== side || gl.drawingBufferHeight !== side)
        throw Error('图形缓冲区尺寸不符，请关闭其他图形应用后重试。');
      renderer.render(camera, 0, night, true);
      if (!renderer.valid()) throw Error('WebGL 渲染失败，请刷新此页后重试。');
      const quality =
        side === 3072 ? 0.89 : side === 624 ? 0.78 : side === 480 || side === 768 ? 0.92 : 0.86;
      images.set(name, new Uint8Array(await encode(quality)));
      $('meter').value = images.size;
    }
    if (cancelled) return say('已取消。未修改仓库文件。');
    if (images.size !== jobs.length) throw Error('导出数量不符，请检查视角编号。');
    output = URL.createObjectURL(archive(images));
    $('save').href = output;
    $('save').download = hallOnly ? 'yunyin-hall.zip' : 'yunyin-pano.zip';
    $('save').hidden = false;
    say('已生成 ' + images.size + ' 张图。下载后请先解压到临时目录核对。');
  } catch (error) {
    say('导出失败 · ' + error.message);
  } finally {
    running = false;
    $('start').disabled = $('hall').disabled = false;
    $('cancel').disabled = true;
  }
}

$('start').onclick = () => capture(false);
$('hall').onclick = () => capture(true);
$('cancel').onclick = () => {
  cancelled = true;
};
