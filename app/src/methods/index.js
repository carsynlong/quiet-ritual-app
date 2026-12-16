// Each method's Today view, keyed by method id.
//
// To add a method later (patch, ring, shot, IUD, implant...):
//   1. Make a folder next to `pill/` with its own rules file and Today view.
//   2. Add one line to TODAY_VIEWS below.
// The Today screen picks it up on its own. Nothing else has to change.
// A method without a view yet shows a calm "coming soon" card instead.
import PillToday from './pill/PillToday';
import { METHOD_LIST } from './catalog.mjs';

const TODAY_VIEWS = {
  pill: PillToday,
};

export const METHODS = Object.fromEntries(
  METHOD_LIST.map((m) => [m.id, { ...m, TodayView: TODAY_VIEWS[m.id] ?? null }]),
);
export { DEFAULT_METHODS, METHODS_KEY, parseMethods } from './catalog.mjs';
