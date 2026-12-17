// Period and cycle tracking: plain rules, kept apart from the screens so they can be tested.
//
// The log is one entry per calendar day ('YYYY-MM-DD'), all saved on the phone only.
// Estimates here are for planning only. By design this file never works out
// fertile days or ovulation: that is regulated medical-device territory (see CLAUDE.md).
import { addDays, daysBetween, formatDay, isDay } from '../lib/dates.mjs';

// What can be logged for a day. `many` lets the user pick more than one option.
// `private` categories only show once the user turns them on in settings.
export const FLOWS = [
  { id: 'spotting', label: 'Spotting' },
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'heavy', label: 'Heavy' },
];

export const CATEGORIES = [
  { id: 'products', title: 'Used today', many: true, bleedingOnly: true, options: [
    ['pad', 'Pad'], ['liner', 'Liner'], ['tampon', 'Tampon'], ['cup', 'Cup'], ['disc', 'Disc'], ['underwear', 'Period underwear'],
  ] },
  { id: 'symptoms', title: 'Body', many: true, options: [
    ['cramps', 'Cramps'], ['headache', 'Headache'], ['bloating', 'Bloating'], ['tender', 'Tender breasts'],
    ['backache', 'Backache'], ['acne', 'Breakouts'], ['tired', 'Tired'], ['nausea', 'Nausea'],
    ['cravings', 'Cravings'], ['digestion', 'Upset stomach'], ['dizzy', 'Dizzy'], ['hot', 'Hot flushes'],
  ] },
  { id: 'mood', title: 'Mood', many: true, options: [
    ['calm', 'Calm'], ['happy', 'Happy'], ['confident', 'Confident'], ['sensitive', 'Sensitive'],
    ['irritable', 'Irritable'], ['anxious', 'Anxious'], ['low', 'Low'], ['swings', 'Mood swings'],
  ] },
  { id: 'energy', title: 'Energy', options: [['low', 'Low'], ['steady', 'Steady'], ['high', 'High']] },
  { id: 'sleep', title: 'Sleep', options: [['restless', 'Restless'], ['okay', 'Okay'], ['restful', 'Restful']] },
  { id: 'discharge', title: 'Discharge', options: [
    ['none', 'None'], ['sticky', 'Sticky'], ['creamy', 'Creamy'], ['watery', 'Watery'], ['clear', 'Clear and stretchy'], ['unusual', 'Unusual'],
  ] },
  { id: 'libido', title: 'Sex drive', private: true, options: [['low', 'Low'], ['usual', 'Usual'], ['high', 'High']] },
  { id: 'intimacy', title: 'Intimacy', private: true, options: [['protected', 'With protection'], ['unprotected', 'Without protection']] },
];

export const NOTE_MAX = 500;
export const DEFAULT_SETTINGS = { cycleLength: 28, periodLength: 5, showPrivate: false };
export const CYCLE_LIMITS = [21, 45]; // the typical-cycle setting the user can choose
export const PERIOD_LIMITS = [2, 10];
const USABLE_CYCLE = [15, 60]; // shorter or longer usually means a period was not logged
const RECENT = 6; // averages use the last six cycles
const LOOKAHEAD = 3; // predicted periods shown ahead on the calendar

const FLOW_IDS = new Set(FLOWS.map((f) => f.id));
const BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const isBleed = (flow) => flow === 'light' || flow === 'medium' || flow === 'heavy';

export const labelOf = (categoryId, optionId) =>
  categoryId === 'flow'
    ? FLOWS.find((f) => f.id === optionId)?.label ?? optionId
    : BY_ID[categoryId]?.options.find(([id]) => id === optionId)?.[1] ?? optionId;

// One day's entry, cleaned. Unknown fields and options are dropped. Returns null if nothing is left.
export function cleanEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const out = {};
  if (FLOW_IDS.has(entry.flow)) out.flow = entry.flow;
  for (const c of CATEGORIES) {
    const known = new Set(c.options.map(([id]) => id));
    const v = entry[c.id];
    if (c.many) {
      const list = Array.isArray(v) ? [...new Set(v)].filter((x) => known.has(x)) : [];
      if (list.length) out[c.id] = list;
    } else if (known.has(v)) out[c.id] = v;
  }
  if (out.products && !isBleed(out.flow) && out.flow !== 'spotting') delete out.products;
  if (typeof entry.note === 'string' && entry.note.trim()) out.note = entry.note.trim().slice(0, NOTE_MAX);
  return Object.keys(out).length ? out : null;
}

// The saved log. Anything unreadable becomes an empty log rather than an error.
export function parseLog(value) {
  try {
    const raw = JSON.parse(value);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const log = {};
    for (const [day, entry] of Object.entries(raw)) {
      const clean = isDay(day) && cleanEntry(entry);
      if (clean) log[day] = clean;
    }
    return log;
  } catch {
    return {};
  }
}

export function parseSettings(value) {
  try {
    const s = JSON.parse(value) ?? {};
    const within = (n, [lo, hi], d) => (Number.isInteger(n) && n >= lo && n <= hi ? n : d);
    return {
      cycleLength: within(s.cycleLength, CYCLE_LIMITS, DEFAULT_SETTINGS.cycleLength),
      periodLength: within(s.periodLength, PERIOD_LIMITS, DEFAULT_SETTINGS.periodLength),
      showPrivate: s.showPrivate === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// A new log with one day replaced (or removed, when the entry is empty). Never changes `log`.
export function setEntry(log, day, entry) {
  const next = { ...log };
  const clean = cleanEntry(entry);
  if (clean) next[day] = clean;
  else delete next[day];
  return next;
}

// The one-tap "My period started" / "Period today": medium flow unless a flow is already logged.
export function markPeriodDay(log, day) {
  const entry = log[day] ?? {};
  return isBleed(entry.flow) ? log : setEntry(log, day, { ...entry, flow: 'medium' });
}

// Periods, oldest first: runs of bleeding days. One quiet day inside a run does not split it,
// and spotting next to a period counts as part of it. Spotting on its own is not a period.
export function periods(log) {
  const days = Object.keys(log).filter((d) => log[d].flow).sort();
  const runs = [];
  for (const day of days) {
    const last = runs[runs.length - 1];
    if (last && daysBetween(last.end, day) <= 2) {
      last.end = day;
      last.bleed ||= isBleed(log[day].flow);
    } else runs.push({ start: day, end: day, bleed: isBleed(log[day].flow) });
  }
  return runs
    .filter((r) => r.bleed)
    .map((r) => {
      // Trim spotting from the start so the period begins on its first real bleeding day.
      let start = r.start;
      while (!isBleed(log[start]?.flow)) start = addDays(start, 1);
      return { start, end: r.end, length: daysBetween(start, r.end) + 1 };
    });
}

// Each finished cycle: from one period's first day to the day before the next one.
export function cycles(list) {
  return list.slice(1).map((p, i) => {
    const prev = list[i];
    const length = daysBetween(prev.start, p.start);
    return { start: prev.start, length, periodLength: prev.length, usable: length >= USABLE_CYCLE[0] && length <= USABLE_CYCLE[1] };
  });
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

// Averages from the most recent cycles, falling back to the user's typical lengths.
export function stats(log, settings = DEFAULT_SETTINGS, today) {
  const list = periods(log);
  const all = cycles(list);
  const recent = all.filter((c) => c.usable).slice(-RECENT);
  // A period still going on today is not finished, so it does not count towards the average length.
  const finished = list.filter((p) => !today || daysBetween(p.end, today) >= 2).slice(-RECENT);
  const cycleLength = recent.length ? Math.round(mean(recent.map((c) => c.length))) : settings.cycleLength;
  const periodLength = finished.length ? Math.round(mean(finished.map((p) => p.length))) : settings.periodLength;
  const lengths = recent.map((c) => c.length);
  return {
    periods: list,
    cycles: all,
    cycleLength,
    periodLength,
    shortest: lengths.length ? Math.min(...lengths) : null,
    longest: lengths.length ? Math.max(...lengths) : null,
    variation: lengths.length >= 2 ? Math.max(...lengths) - Math.min(...lengths) : null,
    basedOn: recent.length, // 0 means the typical lengths from settings are being used
  };
}

// Where today falls. Kinds: 'empty' (nothing logged yet), 'period', 'between', 'late'.
// The estimate is the next start; `late` is how many days past it, when it has passed.
export function status(log, settings, today) {
  const s = stats(log, settings, today);
  const last = s.periods[s.periods.length - 1];
  if (!last || daysBetween(last.start, today) < 0) return { kind: 'empty', stats: s };
  const cycleDay = daysBetween(last.start, today) + 1;
  // "On your period" while bleeding was logged today or yesterday, within a believable length.
  const ongoing = daysBetween(last.end, today) <= 1 && cycleDay <= 12;
  const next = addDays(last.start, s.cycleLength);
  if (ongoing) return { kind: 'period', periodDay: cycleDay, cycleDay, next, stats: s, last };
  const until = daysBetween(today, next);
  if (until >= 0) return { kind: 'between', cycleDay, next, until, stats: s, last };
  return { kind: 'late', cycleDay, next, late: -until, stats: s, last };
}

// The days the next few periods are expected, for the calendar. Never in the past.
export function predictedDays(log, settings, today) {
  const st = status(log, settings, today);
  if (st.kind === 'empty') return new Set();
  const { cycleLength, periodLength } = st.stats;
  // While late, the next one is still expected any day, so show it starting from tomorrow.
  let start = st.kind === 'late' ? addDays(today, 1) : st.next;
  const out = new Set();
  for (let k = 0; k < LOOKAHEAD; k += 1) {
    for (let i = 0; i < periodLength; i += 1) {
      const d = addDays(start, i);
      if (daysBetween(today, d) > 0 && !log[d]?.flow) out.add(d);
    }
    start = addDays(start, cycleLength);
  }
  return out;
}

// The weeks of a month for a Monday-first calendar: arrays of 7 days, null outside the month.
export function monthGrid(year, month) {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const daysIn = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

// Things the user tends to log in the days before a period and during it, across recent cycles.
// Only shown once something comes up in at least half of them (and at least twice).
export function patterns(log, today) {
  const list = periods(log).filter((p) => daysBetween(p.end, today) >= 2).slice(-RECENT);
  const tally = (pick) => {
    const counts = {};
    for (const p of list) {
      const seen = new Set();
      for (const d of pick(p)) for (const cat of ['symptoms', 'mood']) for (const id of log[d]?.[cat] ?? []) seen.add(`${cat}:${id}`);
      for (const key of seen) counts[key] = (counts[key] ?? 0) + 1;
    }
    const need = Math.max(2, Math.ceil(list.length / 2));
    return Object.entries(counts)
      .filter(([, n]) => n >= need)
      .sort((a, b) => b[1] - a[1])
      .map(([key, n]) => { const [cat, id] = key.split(':'); return { label: labelOf(cat, id), count: n, of: list.length }; });
  };
  const range = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i));
  return {
    before: tally((p) => range(addDays(p.start, -5), 5)),
    during: tally((p) => range(p.start, p.length)),
    cyclesLooked: list.length,
  };
}

// Calm, general information about cycle length. Never a diagnosis.
export function gentleNote(s) {
  if (s.basedOn < 3) return null;
  if (s.cycleLength < 21 || s.cycleLength > 35)
    return 'Cycles are often somewhere between 21 and 35 days. If yours usually fall outside that, it can be worth mentioning at your next appointment.';
  if (s.variation != null && s.variation > 9)
    return 'Your cycle length has varied a fair bit lately. That is common, and it can be worth mentioning at your next appointment.';
  return null;
}

// The pre-period heads-up: two days before the estimate, only while one is coming.
export const HEADS_UP_DAYS = 2;
export function headsUpDay(log, settings, today) {
  const st = status(log, settings, today);
  return st.kind === 'between' ? addDays(st.next, -HEADS_UP_DAYS) : null;
}
// Lock-screen wording stays discreet: no mention of periods.
export const HEADS_UP_MESSAGE = { title: 'A gentle heads-up', body: 'Something to plan for in the next few days.' };
export const LOG_MESSAGE = { title: 'Your quiet moment', body: 'How are you feeling today?' };

// A plain-text summary to share with a clinician, written by the user's own choice.
export function report(log, settings, today) {
  const st = status(log, settings, today);
  const s = st.stats;
  const lines = ['Quiet Ritual: cycle summary', `Prepared ${formatDay(today)}`, ''];
  if (st.kind === 'empty') return [...lines, 'No periods logged yet.'].join('\n');
  lines.push(
    s.basedOn ? `Average cycle: ${s.cycleLength} days (last ${s.basedOn} cycle${s.basedOn === 1 ? '' : 's'})` : 'Average cycle: not enough cycles logged yet',
    s.basedOn >= 2 ? `Cycle range: ${s.shortest} to ${s.longest} days` : null,
    `Average period: ${s.periodLength} days`,
    '',
    'Recent periods:',
  );
  for (const p of s.periods.slice(-RECENT).reverse()) {
    const flows = [];
    for (let d = p.start; daysBetween(d, p.end) >= 0; d = addDays(d, 1)) if (log[d]?.flow) flows.push(labelOf('flow', log[d].flow).toLowerCase());
    const heaviest = ['heavy', 'medium', 'light', 'spotting'].find((f) => flows.includes(f));
    lines.push(`- ${formatDay(p.start)}: ${p.length} day${p.length === 1 ? '' : 's'}${heaviest ? `, heaviest flow ${heaviest}` : ''}`);
  }
  const pat = patterns(log, today);
  if (pat.before.length) lines.push('', `Often logged before a period: ${pat.before.map((x) => x.label.toLowerCase()).join(', ')}`);
  if (pat.during.length) lines.push(`Often logged during a period: ${pat.during.map((x) => x.label.toLowerCase()).join(', ')}`);
  lines.push('', 'Logged by the user in Quiet Ritual. Estimates are for planning only and are not medical advice.');
  return lines.filter((l) => l !== null).join('\n');
}

// The words in the middle of the cycle dial and under it. Warm, never alarming.
export function summary(st) {
  const s = st.stats;
  const basis = s.basedOn
    ? `Based on your last ${s.basedOn === 1 ? 'cycle' : `${s.basedOn} cycles`}`
    : `Based on a ${s.cycleLength}-day cycle until you have logged a few`;
  if (st.kind === 'empty') return { big: 'Begin', label: 'your first log', line: 'Log the first day of your period and your cycle takes shape from there.', basis: null };
  if (st.kind === 'period') return { big: `Day ${st.periodDay}`, label: 'of your period', line: `Periods usually last you about ${s.periodLength} days.`, basis };
  if (st.kind === 'between') {
    if (st.until === 0) return { big: 'Today', label: 'period may begin', line: `Cycle day ${st.cycleDay}. Estimated for ${formatDay(st.next)}.`, basis };
    return { big: String(st.until), label: st.until === 1 ? 'day until your period' : 'days until your period', line: `Cycle day ${st.cycleDay} · estimated ${formatDay(st.next)}`, basis };
  }
  return { big: String(st.late), label: st.late === 1 ? 'day past the estimate' : 'days past the estimate', line: 'Cycles naturally vary. Log your period when it arrives.', basis };
}
