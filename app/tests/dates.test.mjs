import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, atTime, daysBetween, formatDay, isDay, toDay } from '../src/lib/dates.mjs';

test('calendar day of a moment uses the phone clock', () => {
  assert.equal(toDay(new Date(2026, 11, 16, 23, 59)), '2026-12-16');
  assert.equal(toDay(new Date(2027, 0, 1, 0, 0)), '2027-01-01');
});
test('adding days crosses months, years and leap days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(daysBetween('2026-12-14', '2027-01-10'), 27);
});
test('only real dates are accepted', () => {
  assert.ok(isDay('2028-02-29'));
  for (const bad of ['2026-02-29', '2026-13-01', '14/12/2026', '', null]) assert.ok(!isDay(bad));
});
test('dates read naturally', () => assert.equal(formatDay('2026-12-14'), 'Mon 14 Dec'));
test('a reminder time lands on the right local day', () => {
  const d = atTime('2026-12-16', 21, 30);
  assert.equal(toDay(d), '2026-12-16');
  assert.equal(d.getHours(), 21);
  assert.equal(d.getMinutes(), 30);
});
