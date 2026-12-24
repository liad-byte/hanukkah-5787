'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const Clock = require('./clock.js');

test('all eight starts and 60-minute ends are exact, with fresh right-to-left placement', () => {
  for (const event of Clock.SCHEDULE) {
    const before = Clock.getState({ now: event.timestamp - 1 });
    assert.equal(before.night, event.night - 1);
    const start = Clock.getState({ now: event.timestamp });
    assert.equal(start.phase, 'window');
    assert.equal(start.candleCount, event.night);
    assert.equal(start.litCount, event.night - 1);
    assert.equal(start.targetIndex, 8 - event.night);
    assert.equal(start.progress, 0);
    assert.equal(start.heightRatio, 1);
    assert.deepEqual(start.placedIndices, Array.from({ length: event.night }, (_, i) => 8 - event.night + i));
    assert.equal(Clock.getState({ now: event.timestamp + Clock.WINDOW_MS - 1 }).canLight, true);
    const end = Clock.getState({ now: event.timestamp + Clock.WINDOW_MS });
    assert.equal(end.canLight, false);
    assert.equal(end.litCount, event.night);
    assert.equal(end.phase, 'low');
    assert.equal(end.melt, 1);
    const half = Clock.getState({ now: event.timestamp + 30 * 60 * 1000, litNights: [event.night] });
    assert.equal(half.melt, 0.5);
    assert.equal(half.phase, 'lit');
    // A visitor who lit at minute 40 sees melting start from their own moment.
    const own = Clock.getState({ now: event.timestamp + 55 * 60 * 1000, litNights: [event.night], litAt: { [event.night]: event.timestamp + 40 * 60 * 1000 } });
    assert.equal(own.melt, 0.25);
  }
});

test('persistent lighting affects only its own night and does not mutate input', () => {
  const saved = [1, 3];
  const state = Clock.getState({ now: Clock.SCHEDULE[2].timestamp, litNights: saved });
  assert.equal(state.phase, 'lit');
  assert.equal(state.canLight, false);
  assert.equal(state.litCount, 3);
  assert.equal(Clock.getState({ now: Clock.SCHEDULE[3].timestamp, litNights: saved }).canLight, true);
  assert.deepEqual(saved, [1, 3]);
  assert.equal(Clock.getState({ now: Clock.SCHEDULE[2].timestamp, litNights: new Set([3]) }).litCount, 3);
  assert.equal(Clock.getState({ now: Clock.SCHEDULE[2].timestamp, litNights: { 3: true } }).litCount, 3);
});

test('Israel event boundaries do not roll at browser midnight or UTC midnight', () => {
  assert.equal(Clock.getState({ now: '2026-12-05T00:01:00+02:00' }).night, 1);
  assert.equal(Clock.getState({ now: '2026-12-05T16:45:00+02:00' }).night, 1);
  assert.equal(Clock.getState({ now: '2026-12-05T17:16:00+02:00' }).night, 2);
  assert.deepEqual(
    Clock.getState({ now: '2026-12-05T17:16:00+02:00' }),
    Clock.getState({ now: '2026-12-05T15:16:00Z' })
  );
  assert.throws(() => Clock.getState({ now: '2026-12-05T17:16:00' }), TypeError);
  assert.throws(() => Clock.getState({ now: new Date('invalid') }), TypeError);
});

test('Friday intervals use actual event differences; final day terminates in full archive candles', () => {
  const first = Clock.getState({ now: Clock.SCHEDULE[0].timestamp });
  assert.equal(first.nextTimestamp - first.startTimestamp, (25 * 60 + 1) * 60 * 1000);
  const final = Clock.getState({ now: Clock.SCHEDULE[7].timestamp });
  assert.equal(final.nextTimestamp, Clock.ARCHIVE_AT);
  assert.equal(final.nextTimestamp - final.startTimestamp, (25 * 60 + 1) * 60 * 1000);
  assert.equal(final.nextEvent, 'archive');
  assert.equal(Clock.getState({ now: Clock.ARCHIVE_AT - 1 }).phase, 'low');
  assert.ok(Clock.getState({ now: Clock.ARCHIVE_AT - 1 }).burnout > 0.999);
  assert.equal(Clock.getState({ now: Clock.SCHEDULE[2].timestamp - 1, litNights: [2] }).phase, 'low');
  // the burn-out hour: half way through it the stubs are half gone
  assert.equal(Clock.getState({ now: Clock.SCHEDULE[3].timestamp - 30 * 60 * 1000 }).burnout, 0.5);
  assert.equal(Clock.getState({ now: Clock.SCHEDULE[3].timestamp - 61 * 60 * 1000 }).burnout, 0);
  for (const now of [Clock.ARCHIVE_AT, Date.parse('2027-01-01T00:00:00Z')]) {
    const archive = Clock.getState({ now });
    assert.equal(archive.phase, 'archive');
    assert.equal(archive.candleCount, 8);
    assert.equal(archive.litCount, 8);
    assert.equal(archive.heightRatio, 1);
    assert.equal(archive.nextTimestamp, null);
    assert.equal(archive.canLight, false);
  }
});

test('shamash stays separate from the eight candle counts and indices', () => {
  const before = Clock.getState({ now: '2026-12-03T12:00:00Z' });
  assert.equal(before.phase, 'before');
  assert.equal(before.candleCount, 0);
  assert.equal(before.shamashLit, false);
  assert.equal(before.nextTimestamp, Clock.SCHEDULE[0].timestamp);
  const all = Clock.getState({ night: 8, phase: 'lit' });
  assert.equal(all.candles.length, 8);
  assert.equal(all.litCount, 8);
  assert.equal(all.shamashLit, true);
  assert.deepEqual(all.litIndices, [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('query overrides are strict, deterministic, and still allow lighting interaction', () => {
  assert.deepEqual(Clock.parseQuery('?night=3&phase=window'), { night: 3, phase: 'window' });
  assert.deepEqual(Clock.parseQuery('?night=8&phase=low'), { night: 8, phase: 'low' });
  assert.deepEqual(Clock.parseQuery('?night=1'), { night: 1, phase: 'lit' });
  for (const query of ['?night=9', '?night=-1', '?night=3.5', '?night=3x', '?night=', '?phase=window', '?night=1&night=2', '?night=1&phase=lit&phase=low']) {
    assert.deepEqual(Clock.parseQuery(query), {});
  }
  assert.deepEqual(Clock.parseQuery('?night=2&phase=oops'), { night: 2, phase: 'lit' });
  assert.equal(Clock.getState({ night: 0, phase: 'low' }).phase, 'before');
  const window = Clock.getState({ night: 3, phase: 'window' });
  assert.equal(window.canLight, true);
  assert.equal(window.targetIndex, 5);
  assert.equal(Clock.getState({ night: 3, phase: 'window', litNights: [3] }).canLight, false);
  assert.equal(Clock.getState({ night: 3, phase: 'low' }).progress, 0.96);
  const now = Clock.SCHEDULE[1].timestamp;
  assert.equal(Clock.getState({ now, night: 99, phase: 'low' }).night, 2);
});

test('same absolute instant works under multiple host time zones and in a browser global', () => {
  const previous = process.env.TZ;
  try {
    const snapshots = ['UTC', 'Asia/Jerusalem', 'America/Los_Angeles', 'Pacific/Auckland'].map(zone => {
      process.env.TZ = zone;
      return Clock.getState({ now: '2026-12-06T16:55:00+02:00' });
    });
    snapshots.forEach(snapshot => assert.deepEqual(snapshot, snapshots[0]));
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
  const context = { window: {}, URLSearchParams, Date, Set };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'clock.js'), 'utf8'), context);
  assert.equal(context.window.HanukkahClock.getState({ night: 8, phase: 'lit' }).litCount, 8);
});
