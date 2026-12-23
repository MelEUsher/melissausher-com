// Pure check functions used by scripts/verify-build.mjs and its unit tests.

/** North American phone patterns with separators: (573) 555-0100, 573-555-0100, 573.555.0100, +1 573 555 0100. */
export const PHONE_PATTERN = /(?<![\d\w])(?:\+?1[\s.\-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.\-])\d{3}[\s.\-]\d{4}(?![\d\w])/g;

export const findPhones = (text) => [...text.matchAll(PHONE_PATTERN)].map((m) => m[0]);

/**
 * Specific numbers to forbid, passed at build time (never committed), matched
 * with any separators between the digit groups.
 */
export const findSpecificNumbers = (text, numbers) => {
  const hits = [];
  for (const raw of numbers) {
    const d = raw.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    if (d.length !== 10) continue;
    const re = new RegExp(`(?<!\\d)${d.slice(0, 3)}\\D{0,3}${d.slice(3, 6)}\\D{0,3}${d.slice(6)}(?!\\d)`, 'g');
    for (const m of text.matchAll(re)) hits.push(m[0]);
  }
  return hits;
};

const ENTITY = /&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos|nbsp|mdash|ndash|commat|period));/gi;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', mdash: '\u2014', ndash: '\u2013', commat: '@', period: '.' };

/** Decode numeric and the few named entities that matter for these checks. */
export const decodeEntities = (s) =>
  s.replace(ENTITY, (_, dec, hex, name) =>
    dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : NAMED[name.toLowerCase()],
  );

/** True if the address appears in the text, raw or entity-encoded, in any letter case. */
export const containsAddress = (text, address) =>
  decodeEntities(text).toLowerCase().includes(address.toLowerCase()) ||
  text.toLowerCase().includes(address.toLowerCase());

/** Em dashes, horizontal bars and en dashes (the house rule bans long dashes in public copy). */
export const LONG_DASH = /[\u2013\u2014\u2015]/g;

/**
 * `approved` lists exact passages that may keep their dash (Mel's own supplied
 * copy). Only those passages are skipped; any other long dash is still found.
 */
export const findLongDashes = (text, approved = []) => {
  const decoded = approved.reduce((t, passage) => t.replaceAll(passage, ''), decodeEntities(text));
  const hits = [];
  for (const m of decoded.matchAll(LONG_DASH)) {
    hits.push(decoded.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' '));
  }
  return hits;
};

/** Compare two renderings of the same text, ignoring whitespace, list bullets and ligature forms. */
export const normalizeForCompare = (text) => text.normalize('NFKC').replace(/[\u2022\u25e6\u25aa]/g, '').replace(/\s+/g, '');

export const firstDifference = (a, b) => {
  const x = normalizeForCompare(a);
  const y = normalizeForCompare(b);
  if (x === y) return null;
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return { index: i, page: x.slice(Math.max(0, i - 40), i + 40), pdf: y.slice(Math.max(0, i - 40), i + 40) };
};
