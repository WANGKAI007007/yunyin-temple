// Sites passes the server-verified subject. Never take a user id from a form or URL.
import { validAvatar } from '../web/identity-rules.js';

export const avatarSchema =
  'CREATE TABLE visitor_avatars (owner TEXT PRIMARY KEY NOT NULL, appearance TEXT NOT NULL)';

const fail = (error, status) => reply({ error }, status);
function reply(value, status = 200) {
  return Response.json(value, { status, headers: {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  } });
}
async function scopedId(subject) {
  const bytes = new TextEncoder().encode('yunyin/avatar/1/' + subject);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, n => n.toString(16).padStart(2, '0')).join('');
}
async function readAvatar(request) {
  if (!request.body || Number(request.headers.get('content-length')) > 512) return null;
  const reader = request.body.getReader();
  const result = new Uint8Array(512);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > result.length) {
        await reader.cancel();
        return null;
      }
      result.set(value, length);
      length += value.byteLength;
    }
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(result.subarray(0, length)));
    return data && Object.keys(data).length === 1 && validAvatar(data.avatar) ? data.avatar : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

// The hosted variant has no site passwords, refresh tokens or email address fields.
// The comparison key guards against a stale editor in another tab, not authentication.
export async function hostedAvatar(request, db, subject) {
  const read = request.method === 'GET';
  if (!read && request.method !== 'PUT') return fail('method_not_allowed', 405);
  if (!subject) return read ? reply({ user: null }) : fail('unauthorized', 401);
  if (!db) return fail('unavailable', 503);
  try {
    const owner = await scopedId(subject);
    const key = owner.slice(0, 24);
    let avatar = null;
    if (read) {
      const row = await db.prepare('SELECT appearance FROM visitor_avatars WHERE owner = ?')
        .bind(owner).first();
      if (row) {
        avatar = JSON.parse(row.appearance);
        if (!validAvatar(avatar)) return fail('unavailable', 503);
      }
    } else {
      const h = request.headers;
      if (h.get('origin') !== new URL(request.url).origin ||
          (h.has('sec-fetch-site') && h.get('sec-fetch-site') !== 'same-origin') ||
          !/^application\/json(?:;|$)/i.test(h.get('content-type') || '')) return fail('forbidden', 403);
      if (h.get('x-yunyin-account') !== key) return fail('account_changed', 409);
      avatar = await readAvatar(request);
      if (!avatar) return fail('invalid_avatar', 400);
      await db.prepare(
        'INSERT INTO visitor_avatars(owner,appearance) VALUES (?,?) ' +
        'ON CONFLICT(owner) DO UPDATE SET appearance=excluded.appearance'
      ).bind(owner, JSON.stringify(avatar)).run();
    }
    return reply({ user: { key, avatar } });
  } catch {
    return fail('unavailable', 503);
  }
}
