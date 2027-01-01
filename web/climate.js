// Stable URL values. Index 5 is private to the offline material-mask pass.
export const skies = ['clear', 'spring', 'summer', 'autumn', 'winter'];
const labels = {
  'zh-Hans':
    '四时山色|晴日|春樱|夏雨|秋枫|冬雪|击鼓|此设备暂时无法播放声音|轻点右侧季节切换山色。上方可鸣钟、击鼓，打开环境音可听见夏雨。',
  'zh-Hant':
    '四時山色|晴日|春櫻|夏雨|秋楓|冬雪|擊鼓|此裝置暫時無法播放聲音|輕點右側季節切換山色。上方可鳴鐘、擊鼓，開啟環境音可聽見夏雨。',
  en: 'Seasons|Clear|Blossoms|Rain|Maples|Snow|Strike drum|Sound is unavailable on this device.|Change seasons on the right. Tap the bell or drum to play it. Turn on ambient sound to hear summer rain.',
  ja: '四季の風景|晴れ|春の桜|夏の雨|秋の紅葉|冬の雪|太鼓を打つ|音声を再生できません|右側で季節を選べます。上の鐘や太鼓を鳴らしたり、環境音をオンにして夏の雨音を聴いたりできます。',
  th: 'บรรยากาศ|ฟ้าใส|ซากุระ|ฝนพรำ|ใบไม้แดง|หิมะ|ตีกลอง|ไม่สามารถเล่นเสียงได้|เปลี่ยนฤดูกาลทางขวา แตะระฆังหรือกลองด้านบน เปิดเสียงบรรยากาศเพื่อฟังเสียงฝน',
};
export const skyText = Object.fromEntries(
  Object.entries(labels).map(([lang, line]) => [lang, line.split('|')])
);
export function initialSky(requested, saved) {
  return [requested, saved, 'spring'].find((it) => skies.includes(it));
}
const symbols = ['sun', 'flower', 'rainfall', 'maple', 'crystal'];
export function skyMenu(current, onChange) {
  const main = document.getElementById('season-switch');
  const list = document.getElementById('season-list');
  const wrap = document.getElementById('weather');
  let words = skyText.en;
  function open(show) {
    list.hidden = !show;
    main.setAttribute('aria-expanded', String(show));
  }
  function title(locale) {
    words = skyText[locale] || skyText.en;
    let i = skies.indexOf(current);
    main.querySelector('use').setAttribute('href', '#' + symbols[i]);
    main.querySelector('span').textContent = words[1 + i];
    main.title = words[0];
    main.setAttribute('aria-label', words[0] + ' · ' + words[i + 1]);
    list.setAttribute('aria-label', words[0]);
    wrap.dataset.sky = current;
    buttons.forEach((b, j) => {
      b.lastElementChild.textContent = words[j + 1];
      b.setAttribute('aria-pressed', String(j === i));
    });
  }
  let language = 'en';
  const buttons = skies.map((sky, i) => {
    const b = document.createElement('button');
    b.dataset.sky = sky;
    b.innerHTML = '<svg aria-hidden="true"><use href="#' + symbols[i] + '"/></svg><span></span>';
    b.onclick = () => {
      current = sky;
      open(false);
      title(language);
      onChange(sky);
      main.focus({ preventScroll: true });
    };
    list.append(b);
    return b;
  });
  main.onclick = () => open(list.hidden);
  document.addEventListener('pointerdown', (e) => {
    if (!wrap.contains(e.target)) open(false);
  });
  wrap.addEventListener('focusout', (e) => {
    if (!wrap.contains(e.relatedTarget)) open(false);
  });
  document.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'Escape') {
      open(false);
      main.focus({ preventScroll: true });
    }
    if (e.key.startsWith('Arrow') && wrap.contains(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      const step = /Up|Left/.test(e.key) ? -1 : 1;
      const idx = buttons.indexOf(document.activeElement);
      buttons[idx < 0 ? skies.indexOf(current) : (idx + 5 + step) % 5].focus();
    }
  });
  return {
    labels(locale) {
      language = locale;
      title(locale);
      return words;
    },
    close: () => open(false),
  };
}
