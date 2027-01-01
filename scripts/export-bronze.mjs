// Export the live sculpture geometry for contributors using a desktop editor.
// The temple shader depends on the hall. Use portable metal/roughness materials here.
import { readFile, writeFile } from 'node:fs/promises';
import { endianness } from 'node:os';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { buddha } from '../web/buddha.js';

const finishes = [
  ['Gilded robe', 0.67, 0.45],
  ['Burnished figure', 0.62, 0.43],
  ['Chased gold', 0.72, 0.34],
  ['Mineral colours', 0.15, 0.65],
  ['Dark lacquer', 0.1, 0.46],
  ['Urna', 0.57, 0.29],
];
function word(n) {
  const buf = Buffer.alloc(4);
  buf.writeUInt32LE(n);
  return buf;
}
const pad = (n) => (4 - (n % 4)) % 4;

// At a closed eyelid seam or petal tip, a collapsed triangle can leave one
// duplicate vertex without a normal. Copy its coincident, connected twin's
// normal. Do not weld across patches or smooth the sharp rims of the relief.
function restoreTips(missing, indices, pos, normal) {
  for (let i = 0; i < indices.length && missing.size; i += 3) {
    for (let a = i; a < i + 3; a++) {
      const j = indices[a] * 3;
      if (!missing.has(j)) continue;
      for (let b = i; b < i + 3; b++) {
        const k = indices[b] * 3;
        if (missing.has(k)) continue;
        const distance = Math.hypot(
          pos[j] - pos[k],
          pos[j + 1] - pos[k + 1],
          pos[j + 2] - pos[k + 2]
        );
        if (distance > 1e-7) continue;
        normal.set(normal.subarray(k, k + 3), j);
        missing.delete(j);
        break;
      }
    }
  }
}

// Retain the original bronzeGLB(true) shortcut for exporting the attendants.
export async function bronzeGLB(options = {}) {
  if (endianness() !== 'LE') throw Error('Use a little-endian Node runtime');
  const { attendants = false, study = false } =
    typeof options === 'boolean' ? { attendants: options } : options;
  const terms = await readFile(new URL('../LICENSE', import.meta.url), 'utf8');
  const model = buddha({ attendants, study, backdrop: true });
  return encodeModel(model, { study, attendants, terms });
}

export function encodeModel(model, { study = true, attendants = false, terms, record }) {
  if (endianness() !== 'LE') throw Error('Use a little-endian Node runtime');
  const nodes = [],
    meshes = [],
    materials = [],
    bufferViews = [],
    accessors = [],
    chunks = [];
  let offset = 0;
  function data(a, kind, extra = {}) {
    const scalar = kind === 'indices',
      byteLength = a.byteLength;
    const view =
      bufferViews.push({
        buffer: 0,
        byteOffset: offset,
        byteLength,
        target: scalar ? 34963 : 34962,
      }) - 1;
    chunks.push(Buffer.from(a.buffer, a.byteOffset, byteLength), Buffer.alloc(pad(byteLength)));
    offset += byteLength + pad(byteLength);
    return (
      accessors.push({
        bufferView: view,
        componentType: scalar ? (a instanceof Uint16Array ? 5123 : 5125) : 5126,
        type: scalar ? 'SCALAR' : 'VEC3',
        count: scalar ? a.length : a.length / 3,
        ...extra,
      }) - 1
    );
  }
  for (const [k, m] of model.children.entries()) {
    const {
      attributes: { position: p, normal: n, color: c },
      index,
    } = m.geometry;
    const [name, metallicFactor, roughnessFactor] =
      record && model.children.length === 1
        ? [record.name[1], record.key === 'zen' ? 0.59 : 0.32, 0.49]
        : finishes[k];
    if (
      !(index.array instanceof Uint16Array || index.array instanceof Uint32Array) ||
      index.count % 3 ||
      index.array.some((i) => i >= p.count) ||
      [p, n, c].some(
        (a) => a.itemSize !== 3 || a.count !== p.count || !(a.array instanceof Float32Array)
      )
    )
      throw Error('Invalid geometry for ' + name);
    const min = [Infinity, Infinity, Infinity],
      max = min.map(() => -Infinity);
    const normal = new Float32Array(n.array.length),
      colour = new Float32Array(c.array.length);
    const missing = new Set();
    for (let i = 0; i < p.array.length; i += 3) {
      const l = Math.hypot(n.array[i], n.array[i + 1], n.array[i + 2]);
      if (study && l <= 1e-9) missing.add(i);
      // COLOR_0 is linear and bounded. Preserve the hue of bright gold in
      // study exports by scaling all channels together above unit intensity.
      const peak = study ? Math.max(1, c.array[i], c.array[i + 1], c.array[i + 2]) : 1;
      for (let j = 0; j < 3; j++) {
        const a = i + j;
        if (!Number.isFinite(p.array[a] + n.array[a] + c.array[a])) throw Error('Invalid geometry');
        min[j] = Math.min(min[j], p.array[a]);
        max[j] = Math.max(max[j], p.array[a]);
        normal[a] = l > 1e-9 ? n.array[a] / l : Number(j === 2);
        colour[a] = Math.max(0, Math.min(1, c.array[a] / peak));
      }
    }
    if (missing.size) restoreTips(missing, index.array, p.array, normal);
    const attributes = {
      POSITION: data(p.array, 'position', { min, max }),
      NORMAL: data(normal, 'normal'),
      COLOR_0: data(colour, 'color'),
    };
    materials.push({
      name,
      doubleSided: true,
      pbrMetallicRoughness: { metallicFactor, roughnessFactor },
    });
    meshes.push({
      name,
      primitives: [{ attributes, indices: data(index.array, 'indices'), material: k, mode: 4 }],
    });
    nodes.push({ name, mesh: k });
  }
  const doc = {
    asset: {
      version: '2.0',
      generator: 'Yunyin Temple',
      copyright: '2026 Yunyin Temple contributors',
      extras: { license: 'MIT', terms },
    },
    scene: 0,
    scenes: [{ name: 'Shakyamuni', nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: offset }],
  };
  if (study) {
    doc.asset.extras.study = {
      subject: 'Shakyamuni with lotus throne and mandorla',
      source: 'Original digital sculpture informed by photographs of Guoqing Temple',
      geometry: 'High-density parametric surfaces in model coordinates',
      attendants,
    };
  }
  if (record) {
    doc.scenes[0].name = record.name[1];
    doc.asset.copyright = '2027 Yunyin Temple contributors';
    const mia = record.key === 'zen';
    doc.asset.extras.study = {
      subject: record.name[0],
      key: record.key,
      source: mia
        ? 'Minneapolis Institute of Art, Amoghasiddhi, CC0. Normals and interpretive materials by Yunyin.'
        : 'Original Yunyin Temple digital sculpture',
      geometry: mia
        ? 'Published scan in temple coordinates'
        : 'Parametric surfaces in model coordinates',
      pigment: 'Simulated colours and wear. Dimensions are not survey measurements.',
    };
    if (mia) doc.asset.extras.license = 'CC0 (scan), MIT (project additions)';
  }
  const raw = Buffer.from(JSON.stringify(doc));
  const json = Buffer.concat([raw, Buffer.alloc(pad(raw.length), 32)]);
  return Buffer.concat([
    Buffer.from('glTF'),
    word(2),
    word(28 + json.length + offset),
    word(json.length),
    Buffer.from('JSON'),
    json,
    word(offset),
    Buffer.from('BIN\0'),
    ...chunks,
  ]);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [, , file, ...flags] = process.argv;
  if (
    !file?.endsWith('.glb') ||
    flags.some((flag) => !['--study', '--attendants'].includes(flag)) ||
    new Set(flags).size !== flags.length
  )
    throw Error('Usage: node scripts/export-bronze.mjs <new-file.glb> [--study] [--attendants]');
  const data = await bronzeGLB({
    attendants: flags.includes('--attendants'),
    study: flags.includes('--study'),
  });
  await writeFile(file, data, { flag: 'wx' });
}
