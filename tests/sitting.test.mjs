import test from 'node:test';
import assert from 'node:assert/strict';
import { groupFromHash, invitation, selectSeat, seatProgress } from '../web/sitting.js';
import { hallLabels } from '../web/hall-labels.js';

test('Invitations contain a room fragment but no language, tracking or action parameters', () => {
  const code = '0123456789abcdefabcd0000';
  assert.equal(groupFromHash('#room=' + code), code);
  assert.equal(
    invitation('https://example.test/path/?start=bow&lang=th#prior', code),
    'https://example.test/path/#room=' + code
  );
  for (const value of [
    code.slice(1),
    code + '0',
    code + '&wish=private',
    code.toUpperCase(),
    '',
    '%22',
  ]) {
    assert.equal(groupFromHash('#room=' + value), '');
    assert.equal(invitation('https://example.test/?start=bow', value), 'https://example.test/');
  }
});
test('Picking a free cushion is stable across refresh, and a full hall offers no seat', () => {
  assert.equal(selectSeat(9, [1, 2]), 9);
  assert.equal(selectSeat(9, [9, 1]), 2);
  assert.equal(selectSeat(0, []), 1);
  assert.equal(
    selectSeat(
      7,
      Array.from({ length: 12 }, (_, i) => i + 1)
    ),
    0
  );
});
test('Only bounded elapsed progress is shown next to occupied seats', () => {
  const s = { seat: 2, startedAt: 5000, minutes: 3 };
  for (const [at, expected] of [
    [0, 0],
    [5000, 0],
    [95000, 0.5],
    [200000, 1],
  ])
    assert.equal(seatProgress(s, at), expected);
});
test('All five locales include the bow camera and the invitation flow', () => {
  assert.deepEqual(Object.keys(hallLabels).sort(), ['en', 'ja', 'th', 'zh-Hans', 'zh-Hant']);
  for (const l of Object.values(hallLabels))
    for (const k of [
      'direct',
      'first',
      'observer',
      'copy',
      'group',
      'taken',
      'ready',
      'network',
      'private',
    ])
      assert.ok(l[k]?.trim());
});
