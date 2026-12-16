import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS, cleanEntry, gentleNote, headsUpDay, markPeriodDay, monthGrid, parseLog, parseSettings,
  patterns, periods, predictedDays, report, setEntry, stats, status, summary,
} from '../src/cycle/cycle.mjs';
import { addDays } from '../src/lib/dates.mjs';

// A log with periods starting on the given days, each `len` days of medium flow.
function logWith(starts, len = 5, extra = {}) {
  let log = {};
  for (const s of starts) for (let i = 0; i < len; i += 1) log = setEntry(log, addDays(s, i), { flow: i === 0 ? 'heavy' : 'medium' });
  return { ...log, ...extra };
}

test('cleanEntry keeps known values and drops the rest', () => {
  assert.deepEqual(
    cleanEntry({ flow: 'light', symptoms: ['cramps', 'cramps', 'nope'], energy: 'high', mood: 'happy', note: '  hi  ', x: 1 }),
    { flow: 'light', symptoms: ['cramps'], energy: 'high', note: 'hi' },
  );
  assert.equal(cleanEntry({ flow: 'gushing' }), null);
  assert.equal(cleanEntry(null), null);
  // Products only make sense on a bleeding or spotting day.
  assert.deepEqual(cleanEntry({ products: ['tampon'], energy: 'low' }), { energy: 'low' });
  assert.equal(cleanEntry({ note: 'x'.repeat(900) }).note.length, 500);
});

test('parseLog survives anything', () => {
  assert.deepEqual(parseLog(null), {});
  assert.deepEqual(parseLog('nonsense'), {});
  assert.deepEqual(parseLog('[1,2]'), {});
  assert.deepEqual(parseLog(JSON.stringify({ '2026-02-30': { flow: 'light' }, '2026-03-01': { flow: 'light' }, '2026-03-02': {} })), {
    '2026-03-01': { flow: 'light' },
  });
});

test('parseSettings keeps values in range', () => {
  assert.deepEqual(parseSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(parseSettings('{"cycleLength":30,"periodLength":4,"showPrivate":true}'), { cycleLength: 30, periodLength: 4, showPrivate: true });
  assert.deepEqual(parseSettings('{"cycleLength":90,"periodLength":0}'), DEFAULT_SETTINGS);
});

test('setEntry removes a day once it is empty', () => {
  const log = setEntry({}, '2026-01-01', { flow: 'light' });
  assert.deepEqual(setEntry(log, '2026-01-01', {}), {});
});

test('markPeriodDay adds medium flow, but never lowers a logged flow', () => {
  assert.deepEqual(markPeriodDay({}, '2026-01-01'), { '2026-01-01': { flow: 'medium' } });
  const heavy = { '2026-01-01': { flow: 'heavy', mood: ['low'] } };
  assert.equal(markPeriodDay(heavy, '2026-01-01'), heavy);
  assert.deepEqual(markPeriodDay({ '2026-01-01': { flow: 'spotting', mood: ['low'] } }, '2026-01-01')['2026-01-01'], { flow: 'medium', mood: ['low'] });
});

test('periods group bleeding days, bridge one quiet day, and ignore spotting alone', () => {
  const log = {
    '2026-01-01': { flow: 'spotting' }, '2026-01-02': { flow: 'heavy' }, '2026-01-03': { flow: 'medium' },
    '2026-01-05': { flow: 'light' }, '2026-01-06': { flow: 'spotting' },
    '2026-01-15': { flow: 'spotting' },
    '2026-01-29': { flow: 'medium' },
  };
  assert.deepEqual(periods(log), [
    { start: '2026-01-02', end: '2026-01-06', length: 5 },
    { start: '2026-01-29', end: '2026-01-29', length: 1 },
  ]);
});

test('stats average recent usable cycles and fall back to settings', () => {
  assert.equal(stats({}, DEFAULT_SETTINGS).cycleLength, 28);
  const s = stats(logWith(['2026-01-01', '2026-01-30', '2026-02-27', '2026-03-28']), DEFAULT_SETTINGS, '2026-04-10');
  assert.equal(s.cycleLength, 29); // 29, 28, 29
  assert.equal(s.periodLength, 5);
  assert.equal(s.basedOn, 3);
  assert.equal(s.variation, 1);
  // A 90-day gap (a period not logged) is left out of the average.
  const gap = stats(logWith(['2026-01-01', '2026-04-01', '2026-04-29']), DEFAULT_SETTINGS, '2026-05-10');
  assert.equal(gap.cycleLength, 28);
  assert.equal(gap.basedOn, 1);
});

test('status: empty, period, between and late', () => {
  assert.equal(status({}, DEFAULT_SETTINGS, '2026-01-10').kind, 'empty');
  const log = logWith(['2026-01-01'], 5);
  const during = status(log, DEFAULT_SETTINGS, '2026-01-03');
  assert.equal(during.kind, 'period');
  assert.equal(during.periodDay, 3);
  // The day after the last logged bleeding day still counts, in case today is not logged yet.
  assert.equal(status(log, DEFAULT_SETTINGS, '2026-01-06').kind, 'period');
  const between = status(log, DEFAULT_SETTINGS, '2026-01-20');
  assert.equal(between.kind, 'between');
  assert.equal(between.cycleDay, 20);
  assert.equal(between.next, '2026-01-29');
  assert.equal(between.until, 9);
  const late = status(log, DEFAULT_SETTINGS, '2026-02-01');
  assert.equal(late.kind, 'late');
  assert.equal(late.late, 3);
  // The user's typical cycle is used until there is history.
  assert.equal(status(log, { ...DEFAULT_SETTINGS, cycleLength: 32 }, '2026-01-20').next, '2026-02-02');
});

test('predictedDays shows the next periods, never past or logged days', () => {
  const log = logWith(['2026-01-01'], 5);
  const days = predictedDays(log, DEFAULT_SETTINGS, '2026-01-20');
  assert.ok(days.has('2026-01-29') && days.has('2026-02-02') && !days.has('2026-02-03'));
  assert.ok(days.has('2026-02-26')); // the one after
  assert.equal(days.size, 15);
  // When late, the estimate moves to start tomorrow.
  const late = predictedDays(log, DEFAULT_SETTINGS, '2026-02-01');
  assert.ok(!late.has('2026-02-01') && late.has('2026-02-02'));
  assert.equal(predictedDays({}, DEFAULT_SETTINGS, '2026-01-01').size, 0);
});

test('monthGrid starts weeks on Monday', () => {
  const weeks = monthGrid(2026, 12); // 1 Dec 2026 is a Tuesday
  assert.deepEqual(weeks[0].slice(0, 2), [null, '2026-12-01']);
  assert.equal(weeks.flat().filter(Boolean).length, 31);
  assert.ok(weeks.every((w) => w.length === 7));
  assert.equal(monthGrid(2027, 2).flat().filter(Boolean).length, 28);
  assert.equal(monthGrid(2028, 2).flat().filter(Boolean).length, 29);
});

test('patterns find what comes up before and during most periods', () => {
  const starts = ['2026-01-01', '2026-01-29', '2026-02-26'];
  let log = logWith(starts);
  for (const s of starts) {
    log = setEntry(log, addDays(s, -2), { symptoms: ['bloating'], mood: ['irritable'] });
    log = setEntry(log, s, { ...log[s], symptoms: ['cramps'] });
  }
  log = setEntry(log, addDays(starts[0], -1), { symptoms: ['acne'] }); // only once: not a pattern
  const p = patterns(log, '2026-03-20');
  assert.deepEqual(p.before.map((x) => x.label), ['Bloating', 'Irritable']);
  assert.deepEqual(p.during.map((x) => x.label), ['Cramps']);
  assert.equal(p.cyclesLooked, 3);
});

test('gentleNote stays quiet until there is enough history', () => {
  const s = (o) => ({ basedOn: 3, cycleLength: 28, variation: 2, ...o });
  assert.equal(gentleNote(s({ basedOn: 2, cycleLength: 50 })), null);
  assert.equal(gentleNote(s()), null);
  assert.match(gentleNote(s({ cycleLength: 40 })), /21 and 35/);
  assert.match(gentleNote(s({ variation: 12 })), /varied/);
});

test('headsUpDay is two days before the estimate, only while one is coming', () => {
  const log = logWith(['2026-01-01']);
  assert.equal(headsUpDay(log, DEFAULT_SETTINGS, '2026-01-20'), '2026-01-27');
  assert.equal(headsUpDay(log, DEFAULT_SETTINGS, '2026-01-03'), null);
  assert.equal(headsUpDay({}, DEFAULT_SETTINGS, '2026-01-20'), null);
});

test('report summarises without fertile-window language', () => {
  const log = logWith(['2026-01-01', '2026-01-30', '2026-02-27']);
  const text = report(log, DEFAULT_SETTINGS, '2026-03-10');
  assert.match(text, /Average cycle: 29 days \(last 2 cycles\)/);
  assert.match(text, /Cycle range: 28 to 29 days/);
  assert.match(text, /Fri 27 Feb: 5 days, heaviest flow heavy/);
  assert.doesNotMatch(text, /fertil|ovulat/i);
  assert.match(report({}, DEFAULT_SETTINGS, '2026-03-10'), /No periods logged yet/);
});

test('summary words for each state', () => {
  const log = logWith(['2026-01-01']);
  assert.equal(summary(status({}, DEFAULT_SETTINGS, '2026-01-01')).big, 'Begin');
  assert.deepEqual(
    [summary(status(log, DEFAULT_SETTINGS, '2026-01-02')).big, summary(status(log, DEFAULT_SETTINGS, '2026-01-02')).label],
    ['Day 2', 'of your period'],
  );
  const between = summary(status(log, DEFAULT_SETTINGS, '2026-01-28'));
  assert.equal(between.big, '1');
  assert.equal(between.label, 'day until your period');
  assert.match(between.basis, /28-day cycle/);
  assert.equal(summary(status(log, DEFAULT_SETTINGS, '2026-01-29')).big, 'Today');
  assert.equal(summary(status(log, DEFAULT_SETTINGS, '2026-02-02')).label, 'days past the estimate');
});
