// When reminders should go off. Plain rules, kept apart from the phone's
// notification system so they can be tested. Every method can reuse these.
import { addDays, atTime } from '../lib/dates.mjs';

export const DEFAULT_REMINDER = { enabled: false, hour: 21, minute: 0 };
export const STEP_MINUTES = 15;
export const HORIZON_DAYS = 28; // book this many days ahead; refreshed every time the app opens

// Discreet on a lock screen: no mention of pills or birth control.
export const PILL_MESSAGE = { title: 'Your daily ritual', body: 'A gentle reminder for today.' };

export function parseReminder(value) {
  try {
    const r = JSON.parse(value);
    const ok = r && typeof r.enabled === 'boolean' && Number.isInteger(r.hour) && r.hour >= 0 && r.hour < 24
      && Number.isInteger(r.minute) && r.minute >= 0 && r.minute < 60;
    return ok ? { enabled: r.enabled, hour: r.hour, minute: r.minute } : DEFAULT_REMINDER;
  } catch {
    return DEFAULT_REMINDER;
  }
}

// Move the time by whole steps, wrapping around midnight. Snaps to the step grid.
export function shiftTime({ hour, minute }, steps) {
  const day = 24 * 60;
  const snapped = Math.round((hour * 60 + minute) / STEP_MINUTES) * STEP_MINUTES;
  const total = (((snapped + steps * STEP_MINUTES) % day) + day) % day;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

// '9:00 pm'
export function formatTime({ hour, minute }) {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}

// The moments to remind, from now on. `skip(day)` says whether a calendar day
// needs no reminder (for the pill: already taken, or the pack has not started).
export function reminderTimes(reminder, now, today, skip) {
  if (!reminder.enabled) return [];
  const times = [];
  for (let i = 0; i < HORIZON_DAYS; i += 1) {
    const day = addDays(today, i);
    const at = atTime(day, reminder.hour, reminder.minute);
    if (at > now && !skip(day)) times.push({ day, at });
  }
  return times;
}
