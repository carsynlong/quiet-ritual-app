import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_REMINDER, formatTime, parseReminder, reminderTimes, shiftTime } from '../src/reminders/schedule.mjs';
import { pillReminderSkip } from '../src/methods/pill/pack.mjs';

const on = { enabled: true, hour: 21, minute: 0 };

test('reminders are off until turned on', () => {
  assert.equal(DEFAULT_REMINDER.enabled, false);
  assert.deepEqual(reminderTimes(DEFAULT_REMINDER, new Date(2026, 11, 16, 9), '2026-12-16', () => false), []);
});
test('one reminder a day for four weeks, starting today if the time is still ahead', () => {
  const times = reminderTimes(on, new Date(2026, 11, 16, 9), '2026-12-16', () => false);
  assert.equal(times.length, 28);
  assert.equal(times[0].day, '2026-12-16');
  assert.equal(times[0].at.getHours(), 21);
});
test('no reminder for a time that has already passed today', () => {
  const times = reminderTimes(on, new Date(2026, 11, 16, 22), '2026-12-16', () => false);
  assert.equal(times[0].day, '2026-12-17');
});
test('no reminder on a day the pill is already taken', () => {
  const pack = { start: '2026-12-14', taken: [1, 2, 3] }; // today, 16 Dec, is day 3
  const days = reminderTimes(on, new Date(2026, 11, 16, 9), '2026-12-16', pillReminderSkip(pack)).map((t) => t.day);
  assert.equal(days[0], '2026-12-17');
  assert.ok(!days.includes('2026-12-16'));
});
test('reminders keep going after day 28, into the next pack', () => {
  const pack = { start: '2026-12-14', taken: [] };
  const days = reminderTimes(on, new Date(2026, 11, 16, 9), '2026-12-16', pillReminderSkip(pack)).map((t) => t.day);
  assert.ok(days.includes('2027-01-11')); // the day after day 28
});
test('no reminders before a pack that has not started', () => {
  const pack = { start: '2026-12-20', taken: [] };
  const days = reminderTimes(on, new Date(2026, 11, 16, 9), '2026-12-16', pillReminderSkip(pack)).map((t) => t.day);
  assert.equal(days[0], '2026-12-20');
});
test('time moves in 15 minute steps and wraps at midnight', () => {
  assert.deepEqual(shiftTime({ hour: 21, minute: 0 }, 1), { hour: 21, minute: 15 });
  assert.deepEqual(shiftTime({ hour: 23, minute: 45 }, 1), { hour: 0, minute: 0 });
  assert.deepEqual(shiftTime({ hour: 0, minute: 0 }, -1), { hour: 23, minute: 45 });
});
test('times read naturally', () => {
  assert.equal(formatTime({ hour: 21, minute: 0 }), '9:00 pm');
  assert.equal(formatTime({ hour: 0, minute: 30 }), '12:30 am');
  assert.equal(formatTime({ hour: 12, minute: 5 }), '12:05 pm');
});
test('saved settings are checked', () => {
  assert.deepEqual(parseReminder('{"enabled":true,"hour":8,"minute":30}'), { enabled: true, hour: 8, minute: 30 });
  for (const bad of [null, 'x', '{"enabled":true,"hour":24,"minute":0}', '{"hour":8,"minute":0}']) {
    assert.deepEqual(parseReminder(bad), DEFAULT_REMINDER);
  }
});
