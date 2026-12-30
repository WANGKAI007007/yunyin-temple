// All coordinates are in a 120-unit square. Reusing an illustration in a
// second part of the checkout must not alias the first one's paint servers.
let serial = 0;
export function art(i) {
  const prefix = 'yy-art-' + ++serial + '-';
  let defs = '',
    s = '';
  const paint = (k) => (k[0] === '@' ? 'url(#' + prefix + k.slice(1) + ')' : k);
  const grad = (id, colors, axis = 'x') => {
    const r = axis === 'r',
      tag = r ? 'radialGradient' : 'linearGradient';
    defs +=
      '<' +
      tag +
      ' id="' +
      prefix +
      id +
      '" ' +
      (r ? '' : axis === 'x' ? 'x1="0" x2="1" y1="0" y2="0"' : 'x1="0" x2="0" y1="0" y2="1"') +
      '>';
    const stops = colors.split(' ');
    stops.forEach((a, j) => {
      let [color, opacity = 1, offset = j / (stops.length - 1)] = a.split('/');
      defs +=
        '<stop offset="' + offset + '" stop-color="#' + color + '" stop-opacity="' + opacity + '"/>';
    });
    defs += '</' + tag + '>';
  };
  const p = (d, c, b = 'none', w = 0.8, o = 1) =>
    (s +=
      '<path d="' +
      d +
      '" fill="' +
      paint(c) +
      '" stroke="' +
      paint(b) +
      '" stroke-width="' +
      w +
      '" opacity="' +
      o +
      '"/>');
  const l = (d, b, w = 1, o = 1) => p(d, 'none', b, w, o);
  const e = (x, y, a, b, c, o = 1) =>
    (s +=
      '<ellipse cx="' +
      x +
      '" cy="' +
      y +
      '" rx="' +
      a +
      '" ry="' +
      b +
      '" fill="' +
      paint(c) +
      '" opacity="' +
      o +
      '"/>');
  const g = (t, f) => {
    s += '<g transform="' + t + '">';
    f();
    s += '</g>';
  };
  const sides = (f) => {
    f();
    g('translate(120 0) scale(-1 1)', f);
  };
  grad('metal', '5a2d15 9e592c f4c672 fff1b7 d59a48 ab6129 6e3719 e8ae51 7f4521');
  grad('rim', 'b76c31 fff2bf edae50 d4923f ffe1a2');
  grad('bronze', '261710 54321a a76730 77401e 3b241b 271812 693714');
  grad('shadow', '0e0301/.96 0c0402/.76 100603/.33 100500/0', 'r');
  grad('shine', 'fffae0 ffd780/.87 fda143/.3 ff8017/0', 'r');
  grad('aura', 'fff6b1/.97 ffe27b/.77 ffa828/.42 f97217/.17 ff6800/0', 'r');
  e(60, 108, 48, 7, '@shadow');
  if (i === 0) {
    grad('alloy', '30221a 554126 78734d 4a503a 30382c 2f261d 574123 3d2716');
    grad('wash', '1e130f/.66 774e18/.05 fedc87/.09 180c05/.5 0a0603/.8', 'y');
    grad('smoke', 'ffeccc/0 ffeacf/.36 f6e9d9/.63 ffe9bf/.22', 'y');
    grad('coal', 'fff7c4 ffa247 e8300f b52005/0', 'r');
    grad('ash', '573524 8d7050 c09f79 a37e55', 'y');
    sides(() => {
      p('M29 90Q32 96 28 104L26 106Q26 110 33 109Q38 109 38 106L43 95Z', '@metal', '#592b16', 1);
      p('M29 95Q39 102 41 96L38 102L29 101Z', '@bronze');
      l('M27 106L37 107M30 101L38 102', '@rim', 1.45);
      p(
        'M32 65C25 65 26 54 19 53C14 52 14 56 8 57Q4 60 9 64Q15 64 14 69C14 78 22 79 20 85Q21 89 26 86L29 80Q23 77 21 71C19 65 20 62 17 60Q21 58 23 65L27 71Z',
        '@metal',
        '@rim',
        1.05
      );
      l('M11 60C23 63 11 72 25 81M15 57Q22 53 25 63', '#623210', 1.5);
      e(15, 57, 1.5, 1.2, '#fff6b8');
    });
    p('M28 65Q29 71 23 78Q17 89 34 97Q60 108 86 97Q103 89 97 78Q91 71 92 65Z', '@alloy', '@rim', 0.85);
    p('M28 65Q29 71 23 78Q17 89 34 97Q60 108 86 97Q103 89 97 78Q91 71 92 65Z', '@wash');
    e(60, 65, 35.8, 8.25, '@metal');
    e(60, 64.3, 33.5, 6.65, '#583518');
    e(60, 64.6, 31.9, 5.8, '@ash');
    for (let j = 0; j < 63; j++) {
      let t = j * 2.4,
        r = Math.sqrt(j / 64);
      e(
        60 + 30 * r * Math.cos(t),
        64.8 + 5 * r * Math.sin(t),
        0.3 + (j % 4) * 0.16,
        0.28,
        j % 3 ? '#e5c39a' : '#593617',
        0.58
      );
    }
    for (let j = -1; j <= 1; j++) {
      g('translate(' + (60 + j * 6) + ' ' + (65 + Math.abs(j) * 0.5) + ') rotate(' + j * 6 + ')', () => {
        const y = j === 0 ? -45 : -38;
        e(0, 0, 2.9, 1.03, '#473322', 0.94);
        l('M0 0V' + y, '#732d13', 2.62);
        l('M-.33 0V' + y, '#ffbd64', 1.29);
        l('M0 0V-11', '#c73717', 2.38);
        l('M-.45 0V-11', '#ff8750', 0.64);
        g('translate(0 ' + y + ')', () => {
          l('M0 0C-4 -7 7 -9 1 -15Q-2 -19 0 -23', '@smoke', 1.4);
          l('M0 0Q3 -4 3 -7C4 -13 -8 -13 -6 -19', '@smoke', 0.64, 0.8);
          l('M0 3V-.5', '#cdb398', 2.4);
          e(0, 0, 10, 10, '@aura', 0.63);
          e(0, 0, 3, 3.7, '@coal');
          e(0, -0.3, 1.06, 1.25, '#fff8bf');
        });
      });
    }
    l('M25 64C27 75 93 75 95 64', '@rim', 2.65);
    l('M26 72Q60 82 94 72M24 76Q60 86 96 76', '@metal', 1.74);
    l('M25 91Q60 104 95 91M32 96Q60 107 88 96', '@rim', 1.27);
    for (let j = -4; j <= 4; j++) {
      g(
        'translate(' +
          (60 + j * 7.9) +
          ' ' +
          (88 - j * j * 0.27) +
          ') rotate(' +
          -j * 4 +
          ') scale(' +
          (1 - j * j * 0.022) +
          ' 1)',
        () => {
          p('M-4 4Q-6 -2 -1 0Q-3 -3 0 -6Q3 -3 1 0Q6 -2 4 4Q0 7 -4 4Z', '@bronze', '@rim', 0.82);
          p('M-1.5 3L0 -2L1.5 3L0 5Z', '@metal');
          e(0, -10, 1.1, 0.77, '@rim');
        }
      );
    }
    e(36, 72, 8, 2.4, '@shine', 0.69);
  } else if (i === 1) {
    grad('fire', 'fd7821 ffb931 fffcc2 fffcd9 f27f0a', 'y');
    grad('rose', 'fff4b8 ffc15c fa5337 d72125 701619', 'y');
    grad('shell', 'ffd887 ff8662 e23932 862020 4b1816', 'y');
    grad('ruby', 'f8a135 f76348 a91a20 651418', 'y');
    e(60, 41, 59, 52, '@aura', 0.52);
    p(
      'M32 103Q33 99 43 96Q57 92 53 78H67Q63 92 77 96Q87 99 88 103V106Q59 113 32 106Z',
      '@metal',
      '#a05926',
      1
    );
    e(60, 103, 28, 4.75, '@metal');
    e(60, 102, 25, 3.65, '@bronze');
    p('M38 101Q57 96 55 82H65Q63 96 82 101Q60 107 38 101Z', '@metal');
    l('M32 104Q60 112 88 104M42 99Q60 104 78 99M54 91Q60 93 66 91', '@rim', 1.25);
    e(60, 84, 11, 5, '@metal');
    e(60, 80, 13, 3, '@bronze');
    p('M29 69L45 81Q60 85 75 81L91 69Z', '@metal', '@rim');
    e(60, 79, 17, 3.2, '@metal');
    l('M42 78Q60 83 78 78', '@rim', 1.3);
    sides(() => {
      p('M56 66Q32 64 20 36Q42 37 54 53Z', '@ruby', '#ffd478', 1.28);
      p('M61 63Q34 54 37 29Q58 38 61 50Z', '@rose', '#ffdf81', 1.28);
      p('M60 63Q40 51 49 35Q60 40 60 53Z', '@rose', '#ffe387', 1);
    });
    e(60, 53, 29, 7.35, '@metal');
    e(60, 52, 27, 5.56, '#d95a17');
    e(60, 52, 21, 3.85, '#ffb435');
    e(60, 52, 13, 2.76, '#fff490');
    e(60, 34, 40, 42, '@aura');
    e(60, 40, 31, 34, '@aura');
    p('M60 51C40 44 58 30 65 10Q68 5 65 2C78 16 62 20 70 33Q79 46 60 51Z', '@fire');
    p('M60 50C49 45 62 34 63 23C60 35 76 43 60 50Z', '#fffde0');
    l('M60 53Q58 49 60 44', '#653019', 1.65);
    e(60, 42, 9, 10, '@shine', 0.73);
    sides(() => {
      p('M50 74Q20 76 8 47Q27 48 42 57Z', '@shell', '@rim', 1.3);
      p('M57 77Q24 77 21 45Q42 48 53 63Z', '@rose', '@rim', 1.13);
      l('M26 51Q31 67 44 71', '#fff4a9', 0.83, 0.64);
      p('M60 78Q39 78 35 47Q57 54 60 71Z', '@shell', '@rim', 1.35);
      l('M39 53Q41 66 51 72', '#ffcc8b', 0.9, 0.85);
    });
    p('M60 79Q37 70 60 51Q83 70 60 79Z', '@rose', '@rim', 1.56);
    p('M60 76Q45 68 60 56Q75 68 60 76Z', '@ruby', '#ffd384', 0.7);
    l('M60 57Q52 66 60 75', '#fff6ab', 1.54, 0.84);
    e(59, 56, 9, 7, '@shine', 0.72);
    e(46, 80, 6.5, 2.3, '@shine', 0.76);
  } else {
    grad('jade', '11322f 24635e 7ec2ac bdebd8 6aab9c 407d78 194841 447e6e');
    grad('glaze', '164a42/.47 2c5c48/0 163330/.13 122c2b/.83', 'y');
    grad('leaf', '9cae5b 688949 34643d 114c35', 'y');
    grad('petal', 'ef557f f49cae ffdcd7 ffe8cd f58b8c', 'y');
    grad('face', 'fff6ec ffd0d3 f78a9e e55780 b83059', 'y');
    function leaf(x, y, a, k) {
      g('translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + k + ')', () => {
        p(
          'M0 20C-8 13 -18 8 -17 -4Q-17 -12 -9 -13Q-5 -18 1 -13Q9 -15 12 -8C19 0 14 11 0 20Z',
          '@leaf',
          '#bec579',
          0.68
        );
        l(
          'M0 20Q-3 1 1 -13M0 20Q-3 6 -13 -9M0 20Q-7 7 -16 3M0 20Q4 2 11 -7M0 20Q9 6 14 5',
          '#dfdc89',
          0.77,
          0.61
        );
      });
    }
    e(60, 69, 14, 3, '@metal');
    e(60, 69, 12, 1.72, '#133e2d');
    l('M59 73Q57 56 39 33M65 72Q68 54 92 22M54 72L26 48M62 71L80 48M55 69Q30 65 16 56', '#5e8a48', 2);
    leaf(62, 30, 24, 1.08);
    leaf(24, 44, -54, 0.92);
    leaf(89, 44, 52, 1.07);
    g('translate(89 25) rotate(26)', () => {
      p('M0 -19C-11 -6 -9 7 0 7C10 7 11 -7 0 -19Z', '@petal', '#ff909d', 0.65);
      p('M0 8Q-8 4 -6 -12Q-2 -3 4 4Q10 1 7 -8Q12 6 0 8Z', '@face');
      p('M-6 4L0 10L7 5L1 7Z', '@leaf');
    });
    leaf(36, 58, -69, 0.86);
    leaf(80, 57, 64, 0.86);
    function flower(x, y, k, theta) {
      g('translate(' + x + ' ' + y + ') rotate(' + theta + ') scale(' + k + ')', () => {
        for (let a of [0, -26, 26, -51, 51, -76, 76]) {
          g('rotate(' + a + ')', () => {
            p('M0 1C-12 -7 -9 -18 0 -34C9 -19 12 -7 0 1Z', '@petal', '#f8768e', 0.8);
            l('M0 -33Q4 -17 0 -4', '#fff7de', 1, 0.64);
          });
        }
        e(0, -5, 12, 5.5, '#ffb339');
        e(0, -6, 8, 3, '#ffdb69');
        for (let j = -5; j <= 5; j++)
          e(j * 2, -8 + Math.cos(j * 2) * 2, 1.17, 1.61, j % 2 ? '#fc9139' : '#fff8bb');
        for (let a of [-75, 75, -46, 46, 0]) {
          g('translate(0 6) rotate(' + a + ')', () => {
            p('M0 0Q-13 -6 0 -22Q13 -6 0 0Z', '@face', '#ffe3dc', 0.74);
            l('M0 -21Q3 -9 0 0', '#df4770', 0.77, 0.61);
          });
        }
      });
    }
    flower(75, 50, 0.73, 22);
    flower(41, 39, 0.97, -14);
    p(
      'M46 69Q52 76 44 82Q34 90 48 104L47 108Q60 111 73 108L72 104Q86 90 76 82Q68 76 74 69Q60 73 46 69Z',
      '@jade',
      '@rim',
      0.91
    );
    p(
      'M46 69Q52 76 44 82Q34 90 48 104L47 108Q60 111 73 108L72 104Q86 90 76 82Q68 76 74 69Q60 73 46 69Z',
      '@glaze'
    );
    for (let j = -2; j <= 2; j++)
      g(
        'translate(' +
          (60 + j * 6) +
          ' ' +
          (98 - j * j * 0.5) +
          ') scale(' +
          (1 - 0.068 * j * j) +
          ' 1)',
        () => {
          p('M0 0Q-6 -4 0 -11Q6 -4 0 0Z', '#245953', '@rim', 0.67, 0.88);
          e(0, -4, 1, 2.5, '#f4d79d', 0.85);
        }
      );
    l(
      'M46 69Q60 73 74 69M48 76Q60 79 72 76M44 82Q60 86 76 82M46 102Q60 106 74 102M47 107Q60 110 73 107',
      '@rim',
      1.45
    );
    e(52, 87, 6, 7, '@shine', 0.36);
    e(51, 86, 1.7, 3.1, '#f3ffef', 0.66);
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 120 120" stroke="none" stroke-linejoin="round" stroke-linecap="round" fill="none"><defs>' +
    defs +
    '</defs><g stroke="none">' +
    s +
    '</g></svg>'
  );
}
