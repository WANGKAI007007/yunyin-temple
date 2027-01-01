import test from 'node:test';
import assert from 'node:assert/strict';
import { bronzeGLB } from '../scripts/export-bronze.mjs';
import { buddha } from '../web/buddha.js';

test('Study GLB retains the dense sculpture, seated reliefs, finish colours and normals', async () => {
  const bytes = await bronzeGLB({ study: true });
  const end = 20 + bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.toString('utf8', 20, end));
  const payload = bytes.subarray(end + 8);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.equal(bytes.readUInt32LE(end), payload.length);
  assert.equal(doc.asset.extras.study.attendants, false);
  assert.equal(doc.asset.extras.license, 'MIT');
  assert.equal(doc.meshes.length, 6);
  assert.equal(doc.materials.length, 6);

  function unpack(accessor, scalar) {
    const a = doc.accessors[accessor];
    const v = doc.bufferViews[a.bufferView];
    const Type = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
    const length = a.count * (scalar ? 1 : 3);
    assert.equal(v.target, scalar ? 34963 : 34962);
    assert.equal(v.byteOffset % 4, 0);
    assert.equal(v.byteLength, length * Type.BYTES_PER_ELEMENT);
    assert.ok(v.byteOffset + v.byteLength <= payload.length);
    return new Type(payload.buffer, payload.byteOffset + v.byteOffset, length);
  }

  const original = buddha({ study: true, backdrop: true });
  const nodes = doc.scenes[doc.scene].nodes;
  const widths = doc.meshes.map((m) => doc.accessors[m.primitives[0].indices].componentType);
  assert.ok(widths.includes(5123) && widths.includes(5125), 'Expected both index widths');
  assert.deepEqual(
    nodes.map((i) => doc.nodes[i].mesh),
    [0, 1, 2, 3, 4, 5]
  );
  for (const [index, child] of original.children.entries()) {
    const { attributes, index: source } = child.geometry;
    const primitive = doc.meshes[index].primitives[0];
    const { metallicFactor, roughnessFactor } =
      doc.materials[primitive.material].pbrMetallicRoughness;
    assert.ok(metallicFactor > 0 && metallicFactor < 1);
    assert.ok(roughnessFactor > 0 && roughnessFactor < 1);
    assert.deepEqual(unpack(primitive.indices, true), source.array);
    assert.deepEqual(unpack(primitive.attributes.POSITION), attributes.position.array);
    const n = unpack(primitive.attributes.NORMAL);
    const c = unpack(primitive.attributes.COLOR_0);
    const src = attributes.color.array;
    const norm = attributes.normal.array;
    assert.equal(n.length, src.length);
    assert.equal(c.length, src.length);
    for (let i = 0; i < src.length; i += 3) {
      const peak = Math.max(1, src[i], src[i + 1], src[i + 2]);
      const length = Math.hypot(norm[i], norm[i + 1], norm[i + 2]);
      assert.ok(Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < 1e-6);
      for (let j = i; j < i + 3; j++) {
        assert.ok(Math.abs(c[j] - Math.max(0, src[j] / peak)) < 1e-6);
        if (length > 1e-9) assert.ok(Math.abs(n[j] - norm[j] / length) < 1e-6);
      }
    }
  }
});
