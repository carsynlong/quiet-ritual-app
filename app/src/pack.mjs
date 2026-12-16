// The rules of a 28-day pack, kept apart from the visuals so they can be tested.
export const ACTIVE_DAYS = 21;
export const PACK_DAYS = 28;

// `taken` is how many pills have been popped so far (0 to 28).
export const isComplete = (taken) => taken >= PACK_DAYS;
export const pillType = (day) => (day <= ACTIVE_DAYS ? 'active' : 'reminder');

export function pillStatus(day, taken) {
  if (day <= taken) return 'taken';
  return day === taken + 1 ? 'today' : 'upcoming';
}

export const popPill = (taken) => Math.min(taken + 1, PACK_DAYS);
export const undoPill = (taken) => Math.max(taken - 1, 0);

// Anything unreadable in storage falls back to a fresh pack.
export function parseSaved(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= PACK_DAYS ? n : 0;
}
