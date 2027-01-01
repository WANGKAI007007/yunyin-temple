import test from 'node:test';
import assert from 'node:assert/strict';
import { bronzeGLB } from '../scripts/export-bronze.mjs';
import { buddha } from '../web/buddha.js';

test('The portable GLB preserves all six batches, source geometry and indices', async () => {
  const b = await bronzeGLB(),
    end = 20 + b.readUInt32LE(12);
  assert.equal(b.toString('ascii', 0, 4), 'glTF');
  assert.equal(b.readUInt32LE(4), 2);
  assert.equal(b.readUInt32LE(8), b.length);
  assert.equal(b.toString('ascii', 16, 20), 'JSON');
  assert.equal(b.toString('ascii', end + 4, end + 8), 'BIN\0');
  const doc = JSON.parse(b.toString('utf8', 20, end)),
    bin = b.subarray(end + 8);
  assert.equal(b.readUInt32LE(end), bin.length);
  assert.equal(doc.buffers[0].byteLength, bin.length);
  assert.equal(doc.asset.extras.license, 'MIT');
  const original = buddha();
  assert.equal(doc.meshes.length, original.children.length);
  function unpack(i) {
    const a = doc.accessors[i],
      v = doc.bufferViews[a.bufferView];
    const T = a.componentType === 5123 ? Uint16Array : Float32Array;
    assert.equal(v.byteOffset % 4, 0);
    assert.ok(v.byteOffset + v.byteLength <= bin.length);
    const count = a.count * (a.type === 'SCALAR' ? 1 : 3);
    assert.equal(count * T.BYTES_PER_ELEMENT, v.byteLength);
    return new T(bin.buffer, bin.byteOffset + v.byteOffset, count);
  }
  for (const [k, mesh] of doc.meshes.entries()) {
    const p = mesh.primitives[0],
      geo = original.children[k].geometry;
    assert.deepEqual(unpack(p.indices), geo.index.array);
    assert.deepEqual(unpack(p.attributes.POSITION), geo.attributes.position.array);
    assert.ok(unpack(p.attributes.COLOR_0).every((v) => v >= 0 && v <= 1));
    const ns = unpack(p.attributes.NORMAL);
    for (let i = 0; i < ns.length; i += 3)
      assert.ok(Math.abs(Math.hypot(ns[i], ns[i + 1], ns[i + 2]) - 1) < 1e-5);
  }
});
