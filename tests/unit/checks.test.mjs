import { describe, expect, it } from 'vitest';

import {
  containsAddress,
  findLongDashes,
  findPhones,
  findSpecificNumbers,
  firstDifference,
} from '../../scripts/lib/checks.mjs';

describe('phone detection', () => {
  it.each(['(555) 010-2030', '555-010-2030', '555.010.2030', '555 010 2030', '+1 555 010 2030', '1-555-010-2030'])(
    'finds %s',
    (n) => expect(findPhones(`call ${n} today`)).toHaveLength(1),
  );

  it.each(['113 tests across 19 modules', '2002 to 2010', 'Next.js 16, React 19, TypeScript 6', 'chunk.CDDApCn2.woff2', '5550102030'])(
    'ignores %s',
    (t) => expect(findPhones(t)).toEqual([]),
  );

  it('finds specific numbers with any separators, including run together', () => {
    expect(findSpecificNumbers('x 555/010/2030 y', ['5550102030'])).toHaveLength(1);
    expect(findSpecificNumbers('x5550102030y', ['+1 (555) 010-2030'])).toHaveLength(1);
    expect(findSpecificNumbers('no number here', ['5550102030'])).toEqual([]);
  });
});

describe('address detection', () => {
  const address = 'someone@example.com';
  it('finds the plain address in any case', () => expect(containsAddress('Mail SOMEONE@example.com', address)).toBe(true));
  it('finds a decimal-entity-encoded address', () => {
    const encoded = Array.from(address, (c) => `&#${c.codePointAt(0)};`).join('');
    expect(containsAddress(`<span>${encoded}</span>`, address)).toBe(true);
  });
  it('finds a hex-entity-encoded address', () => {
    const encoded = Array.from(address, (c) => `&#x${c.codePointAt(0).toString(16)};`).join('');
    expect(containsAddress(encoded, address)).toBe(true);
  });
  it('does not match other text', () => expect(containsAddress('example.com', address)).toBe(false));
});

describe('long dash detection', () => {
  it.each(['a \u2014 b', 'a&mdash;b', 'a&#8212;b', 'a&#x2014;b', '2024\u20132025', 'a&ndash;b'])('finds %s', (t) =>
    expect(findLongDashes(t)).toHaveLength(1),
  );
  it('skips only the exact approved passage', () => {
    const approved = ['Stay curious. \u2014 Mel'];
    expect(findLongDashes('<p>Stay curious. &mdash; Mel</p>', approved)).toEqual([]);
    expect(findLongDashes('Stay curious. \u2014 Mel and one more \u2014 here', approved)).toHaveLength(1);
    expect(findLongDashes('Stay here. \u2014 Mel', approved)).toHaveLength(1);
    expect(findLongDashes('alongside my boys\u2014especially when. Stay curious. \u2014 Mel', approved)).toHaveLength(1);
  });
  it('ignores hyphens', () => expect(findLongDashes('full-stack, 17-agent')).toEqual([]));
});

describe('page and PDF comparison', () => {
  it('ignores whitespace and bullet glyphs', () => {
    expect(firstDifference('A b\nc', '• A  b c')).toBeNull();
  });
  it('reports where they differ', () => {
    const diff = firstDifference('113 tests across 19 modules', '113 tests across 18 modules');
    expect(diff?.index).toBe(15);
  });
});
