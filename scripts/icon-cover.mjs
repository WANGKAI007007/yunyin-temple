// Optional offline preparation of the first frame. The web client has no sharp dependency.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { loadMesh, raster } from '../web/sculpture.js';
const sharp = createRequire(import.meta.url)('sharp');
const input = await readFile(process.argv[2]);
const model = loadMesh(input.buffer.slice(input.byteOffset, input.byteOffset + input.length));
const size = 900;
await sharp(raster(model, size), {
  raw: { width: size, height: size, channels: 4 },
}).webp({ quality: 94 }).toFile(process.argv[3]);
