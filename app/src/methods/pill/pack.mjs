// The rules of a 28-day pill pack, tied to real calendar dates.
// Kept apart from the visuals so they can be tested.
//
// A pack is saved as { start: 'YYYY-MM-DD', taken: [day numbers] }.
// Day 1 is the start date, day 2 the day after, and so on to day 28.
// Because the pack knows its start date, it can tell which day today is and
// which earlier days were never marked as taken.
import { addDays, daysBetween, isDay } from '../../lib/dates.mjs';

export const ACTIVE_DAYS = 21;
export const PACK_DAYS = 28;
export const EARLIEST_START = -(PACK_DAYS - 1); // a pack can have started up to 27 days ago
export const LATEST_START = 7; // or be set to begin up to a week from now

export const pillType = (day) => (day <= ACTIVE_DAYS ? 'active' : 'reminder');

export const newPack = (start) => ({ start, taken: [] });

// Which pack day today is. Below 1: not started yet. Above 28: pack finished.
export const packDay = (pack, today) => daysBetween(pack.start, today) + 1;
export const dateOfDay = (pack, day) => addDays(pack.start, day - 1);
export const isTaken = (pack, day) => pack.taken.includes(day);

// taken: marked as taken. today: today's pill, not taken yet.
// missed: an earlier active pill that was never marked.
// passed: an earlier reminder pill that was never marked (no hormones, so no worry).
// upcoming: a day still to come.
export function pillStatus(pack, day, today) {
  if (isTaken(pack, day)) return 'taken';
  const current = packDay(pack, today);
  if (day === current) return 'today';
  if (day > current) return 'upcoming';
  return pillType(day) === 'active' ? 'missed' : 'passed';
}

// Earlier active pills that were never marked as taken.
export function missedDays(pack, today) {
  const days = [];
  const last = Math.min(packDay(pack, today) - 1, ACTIVE_DAYS);
  for (let day = 1; day <= last; day += 1) if (!isTaken(pack, day)) days.push(day);
  return days;
}

export const takenToday = (pack, today) => isTaken(pack, packDay(pack, today));
export const isFinished = (pack, today) => packDay(pack, today) > PACK_DAYS;

// Today and earlier days can be marked or unmarked. Future days cannot.
export const canToggle = (pack, day, today) => day >= 1 && day <= Math.min(packDay(pack, today), PACK_DAYS);

export function toggleTaken(pack, day, today) {
  if (!canToggle(pack, day, today)) return pack;
  const taken = isTaken(pack, day) ? pack.taken.filter((d) => d !== day) : [...pack.taken, day].sort((a, b) => a - b);
  return { ...pack, taken };
}

// Moving the start date: days before today count as taken, so someone joining
// mid-pack does not see a row of missed pills. They can unmark any they missed.
export function changeStart(start, today) {
  const pack = newPack(start);
  const before = Math.min(packDay(pack, today) - 1, PACK_DAYS);
  return { start, taken: Array.from({ length: Math.max(before, 0) }, (_, i) => i + 1) };
}

export const startIsAllowed = (start, today) => {
  const offset = daysBetween(today, start);
  return offset >= EARLIEST_START && offset <= LATEST_START;
};

// The next pack begins the day after day 28. If that was a long time ago, today.
export function nextPackStart(pack, today) {
  const scheduled = addDays(pack.start, PACK_DAYS);
  return startIsAllowed(scheduled, today) ? scheduled : today;
}

// Anything unreadable in storage returns null, so the caller can start fresh.
export function parseSaved(value) {
  try {
    const data = JSON.parse(value);
    if (!data || !isDay(data.start) || !Array.isArray(data.taken)) return null;
    const taken = [...new Set(data.taken)].filter((d) => Number.isInteger(d) && d >= 1 && d <= PACK_DAYS);
    return { start: data.start, taken: taken.sort((a, b) => a - b) };
  } catch {
    return null;
  }
}

// The first version of the app saved only a count of taps. Turn that into a
// pack whose day 1 was that many days ago, with those days taken.
export function fromTapCount(value, today) {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > PACK_DAYS) return null;
  return { start: addDays(today, -n), taken: Array.from({ length: n }, (_, i) => i + 1) };
}

// For reminders: skip days whose pill is already taken, and days before the pack starts.
// Days after day 28 still get a reminder, because the next pack follows straight on.
export const pillReminderSkip = (pack) => (day) => {
  const d = packDay(pack, day);
  return d < 1 || (d <= PACK_DAYS && isTaken(pack, d));
};
