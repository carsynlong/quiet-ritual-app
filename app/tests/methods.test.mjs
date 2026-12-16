import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_METHODS, METHOD_LIST, parseMethods } from '../src/methods/catalog.mjs';

test('every planned method is listed once', () => {
  const ids = METHOD_LIST.map((m) => m.id);
  for (const id of ['pill', 'patch', 'ring', 'shot', 'iud', 'implant']) assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length);
});
test('more than one method can be saved, in order, without repeats', () => {
  assert.deepEqual(parseMethods('["ring","pill","ring"]'), ['ring', 'pill']);
});
test('unknown or unreadable choices fall back to the pill', () => {
  for (const bad of [null, '', 'nope', '{}', '[]', '["teleport"]']) assert.deepEqual(parseMethods(bad), DEFAULT_METHODS);
  assert.deepEqual(parseMethods('["teleport","patch"]'), ['patch']);
});
