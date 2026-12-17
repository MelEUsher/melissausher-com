import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { contrastRatio, palette, type PaletteName } from '../../src/lib/tokens';

// Wren's computed table (Section 1 and Section 11). Each row: fg, bg, ratio she published.
const PASSING: Array<[PaletteName, PaletteName, number]> = [
  ['ink', 'ivory', 14.41],
  ['navy', 'ivory', 13.66],
  ['brassDeep', 'ivory', 5.36],
  ['sageDeep', 'ivory', 5.31],
  ['ink', 'sage', 8.47],
  ['navy', 'sage', 8.03],
  ['sageInk', 'sage', 4.63],
  ['ivory', 'navy', 13.66],
  ['ivory', 'navyRaised', 11.84],
  ['sage', 'navy', 8.03],
  ['brass', 'navy', 6.76],
  ['brass', 'navyRaised', 5.86],
  ['navy', 'brass', 6.76],
  ['navy', 'brassLight', 8.31],
  ['errorBorder', 'ivory', 6.31],
  ['errorText', 'navy', 8.15],
];

// Pairs Wren marked as failing. The build must never rely on them.
const FAILING: Array<[PaletteName, PaletteName, number]> = [
  ['brass', 'ivory', 2.02],
  ['brassDeep', 'sage', 3.15],
  ['sageDeep', 'sage', 3.12],
  ['brassDeep', 'ink', 2.69],
];

describe('palette contrast', () => {
  it.each(PASSING)('%s on %s matches Wren (%f) and passes its threshold', (fg, bg, published) => {
    const ratio = contrastRatio(palette[fg], palette[bg]);
    expect(ratio).toBeCloseTo(published, 1);
    // errorBorder is a non-text boundary (3:1); everything else is text (4.5:1).
    expect(ratio).toBeGreaterThanOrEqual(fg === 'errorBorder' ? 3 : 4.5);
  });

  it.each(FAILING)('%s on %s stays below AA (%f)', (fg, bg, published) => {
    const ratio = contrastRatio(palette[fg], palette[bg]);
    expect(ratio).toBeCloseTo(published, 1);
    expect(ratio).toBeLessThan(4.5);
  });

  it('global.css declares exactly these hex values', () => {
    const css = readFileSync(new URL('../../src/styles/global.css', import.meta.url), 'utf8');
    for (const hex of Object.values(palette)) {
      expect(css.toUpperCase()).toContain(hex.toUpperCase());
    }
  });
});
