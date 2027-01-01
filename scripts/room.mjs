// Shared HTTP contract for local Node rooms and the hosted Worker.
export const sittingPath = '/api/sitting';
export const maxMessageBytes = 256;
export const capacity = 12;
export const lease = 25_000;

function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
const fail = (status) => reply({ error: status }, status);

function valid(data) {
  return (
    data !== null &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    Object.keys(data).length === (Object.hasOwn(data, 'minutes') ? 4 : 3) &&
    (!Object.hasOwn(data, 'minutes') || [1, 3, 5, 10].includes(data.minutes)) &&
    typeof data.id === 'string' &&
    /^[0-9a-f]{32}$/.test(data.id) &&
    Number.isInteger(data.seat) &&
    data.seat >= 1 &&
    data.seat <= capacity &&
    ['join', 'pulse', 'leave'].includes(data.action)
  );
}

// A client may omit Content-Length. Do not call request.json() on an unbounded stream.
async function readAction(request) {
  if (Number(request.headers.get('content-length')) > maxMessageBytes) return fail(413);
  if (!request.body) return fail(400);
  const bytes = new Uint8Array(maxMessageBytes);
  let length = 0;
  const reader = request.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > maxMessageBytes) {
        reader.cancel().catch(() => {});
        return fail(413);
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    const value = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length))
    );
    return valid(value) ? value : fail(400);
  } catch {
    return fail(400);
  } finally {
    reader.releaseLock();
  }
}

// Never write a usable invitation code or seat credential to a storage backend.
// Even a reused token maps to unrelated memberships in two different rooms.
async function opaqueKey(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function sittingHandler(transact, { clock = Date.now, publicOrigin } = {}) {
  // If the caller sits behind a reverse proxy, supply its configured external
  // origin. Never infer the expected origin from arbitrary forwarded headers.
  const external = publicOrigin && new URL(publicOrigin).origin;
  return async function handle(request) {
    const { origin, pathname, search } = new URL(request.url);
    if (pathname !== sittingPath) return fail(404);
    if (search && !/^\?room=[0-9a-f]{24}$/.test(search)) return fail(400);
    if (!['GET', 'POST'].includes(request.method)) return fail(405);
    const from = request.headers.get('origin');
    if ((from !== null || request.method === 'POST') && from !== (external || origin)) return fail(403);
    const source = request.headers.get('sec-fetch-site');
    if (source && source !== 'same-origin' && source !== 'none') return fail(403);
    let action;
    if (request.method === 'POST') {
      const type = request.headers.get('content-type') || '';
      if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(type)) return fail(415);
      action = await readAction(request);
      if (action instanceof Response) return action;
    }
    try {
      const [room, member] = await Promise.all([
        search ? opaqueKey('room:' + search) : 'public',
        action ? opaqueKey('seat:' + search + ':' + action.id) : '',
      ]);
      const now = clock();
      const op = action?.action;
      const rows = await transact({
        room,
        member,
        now,
        op,
        preferred: action?.seat,
        minutes: action?.minutes ?? 3,
      });
      // Whitelist response fields instead of exposing any private storage row.
      const participants = rows.map(({ seat, startedAt, minutes }) => ({ seat, startedAt, minutes }));
      const seats = participants.map(({ seat }) => seat);
      const data = { seats, participants, now };
      if (op) {
        data.seat = rows.find((row) => row.mine)?.seat ?? 0;
        data.full = op === 'join' && !data.seat && rows.length === capacity;
      }
      return reply(data);
    } catch {
      // Never return SQL, bound parameters, or provider error text to visitors.
      // An unavailable room is not a successful reservation.
      return fail(503);
    }
  };
}

// Each Node transaction is synchronous, including allocation and snapshot.
// Sweep all rooms on any request, including abandoned invitation-only groups.
export function createSittingRoom(options) {
  const rooms = new Map();
  return sittingHandler(({ room, member, now, op, preferred, minutes }) => {
    for (const [key, slots] of rooms) {
      for (let i = 0; i < capacity; i++) {
        if (slots[i] && slots[i].expires <= now) slots[i] = null;
      }
      if (!slots.some(Boolean)) rooms.delete(key);
    }
    const slots = rooms.get(room) ?? Array(capacity).fill(null);
    if (op) {
      let index = slots.findIndex((slot) => slot?.member === member);
      if (op === 'leave') {
        if (index >= 0) slots[index] = null;
        if (!slots.some(Boolean)) rooms.delete(room);
      } else {
        if (op === 'join' && index < 0) {
          index = slots[preferred - 1] ? slots.indexOf(null) : preferred - 1;
          if (index >= 0) {
            slots[index] = { member, startedAt: now, minutes, expires: now + lease };
            rooms.set(room, slots);
          }
        }
        // A duplicate join cannot change duration. A late pulse cannot rejoin.
        if (index >= 0) {
          const slot = slots[index];
          slot.expires = Math.min(
            slot.startedAt + slot.minutes * 60000,
            Math.max(slot.expires, now + lease)
          );
        }
      }
    }
    return slots.flatMap((slot, i) =>
      slot
        ? [
            {
              seat: i + 1,
              startedAt: slot.startedAt,
              minutes: slot.minutes,
              mine: slot.member === member,
            },
          ]
        : []
    );
  }, options);
}
