// Coordinates: target x/y/z, minimum vertical span and minimum horizontal span.
// The viewer rewrites the light, never the provenance or the shape of the scans.
export const works = [
  {
    key: 'yunyin',
    name: ['释迦牟尼坐像', 'Seated Shakyamuni'],
    era: ['云隐寺 · 大雄宝殿', 'Yunyin · Main hall'],
    note: [
      '取意天台国清寺主尊。点「眉眼」近观垂眸，切换「素胎」和「侧光」，看眉弓如何转入鼻梁。',
      'Inspired by Guoqing Temple. Choose Eyes to see the lowered gaze. Try Clay with side lighting to follow the brow into the nose.',
    ],
    views: [
      [0, 4.405, 0.19, 1.66, 1.43],
      [0, 2.54, 0, 5.94, 4.96],
      [0, 2.148, 1.07, 1.07, 1.73],
      [0, 2.83, 0.57, 2.44, 2.93],
    ],
  },
  {
    key: '1973.85.a',
    size: [137483, 274993],
    name: ['漆金木雕坐佛', 'Gilded seated Buddha'],
    era: ['日本 · 平安时代 · 12 世纪', 'Japan · 12th century'],
    note: [
      '上眼睑向下覆住眼眸，鼻梁两侧平缓舒展。馆方指出左手为后配，佛尊身份尚不能确定。',
      'Observe the fullness of the upper lids and the soft planes beside the nose. The left hand is a later addition. The identification remains uncertain.',
    ],
    views: [
      [0, 0.836, -0.128, 0.402, 0.33],
      [0, 0.5, 0, 1.13, 0.98],
      [-0.164, 0.449, 0.083, 0.29, 0.22],
      [0, 0.42, 0.04, 0.57, 0.72],
    ],
  },
  {
    key: '1986.7',
    size: [75183, 150384],
    name: ['木雕释迦牟尼', 'Shakyamuni in wood'],
    era: ['日本 · 平安时代 · 约 900 年', 'Japan · c. 900'],
    note: [
      '原作以整木雕成。切换到素胎，观察左肩厚薄相间的衣纹，沿着手臂一直看到膝前。',
      'Carved from a single block of wood. Select Clay and follow the thick and thin folds over the shoulder, along the arm and across the lap.',
    ],
    views: [
      [0, 0.82, -0.18, 0.434, 0.365],
      [0, 0.5, 0, 1.13, 1.02],
      [-0.242, 0.49, 0.125, 0.32, 0.245],
      [0, 0.4, 0.02, 0.63, 0.8],
    ],
  },
  {
    key: '1993.108',
    size: [267078, 534028],
    name: ['释迦与弥勒造像碑', 'Shakyamuni and Maitreya'],
    era: ['中国 · 北齐 · 约 570 年代', 'China · Northern Qi · c. 570s'],
    note: [
      '原作为彩绘大理石。点「全身」，旋转半圈，从正面的释迦立像转到背面的思惟像，比较两面衣褶的刻法。',
      'Originally painted marble. Select Full and turn 180° from the standing figure to the pensive figure on the reverse. Compare the carving of the folds.',
    ],
    views: [
      [0.002, 0.645, -0.008, 0.184, 0.155],
      [0, 0.5, 0, 1.13, 0.693],
      [-0.066, 0.454, 0.03, 0.152, 0.134],
      [0, 0.402, 0.03, 0.378, 0.315],
    ],
  },
];
export function scanMesh(T, buffer, work) {
  const bytes = new DataView(buffer);
  const n = bytes.getUint32(0, true),
    faces = bytes.getUint32(4, true);
  if (n !== work.size[0] || faces !== work.size[1] || buffer.byteLength !== 8 + (n + faces) * 12)
    throw new Error('Truncated scan');
  const xyz = new Float32Array(buffer, 8, n * 3),
    idx = new Uint32Array(buffer, 8 + 12 * n, faces * 3);
  if (!xyz.every(Number.isFinite) || idx.some((i) => i >= n)) throw new Error('Malformed scan');
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(xyz, 3));
  g.setIndex(new T.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return new T.Group().add(new T.Mesh(g));
}
// The low preset looks up from the nave. Its pivot follows each face,
// including the much smaller figure in the stele. Pitch is in radians.
export const views = ['face', 'full', 'hands', 'robe', 'altar', 'eyes'];
export function framing(work, view) {
  if (view === 5 && work.eyes) return work.eyes.slice();
  work = work.original || work;
  const low = view === 4;
  const [x, y, z, h, w] = work.views[low || view === 5 ? 0 : view];
  if (view === 5) {
    // Stay centred on the brows as the subject changes. The projection
    // needs a pivot near the bridge because the head bows towards the nave.
    if (work === works[0]) return [0, 4.34, 0.628, 0.514, 0.837, -0.212];
    return [x, y - h * 0.052, z, h * 0.56, w * 0.75, -0.08];
  }
  const tilt = low ? -0.366 : view === 0 ? (work === works[0] ? -0.206 : -0.076) : view === 2 ? 0.11 : 0;
  return low ? [x, y - h * 0.049, z, h * 1.19, w * 1.19, tilt] : [x, y, z, h, w, tilt];
}

// Catalog entries are outbound links only. No third-party geometry is loaded.
export const ming = [
  [
    '晚明药师佛 · 旋转三维像',
    'Late Ming Medicine Buddha · 3D',
    '斯宾塞艺术博物馆 · 高 104 厘米。转到斜侧，看上眼睑的厚度、耳廓和鼻根。',
    'Spencer Museum of Art · 104 cm. Rotate to inspect the lids, ear rims and nasal bridge.',
    'https://sketchfab.com/models/514c31582d9944a59156b4ba214cb846/embed',
  ],
  [
    '同一尊药师佛 · 馆藏高清图',
    'Medicine Buddha · Detail photographs',
    '馆藏号 1928.1791 · 铜胎鎏金施彩。对照发际与面部，手势以国清寺为准。',
    'Spencer 1928.1791 · Gilded, painted bronze. Compare the hairline and face. The hand gesture differs.',
    'https://spencerart.ku.edu/art/collections-online/object/4334',
  ],
  [
    '正统款铜鎏金释迦牟尼佛 · 三维',
    'Zhengtong-mark Shakyamuni · 3D',
    '青海省博物馆 · 高 38 厘米。观察方圆面形和长耳。这尊右手说法，左手结定印。',
    'Qinghai Provincial Museum · 38 cm. Study the full cheeks and long ears. The right hand teaches, the left meditates.',
    'https://www.11dom.com/view-wPjbv9MoKGqglDORNKOVB61zdnAY2WaX',
  ],
  [
    '明代铜坐佛 · 三维',
    'Seated bronze · 3D',
    '上传者标注为圣巴巴拉艺术博物馆藏明代佛像。尺寸未核实，仅作侧面参考。',
    'Listed by the uploader as a Ming bronze at the Santa Barbara Museum of Art. Dimensions unverified.',
    'https://sketchfab.com/models/357676ddccc646c8890041e79dd2bd04/embed',
  ],
];
export const field = [
  [
    '明代 · 四大天王坐像',
    'Ming dynasty · Four Heavenly Kings',
    '慈山寺佛教艺术博物馆，木雕彩绘。可对照眉弓、鼻翼、颊部与甲胄。',
    'Tsz Shan Monastery Buddhist Art Museum. Compare the brows, nose and cheeks in these painted wood figures.',
    'https://tszshanmuseum.org/cn/collection/item/四大天王坐像/34',
  ],
  [
    '双林寺 · 天王彩塑',
    'Shuanglin Temple · Guardians',
    '范泓摄影，观察甲片、披帛与眉骨。云隐寺的天王为原创。',
    'Photographs by Fan Hong. Compare the overlapping plates, sashes and brow ridges.',
    'https://yrdart.com/zixun/2481.html',
  ],
  [
    '天台国清寺 · 大雄宝殿实拍',
    'Guoqing Temple · Hall photographs',
    '对照正面和斜侧的俯首、禅定印、青色圆光与火焰背光。',
    'Compare the inclination of the head, the meditation gesture and the aureole in the front and oblique views.',
    'https://www.urielshen.com/essay/121',
  ],
  [
    '天台国清寺 · 殿前正面',
    'Guoqing Temple · Frontal view',
    '东林居参访记录 · 看两颊、肩线与双掌相叠的位置。',
    'A 2016 visit. Compare the cheeks, shoulders and the position of the hands.',
    'https://tonlin-temple.blogspot.com/2016/08/2016-2.html',
  ],
  [
    '咸阳博物馆 · 明代释迦坐像',
    'Xianyang Museum · Ming Shakyamuni',
    '王亚庆记像高 204 厘米。方圆丰颐，双手在腹前结定印。此处为文献。',
    'Wang Yaqing records a height of 204 cm, a full chin and the meditation gesture. Written account.',
    'https://www.fjdh.cn/wumin/2010/11/053418133280.html',
  ],
  [
    '《天台县志》 · 国清寺',
    'Tiantai County Gazetteer · Guoqing',
    '县志记为明代铜像，重 13 吨。本版侧重明代铜佛。',
    'The gazetteer identifies the 13-ton bronze as Ming. This informs our choice of comparanda.',
    'https://tzsz.zjtz.gov.cn/art/2019/8/16/art_1229210283_54438148.html',
  ],
  [
    '浙江政协文史资料 · 另一种断代',
    'Zhejiang historical account · Dating',
    '这篇文史资料记为清代。保留两种说法，面貌与手印依现场照片。',
    'This account dates the statue to the Qing. The pose and features follow temple photographs.',
    'https://cppcc.zjzx.gov.cn/zjws/zjws-rwls/12302022071210011559131165.html',
  ],
];
export const museum = 'https://www.clevelandart.org/art/';
export const library = [
  [
    '北齐 · 南响堂山佛首',
    'Northern Qi · Buddha head',
    '芝加哥大学 · 旋转观察眼睑、唇峰和下巴',
    'University of Chicago · Eyelids, lips and chin',
    'https://caeacollections.lib.uchicago.edu/viewer/7588?iframe=yes',
  ],
  [
    '北齐 · 南响堂山佛首高清照片',
    'Northern Qi · Head of a Buddha, photographs',
    '大都会艺术博物馆 · 同件藏品的正面与斜侧面',
    'The Met · Three views of the same head',
    'https://www.metmuseum.org/art/collection/search/42704',
  ],
  [
    '明 · 智化殿三世佛',
    'Ming · Buddha triad from Zhihua Hall',
    '芝加哥大学 · 对照坐像、须弥座和背光的比例',
    'University of Chicago · Figures and pedestals',
    'https://caeacollections.lib.uchicago.edu/viewer/15771?iframe=yes',
  ],
  [
    '唐 · 天龙山第 21 窟坐佛',
    'Tang · Seated Buddha, Tianlongshan Cave 21',
    '哈佛艺术博物馆与芝加哥大学 · 放大看垂褶',
    'Harvard Art Museums and University of Chicago · Folds',
    'https://sketchfab.com/3d-models/19435322-model-caea-university-of-chicago-047235675c0242bb90398a1f333042ed',
  ],
  [
    '天龙山 · 石雕坐佛',
    'Tianlongshan · Seated Buddha',
    '芝加哥大学天龙山石窟项目 · 坐姿与双膝',
    'Tianlongshan Caves Project · Posture and knees',
    'https://tls.uchicago.edu/single-sculpture/190',
  ],
  [
    '北齐 · 响堂山佛首',
    'Northern Qi · Head of Buddha',
    '克利夫兰艺术博物馆 · 比较眉弓和鼻梁的衔接',
    'Cleveland Museum of Art · Brow and bridge',
    'https://www.clevelandart.org/art/1923.97',
  ],
];
