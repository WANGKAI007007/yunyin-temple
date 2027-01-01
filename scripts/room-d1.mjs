// Cloudflare D1 adapter. Migrate these statements at deploy time, never on a request.
import { sittingHandler, capacity, lease } from './room.mjs';

export const sittingSchema = [
  `CREATE TABLE sitting_seats (
    room TEXT NOT NULL,
    member TEXT NOT NULL,
    seat INTEGER NOT NULL CHECK(seat BETWEEN 1 AND 12),
    started_at INTEGER NOT NULL,
    minutes INTEGER NOT NULL CHECK(minutes IN (1,3,5,10)),
    expires INTEGER NOT NULL,
    PRIMARY KEY(room, seat),
    UNIQUE(room, member)
  )`,
  'CREATE INDEX sitting_expires ON sitting_seats(expires)',
];

const candidates = Array.from({ length: capacity }, (_, i) => '(' + (i + 1) + ')').join(',');
const allocate = `
  WITH choices(n) AS (VALUES ${candidates})
  INSERT INTO sitting_seats (room, member, seat, started_at, minutes, expires)
  SELECT ?, ?, n, ?, ?, ? FROM choices
  WHERE NOT EXISTS (SELECT 1 FROM sitting_seats WHERE room = ? AND member = ?)
    AND NOT EXISTS (SELECT 1 FROM sitting_seats WHERE room = ? AND seat = n)
  ORDER BY CASE WHEN n = ? THEN 0 ELSE n END
  LIMIT 1`;

export function createD1SittingRoom(db, options) {
  return sittingHandler(async ({ room, member, now, op, preferred, minutes }) => {
    // D1 executes the whole batch as a transaction. Claiming a seat never depends
    // on an earlier HTTP read or isolate-local memory. Sweep all groups, even on GET.
    const queries = [db.prepare('DELETE FROM sitting_seats WHERE expires <= ?').bind(now)];
    if (op === 'leave') {
      queries.push(
        db.prepare('DELETE FROM sitting_seats WHERE room = ? AND member = ?').bind(room, member)
      );
    } else if (op) {
      queries.push(
        db
          .prepare(
            `
        UPDATE sitting_seats
        SET expires = MIN(started_at + minutes * 60000, MAX(expires, ?))
        WHERE room = ? AND member = ?`
          )
          .bind(now + lease, room, member)
      );
      if (op === 'join') {
        queries.push(
          db
            .prepare(allocate)
            .bind(room, member, now, minutes, now + lease, room, member, room, preferred)
        );
      }
    }
    queries.push(
      db
        .prepare(
          `
      SELECT seat, started_at AS startedAt, minutes, (member = ?) AS mine
      FROM sitting_seats WHERE room = ? ORDER BY seat`
        )
        .bind(member, room)
    );
    const result = await db.batch(queries);
    if (result.length !== queries.length || result.some((entry) => entry.success === false)) {
      throw Error('Sitting room unavailable');
    }
    return result[result.length - 1].results;
  }, options);
}
