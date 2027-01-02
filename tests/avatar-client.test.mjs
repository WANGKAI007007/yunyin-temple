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
  assert.match(await read('avatar.js'), /setVisitor\(saved\)/);
});
