// Small, dependency-free STORE archives for local ASCII project paths.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const byte of bytes) c = (c >>> 8) ^ crcTable[(c ^ byte) & 255];
  return (c ^ 0xffffffff) >>> 0;
}

export function makeZip(images) {
  const files = [],
    directory = [];
  const word = (value) => [value & 255, (value >>> 8) & 255];
  const long = (value) => [...word(value), ...word(value >>> 16)];
  let offset = 0,
    size = 0;
  if (!images.size || images.size > 4096) throw Error('Unexpected file count');
  for (const [name, bytes] of images) {
    if (
      !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.[a-zA-Z0-9_.-]+$/.test(name) ||
      !(bytes instanceof Uint8Array) ||
      !bytes.length ||
      bytes.length > 32 * 1024 * 1024
    )
      throw Error('Invalid ZIP entry');
    const path = new TextEncoder().encode(name);
    const data = [
      ...word(20),
      ...word(0),
      ...word(0),
      ...word(0),
      ...word(33),
      ...long(crc32(bytes)),
      ...long(bytes.length),
      ...long(bytes.length),
      ...word(path.length),
      ...word(0),
    ];
    const local = Uint8Array.of(...long(0x04034b50), ...data, ...path);
    const info = Uint8Array.of(
      ...long(0x02014b50),
      ...word(20),
      ...data,
      ...word(0),
      ...word(0),
      ...word(0),
      ...long(0),
      ...long(offset),
      ...path
    );
    if (offset + local.length + bytes.length > 512 * 1024 * 1024)
      throw Error('Too large for this ZIP writer');
    files.push(local, bytes);
    directory.push(info);
    offset += local.length + bytes.length;
    size += info.length;
  }
  const end = Uint8Array.of(
    ...long(0x06054b50),
    ...word(0),
    ...word(0),
    ...word(images.size),
    ...word(images.size),
    ...long(size),
    ...long(offset),
    ...word(0)
  );
  return new Blob([...files, ...directory, end], { type: 'application/zip' });
}
