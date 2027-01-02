import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startingLook, sameLook, accountCall, getLook, putLook, guestSlot, fittingSlot,
} from '../web/avatar-client.js';
import { readFile } from 'node:fs/promises';

test('Local guest choices are distinct from short-lived sign-in drafts and contain no extra fields', t => {
  const values = new Map();
  const store = {
    getItem: k => values.get(k), setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k),
  };
  globalThis.window = { localStorage: store, sessionStorage: store };
  t.after(() => delete globalThis.window);
  const edited = { ...startingLook, robe: 2 };
  assert(!sameLook(startingLook, edited));
  assert(putLook('localStorage', guestSlot, edited));
  assert(putLook('sessionStorage', fittingSlot, startingLook));
  assert(!putLook('localStorage', guestSlot, { ...edited, password: 'invalid' }));
  assert(sameLook(getLook('localStorage', guestSlot), edited));
  assert(putLook('sessionStorage', fittingSlot, null));
  assert.equal(getLook('sessionStorage', fittingSlot), null);
  values.set(guestSlot, '{malformed');
  assert.equal(getLook('localStorage', guestSlot), null);
  globalThis.window.localStorage = null;
  assert(!putLook('localStorage', guestSlot, edited));
});

test('Account client checks the intended login and never sends data in the URL', async t => {
  const user = { username: '行者', avatar: startingLook };
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    sent.push([url, init]);
    if (url === '/api/login') return Response.json({ error: 'invalid_credentials' }, { status: 401 });
    return Response.json({ user: url === '/api/logout' ? null : user });
  });
  assert.deepEqual(await accountCall('me'), user);
  assert.equal(sent[0][1].body, undefined);
  assert.deepEqual(await accountCall('avatar', { avatar: startingLook }, user.username), user);
  const [url, put] = sent[1];
  assert.equal(url, '/api/avatar');
  assert.equal(put.method, 'PUT');
  assert.equal(put.headers['X-Yunyin-Account'], encodeURIComponent(user.username));
  assert.equal(put.credentials, 'same-origin');
  assert.equal(put.redirect, 'error');
  assert.deepEqual(JSON.parse(put.body), { avatar: startingLook });
  await assert.rejects(accountCall('avatar', { avatar: startingLook }, 'elsewhere'), /account_changed/);
  await assert.rejects(accountCall('login', {}), /invalid_credentials/);
  assert.equal(await accountCall('logout', {}, user.username), null);
});

test('Avatar views have separate controls, a non-GET form and a profile deep link', async () => {
  const read = path => readFile(new URL('../web/' + path, import.meta.url), 'utf8');
  const html = await read('index.html');
  assert.match(html, /id="av-form" method="post"/);
  assert.match(html, /aria-controls="appearance"/);
  assert.deepEqual([...html.matchAll(/data-preview="(.*?)"/g)].map(m => m[1]), ['full','portrait','preview']);
  assert.match(await read('visit.js'), /params.get\('profile'\) === '1'/);
  assert.match(await read('avatar.js'), /setVisitor\(saved \|\| startingLook\)/);
});

test('Old guest saves and sign-in drafts hydrate without writing back before consent', t => {
  const old = { face: 1, hair: 2, robe: 2, skin: 3, color: 4, beads: 2 };
  const current = { ...old, age: 0, build: 1, trim: 0 };
  assert(sameLook(old, current));
  assert(!sameLook(old, { ...current, age: 1 }));
  assert(!sameLook(old, { ...current, build: 0 }));
  assert(!sameLook(old, { ...current, trim: 2 }));
  const values = new Map([[guestSlot, JSON.stringify(old)], [fittingSlot, JSON.stringify(old)]]);
  const store = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  globalThis.window = { localStorage: store, sessionStorage: store };
  t.after(() => delete globalThis.window);
  for (const [storage, key] of [['localStorage', guestSlot], ['sessionStorage', fittingSlot]]) {
    assert.deepEqual(getLook(storage, key), current);
    assert.deepEqual(JSON.parse(values.get(key)), old);
    assert(putLook(storage, key, old));
    assert.deepEqual(JSON.parse(values.get(key)), current);
    const edited = { ...current, age: 2, build: 0, trim: 1 };
    assert(putLook(storage, key, edited));
    assert.deepEqual(getLook(storage, key), edited);
  }
});

test('An existing account upgrades only on save, and never sends partial or extra fields', async t => {
  const old = { face: 1, hair: 1, robe: 2, skin: 2, color: 5, beads: 1 };
  const current = { ...old, age: 0, build: 1, trim: 0 };
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const payload = init.body ? JSON.parse(init.body) : null;
    requests.push([url, payload]);
    return Response.json({ user: { username: 'Visitor', avatar: payload?.avatar ?? old } });
  });
  const me = await accountCall('me');
  assert.deepEqual(me.avatar, current);
  assert.deepEqual(requests, [['/api/me', null]]);
  await accountCall('avatar', { avatar: old }, 'Visitor');
  assert.deepEqual(requests[1], ['/api/avatar', { avatar: current }]);
  const edited = { ...current, age: 2, trim: 2, build: 0 };
  const user = await accountCall('avatar', { avatar: edited }, 'Visitor');
  assert.deepEqual(user.avatar, edited);
  for (const bad of [{ avatar: { ...old, age: 2 } }, { avatar: edited, name: 'x' },
    { avatar: { ...edited, text: 'x' } }, { avatar: { ...edited, trim: 3 } }]) {
    await assert.rejects(accountCall('avatar', bad, 'Visitor'), /invalid_avatar/);
  }
  assert.equal(requests.length, 3);
});
