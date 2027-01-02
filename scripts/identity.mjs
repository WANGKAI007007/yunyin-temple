// Optional accounts on the Node host. The static archive never contains a database.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { closeSync, lstatSync, mkdirSync, openSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { validAvatar, validPassword, validUsername } from '../web/identity-rules.js';

const methods = new Map([
  ['/api/me', 'GET'],
  ['/api/register', 'POST'],
  ['/api/login', 'POST'],
  ['/api/logout', 'POST'],
  ['/api/avatar', 'PUT'],
]);
const maxBytes = 4096;
const lifetime = 7 * 24 * 60 * 60;
const hash = promisify(scrypt);
const digest = (token) => createHash('sha256').update(token).digest();
const project = realpathSync(fileURLToPath(new URL('..', import.meta.url)));

function outsideProject(dir) {
  const path = relative(project, dir);
  if (!isAbsolute(path) && !path.startsWith('..' + sep) && path !== '..') {
    throw Error('TEMPLE_ACCOUNT_DIR must be outside the project');
  }
}

function openStore(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const base = realpathSync(dir);
  outsideProject(base);
  const path = join(base, 'accounts.sqlite');
  const existing = lstatSync(path, { throwIfNoEntry: false });
  if (existing && !existing.isFile()) throw Error('Invalid account database path');
  if (!existing) closeSync(openSync(path, 'ax', 0o600));
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      PRAGMA busy_timeout = 2000;
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY, username TEXT NOT NULL, salt BLOB NOT NULL, verifier BLOB NOT NULL,
        avatar TEXT
      ) STRICT;
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash BLOB PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id),
        expires INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
    `);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function profile(row) {
  if (!row) return { user: null };
  const avatar = row.avatar && JSON.parse(row.avatar);
  return { user: { username: row.username, avatar: validAvatar(avatar) ? avatar : null } };
}

function fields(data, ...keys) {
  return (
    data !== null &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    Object.keys(data).length === keys.length &&
    keys.every((key) => Object.hasOwn(data, key))
  );
}

async function readJSON(req) {
  if (Number(req.headers['content-length']) > maxBytes) return undefined;
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBytes) return undefined;
    chunks.push(chunk);
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
}

export function createIdentity({ directory, publicOrigin, clock = Date.now } = {}) {
  const dir = resolve(directory || join(homedir(), '.yunyin-temple'));
  outsideProject(dir);
  // Only allocate storage once a visitor actually uses an account.
  let db;
  const store = () => (db ??= openStore(dir));
  const cookieName = publicOrigin ? '__Host-yunyin' : 'yunyin';
  const flags = publicOrigin ? 'Secure; Path=/' : 'Path=/api';
  const cookie = (token) =>
    `${cookieName}=${token}; HttpOnly; SameSite=Strict; ${flags}; Max-Age=${token ? lifetime : 0}`;

  // Bound expensive operations across the process and per name. Never trust forwarded IPs.
  let busy = 0;
  const attempts = new Map();
  function allow(key, ceiling) {
    const now = clock();
    for (const [name, value] of attempts) if (value.until <= now) attempts.delete(name);
    const slot = attempts.get(key) || { until: now + 60_000, used: 0 };
    if (slot.used >= ceiling || attempts.size >= 2048) return false;
    slot.used++;
    attempts.set(key, slot);
    return true;
  }

  async function handle(req, res) {
    const send = (status, data, setCookie) => {
      if (setCookie) res.setHeader('Set-Cookie', setCookie);
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Referrer-Policy': 'no-referrer',
      });
      res.end(JSON.stringify(data));
    };
    const fail = (status, error) => send(status, { error });
    const limit = () => {
      res.setHeader('Retry-After', '60');
      return fail(429, 'rate_limited');
    };
    try {
      const path = req.url;
      if (!methods.has(path)) return fail(404, 'not_found');
      if (req.method !== methods.get(path)) return fail(405, 'method_not_allowed');
      const source = req.headers['sec-fetch-site'];
      const from = req.headers.origin;
      const expected = publicOrigin || 'http://' + req.headers.host;
      if (
        (source && source !== 'same-origin' && source !== 'none') ||
        ((from !== undefined || req.method !== 'GET') && from !== expected)
      ) {
        return fail(403, 'forbidden');
      }
      let data;
      if (req.method !== 'GET') {
        if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] || '')) {
          return fail(415, 'invalid_type');
        }
        try {
          data = await readJSON(req);
        } catch {
          return fail(400, 'invalid_json');
        }
        if (data === undefined) {
          req.resume();
          res.setHeader('Connection', 'close');
          return fail(413, 'too_large');
        }
      }
      const pair = (req.headers.cookie || '').split(/;\s*/).find((x) => x.startsWith(cookieName + '='));
      const token = pair?.slice(cookieName.length + 1);
      const current = token && /^[a-zA-Z0-9_-]{43}$/.test(token) ? digest(token) : null;
      const revoke = () => {
        if (current) store().prepare('DELETE FROM sessions WHERE token_hash=?').run(current);
      };
      if (path === '/api/me' || path === '/api/avatar' || path === '/api/logout') {
        const row = current && store()
          .prepare(`
            SELECT id, username, avatar FROM accounts JOIN sessions ON id=account
            WHERE token_hash=? AND expires>?
          `)
          .get(current, clock());
        if (path === '/api/me') return send(200, profile(row));
        // A second tab can log in as somebody else while this editor is open.
        // The header is a precondition, never an account lookup or a credential.
        const expectedName = req.headers['x-yunyin-account'];
        if (row && expectedName !== undefined && expectedName !== encodeURIComponent(row.username)) {
          return fail(409, 'account_changed');
        }
        if (path === '/api/logout') {
          if (!fields(data)) return fail(400, 'invalid_data');
          revoke();
          return send(200, { user: null }, cookie(''));
        }
        if (!row) return fail(401, 'unauthorized');
        if (!fields(data, 'avatar') || !validAvatar(data.avatar)) return fail(400, 'invalid_avatar');
        if (!allow('avatar:' + row.id, 60)) return limit();
        row.avatar = JSON.stringify(data.avatar);
        store().prepare('UPDATE accounts SET avatar=? WHERE id=?').run(row.avatar, row.id);
        return send(200, profile(row));
      }

      if (!fields(data, 'username', 'password')) return fail(400, 'invalid_data');
      if (!validUsername(data.username)) return fail(400, 'invalid_username');
      if (!validPassword(data.password)) return fail(400, 'invalid_password');
      const username = data.username.trim().normalize('NFKC');
      const id = username.toLowerCase();
      if (busy >= 2 || !allow('ip:' + req.socket.remoteAddress, 60) || !allow('auth:' + id, 10)) {
        return limit();
      }
      const register = path === '/api/register';
      const conn = store();
      const account = !register && conn.prepare('SELECT salt, verifier FROM accounts WHERE id=?').get(id);
      const salt = account?.salt || randomBytes(16);
      let verifier;
      busy++;
      try {
        verifier = await hash(data.password, salt, 32, {
          N: 131072,
          r: 8,
          p: 1,
          maxmem: 160 * 1024 * 1024,
        });
      } finally {
        busy--;
      }
      if (!register && (!account || !timingSafeEqual(account.verifier, verifier))) {
        return fail(401, 'invalid_credentials');
      }
      const fresh = randomBytes(32).toString('base64url');
      const now = clock();
      let user;
      conn.exec('BEGIN IMMEDIATE');
      try {
        if (register) {
          const created = conn
            .prepare(`
              INSERT INTO accounts (id, username, salt, verifier)
              VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
            `)
            .run(id, username, salt, verifier);
          if (!created.changes) {
            conn.exec('ROLLBACK');
            return fail(409, 'username_taken');
          }
        }
        revoke();
        conn.prepare('DELETE FROM sessions WHERE expires<=?').run(now);
        conn.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(digest(fresh), id, now + lifetime * 1000);
        user = profile(conn.prepare('SELECT username, avatar FROM accounts WHERE id=?').get(id));
        conn.exec('COMMIT');
      } catch (error) {
        conn.exec('ROLLBACK');
        throw error;
      }
      return send(200, user, cookie(fresh));
    } catch {
      // Never send stack traces, database errors or bound values to the browser.
      return fail(503, 'unavailable');
    }
  }
  return { handle, close: () => db?.close() };
}
