/**
 * Midnight Horizon palette and its working tones, from Wren's design direction
 * (2026-12-16). These hex values are mirrored in src/styles/global.css; a unit
 * test keeps the two in step and checks every contrast pair Wren computed.
 */
export const palette = {
  ivory: '#F4EEE3',
  navy: '#14233A',
  brass: '#C9A46A',
  sage: '#AEBCB8',
  ink: '#1E1E20',
  navyRaised: '#1B2E4A',
  brassDeep: '#7A5C2C',
  sageDeep: '#56655F',
  sageInk: '#3F4B47',
  brassLight: '#D6B886',
  errorBorder: '#9E2F22',
  errorText: '#F2A89A',
} as const;

export type PaletteName = keyof typeof palette;

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export const relativeLuminance = (hex: string) => {
  const n = hex.replace('#', '');
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

/** WCAG 2.x contrast ratio between two hex colors. */
export const contrastRatio = (a: string, b: string) => {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
};
