import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createSittingRoom, sittingPath } from '../scripts/room.mjs';
import { makeServer } from '../scripts/serve.mjs';

const id = (n) => n.toString(16).padStart(32, '0');
const action = (n, seat = 1, action = 'join') => ({ id: id(n), seat, action });
const origin = 'https://temple.example';
function post(data, source = origin) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: source },
    body: JSON.stringify(data),
  };
}
const call = (room, data) => room(new Request(origin + sittingPath, data ? post(data) : {}));

test('Parallel visitors receive distinct seats, duplicate joins share one, full rooms never overbook', async (t) => {
  const app = await makeServer();
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const host = 'http://127.0.0.1:' + app.address().port;
  const url = host + sittingPath;
  const send = async (data) => {
    const result = await fetch(url, post(data, host));
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    const body = await result.json();
    assert.deepEqual(Object.keys(body).sort(), ['full', 'now', 'participants', 'seat', 'seats']);
    assert(!JSON.stringify(body).includes(data.id));
    return body;
  };
  const repeated = await Promise.all([send(action(0, 5)), send(action(0, 5))]);
  assert.deepEqual(
    repeated.map((r) => r.seat),
    [5, 5]
  );
  const group = await Promise.all(Array.from({ length: 15 }, (_, i) => send(action(i + 1, 5))));
  assert.equal(group.filter((r) => r.full && r.seat === 0).length, 4);
  const positions = group.map((r) => r.seat).filter(Boolean);
  assert.equal(positions.length, 11);
  assert.equal(new Set(positions).size, 11);
  assert(!positions.includes(5));
  const state = await (await fetch(url)).json();
  assert.deepEqual(Object.keys(state).sort(), ['now', 'participants', 'seats']);
  assert.deepEqual(
    state.seats,
    Array.from({ length: 12 }, (_, i) => i + 1)
  );
  assert.equal((await send(action(21, 5, 'leave'))).seats.length, 12);
  assert.equal((await send(action(0, 5, 'leave'))).seats.length, 11);
  assert.equal((await send(action(0, 5, 'pulse'))).seat, 0);
  assert.equal((await send(action(22, 5))).seat, 5);
  assert.equal((await fetch(url, post(action(3)))).status, 403);
  assert.equal((await fetch(url, { ...post(action(3), host), body: 'a'.repeat(257) })).status, 413);
  assert.equal((await fetch(url, { method: 'DELETE' })).status, 405);
});

test('Lease expires at 25 seconds, heartbeats renew leases and stale pulses never rejoin', async () => {
  let now = 1_000_000;
  const room = createSittingRoom({ clock: () => now });
  const send = async (data) => (await call(room, data)).json();
  assert.equal((await send(action(1, 8))).seat, 8);
  assert.equal((await send(action(2, 8))).seat, 1);
  assert.equal((await send(action(1, 9))).seat, 8);
  now += 8000;
  assert.equal((await send(action(2, 1, 'pulse'))).seat, 1);
  now += 16_999;
  const visitor = { seat: 1, startedAt: 1_000_000, minutes: 3 };
  assert.deepEqual(await send(), {
    seats: [1, 8],
    participants: [visitor, { ...visitor, seat: 8 }],
    now,
  });
  now += 1;
  assert.deepEqual(await send(action(1, 8, 'pulse')), {
    seats: [1],
    participants: [visitor],
    seat: 0,
    full: false,
    now,
  });
  assert.equal((await send(action(3, 8))).seat, 8);
  assert.deepEqual((await send(action(1, 8, 'leave'))).seats, [1, 8]);
  now += 8000;
  assert.deepEqual(await send(), {
    seats: [8],
    participants: [{ seat: 8, startedAt: 1_025_000, minutes: 3 }],
    now,
  });
  now += 17_000;
  assert.deepEqual(await send(), { seats: [], participants: [], now });
});

test('Only same-origin, bounded, anonymous actions reach the room', async () => {
  const room = createSittingRoom();
  const url = origin + sittingPath;
  const send = async (options, status, target = url) => {
    const response = await room(new Request(target, options));
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { error: status });
  };
  const good = post(action(1));
  await send({ ...good, headers: { 'Content-Type': 'application/json' } }, 403);
  await send(post(action(1), 'null'), 403);
  await send(post(action(1), 'https://elsewhere.example'), 403);
  await send({ ...good, headers: { ...good.headers, 'Sec-Fetch-Site': 'cross-site' } }, 403);
  await send({ ...good, headers: { Origin: origin } }, 415);
  await send({ ...good, body: 'x'.repeat(257) }, 413);
  await send({ ...good, body: '{' }, 400);
  await send(good, 400, url + '?id=x');
  await send(good, 404, url + '/x');
  await send({ method: 'PUT' }, 405);
  for (const invalid of [
    null,
    [],
    {},
    action(1, 0),
    action(1, 13),
    action(1, 1.5),
    action(1, '1'),
    action(1, 2, 'clear'),
    { ...action(1), id: 'visitor' },
    { ...action(1), wish: 'private' },
  ])
    await send(post(invalid), 400);
  assert.deepEqual((await (await call(room)).json()).seats, []);
});

test('Explicit LAN binding cannot listen on wildcard or public interfaces', async () => {
  for (const lan of ['0.0.0.0', '::', '8.8.8.8', 'example.org']) {
    await assert.rejects(makeServer({ lan }), /TEMPLE_LAN/);
  }
});

test('Local HTTP routing keeps an invited group apart from the default hall', async (t) => {
  const app = await makeServer();
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const host = 'http://127.0.0.1:' + app.address().port;
  const hall = host + sittingPath;
  const group = hall + '?room=25bbedcd1234567812345678';
  const enter = async (n, url) => {
    const response = await fetch(url, post({ ...action(n, 9), minutes: 10 }, host));
    assert.equal(response.status, 200);
    return response.json();
  };
  const [one, two] = await Promise.all([enter(1, hall), enter(2, group)]);
  assert.equal(one.seat, 9);
  assert.equal(two.seat, 9);
  assert.equal((await enter(3, group)).seat, 1);
  const snapshot = await (await fetch(group)).json();
  assert.deepEqual(snapshot.seats, [1, 9]);
  assert.deepEqual(snapshot.participants[1], { seat: 9, startedAt: two.now, minutes: 10 });
  assert.deepEqual((await (await fetch(hall)).json()).seats, [9]);
  assert.equal((await fetch(group + '&extra=1')).status, 400);
  await fetch(group, post(action(2, 9, 'leave'), host));
  assert.deepEqual((await (await fetch(group)).json()).seats, [1]);
  assert.deepEqual((await (await fetch(hall)).json()).seats, [9]);
});
