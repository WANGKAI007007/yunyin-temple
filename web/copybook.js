// Text and variable-width tracing adapted from Kongshan (MIT), d27c082,
// src/data/content.ts and src/ui/ui.ts. Copyright (c) 2026 Kongshan contributors.
// Xuanzang's Heart Sutra, in the simplified characters of that edition.
// The line breaks below are for reading. The practice sheet uses five cells per line.
export const text = [
  '观自在菩萨，行深般若波罗蜜多时，照见五蕴皆空，度一切苦厄。',
  '舍利子，色不异空，空不异色，色即是空，空即是色，受想行识，亦复如是。',
  '舍利子，是诸法空相，不生不灭，不垢不净，不增不减。',
  '是故空中无色，无受想行识，无眼耳鼻舌身意，无色声香味触法。',
  '无眼界，乃至无意识界。无无明，亦无无明尽，乃至无老死，亦无老死尽。',
  '无苦集灭道，无智亦无得。以无所得故，菩提萨埵。',
  '依般若波罗蜜多故，心无挂碍；无挂碍故，无有恐怖，远离颠倒梦想，究竟涅槃。',
  '三世诸佛，依般若波罗蜜多故，得阿耨多罗三藐三菩提。',
  '故知般若波罗蜜多，是大神咒，是大明咒，是无上咒，是无等等咒，能除一切苦，真实不虚。',
  '故说般若波罗蜜多咒，即说咒曰：揭谛揭谛，波罗揭谛，波罗僧揭谛，菩提萨婆诃。',
].join('').replace(/[，。：；、]/g, '');

const ui = {
  'zh-Hans': {
    credit: '唐 · 玄奘译', line: '选行', row: (n) => '第 ' + n + ' 行',
    undo: '撤笔', clear: '清字', next: '下一字', finish: '回向', save: '保存 PNG',
    hint: '沿淡字描写，轻点上方汉字即可换字。', ink: '描写',
    rowDone: '此行已写完，可继续下一行。', done: '全卷抄毕，愿一切众生安乐。',
    local: '笔迹只在本页保留，刷新前可保存。', fail: '图片生成失败，请重试。',
  },
  'zh-Hant': {
    credit: '唐 · 玄奘譯', line: '選行', row: (n) => '第 ' + n + ' 行',
    undo: '撤筆', clear: '清字', next: '下一字', finish: '迴向', save: '儲存 PNG',
    hint: '沿淡字描寫，輕點上方漢字即可換字。', ink: '描寫',
    rowDone: '此行已寫完，可繼續下一行。', done: '全卷抄畢，願一切眾生安樂。',
    local: '筆跡只在本頁保留，重新整理前可儲存。', fail: '無法產生圖片，請重試。',
  },
  en: {
    credit: 'Xuanzang', line: 'Choose line', row: (n) => 'Line ' + n,
    undo: 'Undo', clear: 'Clear', next: 'Next', finish: 'Dedicate', save: 'Save PNG',
    hint: 'Trace the pale character. Tap a character above to switch.', ink: 'Trace',
    rowDone: 'Line complete. Continue at your own pace.', done: 'Sutra complete. May all beings be at peace.',
    local: 'Save before reloading. Strokes stay on this page only.', fail: 'Could not create an image. Try again.',
  },
  ja: {
    credit: '唐・玄奘訳', line: '行を選ぶ', row: (n) => n + ' 行目',
    undo: '一画戻す', clear: '消す', next: '次の字', finish: '回向', save: 'PNG 保存',
    hint: '薄い文字をなぞります。上の文字を選ぶと切り替わります。', ink: 'なぞる文字',
    rowDone: '一行書き終えました。次の行へ進めます。', done: '写経を終えました。すべての命が安らかでありますように。',
    local: '筆跡はこのページ内だけに残ります。再読み込み前に保存してください。', fail: '画像を作成できません。もう一度お試しください。',
  },
  th: {
    credit: 'พระถังซัมจั๋ง', line: 'เลือกบรรทัด', row: (n) => 'บรรทัด ' + n,
    undo: 'ย้อน', clear: 'ลบ', next: 'ตัวถัดไป', finish: 'อุทิศบุญ', save: 'บันทึก PNG',
    hint: 'เขียนตามตัวอักษรสีจาง แตะตัวอักษรด้านบนเพื่อเปลี่ยน', ink: 'เขียนตาม',
    rowDone: 'เขียนครบหนึ่งบรรทัดแล้ว ไปบรรทัดต่อไปได้', done: 'คัดพระสูตรจบแล้ว ขอให้สรรพสัตว์มีความสุข',
    local: 'ลายมืออยู่ในหน้านี้เท่านั้น โปรดบันทึกก่อนโหลดใหม่', fail: 'สร้างภาพไม่สำเร็จ โปรดลองอีกครั้ง',
  },
};

// No storage, remote calls or shared-room messages. Mounted tabs share only this page's memory.
const cells = Array.from(text, () => []);
const perLine = 5;
const lineCount = text.length / perLine;
const lineOf = (index) => Math.floor(index / perLine);
const part = (line) => cells.slice(line * perLine, (line + 1) * perLine);
const font = '"Kaiti SC", KaiTi, STKaiti, "Songti SC", "Noto Serif CJK SC", SimSun, serif';
let position = 0;

// Progress means pen travel on the sheet, not a judgment of the handwriting.
// An accidental tap or flipping through pages never marks a character as written.
function written(strokes) {
  return strokes.reduce((sum, s) => sum + s.travel, 0) >= 0.19;
}

function mark(ctx, a, b, size) {
  ctx.fillStyle = ctx.strokeStyle = '#342619';
  ctx.lineCap = 'round';
  ctx.lineWidth = size * b.w;
  ctx.beginPath();
  if (!a) {
    ctx.arc(size * b.x, size * b.y, ctx.lineWidth / 2, 0, 2 * Math.PI);
    ctx.fill();
  } else {
    ctx.moveTo(size * a.x, size * a.y);
    ctx.lineTo(size * b.x, size * b.y);
    ctx.stroke();
  }
}

function replay(ctx, strokes, size) {
  for (const { points } of strokes)
    points.forEach((p, i) => mark(ctx, points[i - 1], p, size));
}

// A single local sheet includes every line containing ink, in scripture order.
// Numbered lines and faint guides keep gaps visible in a partial copy.
function artwork() {
  const lines = Array.from({ length: lineCount }, (_, i) => i).filter((i) =>
    part(i).some((cell) => cell.length)
  );
  const columns = lines.length > 18 ? 4 : lines.length > 5 ? 2 : 1;
  const size = 400 / columns;
  const canvas = document.createElement('canvas');
  const w = canvas.width = 2280;
  const h = canvas.height = Math.ceil(lines.length / columns) * (size + 24) + 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbf2db';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#b58562';
  ctx.lineWidth = 3;
  for (const n of [38, 47]) ctx.strokeRect(n, n, w - 2 * n, h - 2 * n);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#413020';
  ctx.font = '74px ' + font;
  ctx.fillText('般若波罗蜜多心经', w / 2, 137);
  ctx.fillStyle = '#973e2a';
  ctx.font = '36px ' + font;
  ctx.fillText('唐 · 玄奘译', w / 2, 207);
  ctx.fillRect(w - 200, 94, 78, 122);
  ctx.fillStyle = '#fff4da';
  ctx.font = '48px ' + font;
  ctx.fillText('云', w - 161, 132);
  ctx.fillText('隐', w - 161, 178);
  lines.forEach((line, i) => {
    const x = 120 + (i % columns) * 2160 / columns;
    const y = 260 + Math.floor(i / columns) * (size + 24);
    ctx.fillStyle = '#925741';
    ctx.font = '26px Georgia, serif';
    ctx.fillText(String(line + 1), x - 28, y + size / 2);
    part(line).forEach((strokes, j) => {
      ctx.save();
      ctx.translate(x + j * size, y);
      ctx.strokeStyle = '#c8956c88';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, 0, size, size);
      ctx.beginPath();
      ctx.rect(0, 0, size, size);
      ctx.clip();
      if (!written(strokes)) {
        ctx.fillStyle = '#ccbda7';
        ctx.font = size * 0.76 + 'px ' + font;
        ctx.fillText(text[line * perLine + j], size / 2, size / 2);
      }
      replay(ctx, strokes, size);
      ctx.restore();
    });
  });
  return canvas;
}

export function mountCopybook(root, locale, back) {
  const t = Object.prototype.hasOwnProperty.call(ui, locale) ? ui[locale] : ui.en;
  const book = document.createElement('div');
  book.className = 'cb-book';
  book.innerHTML = [
    '<div class="cb-paper">',
    '<div class="cb-meta"><span class="cb-seal" lang="zh-Hant">心經</span>',
    '<span class="cb-credit">' + t.credit + '</span><span class="cb-count"></span>',
    '<label class="cb-picker"><span></span><select aria-label="' + t.line + '"></select></label></div>',
    '<div class="cb-line" lang="zh-Hans"></div>',
    '<div class="cb-square"><span lang="zh-Hans"></span><canvas width="900" height="900" tabindex="0"></canvas></div>',
    '<div class="cb-caption" role="status"></div>',
    '<div class="cb-tools"><button type="button" class="cb-undo">' + t.undo + '</button>',
    '<button type="button" class="cb-clear">' + t.clear + '</button>',
    '<button type="button" class="cb-next">' + t.next + '</button></div></div>',
    '<div class="cb-bottom"><span>' + t.local + '</span>',
    '<button type="button" class="cb-save"><svg aria-hidden="true" viewBox="0 0 24 24">',
    '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>' + t.save + '</button></div>',
  ].join('');
  root.replaceChildren(book);
  const get = (selector) => book.querySelector(selector);
  const canvas = get('canvas');
  const ctx = canvas.getContext('2d');
  const picker = get('select');
  const next = get('.cb-next');
  const undo = get('.cb-undo');
  const clear = get('.cb-clear');
  const save = get('.cb-save');
  const caption = get('.cb-caption');
  let active = null;
  let complete = false;
  const glyphs = Array.from({ length: perLine }, (_, j) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.onclick = () => select(lineOf(position) * perLine + j);
    get('.cb-line').append(b);
    return b;
  });
  for (let i = 0; i < lineCount; i++) {
    const start = i * perLine;
    picker.add(new Option(t.row(i + 1) + ' · ' + text.slice(start, start + perLine), i));
  }
  function update() {
    const line = lineOf(position);
    const count = cells.filter(written).length;
    complete = count === text.length;
    picker.value = String(line);
    get('.cb-picker span').textContent = t.row(line + 1);
    get('.cb-count').textContent = count + ' / ' + text.length;
    get('.cb-square span').textContent = text[position];
    canvas.setAttribute('aria-label', t.ink + ' ' + text[position]);
    glyphs.forEach((b, j) => {
      const index = line * perLine + j;
      b.textContent = text[index];
      b.setAttribute('aria-pressed', String(index === position));
      b.classList.toggle('cb-written', written(cells[index]));
    });
    caption.textContent = complete ? t.done : part(line).every(written) ? t.rowDone : t.hint;
    next.textContent = complete ? t.finish : t.next;
    undo.disabled = clear.disabled = cells[position].length === 0;
    save.disabled = !cells.some((cell) => cell.length);
  }
  function select(index) {
    release();
    position = (index + text.length) % text.length;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    replay(ctx, cells[position], canvas.width);
    update();
  }
  function point(event) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const { points } = active.stroke;
    const a = points[points.length - 1];
    const unit = (n) => Math.max(0, Math.min(1, n));
    const x = unit((event.clientX - r.left) / r.width);
    const y = unit((event.clientY - r.top) / r.height);
    const step = a ? Math.hypot(x - a.x, y - a.y) : 0;
    if (a && step < 0.0016) return;
    const pressure = event.pointerType === 'pen' && event.pressure ? event.pressure : 0.5;
    const target = (0.013 + pressure * 0.027) / (1 + 11 * step);
    const b = { x, y, w: a ? a.w * 0.55 + target * 0.45 : target };
    active.stroke.travel += step;
    points.push(b);
    mark(ctx, a, b, canvas.width);
  }
  function release(event) {
    if (!active || (event && active.id !== event.pointerId)) return;
    if (event?.type === 'pointerup') point(event);
    const id = active.id;
    active = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    update();
  }
  canvas.onpointerdown = (event) => {
    if (active || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    active = { id: event.pointerId, stroke: { points: [], travel: 0 } };
    cells[position].push(active.stroke);
    point(event);
  };
  canvas.onpointermove = (event) => {
    if (active?.id !== event.pointerId) return;
    const samples = event.getCoalescedEvents?.();
    if (samples?.length) samples.forEach(point);
    else point(event);
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release;
  picker.onchange = () => select(Number(picker.value) * perLine);
  undo.onclick = () => {
    cells[position].pop();
    select(position);
  };
  clear.onclick = () => {
    cells[position] = [];
    select(position);
  };
  next.onclick = () => {
    if (complete) return back();
    const first = cells.findIndex((cell) => !written(cell));
    select(position === text.length - 1 ? first : position + 1);
  };
  book.onkeydown = (event) => {
    if (event.target === picker || event.isComposing) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -perLine, ArrowDown: perLine }[event.key];
    if (step) select(position + step);
    else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') undo.click();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  save.onclick = () => {
    try {
      const sheet = artwork();
      sheet.toBlob((blob) => {
        if (!blob) {
          caption.textContent = t.fail;
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'Yunyin-Heart-Sutra.png';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }, 'image/png');
    } catch {
      caption.textContent = t.fail;
    }
  };
  select(position);
  return () => {
    release();
    book.remove();
  };
}
