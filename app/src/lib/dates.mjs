// Calendar days, written as 'YYYY-MM-DD' in the phone's own time zone.
// Counting whole days this way is not thrown off by daylight saving or travel.
// Every method (pill, patch, ring, shot...) shares these.

const pad = (n) => String(n).padStart(2, '0');
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// The phone's calendar date for a moment (now, by default).
export function toDay(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Day string to a UTC timestamp at midnight, or NaN if it is not a real date.
function utc(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? '');
  if (!m) return NaN;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? t : NaN;
}

export const isDay = (day) => !Number.isNaN(utc(day));

export function addDays(day, n) {
  const d = new Date(utc(day) + n * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

// Whole days from `from` to `to`. Positive when `to` is later.
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);

// 'Mon 14 Dec'
export function formatDay(day) {
  const d = new Date(utc(day));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

// 'Mon'
export const weekday = (day) => WEEKDAYS[new Date(utc(day)).getUTCDay()];

// A local Date at a given time of day on a calendar day, for scheduling.
export function atTime(day, hour, minute) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0);
}
