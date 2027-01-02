import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { makeServer } from '../scripts/serve.mjs';
import { validAvatar, validPassword, validUsername } from '../web/identity-rules.js';

const avatar = { face: 2, hair: 3, robe: 2, color: 5, skin: 3, beads: 2 };
const credentials = { username: '明月_23', password: 'example visitor phrase' };
const account = (username) => ({ 'X-Yunyin-Account': encodeURIComponent(username) });

async function start(t, options = {}) {
  const accountDir = await mkdtemp(join(tmpdir(), 'temple-accounts-'));
  const servers = [];
  t.after(async () => {
    for (const server of servers) {
      if (server.listening) await new Promise((resolve) => server.close(resolve));
    }
    await rm(accountDir, { recursive: true, force: true });
  });
  async function listen() {
    const app = await makeServer({ ...options, accountDir });
    servers.push(app);
    app.listen(0, '127.0.0.1');
    await once(app, 'listening');
    const port = app.address().port;
    const origin = options.publicOrigin || 'http://127.0.0.1:' + port;
    // Use an actual HTTP request so the TLS proxy's preserved Host is testable.
    const call = (path, data, cookie = '', headers = {}, method) =>
      new Promise((resolve, reject) => {
        const req = request({
          hostname: '127.0.0.1', port, path,
          method: method || (data === undefined ? 'GET' : path === '/api/avatar' ? 'PUT' : 'POST'),
          headers: {
            Host: new URL(origin).host, cookie, Origin: origin,
            'Content-Type': 'application/json', ...headers,
          },
        }, async (response) => {
          try {
            let raw = '';
            response.setEncoding('utf8');
            for await (const chunk of response) raw += chunk;
            const h = response.headers;
            const set = h['set-cookie']?.[0] || '';
            const body = h['content-type']?.startsWith('application/json') ? JSON.parse(raw) : raw;
            resolve({ status: response.statusCode, body, headers: h, set, cookie: set.split(';')[0] });
          } catch (error) {
            reject(error);
          }
        });
        req.on('error', reject);
        if (data !== undefined) req.write(typeof data === 'string' ? data : JSON.stringify(data));
        req.end();
      });
    return { call, close: () => new Promise((resolve) => app.close(resolve)) };
  }
  return { ...(await listen()), accountDir, listen };
}

test('Profile rules handle multilingual usernames, password code points and the original six preset indices', () => {
  for (const name of ['明月_23', 'Jōdo', 'น้ำใจ', '구름', 'あさひ', 'visitor-02']) assert(validUsername(name));
  for (const name of ['.', '字', 'x'.repeat(25), ' x ', '#name', 'a b', 'a@b', '\u0301x']) {
    assert(!validUsername(name));
  }
  for (const password of ['🌙'.repeat(10), '文'.repeat(128)]) assert(validPassword(password));
  for (const password of ['🌙'.repeat(9), ' '.repeat(10), '文'.repeat(129), '123456789\ud800']) {
    assert(!validPassword(password));
  }
  assert(validAvatar(avatar));
  for (const key of Object.keys(avatar)) {
    for (const value of [-1, avatar[key] + 1, 0.5, '0', null, false]) {
      assert(!validAvatar({ ...avatar, [key]: value }));
    }
  }
  for (const value of [null, [], 'text', { face: 0 }, { ...avatar, wish: 'private' }]) {
    assert(!validAvatar(value));
  }
});

test('A guest creates no account files and the profile API rejects malformed or cross-origin requests', async (t) => {
  const { call, accountDir } = await start(t);
  const served = await call('/');
  assert.match(served.body, /<html data-sitting-room data-identity /);
  assert.doesNotMatch(await readFile(new URL('../web/index.html', import.meta.url), 'utf8'), /<html [^>]*data-identity/);
  const guest = await call('/api/me');
  assert.deepEqual(guest.body, { user: null });
  assert.match(guest.headers['cache-control'], /no-store/);
  assert.equal(guest.set, '');
  assert.equal((await call('/api/avatar', { avatar })).status, 401);
  assert.equal((await call('/api/register')).status, 405);
  assert.equal((await call('/api/login?username=no', credentials)).status, 404);
  assert.equal((await call('/api/login', '{')).status, 400);
  assert.equal((await call('/api/login', 'z'.repeat(4097))).status, 413);
  for (const [key, value, status] of [
    ['Origin', '', 403], ['Origin', 'null', 403], ['Origin', 'https://other.example', 403],
    ['Sec-Fetch-Site', 'cross-site', 403], ['Content-Type', 'text/plain', 415],
  ]) assert.equal((await call('/api/register', credentials, '', { [key]: value })).status, status);
  for (const data of [null, [], { ...credentials, wish: 'private' }, { ...credentials, password: 'short' },
    { ...credentials, username: '<invalid>' }]) {
    assert.equal((await call('/api/register', data)).status, 400);
  }
  assert.deepEqual(await readdir(accountDir), []);
});

test('Two devices restore the same avatar after restart while a different account is independent', async (t) => {
  let now = Date.now();
  const { call, close, listen, accountDir } = await start(t, { clock: () => now });
  const first = await call('/api/register', credentials);
  const blank = { user: { username: credentials.username, avatar: null } };
  assert.equal(first.status, 200);
  assert.deepEqual(first.body, blank);
  assert.match(first.set, /HttpOnly; SameSite=Strict/);
  assert.match(first.set, /Max-Age=604800/);
  const dup = await call('/api/register', { ...credentials, username: '明月_２３' });
  assert.deepEqual(dup.body, { error: 'username_taken' });
  assert.equal(dup.status, 409);
  const wrong = await call('/api/login', { ...credentials, password: 'invalid phrase' });
  assert.deepEqual(wrong.body, { error: 'invalid_credentials' });
  assert.equal(wrong.set, '');

  const second = await call('/api/login', credentials);
  assert.notEqual(second.cookie, first.cookie);
  assert.deepEqual(second.body, blank);
  const other = await call('/api/register', { ...credentials, username: 'Pine' });
  const stale = account('Pine');
  for (const [path, data] of [['/api/avatar', { avatar }], ['/api/logout', {}]]) {
    const staleRequest = await call(path, data, first.cookie, stale);
    assert.equal(staleRequest.status, 409);
    assert.deepEqual(staleRequest.body, { error: 'account_changed' });
  }
  for (const data of [{ avatar, username: 'Pine' }, { avatar: { ...avatar, wish: 'private' } },
    { avatar: { ...avatar, beads: 3 } }, { avatar: null }]) {
    const rejected = await call('/api/avatar', data, first.cookie);
    assert.equal(rejected.status, 400);
    assert.deepEqual(rejected.body, { error: 'invalid_avatar' });
  }
  assert.deepEqual((await call('/api/me', undefined, first.cookie)).body, blank);
  const saved = await call('/api/avatar', { avatar }, first.cookie, account(credentials.username));
  const expected = { user: { username: credentials.username, avatar } };
  assert.deepEqual(saved.body, expected);
  assert.deepEqual((await call('/api/me', undefined, second.cookie)).body, expected);
  assert.deepEqual((await call('/api/me', undefined, other.cookie)).body, { user: { username: 'Pine', avatar: null } });
  // Existing six-choice accounts survive an upgrade, and the current shape
  // remains readable on another device and after a process restart.
  const upgraded = { ...avatar, age: 2, build: 0, trim: 2 };
  const update = await call('/api/avatar', { avatar: upgraded }, second.cookie, account(credentials.username));
  assert.equal(update.status, 200);
  expected.user.avatar = upgraded;
  assert.deepEqual(update.body, expected);
  assert.deepEqual((await call('/api/me', undefined, first.cookie)).body, expected);
  for (const malformed of [{ ...avatar, trim: 2 }, { ...upgraded, age: -1 }, { ...upgraded, wish: 'x' }]) {
    assert.equal((await call('/api/avatar', { avatar: malformed }, first.cookie)).status, 400);
  }
  assert.deepEqual((await call('/api/me', undefined, other.cookie)).body, { user: { username: 'Pine', avatar: null } });
  const logout = await call('/api/logout', {}, first.cookie, account(credentials.username));
  assert.match(logout.set, /Max-Age=0/);
  assert.equal((await call('/api/avatar', { avatar }, first.cookie)).status, 401);
  assert.equal((await call('/accounts.sqlite')).status, 404);
  assert.equal((await call('/scripts/identity.mjs')).status, 404);
  await close();

  const path = join(accountDir, 'accounts.sqlite');
  const bytes = await readFile(path);
  assert(!bytes.includes(credentials.password));
  assert(!bytes.includes(second.cookie.split('=')[1]));
  const db = new DatabaseSync(path, { readOnly: true });
  const rows = db.prepare('SELECT salt, verifier FROM accounts').all();
  db.close();
  assert.equal(rows.length, 2);
  assert.notDeepEqual(rows[0].salt, rows[1].salt);
  assert.notDeepEqual(rows[0].verifier, rows[1].verifier);

  const restarted = await listen();
  assert.deepEqual((await restarted.call('/api/me', undefined, first.cookie)).body, { user: null });
  assert.deepEqual((await restarted.call('/api/me', undefined, second.cookie)).body, expected);
  const rotated = await restarted.call('/api/login', credentials, second.cookie);
  assert.deepEqual(rotated.body, expected);
  assert.notEqual(rotated.cookie, second.cookie);
  assert.deepEqual((await restarted.call('/api/me', undefined, second.cookie)).body, { user: null });
  now += 7 * 86400_000;
  assert.deepEqual((await restarted.call('/api/me', undefined, rotated.cookie)).body, { user: null });
  assert.equal((await restarted.call('/api/avatar', { avatar }, rotated.cookie)).status, 401);
});

test('An HTTPS host behind a loopback proxy keeps secure cookies, origin checks and shared sitting', async (t) => {
  const publicOrigin = 'https://temple.example';
  for (const invalid of ['http://temple.example', publicOrigin + '/api', publicOrigin + '?x=1']) {
    await assert.rejects(makeServer({ publicOrigin: invalid }), /TEMPLE_ORIGIN/);
  }
  await assert.rejects(makeServer({ lan: '10.0.0.1', publicOrigin }), /TEMPLE_ORIGIN/);
  const { call } = await start(t, { publicOrigin });
  const first = await call('/api/register', credentials);
  assert.equal(first.status, 200);
  assert.match(first.set, /^__Host-yunyin=/);
  assert.match(first.set, /Secure; Path=\//);
  assert.equal((await call('/api/me', undefined, first.cookie)).body.user.username, credentials.username);
  assert.equal((await call('/api/me', undefined, first.cookie, { Host: 'elsewhere.example' })).status, 403);
  assert.equal((await call('/api/logout', {}, first.cookie, {
    Origin: 'https://elsewhere.example', 'X-Forwarded-Host': 'elsewhere.example',
  })).status, 403);
  const sit = await call('/api/sitting', { action: 'join', id: '1'.repeat(32), seat: 1 }, first.cookie);
  assert.equal(sit.status, 200);
  assert.equal(sit.body.seat, 1);
  assert(!JSON.stringify(sit.body).includes(credentials.username));
});

test('Account storage stays outside the source tree and failures never expose storage details', async (t) => {
  const accountDir = fileURLToPath(new URL('../web', import.meta.url));
  await assert.rejects(makeServer({ accountDir }), /TEMPLE_ACCOUNT_DIR/);
  const host = await start(t);
  await writeFile(join(host.accountDir, 'accounts.sqlite'), 'unavailable test file');
  const result = await host.call('/api/register', credentials);
  assert.equal(result.status, 503);
  assert.equal(result.set, '');
  assert.deepEqual(result.body, { error: 'unavailable' });
});

test('Only one parallel registration wins and throttling resets after its time window', async (t) => {
  let now = 1000;
  const { call } = await start(t, { clock: () => now });
  const data = { ...credentials, username: 'Rain' };
  const registrations = await Promise.all([
    call('/api/register', data),
    call('/api/register', { ...data, username: 'RAIN' }),
  ]);
  assert.deepEqual(registrations.map((r) => r.status).sort(), [200, 409]);
  const winner = registrations.find((r) => r.status === 200);
  const username = winner.body.user.username;
  for (let i = 0; i < 60; i++) {
    const r = await call('/api/avatar', { avatar }, winner.cookie, account(username));
    assert.equal(r.status, 200);
  }
  const blocked = await call('/api/avatar', { avatar }, winner.cookie, account(username));
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers['retry-after'], '60');
  assert.deepEqual(blocked.body, { error: 'rate_limited' });
  now += 60_000;
  const saved = await call('/api/avatar', { avatar }, winner.cookie, account(username));
  assert.equal(saved.status, 200);
});
