import { route, worship, stations, trail, heightAt, clearLine } from './precinct.js';
const copy = {
  'zh-Hans': [
    '云桥|大雄宝殿|钟楼|莲池|全寺俯瞰|桥心|殿前|东山门|弥勒殿|雨花殿|鼓楼|隋梅庭院|药师殿|观音殿|藏经阁|后山禅院|前庭|竹径|东廊|天王殿前|药师殿前|观音殿前|经阁前',
    '全寺导览|上一站|下一站|沿路步行|直接前往|停下|入殿参拜|鸣钟|击鼓|赏梅|进山门|离开俯瞰|到达|已到访|关闭导览|选一处殿堂或庭院|全景模式 · 逐站游览|从山门进寺|沿路走向|入殿|返回寺院|山门东开，沿中轴入寺，绕过大殿由侧廊登山。|步行途中，轻点画面即可停下。',
    '石桥望殿|释迦牟尼佛 · 香灯花愿|聆听钟鸣|观莲听雨|俯看寺院|两岸观荷|大雄宝殿|石桥与黄墙|布袋弥勒 · 供果|四大天王 · 辨识法器|击鼓听音|古梅 · 赏花|药师佛 · 点七盏灯|白衣观音 · 供莲写愿|文殊菩萨 · 读经抄经|不空成就佛 · 静坐共修|弥勒殿前|沿石阶登山|转入后院|天王殿|琉璃灯前|观音殿|藏经阁',
  ],
  'zh-Hant': [
    '雲橋|大雄寶殿|鐘樓|蓮池|全寺俯瞰|橋心|殿前|東山門|彌勒殿|雨花殿|鼓樓|隋梅庭院|藥師殿|觀音殿|藏經閣|後山禪院|前庭|竹徑|東廊|天王殿前|藥師殿前|觀音殿前|經閣前',
    '全寺導覽|上一站|下一站|沿路步行|直接前往|停下|入殿參拜|鳴鐘|擊鼓|賞梅|進山門|離開俯瞰|到達|已到訪|關閉導覽|選一處殿堂或庭院|全景模式 · 逐站遊覽|從山門進寺|沿路走向|入殿|返回寺院|山門東開，沿中軸入寺，繞過大殿由側廊登山。|步行途中，輕點畫面即可停下。',
    '石橋望殿|釋迦牟尼佛 · 香燈花願|聆聽鐘鳴|觀蓮聽雨|俯看寺院|兩岸觀荷|大雄寶殿|石橋與黃牆|布袋彌勒 · 供果|四大天王 · 辨識法器|擊鼓聽音|古梅 · 賞花|藥師佛 · 點七盞燈|白衣觀音 · 供蓮寫願|文殊菩薩 · 讀經抄經|不空成就佛 · 靜坐共修|彌勒殿前|沿石階登山|轉入後院|天王殿|琉璃燈前|觀音殿|藏經閣',
  ],
  en: [
    'Bridge|Great Hall|Bell tower|Lotus pond|Bird’s eye|Crossing|Forecourt|East gate|Maitreya|Heavenly Kings|Drum tower|Plum court|Medicine Buddha|Guanyin|Sutra library|Hill retreat|Entry court|Bamboo steps|East walk|Kings court|Healing court|Lotus court|Library steps',
    'Temple map|Back|Next|Walk there|Go now|Stop|Pay respect|Ring bell|Drum|Plum tree|Enter|Go down|Arrived|Visited|Close map|Choose a destination|Panorama · Move by stop|Enter at the gate|Walking to|Enter hall|Return|Enter from the east. Beyond the Great Hall, follow the side path up the hill.|Tap the scene to stop walking.',
    'Stone bridge|Shakyamuni · Offerings|Ring the bell|Watch the lotus pond|Temple overview|Lotus views|Great Hall|The eastern gateway|Maitreya · Offer fruit|Four guardians · Match their emblems|Strike the drum|Visit the plum tree|Medicine Buddha · Light seven lamps|Guanyin · Offer a lotus|Manjushri · Read and trace|Amoghasiddhi · Sit together|Maitreya courtyard|Bamboo walk|East side path|Heavenly Kings|Medicine Buddha|Guanyin|Library',
  ],
  ja: [
    '雲橋|大雄宝殿|鐘楼|蓮池|全景|橋の上|前庭|東山門|弥勒殿|雨花殿|鼓楼|梅の庭|薬師殿|観音殿|蔵経閣|裏山の禅院|門前|竹の小道|東の回廊|天王殿前|薬師殿前|観音殿前|蔵経閣前',
    '境内案内|前へ|次へ|歩いて行く|すぐ移動|止まる|参拝|鐘をつく|太鼓|梅を見る|山門へ|下りる|到着|訪問済み|閉じる|行き先を選択|パノラマ · 順に移動|山門から入る|移動中|入る|戻る|東の山門から大雄宝殿へ進み、脇の道から山を登ります。|画面をタップして歩行を止めます。',
    '石橋|釈迦如来 · 供養|鐘をつく|蓮を眺める|境内全景|橋からの眺め|大雄宝殿|東の山門|布袋弥勒 · 果物を供える|四天王 · 持物を選ぶ|太鼓を打つ|古梅|薬師如来 · 七灯を灯す|白衣観音 · 蓮を供える|文殊菩薩 · 読経と写経|不空成就如来 · 坐禅|弥勒殿前|竹の道|回廊|天王殿|薬師殿|観音殿|蔵経閣',
  ],
  th: [
    'สะพาน|วิหารใหญ่|หอระฆัง|สระบัว|มุมสูง|กลางสะพาน|ลานหน้า|ประตูตะวันออก|พระศรีอริย์|ท้าวจตุโลกบาล|หอกลอง|สวนเหมย|พระไภษัชยคุรุ|กวนอิม|หอพระสูตร|ลานสมาธิ|ลานแรก|ทางไผ่|ระเบียง|ลานท้าวจตุโลกบาล|ลานยา|ลานบัว|หน้าหอ',
    'แผนผังวัด|ก่อนหน้า|ถัดไป|เดินไป|ไปทันที|หยุด|สักการะ|ตีระฆัง|ตีกลอง|ชมเหมย|เข้าวัด|ลง|ถึงแล้ว|เยี่ยมแล้ว|ปิด|เลือกสถานที่|พาโนรามา · ทีละจุด|เข้าจากประตู|เดินไป|เข้าวิหาร|กลับ|เข้าจากประตูตะวันออก เดินข้างวิหารใหญ่แล้วขึ้นเขา|แตะภาพเพื่อหยุดเดิน',
    'สะพานหิน|พระศากยมุนี · ถวายของ|ตีระฆัง|ชมบัว|มุมสูง|กลางสะพาน|วิหารใหญ่|ประตูตะวันออก|ถวายผลไม้|ท้าวจตุโลกบาล · จับคู่|ตีกลอง|ชมดอกเหมย|จุดตะเกียงเจ็ดดวง|ถวายบัวและอธิษฐาน|อ่านและคัดพระสูตร|นั่งสมาธิร่วมกัน|ลานแรก|ทางไผ่|ทางเดิน|วิหารท้าวจตุโลกบาล|วิหารยา|วิหารกวนอิม|หอพระสูตร',
  ],
};
export const guides = Object.fromEntries(
  Object.entries(copy).map(([tag, list]) => [tag, list.map((s) => s.split('|'))])
);
const $ = (id) => document.getElementById(id);
const pinLayout = [
  [15, 50, 8],
  [17, 81, 16],
  [13, 50, 23],
  [14, 18, 29],
  [12, 50, 39],
  [11, 82, 36],
  [18, 81, 51],
  [1, 50, 54],
  [2, 17, 53],
  [10, 83, 63],
  [3, 17, 67],
  [0, 50, 66],
  [9, 50, 77],
  [8, 50, 88],
  [7, 83, 91],
  [4, 17, 88],
];
export const actionAt = {
  7: 16,
  16: 8,
  19: 9,
  20: 12,
  21: 13,
  22: 14,
  6: 1,
  18: 12,
  17: 15,
  0: 1,
  3: 1,
  5: 1,
  4: 7,
};
export function atlas({ lang, live, walkEnabled = () => true, select, interrupt }) {
  const map = $('atlas'),
    surface = $('grounds'),
    previous = $('trail-prev'),
    next = $('trail-next'),
    title = $('station'),
    toggle = $('map-open');
  const visited = new Set();
  let chosen = 7,
    active = 7,
    running = false,
    words,
    where,
    description;
  const pins = pinLayout.map(([n, x, y]) => {
    const button = document.createElement('button');
    button.style.left = x + '%';
    button.style.top = y + '%';
    const symbol =
      {
        0: 'arch',
        2: 'gong',
        10: 'barrel',
        3: 'flower',
        4: 'hill',
        11: 'flower',
        17: 'hill',
        18: 'arch',
      }[n] || 'hall';
    button.innerHTML = '<svg aria-hidden="true"><use href="#' + symbol + '"/></svg><span></span>';
    button.onclick = () => focus(n);
    surface.append(button);
    return { button, n };
  });
  function focus(n) {
    chosen = n;
    $('target-name').textContent = where[n];
    $('target-text').textContent = description[n] + (visited.has(n) ? ' · ' + words[13] : '');
    for (const p of pins) p.button.setAttribute('aria-pressed', String(p.n === n));
    $('walk-there').hidden = !live() || !walkEnabled() || active === 4 || n === 4;
  }
  const neighbor = (dir) =>
    route[(Math.max(0, route.indexOf(active)) + dir + route.length) % route.length];
  function update(n, to = null) {
    active = n;
    running = to !== null;
    if (to === null && worship.includes(n)) visited.add(n);
    [where, words, description] = guides[lang()] || guides.en;
    title.textContent = where[running ? to : active];
    title.title = description[running ? to : active];
    $('map-caption').textContent = running ? where[active] + ' →' : words[0];
    toggle.setAttribute(
      'aria-label',
      running ? where[active] + ' · ' + words[18] + ' · ' + where[to] : words[0] + ' · ' + where[active]
    );
    previous.lastElementChild.textContent = words[1];
    next.lastElementChild.textContent = running ? words[5] : words[2];
    next.querySelector('use').setAttribute('href', running ? '#halt' : '#ahead');
    previous.title = where[neighbor(-1)];
    next.title = running ? words[5] : where[neighbor(1)];
    $('trail-label').textContent = live() ? words[21] : words[16];
    $('map-name').textContent = words[0];
    $('atlas-close').setAttribute('aria-label', words[14]);
    $('walk-there').textContent = words[3];
    $('jump-there').textContent = words[4];
    for (const p of pins) {
      p.button.lastElementChild.textContent = where[p.n];
      p.button.classList.toggle('visited', visited.has(p.n));
      p.button.setAttribute('aria-label', where[p.n] + (visited.has(p.n) ? ' · ' + words[13] : ''));
      p.button.setAttribute('aria-current', String(p.n === n));
    }
    return n === 1
      ? null
      : [2, 10, 11, 7, 4].includes(n)
        ? words[{ 2: 7, 10: 8, 11: 9, 7: 10, 4: 11 }[n]]
        : worship.includes(n)
          ? words[6]
          : n === 17 || n === 16 || n === 18 || n >= 19
            ? words[19]
            : null;
  }
  previous.onclick = () => {
    if (running) interrupt();
    else select(neighbor(-1), true);
  };
  next.onclick = () => {
    if (running) interrupt();
    else select(neighbor(1), true);
  };
  toggle.onclick = () => {
    if (running) interrupt();
    const suggested = { 7: 8, 8: 9, 9: 1, 1: 12, 12: 13, 13: 14, 14: 15, 15: 7, 2: 10, 10: 1, 11: 14 }[
      active
    ];
    focus(suggested ?? actionAt[active] ?? active);
    map.showModal();
  };
  $('walk-there').onclick = () => {
    map.close();
    select(chosen, true);
  };
  $('jump-there').onclick = () => {
    map.close();
    select(chosen, false);
  };
  $('atlas-close').onclick = () => map.close();
  map.onclick = (e) => {
    if (e.target === map) map.close();
  };
  return {
    update,
    get opened() {
      return map.open;
    },
    label: (i) => words[i],
    name: (i) => where[i],
  };
}
// The navigator moves in the same world as manual input. It never writes the
// camera through a wall. Only the viewpoint shortcut changes location instantly.
export function travel(c, index) {
  const [x, y, z, yaw, pitch] = stations[index];
  // Enter along the centre of the gate bridge, turn in the courtyard and
  // pass to the east of the Maitreya altar. The normal solver takes over if
  // any waypoint becomes obstructed or the visitor starts elsewhere.
  const gate = [[c.x, c.z], [2, 70], [0.6, 69.4], [0, 68], [0, 60.5],
    [0.6, 59.5], [2.95, 58.9], [3.4, 58], [3.4, 51.3], [3, 50.2], [0.5, 49], [0, 48], [x, z]];
  const path = index === 1 && c.x > 7 && Math.abs(c.z - 70) < 1.5 &&
    gate.slice(1).every((p, i) => clearLine(gate[i], p))
    ? gate.slice(1) : trail([c.x, c.z], [x, z]);
  if (!path.length) return null;
  let cursor = 0;
  return function advance(dt, pace = 5.35) {
    const aim = path[cursor];
    const desired = aim ? Math.atan2(aim[0] - c.x, c.z - aim[1]) : yaw;
    const gap = Math.atan2(Math.sin(desired - c.yaw), Math.cos(desired - c.yaw));
    c.yaw += gap * Math.min(1, dt * 5);
    c.pitch += ((aim ? 0.058 : pitch) - c.pitch) * Math.min(1, dt * 5);
    if (aim) {
      const distance = Math.hypot(c.x - aim[0], c.z - aim[1]);
      const speed = pace * Math.max(0.16, Math.cos(gap));
      const v = Math.min(1, (dt * speed) / Math.max(0.001, distance));
      c.x += (aim[0] - c.x) * v;
      c.z += (aim[1] - c.z) * v;
      c.y += (heightAt(c.x, c.z) + 1.77 - c.y) * Math.min(1, dt * 9);
      if (v === 1) cursor++;
    } else {
      c.y += (y - c.y) * Math.min(1, dt * 7);
      if (Math.abs(gap) < 0.025 && Math.abs(c.pitch - pitch) < 0.022) return true;
    }
    return false;
  };
}
