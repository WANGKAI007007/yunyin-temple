import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createSittingRoom, sittingPath } from '../scripts/room.mjs';
import { createD1SittingRoom, sittingSchema } from '../scripts/room-d1.mjs';

// Real SQLite and transactions, wrapped with just the two D1 calls we use.
function withSqlite(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const statement of sittingSchema) sqlite.exec(statement);
  return {
    sqlite,
    prepare: (sql) => ({ bind: (...args) => ({ sql, args }) }),
    async batch(queries) {
      await new Promise((resolve) => setImmediate(resolve));
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const data = queries.map(({ sql, args }) => ({
          success: true,
          results: sqlite.prepare(sql).all(...args),
        }));
        sqlite.exec('COMMIT');
        return data;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
  };
}

const site = 'https://temple.example';
const guest = (n, seat = 5, action = 'join', minutes = 1) => ({
  id: n.toString(16).padStart(32, '0'),
  seat,
  action,
  minutes,
});
const group = '?room=' + 'ab'.repeat(12);
const other = '?room=' + 'cd'.repeat(12);
function request(query = '', data, host = site, origin = site) {
  return new Request(
    host + sittingPath + query,
    data
      ? {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: origin,
            'Sec-Fetch-Site': 'same-origin',
          },
          body: JSON.stringify(data),
        }
      : undefined
  );
}
const send = async (handler, ...args) => {
  const result = await handler(request(...args));
  assert.equal(result.status, 200);
  return result.json();
};

for (const backend of ['Node', 'D1 SQL']) {
  const build = (t, options) =>
    backend === 'Node' ? createSittingRoom(options) : createD1SittingRoom(withSqlite(t), options);

  test(
    backend + ' isolates public and private groups, even when the client uses the same ID',
    async (t) => {
      const handle = build(t, { clock: () => 1000 });
      const member = guest(1, 2, 'join', 5);
      const joined = await send(handle, group, member);
      assert.deepEqual(joined, {
        now: 1000,
        seat: 2,
        seats: [2],
        full: false,
        participants: [{ seat: 2, startedAt: 1000, minutes: 5 }],
      });
      assert(!JSON.stringify(joined).includes(member.id));
      assert(!JSON.stringify(joined).includes(group.slice(6)));
      assert.deepEqual((await send(handle, other)).seats, []);
      assert.deepEqual((await send(handle, '')).seats, []);
      assert.equal((await send(handle, '', guest(1, 9))).seat, 9);
      assert.equal((await send(handle, other, guest(1, 4))).seat, 4);
      assert.deepEqual((await send(handle, group, guest(1, 1, 'leave'))).seats, []);
      assert.deepEqual((await send(handle, other)).seats, [4]);
      assert.deepEqual((await send(handle, '')).seats, [9]);
    }
  );

  test(
    backend + ' keeps original times, expires sessions at duration and ignores stale pulses',
    async (t) => {
      let now = 10_000;
      const handle = build(t, { clock: () => now });
      const original = await send(handle, group, guest(3));
      now += 10_000;
      assert.deepEqual(
        (await send(handle, group, guest(3, 7, 'join', 10))).participants,
        original.participants
      );
      for (const at of [40_000, 60_000, 69_999]) {
        now = at;
        const result = await send(handle, group, guest(3, 7, 'pulse', 10));
        assert.equal(result.seat, 5);
        assert.deepEqual(result.participants, original.participants);
      }
      now = 70_000;
      assert.equal((await send(handle, group, guest(3, 5, 'pulse'))).seat, 0);
      assert.deepEqual((await send(handle, group)).seats, []);
      assert.equal((await send(handle, group, guest(4))).seat, 5);
      now += 25000;
      assert.deepEqual((await send(handle, group)).seats, []);
      assert.equal((await send(handle, group, guest(4, 5, 'pulse'))).seat, 0);
    }
  );

  test(
    backend + ' accepts only exact room codes, bounded durations and the configured origin',
    async (t) => {
      const handle = build(t, { publicOrigin: site });
      const internal = 'http://internal.example';
      const good = guest(1);
      assert.equal((await send(handle, group, good, internal)).seat, 5);
      assert.equal((await handle(request(group, good, internal, internal))).status, 403);
      const forged = request(group, good, internal, 'https://other.example');
      forged.headers.set('x-forwarded-host', 'other.example');
      forged.headers.set('x-forwarded-proto', 'https');
      assert.equal((await handle(forged)).status, 403);
      for (const path of [
        '?room=',
        '?room=guest',
        group.slice(0, -1),
        group + '1',
        group + '&a=1',
        group + '&' + group.slice(1),
        '?room=' + 'AB'.repeat(12),
        '?room=%61' + group.slice(7),
      ]) {
        assert.equal((await handle(request(path, good))).status, 400);
      }
      for (const minutes of [0, 2, 60, '3', false, null, {}, [1]]) {
        assert.equal((await handle(request(group, { ...good, minutes }))).status, 400);
      }
      assert.equal((await handle(request(group, { ...good, wish: 'private' }))).status, 400);
    }
  );
}

test('D1 SQL reserves 12 distinct seats across separate handlers, with no history after expiry', async (t) => {
  let now = 123456;
  const db = withSqlite(t);
  const handlers = Array.from({ length: 4 }, () => createD1SittingRoom(db, { clock: () => now }));
  const join = (i) => send(handlers[i % 4], group, guest(i));
  const duplicate = await Promise.all([join(0), join(0)]);
  assert.deepEqual(
    duplicate.map((r) => r.seat),
    [5, 5]
  );
  const results = await Promise.all(Array.from({ length: 15 }, (_, i) => join(i + 1)));
  const claimed = results.map((r) => r.seat).filter(Boolean);
  assert.equal(claimed.length, 11);
  assert.equal(new Set(claimed).size, 11);
  assert(!claimed.includes(5));
  assert.equal(results.filter((r) => r.full && r.seat === 0).length, 4);
  const snapshot = await send(handlers[2], group);
  assert.deepEqual(
    snapshot.seats,
    Array.from({ length: 12 }, (_, i) => i + 1)
  );
  assert.deepEqual(
    snapshot.participants.map((p) => p.seat),
    snapshot.seats
  );
  const stored = db.sqlite.prepare('SELECT room, member FROM sitting_seats WHERE seat=5').get();
  assert.notEqual(stored.room, group.slice(6));
  assert.notEqual(stored.member, guest(0).id);
  assert.equal((await join(0)).seat, 5);
  await send(handlers[0], group, guest(0, 5, 'leave'));
  assert.equal((await send(handlers[1], group, guest(0, 5, 'pulse'))).seat, 0);
  assert.equal((await join(40)).seat, 5);
  now += 25000;
  await send(handlers[0], '');
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM sitting_seats').get().n, 0);
});

test('D1 failures do not fake a seat or leak storage details, and the next request can retry', async (t) => {
  const db = withSqlite(t);
  const handle = createD1SittingRoom(db);
  const batch = db.batch;
  db.batch = async () => {
    throw Error('private deployment error');
  };
  const failed = await handle(request(group, guest(1)));
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { error: 503 });
  db.batch = batch;
  assert.equal((await send(handle, group, guest(1))).seat, 5);
});
