// The birth control methods the app knows about. Plain data, so it can be tested.
// The Today view for each one is attached in `index.js`.
export const METHOD_LIST = [
  { id: 'pill', name: 'The pill' },
  { id: 'patch', name: 'The patch' },
  { id: 'ring', name: 'The ring' },
  { id: 'shot', name: 'The shot' },
  { id: 'iud', name: 'IUD' },
  { id: 'implant', name: 'Implant' },
  { id: 'barrier', name: 'Condoms & non-hormonal' },
];

// Where the user's chosen methods are saved. Onboarding will write this.
export const METHODS_KEY = 'quiet-ritual/methods';

// Until onboarding is built, everyone starts with the pill.
export const DEFAULT_METHODS = ['pill'];

const KNOWN = new Set(METHOD_LIST.map((m) => m.id));

// The user's saved methods (more than one is allowed). Keeps known ids, in the
// saved order, without repeats. Anything unreadable falls back to the default.
export function parseMethods(value) {
  try {
    const list = JSON.parse(value);
    if (!Array.isArray(list)) return DEFAULT_METHODS;
    const known = [...new Set(list)].filter((id) => KNOWN.has(id));
    return known.length ? known : DEFAULT_METHODS;
  } catch {
    return DEFAULT_METHODS;
  }
}
