import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { avatarSchema, hostedAvatar } from '../scripts/avatar-d1.mjs';

test('Hosted avatars follow the verified login and accept only complete legacy or current choices', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(avatarSchema);
  const d1 = { prepare(sql) {
    const query = db.prepare(sql);
    return { bind: (...args) => ({ first: () => query.get(...args), run: () => query.run(...args) }) };
  }};
  const origin = 'https://temple.example';
  const get = async id => {
    const r = await hostedAvatar(new Request(origin + '/api/me'), d1, id);
    assert.match(r.headers.get('cache-control'), /no-store/);
    return (await r.json()).user;
  };
  const a = await get('first'), b = await get('second');
  assert.equal(await get(null), null);
  assert.equal(a.avatar, null);
  assert.notEqual(a.key, b.key);
  const avatar = { face: 2, hair: 3, skin: 0, robe: 1, color: 5, beads: 1 };
  const save = (id, body, extra = {}) => hostedAvatar(new Request(origin + '/api/avatar', {
    method: 'PUT', body: JSON.stringify(body),
    headers: { origin, 'x-yunyin-account': a.key, 'content-type': 'application/json', ...extra },
  }), d1, id);
  assert.equal((await save(null, { avatar })).status, 401);
  assert.equal((await save('second', { avatar })).status, 409);
  assert.equal((await save('first', { avatar }, { origin: 'https://elsewhere.example' })).status, 403);
  for (const bad of [{ avatar, user: b }, { avatar, wish: 'no' }, { avatar: { ...avatar, hair: 4 } },
    { avatar: { ...avatar, wish: 'x'.repeat(1024) } }, { avatar: null }]) {
    assert.equal((await save('first', bad)).status, 400);
  }
  assert.equal((await save('first', { avatar })).status, 200);
  assert.deepEqual((await get('first')).avatar, avatar);
  avatar.color = 2;
  assert.equal((await save('first', { avatar })).status, 200);
  assert.deepEqual((await get('first')).avatar, avatar);
  const updated = { ...avatar, age: 1, build: 2, trim: 1 };
  assert.equal((await save('first', { avatar: updated })).status, 200);
  for (const malformed of [{ ...avatar, age: 1 }, { ...updated, age: 3 },
    { ...updated, build: 0.5 }, { ...updated, email: 'x' }]) {
    assert.equal((await save('first', { avatar: malformed })).status, 400);
  }
  assert.deepEqual((await get('first')).avatar, updated);
  assert.deepEqual(await get('second'), b);
  assert.equal(db.prepare('SELECT count(*) AS n FROM visitor_avatars').get().n, 1);
});
