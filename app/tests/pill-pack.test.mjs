import test from 'node:test';
import assert from 'node:assert/strict';
import { PACK_DAYS, isComplete, parseSaved, pillStatus, pillType, popPill, undoPill } from '../src/methods/pill/pack.mjs';

const days = Array.from({ length: PACK_DAYS }, (_, i) => i + 1);

test('21 active pills, then 7 reminder pills', () => {
  assert.equal(days.filter((d) => pillType(d) === 'active').length, 21);
  assert.equal(pillType(21), 'active');
  assert.equal(pillType(22), 'reminder');
});
test('popping today moves the glow to the next day', () => {
  assert.equal(pillStatus(1, 0), 'today');
  const taken = popPill(0);
  assert.equal(pillStatus(1, taken), 'taken');
  assert.equal(pillStatus(2, taken), 'today');
  assert.equal(pillStatus(3, taken), 'upcoming');
});
test('a full pack ends at 28 with nothing glowing', () => {
  const taken = days.reduce((t) => popPill(t), 0);
  assert.equal(taken, 28);
  assert.ok(isComplete(taken));
  assert.equal(popPill(taken), 28);
  assert.ok(days.every((d) => pillStatus(d, taken) === 'taken'));
});
test('undo steps back one and stops at zero', () => {
  assert.equal(undoPill(5), 4);
  assert.equal(undoPill(0), 0);
});
test('bad saved data becomes a fresh pack', () => {
  assert.equal(parseSaved('12'), 12);
  for (const bad of [null, 'abc', '-1', '29', '2.5']) assert.equal(parseSaved(bad), 0);
});
