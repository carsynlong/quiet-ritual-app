import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PACK_DAYS, canToggle, changeStart, dateOfDay, fromTapCount, isFinished, missedDays, newPack,
  nextPackStart, packDay, parseSaved, pillStatus, pillType, startIsAllowed, takenToday, toggleTaken,
} from '../src/methods/pill/pack.mjs';

const days = Array.from({ length: PACK_DAYS }, (_, i) => i + 1);
const START = '2026-12-14';

test('21 active pills, then 7 reminder pills', () => {
  assert.equal(days.filter((d) => pillType(d) === 'active').length, 21);
  assert.equal(pillType(21), 'active');
  assert.equal(pillType(22), 'reminder');
});

test('today is worked out from the start date', () => {
  const pack = newPack(START);
  assert.equal(packDay(pack, '2026-12-14'), 1);
  assert.equal(packDay(pack, '2026-12-16'), 3);
  assert.equal(packDay(pack, '2027-01-10'), 28); // across the new year
  assert.equal(dateOfDay(pack, 28), '2027-01-10');
  assert.equal(packDay(pack, '2026-12-12'), -1); // not started yet
});

test('taking today moves the glow to tomorrow, not before', () => {
  let pack = newPack(START);
  assert.equal(pillStatus(pack, 1, START), 'today');
  pack = toggleTaken(pack, 1, START);
  assert.ok(takenToday(pack, START));
  assert.equal(pillStatus(pack, 1, START), 'taken');
  assert.equal(pillStatus(pack, 2, START), 'upcoming'); // still upcoming until tomorrow
  assert.equal(pillStatus(pack, 2, '2026-12-15'), 'today');
});

test('a day that passes without a tap shows as missed', () => {
  let pack = toggleTaken(newPack(START), 1, START);
  const today = '2026-12-17'; // day 4; days 2 and 3 never tapped
  assert.equal(pillStatus(pack, 2, today), 'missed');
  assert.deepEqual(missedDays(pack, today), [2, 3]);
  pack = toggleTaken(pack, 3, today); // "I did take it"
  assert.deepEqual(missedDays(pack, today), [2]);
});

test('untapped reminder days are not counted as missed', () => {
  const pack = { start: START, taken: days.slice(0, 21) };
  const today = dateOfDay(pack, 25);
  assert.equal(pillStatus(pack, 23, today), 'passed');
  assert.deepEqual(missedDays(pack, today), []);
});

test('future days cannot be marked', () => {
  const pack = newPack(START);
  assert.ok(canToggle(pack, 3, '2026-12-16'));
  assert.ok(!canToggle(pack, 4, '2026-12-16'));
  assert.deepEqual(toggleTaken(pack, 4, '2026-12-16').taken, []);
});

test('tapping a taken day again unmarks it', () => {
  const pack = toggleTaken(toggleTaken(newPack(START), 1, START), 1, START);
  assert.deepEqual(pack.taken, []);
});

test('after day 28 the pack is finished and the next one follows on', () => {
  const pack = { start: START, taken: days };
  assert.ok(!isFinished(pack, '2027-01-10'));
  assert.ok(isFinished(pack, '2027-01-11'));
  assert.equal(nextPackStart(pack, '2027-01-12'), '2027-01-11');
  assert.equal(nextPackStart(pack, '2027-06-01'), '2027-06-01'); // long gap: start today
});

test('setting an earlier start date counts the days before today as taken', () => {
  const pack = changeStart('2026-12-10', '2026-12-16'); // today is day 7
  assert.deepEqual(pack.taken, [1, 2, 3, 4, 5, 6]);
  assert.equal(pillStatus(pack, 7, '2026-12-16'), 'today');
  assert.deepEqual(changeStart('2026-12-20', '2026-12-16').taken, []);
});

test('start date is limited to the last 27 days or the next 7', () => {
  assert.ok(startIsAllowed('2026-11-19', '2026-12-16'));
  assert.ok(!startIsAllowed('2026-11-18', '2026-12-16'));
  assert.ok(startIsAllowed('2026-12-23', '2026-12-16'));
  assert.ok(!startIsAllowed('2026-12-24', '2026-12-16'));
});

test('daylight saving changes do not skip or repeat a day', () => {
  const pack = newPack('2027-03-10');
  assert.equal(packDay(pack, '2027-03-15'), 6); // US clocks change 14 Mar
  assert.equal(packDay(pack, '2027-03-29'), 20); // EU clocks change 28 Mar
});

test('saved packs are checked; bad data starts fresh', () => {
  assert.deepEqual(parseSaved('{"start":"2026-12-14","taken":[3,1,1,99]}'), { start: START, taken: [1, 3] });
  for (const bad of [null, '', 'abc', '{}', '{"start":"2026-02-30","taken":[]}', '{"start":"2026-12-14"}']) {
    assert.equal(parseSaved(bad), null);
  }
});

test('the old tap count becomes a dated pack', () => {
  assert.deepEqual(fromTapCount('3', '2026-12-16'), { start: '2026-12-13', taken: [1, 2, 3] });
  assert.equal(packDay(fromTapCount('3', '2026-12-16'), '2026-12-16'), 4);
  assert.ok(isFinished(fromTapCount('28', '2026-12-16'), '2026-12-16'));
  for (const bad of [null, 'abc', '-1', '29']) assert.equal(fromTapCount(bad, '2026-12-16'), null);
});
