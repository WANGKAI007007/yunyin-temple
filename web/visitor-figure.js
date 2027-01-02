// Original parametric, lay visitor. Distances in this module are millimetres.
export const robeColors = ['#385f5b', '#374867', '#976579', '#805035', '#d6cebb', '#8b3440'];
export const skinColors = ['#f2c8a8', '#dca47b', '#b7784e', '#784832'];
const pick = (v, length) => (Number.isInteger(v) && v >= 0 && v < length ? v : 0);
export function normalizeAppearance(avatar = {}) {
  return {
    face: pick(avatar?.face, 3),
    hair: pick(avatar?.hair, 4),
    robe: pick(avatar?.robe, 3),
    color: pick(avatar?.color, robeColors.length),
    skin: pick(avatar?.skin, skinColors.length),
    beads: pick(avatar?.beads, 3),
    age: pick(avatar?.age, 3),
    build: [0, 1, 2].includes(avatar?.build) ? avatar.build : 1,
    trim: pick(avatar?.trim, 3),
  };
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, f) => a + (b - a) * f;
const tint = (a, b, f) => [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
export function palette(avatar) {
  const skin = rgb(skinColors[avatar.skin]);
  const robe = rgb(robeColors[avatar.color]);
  const drape = tint(robe, [210, 208, 193], 0.13);
  const shadow = tint(robe, [13, 13, 22], 0.39);
  const edge = tint(robe, [239, 205, 138], 0.63);
  const beads = avatar.beads === 2 ? [101, 152, 130] : [89, 43, 28];
  return { skin, robe, drape, shadow, edge, beads };
}

const { sin, cos, exp, abs, PI, max, min, hypot } = Math;
const soften = (lo, hi, v) => {
  const t = max(0, min(1, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
const bell = (x, scale) => exp(-((x / scale) ** 2));
const grade = (rgb, f) => [f * rgb[0], f * rgb[1], f * rgb[2]];

// Cubic interpolation of cross-sections from the tip of the chin up to
// the vertex. Each section records half-width, front and back distance.
// Local +Z faces the viewer until we assemble the head onto the neck.
const sections = [
  [-118, 0.2, 68, -67],
  [-115, 19, 83, -52],
  [-107, 32, 89, -31],
  [-96, 44, 90, -15],
  [-81, 54, 90, 4],
  [-68, 60, 91, 28],
  [-51, 66, 92, 61],
  [-35, 70, 93, 84],
  [-15, 73, 94, 96],
  [3, 73, 96, 101],
  [22, 73.5, 97, 103],
  [45, 71, 94, 101],
  [68, 64, 84, 93],
  [88, 52, 70, 79],
  [104, 36, 47, 58],
  [114, 16, 17, 31],
  [116, 0.1, -7, 7.1],
];
function section(y, face, age, build) {
  let i = 0;
  while (i < sections.length - 2 && y > sections[i + 1][0]) i++;
  const a = sections[max(0, i - 1)], b = sections[i],
    c = sections[i + 1], d = sections[min(sections.length - 1, i + 2)];
  const l = c[0] - b[0], t = (y - b[0]) / l;
  function interpolate(axis) {
    const r = (c[axis] - a[axis]) / (c[0] - a[0]);
    const s = (d[axis] - b[axis]) / (d[0] - b[0]);
    return mix(b[axis], c[axis], t * t * (3 - 2 * t)) +
      l * t * (1 - t) * (r * (1 - t) - s * t);
  }
  const shape = [0, 6.4 * bell(y + 74, 36) + 2.5 * bell(y, 84), 5.8 * bell(y + 53, 49)][face];
  // Volume descends towards the jaw and thins at the temples with age.
  // Only vary soft tissue, not the skull or the distance between the eyes.
  const jaw = 2.9 * bell(y + 75, 32) - 1.15 * bell(y + 35, 22) - 1.5 * bell(y - 18, 25);
  const cheek = 3.9 * bell(y + 50, 47);
  return [interpolate(1) + (shape + age * jaw + build * cheek) * soften(-118, -81, y),
    interpolate(2) + build * 1.7 * bell(y + 85, 22), interpolate(3)];
}
function headPoint([w, front, rear], a, y) {
  const q = cos(a), x = w * sin(a);
  const z = (front - rear) / 2 + (front + rear) * 0.5 * q;
  return [x, y, z + 18 * max(0, q) * (1 - q * q) * bell(y + 5, 94)];
}

// Low relief, soft pigmentation and the eyelid margins all live on the
// same surface. No separate spheres, billboards or projected portrait.
function sculpt(x, y, z, c, face, skin, age, build) {
  if (c <= 0.12 || y > 72) return [x, y, z, skin];
  const u = abs(x), q = u - (face === 2 ? 32 : 31);
  const masculine = face === 1;
  const g = (a, b, sx, sy) => bell(u - a, sx) * bell(y - b, sy);
  const cheek = g(38, -35 - age * 5, 25, 19);
  let color = tint(skin, [183, 61, 56], cheek * (face === 2 ? 0.16 : 0.09));
  let tone = 1 - 0.12 * g(63, -4, 18, 57) - 0.17 * g(0, 58, 55, 16);
  let relief = ((face === 2 ? 7 : 5.4) + build * 1.8 - age * 2.5) * cheek
    - (2.9 - 1.6 * build) * g(54, -66, 18, 23) + 2.8 * age * g(37, -79, 17, 16)
    - 2 * g(62, 12, 13, 18) + 3 * g(0, -101, 17, 11);
  // The nasolabial fold curves away from each nostril. Pair a recessed
  // line with a broader raised flank so both catch grazing illumination.
  const fold = 16 + 17 * soften(-36, -81, y) ** 0.55;
  const hollow = g(fold, -58, 2.4, 17);
  relief += (0.26 + age) * (1.62 * g(fold + 6, -60, 8, 19) - 1.04 * hollow);
  tone -= (0.026 + 0.073 * age) * hollow;
  if (age && y > 10) {
    const row = 28 + 0.66 * cos(u * 0.19) - 0.0025 * u * u;
    const line = g(22, row, 24, 1.3) + 0.81 * g(8, row + 9, 30, 1.4);
    relief -= 0.55 * age * line;
    tone -= 0.066 * age * line;
  }
  // Glabella, brow ridge, sockets, and gently lowered almond eyes.
  relief += (masculine ? 6 : 3.7) * g(25, 7, 21, 8) + 2.7 * g(0, 5, 14, 21)
    - 6.4 * g(31, -10, 19, 12) + 3.9 * g(31, -12, 12, 8);
  tone -= 0.09 * g(27, -7, 21, 9) + 0.045 * g(28, -20, 18, 5);
  if (y > -32 && y < 29) {
    const arc = (u - 11) / 43;
    const browY = 6.3 + (masculine ? 3.2 : 5.3) * sin(arc * 2.78) + 0.8 * arc;
    const weight = soften(7, 16, u) * soften(56, 45, u);
    const brow = weight * bell(y - browY, (masculine ? 4.2 : 3.2) - 1.6 * arc);
    color = tint(color, [35, 25, 24], (0.88 - 0.21 * age) * brow);
    const eye = q / (masculine ? 14.7 : 15.1);
    const span = max(0, 1 - eye * eye);
    const line = -13 + 0.96 * eye - age * 1.8 * soften(0, 1, eye);
    const upper = line + ((face === 2 ? 4.65 : 4.02) - 0.72 * age) * span;
    const lower = line - 1.95 * span;
    const lid = soften(1.14, 0.88, abs(eye));
    const lash = lid * bell(y - upper, 1.14);
    relief += lid * (1.3 * bell(y - upper - 1.6, 1.9) + 0.85 * bell(y - lower + 1.2, 1.9)
      - 0.62 * bell(y - upper - 4.4, 1.6));
    tone -= 0.18 * lid * bell(y - upper - 4.1, 1.22) + 0.11 * lid * bell(y - lower, 1.1);
    if (age) {
      const lowerFold = g(31, -23 + 0.018 * q * q, 15, 1.9);
      const corner = g(50, -14 - (u - 45) * 0.38, 6.7, 1.18) +
        0.76 * g(53, -13 + (u - 46) * 0.26, 6.3, 1.28);
      relief += age * (1.7 * g(32, -19, 12.8, 4.9) - 0.61 * lowerFold - 0.48 * corner);
      tone -= age * (0.09 * lowerFold + 0.105 * corner);
    }
    const light = soften(lower - 0.4, lower + 0.8, y) * soften(upper + 0.4, upper - 0.8, y) * lid;
    const iris = hypot(q + 1.45, y - line + 1.3);
    const white = tint([196, 176, 154], [43, 29, 24], soften(6.1, 5.3, iris));
    color = tint(color, white, light * 0.98);
    color = tint(color, [34, 20, 22], lash);
    color = tint(color, [251, 224, 189], light * 0.64 * bell(q + 1.45 + Math.sign(x) * 1.8, 1.1)
      * bell(y - line - 0.5, 0.9));
  }
  // Bridge and nasal wings blend directly into the inner corners and cheeks.
  const bridge = masculine ? 16 : 13;
  relief += bridge * g(0, -22, 8.8, 27) + 12.7 * g(0, -37, 10, 9.2)
    + 6.5 * g(11, -40, 5.8, 6.2) - 2.1 * g(16, -42, 2.7, 5)
    - 2.7 * g(8.4, -43.5, 3.9, 2.9) + 2.6 * g(0, -45, 3.6, 7.9);
  tone -= 0.59 * g(8, -43.3, 3.9, 1.75) + 0.11 * g(13, -34, 5, 16)
    + 0.18 * g(0, -46, 14, 3.6);
  relief += 2 * g(0, -64, 26, 18) + 1.1 * g(4, -53, 2.2, 7) - 1.2 * g(0, -52, 3, 6);
  // Cupid's bow, lip contact and the hollow below the lower lip.
  const edge = u / (masculine ? 24 : 22.8);
  const seam = -67 + (2.6 - age) * edge ** 2 - 0.62 * bell(u, 3);
  const upper = seam + (4.8 - 0.8 * age + 1.6 * bell(u - 6, 4.5)) * max(0, 1 - edge ** 2);
  const lower = seam - (6.5 - age) * max(0, 1 - edge ** 2);
  const width = soften(1.12, 0.83, edge);
  const rose = soften(upper + 1.6, upper - 1.3, y) * soften(lower - 1.8, lower + 1.4, y);
  const upperLip = bell(y - seam - 2.7, 3.45);
  const lowerLip = bell(y - seam + 3.3, 3.7);
  const crack = bell(y - seam, 0.95);
  relief += width * (2.5 * upperLip + 2.9 * lowerLip - 0.74 * crack)
    - 1.9 * g(22, -64.7, 4.8, 3.7) - 1.3 * g(0, -78, 15, 4.8);
  tone -= width * (0.30 * crack + 0.08 * upperLip) + 0.15 * g(22, -64, 3, 2.4);
  color = tint(color, [skin[0] * 0.88, skin[1] * 0.51, skin[2] * 0.62], rose * width * (masculine ? 0.42 : 0.57));
  return [x, y, z + relief * soften(0.12, 0.5, c), grade(color, tone)];
}

const headCache = new Map();
// CPU frames share a local head mesh while the neck and the camera move.
// Keep at most one cached mesh per detail level, regardless of outfit changes.
export function portraitMesh(profile, detail, skin) {
  const { face, hair } = profile;
  const age = (profile.age ?? 0) * 0.5, build = (profile.build ?? 1) - 1;
  const cached = headCache.get(detail);
  const key = [face, hair, profile.skin, age, build].join('/');
  if (cached?.key === key) return cached.mesh;
  const mesh = [];
  function surface(columns, rows, point) {
    const vertices = new Float32Array(columns * rows * 6);
    const centers = [];
    for (let r = 0; r < rows; r++) {
      const row = r * columns * 6;
      const center = [0, 0, 0];
      for (let j = 0; j < columns; j++) {
        const angle = (2 * PI * j) / columns - PI;
        const [x, y, z, rgb] = point(angle, r / (rows - 1));
        const off = row + j * 6;
        vertices[off] = x / 1000;
        vertices[off + 1] = y / 1000;
        vertices[off + 2] = -z / 1000;
        vertices.set(rgb, off + 3);
        for (let m = 0; m < 3; m++) center[m] += vertices[off + m] / columns;
      }
      centers.push(center);
      for (let j = 0; j < columns; j++)
        for (let m = 0; m < 3; m++) vertices[row + 6 * j + m] -= center[m];
    }
    mesh.push({ columns, centers, vertices });
  }
  const n = [40, 100, 204][detail];
  surface(n, [36, 95, 208][detail], (angle, t) => {
    const a = angle - 0.68 * sin(angle);
    const y = -118 + 234 * t - 24 * sin(2 * PI * (t - 0.355)) * sin(PI * t) ** 2;
    return sculpt(...headPoint(section(y, face, age, build), a, y), cos(a), face, skin, age, build);
  });
  const grey = hair === 3, crop = hair === 1;
  const base = grey ? [141, 138, 132] : tint([32, 26, 26], [125, 121, 115], age ** 2);
  const ink = (f) => grade(base, f);
  // Hairline and crown. The gathered locks sweep from temple to the nape.
  surface(n, [19, 40, 66][detail], (a, t) => {
    const q = cos(a), u = abs(a);
    const tuft = sin(a * (crop ? 17 : 9) + t * 5.7);
    const start = (crop ? 44 : 55) - 14 * soften(0.28, 0.89, u) - 48 * soften(0.78, 1.16, u)
      - 52 * soften(1.54, 2.5, u) - 5 * bell(a - 0.1, 0.16) + 2.1 * tuft + 0.94 * sin(a * 68)
      + age * (4 * max(0, q) + 9 * bell(u - 0.83, 0.4));
    const y = mix(start, 116, sin(PI * t * 0.5));
    const [x0, , z0] = headPoint(section(y, face, age, build), a, y);
    const part = bell(a + 0.22 + 0.29 * t, 0.055 + 0.038 * t);
    const lock = sin(44 * a + 6 * sin(7 * t + a)) + 0.51 * sin(79 * a + 5 * t);
    const wave = (crop ? 6 : 10) + 1.8 * tuft + 0.65 * lock - 4 * part;
    const lift = soften(0, 0.36, t);
    const hump = crop ? 0.69 + 0.24 * sin(a + 1.7) : 1;
    const radius = (2.4 + wave * lift) * (1 - t ** 3) * hump;
    const sheen = 0.79 + 0.15 * tuft + 0.18 * lock + 0.64 * bell(t - 0.47, 0.21)
      + 0.19 * sin(89 * a + 29 * t) - 0.23 * part;
    const silver = age * bell(u - 1.19, 0.49) * (1 - t) * (0.32 + 0.16 * lock);
    const strand = tint(ink(sheen), [187, 182, 173], silver);
    return [x0 + radius * sin(a), y + lift * mix(wave, 10, t ** 4), z0 + radius * q,
      tint(strand, skin, 0.43 * (1 - soften(0, 0.033, t)))];
  });
  if (!crop) {
    const low = hair === 2;
    const y = low ? -22 : 104, z = low ? -110 : -65;
    const radius = low ? 50 : 53;
    surface([30, 65, 106][detail], [18, 34, 55][detail], (a, t) => {
      const v = PI * (t - 0.5), turn = a + t * 2.1;
      const wave = sin(8 * turn + sin(t * 5)) + 0.4 * sin(39 * turn);
      const r = cos(v) * (1 + 0.048 * wave);
      return [sin(a) * radius * r, y + 47 * sin(v), z + 49 * r * cos(a), ink(1 + 0.32 * wave)];
    });
    // Half-hidden carved pin through the knot.
    surface(16, 12, (a, t) => {
      const rr = 2.6 + 2 * bell(t - 0.94, 0.065);
      return [126 * (t - 0.5), y + sin(a) * rr + 20 * (t - 0.5), z + rr * cos(a), [186, 140, 75]];
    });
  }
  // Helix and concha. The helix rolls outward and slightly above the lobe.
  for (const s of [-1, 1]) {
    surface(26, 20, (a, t) => {
      const v = PI * (t - 0.5), ear = cos(v) * cos(a), shell = cos(v) * sin(a);
      const hollow = bell(ear - 0.13, 0.53) * bell(v, 0.7);
      const helix = bell(hypot(ear - 0.04, sin(v)) - 0.72, 0.12) * max(0, shell);
      return [s * (73 + (face === 1 ? 3 : 0) + 11 * shell - 4 * ear + 2 * v - 5 * hollow + 3 * helix),
        -22 + 31 * sin(v), 2 + 16 * ear - 3 * v, grade(skin, 0.85 - 0.38 * hollow + 0.16 * helix)];
    });
  }
  headCache.set(detail, { key, mesh });
  return mesh;
}
