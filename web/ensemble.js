import { poseGuardian } from './guardian-stance.js';
// A single table drives both the temple study and the export cameras.
// Pivots are in each sculpture's own coordinate system, before placement.
import { works } from './bronze-models.js';
import { figure } from './figures.js';
import { disciple, buddha } from './buddha.js';
import { seated } from './retreat.js';

const seatedFull = [0, 2.12, 0, 4.74, 3.56],
  standingFull = [0, 2.12, 0, 4.74, 2.61];
const mantle = [0, 1.77, 0.42, 2.43, 2.83];
const local = (key, hall, name, short, era, note, views, eyes) => ({
  key,
  hall,
  name,
  short,
  era,
  note,
  views,
  eyes,
  cover: key,
});
const guardians = [
  [
    '持国',
    'Dhritarashtra',
    '琵琶',
    'Pipa',
    '指间四弦沿琴颈斜向上方。转到左侧，能看见琴身的弧度。',
    'Four strings follow the neck of the pipa. Turn to the side to see its curved back.',
    [0, 1.94, 0.84, 1.78, 1.85],
  ],
  [
    '增长',
    'Virudhaka',
    '宝剑',
    'Sword',
    '眉头压低，目光向上挑。顺着剑脊看向剑格，留意两面反光的变化。',
    'Follow the ridgeline to the sword guard and watch light move across the two facets.',
    [0.724, 2.18, 0.8, 2.3, 1.41],
  ],
  [
    '广目',
    'Virupaksha',
    '游龙',
    'Dragon',
    '龙身沿臂盘曲，须角从掌上探出。转动造像，观察龙首与天王视线的呼应。',
    'A dragon curls along the arm. Turn the sculpture to compare its gaze with that of its guardian.',
    [-0.59, 1.94, 0.8, 2.05, 1.49],
  ],
  [
    '多闻',
    'Vaishravana',
    '宝伞',
    'Parasol',
    '伞骨向外舒展，伞沿垂下细小的璎珞。仰观时能看清伞下的结构。',
    'The ribs fan out from the shaft of the parasol. Look up from below the rim to inspect its structure.',
    [0.685, 2.55, 0.73, 2.46, 1.46],
  ],
].map(([title, eng, item, alias, zh, english, hand], i) =>
  local(
    'king' + i,
    'kings',
    [title + '天王 · ' + item, eng],
    [title, alias],
    ['雨花殿 · 四大天王', 'Yuhua Hall · Guardians'],
    [zh, english],
    [
      [...poseGuardian(i).head(0, 2.93, 0.15), 1.07, 0.93],
      [0, 1.813, 0, 3.975, 2.34],
      [...poseGuardian(i).hand(...hand), hand[3] * 0.82, hand[4] * 0.82],
      [0, 1.962, 0.27, 2.17, 2.11],
    ],
    [...poseGuardian(i).head(0, 2.918, 0.367), 0.276, 0.43, -0.11]
  )
);
const attendants = [-1, 1].map((s) => {
  const elder = s === 1,
    x = elder ? -0.21 : 0.205;
  return local(
    elder ? 'elder' : 'young',
    'hall',
    elder ? ['年长侍立像', 'Elder disciple'] : ['年轻侍立像', 'Young disciple'],
    elder ? ['长者', 'Elder'] : ['弟子', 'Youth'],
    ['大雄宝殿 · 侍立像', 'Great Hall · Disciples'],
    elder
      ? [
          '看眉心、颧面和收紧的下颌。侧光下，细纹的深浅随面部起伏而变化。',
          'Side lighting brings out the creases above the eyes and the planes of the cheek.',
        ]
      : [
          '双掌在胸前相合，略低的眼睑与圆润的两颊相接。',
          'Palms meet at the chest. Lowered eyelids lead gently into the cheeks.',
        ],
    [
      [x, elder ? 3.44 : 3.377, 0.148, 0.9, 0.82],
      [0, 1.91, 0, 4.36, 1.96],
      [-s * 0.138, 2.67, 0.46, 0.97, 0.9],
      [-s * 0.1, 1.8, 0.21, 2.69, 1.76],
    ],
    [x, elder ? 3.365 : 3.309, 0.338, 0.32, 0.474, -0.24]
  );
});
export const gallery = [
  { ...works[0], relief: true, original: works[0], cover: 0, short: ['释迦', 'Buddha'], hall: 'hall' },
  local(
    'maitreya',
    'maitreya',
    ['布袋弥勒', 'Budai Maitreya'],
    ['弥勒', 'Budai'],
    ['弥勒殿', 'Maitreya Hall'],
    [
      '笑意从眼尾延伸到面颊。沿着胸前的念珠往下看，可以看见珠子与衣褶之间的绳结。',
      'Follow the lifted cheeks to the eyes, then look for the knot below the prayer beads.',
    ],
    [[0, 3.216, 0.2, 1.57, 1.66], seatedFull, [0, 1.85, 0.91, 1.54, 2.82], mantle],
    [0, 3.22, 0.62, 0.59, 1.12, -0.15]
  ),
  local(
    'medicine',
    'medicine',
    ['药师佛', 'Medicine Buddha'],
    ['药师', 'Medicine'],
    ['药师殿', 'Medicine Hall'],
    [
      '一手施无畏印，一手托钵。微垂的眼帘下留有一线瞳色。旋到斜侧，可以看清螺发的层次。',
      'One hand offers reassurance, the other supports a bowl. Turn to the side to see the staggered curls.',
    ],
    [[0, 3.349, 0.175, 1.48, 1.39], seatedFull, [-0.193, 2.176, 0.878, 1.815, 2.22], mantle],
    [0, 3.26, 0.538, 0.505, 0.87, -0.21]
  ),
  local(
    'guanyin',
    'guanyin',
    ['白衣观音', 'White-robed Guanyin'],
    ['观音', 'Guanyin'],
    ['观音殿', 'Guanyin Hall'],
    [
      '垂眸俯首，白衣沿冠侧落下。转向侧面，能看到净瓶与托瓶的手指。',
      'A white veil falls from the crown. Turn to the side to see the fingers holding the vase.',
    ],
    [
      [0, 3.39, 0.145, 1.19, 1.1],
      standingFull,
      [0.04, 2.22, 0.691, 1.16, 1.54],
      [0, 2.07, 0.24, 2.89, 1.97],
    ],
    [0, 3.325, 0.344, 0.33, 0.574, -0.21]
  ),
  local(
    'manjusri',
    'manjusri',
    ['文殊菩萨', 'Manjushri'],
    ['文殊', 'Wisdom'],
    ['藏经阁', 'Sutra Pavilion'],
    [
      '宝冠下眉目舒展。转到斜侧，对照经卷、剑脊和层叠的衣缘。',
      'Turn beneath the jewelled crown to examine the text, the ridge of the sword and the overlapping hems.',
    ],
    [[0, 3.39, 0.175, 1.55, 1.45], seatedFull, [0, 2.39, 0.8, 2.41, 3.3], mantle],
    [0, 3.26, 0.538, 0.49, 0.87, -0.21]
  ),
  ...guardians,
  ...attendants,
  local(
    'zen',
    'zen',
    ['不空成就佛', 'Amoghasiddhi'],
    ['不空', 'Retreat'],
    ['后山禅院 · 馆藏扫描', 'Retreat · Mia scan'],
    [
      '沿用明尼阿波利斯艺术博物馆公开的三维扫描。转动观察衣纹凹处保留的起伏，贴金效果为模拟。',
      'An open scan from the Minneapolis Institute of Art. The gilding is simulated. Look into the original carved folds.',
    ],
    [
      [0, 3.18, 0.1, 1.45, 1.24],
      [0, 1.94, 0, 4.4, 3.39],
      [-0.12, 2.04, 0.666, 1.9, 2.07],
      [0, 1.64, 0.1, 2.48, 2.75],
    ],
    [0, 3.08, 0.35, 0.57, 0.88, -0.12]
  ),
  ...works.slice(1).map((w, i) => ({
    ...w,
    original: w,
    cover: i + 1,
    short: [
      ['漆金', 'Gilt'],
      ['木雕', 'Wood'],
      ['造像碑', 'Stele'],
    ][i],
  })),
];
export function modelFor(key, buffer) {
  if (key === 'yunyin' || key === 'shrine') return buddha({ backdrop: key === 'shrine', study: true });
  if (key === 'elder' || key === 'young') return disciple(key === 'elder' ? 1 : -1);
  if (key === 'zen') {
    if (!buffer) throw Error('Missing Mia mesh');
    return seated(buffer);
  }
  return figure(key, { study: true });
}

// Keep the high-resolution illumination table optional. A missing or obsolete
// table must never make a figure disappear on an offline phone.
export function applyStudyLight(model, values) {
  if (
    !values ||
    values.length !== model.children.reduce((v, m) => v + m.geometry.attributes.position.count, 0)
  )
    return false;
  let index = 0;
  for (const mesh of model.children) {
    const { color, position, uv } = mesh.geometry.attributes;
    for (let i = 0; i < color.count; i++) {
      const y = position.getY(i),
        z = position.getZ(i),
        x = position.getX(i);
      const face = y > 2.72 && z > 0 && Math.abs(x) < 0.6;
      const layer = uv.getX(i);
      const strength = layer === 3 || layer === 5 ? 0.51 : face ? (layer === 2 ? 0.51 : 0.65) : 0.81;
      const k = 1 - strength * (1 - values[index++] / 255);
      color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
    }
    color.needsUpdate = true;
  }
  return true;
}

// A quiet, slightly low view looking up towards the eyes. In this mode
// Shakyamuni retains the sculpted flame mandorla, including its seven niches.
export function shrinePose(work, full = false) {
  if (!work.hall) return null;
  const key = work.key;
  if (full) {
    if (key === 'yunyin') return [0, 3.12, 0, 7.02, 5.39, -0.102];
    return [...work.views[1], -0.081];
  }
  if (key === 'yunyin') return [0, 3.768, 0.05, 3.62, 2.68, -0.21];
  if (key.startsWith('king')) return [0, 2.5, 0.16, 2.52, 1.86, -0.158];
  if (key === 'guanyin') return [0, 2.938, 0.11, 2.85, 1.81, -0.195];
  if (key === 'young' || key === 'elder')
    return [work.views[0][0] * 0.87, 3.034, 0.165, 2.09, 1.28, -0.185];
  if (key === 'zen') return [0, 2.818, 0.18, 2.64, 1.98, -0.194];
  if (key === 'maitreya') return [0, 2.759, 0.185, 3.09, 2.31, -0.173];
  return [0, 2.91, 0.2, 2.977, 2.212, -0.216];
}
