// Export from the exact studio surfaces. Only retain original temple models
// and the explicitly credited retreat scan, excluding comparison pieces.
import { gallery, modelFor, applyStudyLight } from '../web/ensemble.js';
import { bronzeGLB, encodeModel } from './export-bronze.mjs';
import { writeFile, readFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
const dest = process.argv[2];
if (!dest) throw Error('Usage: node scripts/export-ensemble.mjs <empty-output-directory>');
await mkdir(dest, { recursive: true });
if ((await readdir(dest)).length) throw Error('Select an empty directory');
const get = (path) => readFile(new URL('../' + path, import.meta.url));
const terms = (await get('LICENSE')).toString();
const manifest = [];
for (const work of gallery.filter((w) => w.hall)) {
  const key = work.key;
  let glb;
  if (key === 'yunyin') glb = await bronzeGLB({ study: true });
  else {
    const scan = key === 'zen' ? Uint8Array.from(await get('web/icon.bin')).buffer : null;
    const f = modelFor(key, scan);
    if (scan) {
      // Blender discards a coincident face on import. Canonicalise the
      // exported copy only, keeping the original buffer and world untouched.
      const geo = f.children[0].geometry,
        list = geo.index.array;
      const seen = new Set(),
        kept = [];
      for (let i = 0; i < list.length; i += 3) {
        const tri = [list[i], list[i + 1], list[i + 2]];
        const tag = [...tri].sort((a, b) => a - b).join(',');
        if (seen.has(tag)) continue;
        seen.add(tag);
        kept.push(...tri);
      }
      geo.setIndex(kept);
    }
    if (!scan && !applyStudyLight(f, await get('web/studio/' + key + '.ao.bin')))
      throw Error('Stale lighting: ' + key);
    const credit = scan
      ? terms + '\n' + (await get('web/CREDITS.txt')).toString().split('The Quiet Hall')[0]
      : terms;
    glb = encodeModel(f, { terms: credit, record: work });
  }
  const doc = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const triangles = doc.meshes.reduce(
    (sum, m) => sum + doc.accessors[m.primitives[0].indices].count / 3,
    0
  );
  if (glb.readUInt32LE(8) !== glb.length || !triangles) throw Error(key);
  await writeFile(join(dest, key + '.glb'), glb, { flag: 'wx' });
  manifest.push([key + '.glb', work.name[0], work.name[1], triangles]);
  console.log(key, triangles);
}
const write = (name, text) => writeFile(join(dest, name), text, { flag: 'wx' });
await write(
  'README.md',
  '# 云隐寺 · 诸殿造像 Beta 18\n\n每件 GLB 可单独导入 Blender 或其他支持顶点色的 glTF 2.0 查看器。主尊含莲座与背光，两尊侍立像各自以底座居中。外部光照与网页中的效果会有差异。造像为艺术表现，尺寸与磨损位置均未现场测量。后山禅院的不空成就佛沿用公开扫描。网页保留原始索引，GLB 导出时合并了 1 个完全重叠的三角面，全部顶点位置保持不变。出处和许可见 CREDITS 与 LICENSE。\n\n| 文件 | 造像 | Name | 三角面 |\n|---|---|---|---:|\n' +
    manifest.map((row) => '| ' + row.join(' | ') + ' |').join('\n') +
    '\n'
);
for (const file of ['LICENSE', 'web/CREDITS.txt', 'web/LICENSE-sansa.txt'])
  await write(file.split('/').pop(), await get(file));
