import { headCentre, headScale } from './guardian-stance.js';
// Temple pigments. The UV pair stores reflectance (offset by eight) and wear.
// Wear follows the metal, not the camera. Do not re-colour vitreous eye inlays.
import { BufferAttribute } from './three.module.js';
const enamel = new Set([0x241919, 0x221819, 0xffdda5, 0xe9c797, 0x573329, 0x583427, 0xc59e69]);
const faces = new Set([0xdbbb90, 0xf4be77, 0xd09b5f, 0xe0ad69, 0xd6a55b]);
const metal = new Set([0xdbac5a, 0xb67e3e, 0xe5c487, 0xaf752c, 0xe1ae59, 0xf0cd87, 0x8c5227]);
// Keep rawhide, iron lamellae, raised bronze and carved hair distinct
// even where the original pigments have similar values. Material labels
// are a construction detail and add no attributes or draw calls.
const lamellae = new Set([0x635445, 0x455357, 0x514742, 0x524d39]);
const mineral = new Set([0xd4ad7d, 0x546873, 0x995238, 0x56705b]);
const chased = new Set([0x88704c, 0xa5804b]);
const binding = new Set([0x673e2d, 0x33261e]);
const whorls = new Set([
  0x3d3029, 0x302927, 0x35271f, 0x40352b, 0x40302a, 0x322b26, 0x3a2820, 0x38312a, 0x544335,
]);
const sat = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const f = sat(x);
  return f * f * (3 - 2 * f);
};
// A smooth field of exposed ground at two physical scales, sampled in
// sculpture space so the small flakes do not follow the camera.
function pitting(x, y, z) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z);
  const u = smooth(x - i),
    v = smooth(y - j),
    w = smooth(z - k);
  const hash = (n) => {
    const m = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
    return ((m ^ (m >>> 13)) >>> 0) / 4294967296;
  };
  const row = (n) => (1 - u) * hash(n) + u * hash(n + 1);
  const plane = (n) => (1 - v) * row(n) + v * row(n + 251);
  const at = i + 251 * j + 67577 * k;
  return (1 - w) * plane(at) + w * plane(at + 67577);
}
export function applyFinish(geo, labels, id) {
  const { position: p, normal: n, color: c } = geo.attributes;
  const zen = id === 'zen',
    kings = id.startsWith('king');
  const uv = new Float32Array(2 * p.count);
  const center = zen ? 3.1 : kings ? headCentre : id === 'maitreya' ? 3.22 : 3.32;
  for (let i = 0; i < p.count; i++) {
    const dye = labels?.[i],
      inlay = enamel.has(dye),
      metalLeaf = metal.has(dye),
      face = faces.has(dye),
      gilt = metalLeaf || face || zen;
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      nx = n.getX(i),
      ny = n.getY(i);
    const mask =
      smooth((0.56 - Math.abs(y - center)) / 0.29) *
      smooth((0.53 - Math.abs(x)) / 0.24) *
      smooth((z + 0.03) / 0.27);
    // Broad patches under the rim, scattered losses in recesses, polished high points.
    const seam =
      0.5 +
      0.24 * Math.sin(11.8 * x + 7 * y + 4 * Math.sin(6 * z - 5 * y)) +
      0.16 * Math.cos(13 * z + 29 * y - 19 * x) +
      0.1 * Math.sin(53 * x + 42 * z - 63 * y);
    const shade = sat(0.63 - ny * 0.57 - 0.13 * nx);
    const aged = smooth((seam + 0.29 * shade - 0.61) / 0.47);
    let wear = inlay
      ? 0
      : (0.036 + 0.085 * shade + 0.412 * aged + 0.082 * sat(0.72 - y)) *
        (1 - 0.78 * mask) *
        (gilt ? 1 : 0.36);
    let gloss = inlay
      ? 0.075
      : zen
        ? 0.73
        : metalLeaf
          ? 0.95
          : face
            ? id === 'guanyin'
              ? 0.53
              : 0.84
            : dye === 0xfff5da
              ? 0.14
              : kings
                ? 0.29
                : 0.23;
    if (kings && !inlay) {
      const plate = lamellae.has(dye),
        bronze = chased.has(dye),
        leather = binding.has(dye),
        hair = whorls.has(dye);
      const oxidisable = bronze || plate || metalLeaf;
      // Less varnish on the brows. On the armour a turned edge is more
      // exposed than its underside. Sparse, chipped ridges reveal a warm
      // primer through dark lacquer and a cool deposit under the brass.
      const rubbed = smooth(0.35 + 0.78 * ny + 0.19 * nx);
      const coarse = pitting(11 * x, 10 * y, 11 * z);
      const fine = pitting(54 * x, 59 * y, 49 * z);
      const pit = smooth((0.52 * coarse + 0.32 * fine + 0.16 * aged - 0.565) / 0.215);
      const edge = (1 - mask) * (0.104 + 0.271 * rubbed + 0.405 * pit);
      if (oxidisable) {
        gloss = plate ? 0.42 + 0.21 * rubbed : bronze ? 0.68 + 0.2 * rubbed : 0.85 + 0.105 * rubbed;
        gloss *= 1 - 0.48 * pit;
        wear = sat(0.052 + 0.064 * shade + wear * 0.63 + 0.38 * pit);
      } else if (hair) gloss = 0.177 + 0.078 * rubbed;
      else if (leather) gloss = 0.17 + 0.083 * rubbed;
      const scuff = edge * (plate || leather ? 0.71 : bronze ? 0.4 : 0);
      const cool = (bronze || metalLeaf ? 1 : 0) * pit * (1 - rubbed) * 0.42;
      const flecks = 1 + (fine - 0.5) * (hair ? 0.338 : 0.201) + (coarse - 0.5) * 0.242;
      // The slip under the green, blue, red and ivory paint is the same
      // buff clay. Burnish the projecting folds, let the mineral colour
      // pool in the undercuts. Use the sculpt coordinates for both LODs.
      const paint = mineral.has(dye);
      const flake =
        oxidisable || paint
          ? smooth(
              (0.41 * fine + 0.32 * coarse + 0.27 * pitting(143 * x, 129 * y, 162 * z) - 0.645) / 0.13
            )
          : 0;
      const exposed = flake * (paint ? 0.121 : 0.43) * (1 - mask * 0.78);
      const glint = bronze || metalLeaf ? 0.196 * rubbed - 0.088 : 0;
      // Short, irregular strokes of red earth on the high cheek and at
      // the edge of each orbit. No wash over iris, brows, beard or metals.
      const blush =
        paint && mask > 0
          ? mask *
            Math.exp(
              -(
                ((Math.abs(x) - 0.149 * headScale) / (0.092 * headScale)) ** 2 +
                ((y - headCentre + 0.076 * headScale) / (0.078 * headScale)) ** 2
              )
            )
          : 0;
      if (paint) {
        gloss = 0.207 + 0.094 * rubbed - 0.064 * flake;
        wear *= 0.51;
      }
      const tooth = (1 + (flecks - 1) * (1 - 0.57 * mask) + glint) * (1 - exposed);
      c.setXYZ(
        i,
        c.getX(i) * tooth * (1 - cool) + 0.122 * scuff + 0.012 * cool + 0.316 * exposed + 0.057 * blush,
        c.getY(i) * tooth * (1 - 0.27 * cool) +
          0.071 * scuff +
          0.147 * cool +
          0.192 * exposed -
          0.009 * blush,
        c.getZ(i) * tooth + 0.031 * scuff + 0.127 * cool + 0.09 * exposed - 0.012 * blush
      );
    }
    uv[2 * i] = 8 + gloss * (1 - 0.23 * mask);
    uv[2 * i + 1] = wear;
    if (!inlay) {
      const depth = 1 - 0.142 * shade * (1 - 0.44 * mask);
      c.setXYZ(
        i,
        c.getX(i) * depth * (1 - 0.38 * wear),
        c.getY(i) * depth * (1 - 0.7 * wear),
        c.getZ(i) * depth * (1 - 0.56 * wear)
      );
    }
  }
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
}
