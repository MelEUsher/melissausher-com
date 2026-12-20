/**
 * Homepage content. Every string marked [Placeholder] is waiting for Mel's copy.
 * Edit text, links and photos here; the layout in src/pages/index.astro reads from this file.
 *
 * Links: an href starting with "/" or "http" is another page and opens in a new tab.
 * A photo is a placeholder until `src` is set to an imported image.
 */

export interface Photo {
  /** Set to an imported image (import x from '../assets/...') to replace the placeholder. */
  src?: ImageMetadata;
  alt: string;
  /** Crop shape. Varying these keeps the Interests grid relaxed. */
  crop?: 'square' | 'portrait' | 'landscape' | 'wide';
}

export const site = {
  name: 'Melissa Usher',
  banner: 'This page is under construction. Sorry for the temporary mess.',
};

export const hero = {
  intro: '[Placeholder: a short introduction, one or two sentences.]',
  portrait: { alt: '[Placeholder: describe the candid portrait]', crop: 'portrait' } as Photo,
  annotation: '[Placeholder: handwritten note]',
};

export const featuredWork = [
  {
    title: 'Engineer Showcase',
    blurb: '[Placeholder: one line about the engineering portfolio.]',
    href: '/engineer-showcase/',
  },
  {
    title: 'Content Creation',
    blurb: '[Placeholder: one line about the content creation portfolio.]',
    href: '/content-creation/',
  },
];

/** Smaller linked rows under the two cards: other projects and income streams. */
export const otherWork: Array<{ title: string; note: string; href?: string }> = [
  { title: '[Placeholder: project or income stream]', note: '[Placeholder: one line]' },
  { title: '[Placeholder: project or income stream]', note: '[Placeholder: one line]' },
  { title: '[Placeholder: project or income stream]', note: '[Placeholder: one line]' },
];

/**
 * Courses and workshops. Set `featured: true` on Mel's own courses and workshops;
 * featured rows sort to the top of the list and get their own treatment.
 */
export const learning: Array<{ title: string; provider: string; takeaway: string; href?: string; featured?: boolean }> = [
  { title: '[Placeholder: course or workshop]', provider: '[Placeholder: who ran it]', takeaway: '[Placeholder: short takeaway]' },
  { title: '[Placeholder: course or workshop]', provider: '[Placeholder: who ran it]', takeaway: '[Placeholder: short takeaway]' },
  { title: '[Placeholder: course or workshop]', provider: '[Placeholder: who ran it]', takeaway: '[Placeholder: short takeaway]' },
];

export const interests: Array<{ title: string; note: string; photo?: Photo; caption?: string; href?: string }> = [
  { title: '[Placeholder: interest]', note: '[Placeholder: brief note]', photo: { alt: '[Placeholder: photo description]', crop: 'portrait' }, caption: '[Placeholder: handwritten caption]' },
  { title: '[Placeholder: interest]', note: '[Placeholder: brief note]', photo: { alt: '[Placeholder: photo description]', crop: 'landscape' } },
  { title: '[Placeholder: interest]', note: '[Placeholder: brief note]' },
  { title: '[Placeholder: interest]', note: '[Placeholder: brief note]', photo: { alt: '[Placeholder: photo description]', crop: 'square' } },
  { title: '[Placeholder: interest]', note: '[Placeholder: brief note]', photo: { alt: '[Placeholder: photo description]', crop: 'wide' }, caption: '[Placeholder: handwritten caption]' },
  { title: '[Placeholder: interest]', note: '[Placeholder: brief note]' },
];

export const about = {
  intro: [
    '[Placeholder: short personal introduction, first paragraph.]',
    '[Placeholder: optional second paragraph.]',
  ],
  /** Optional second, more informal photo. Remove to hide it. */
  photo: { alt: '[Placeholder: describe the informal photo]', crop: 'square' } as Photo | undefined,
};

export const footer = {
  portfolios: featuredWork.map(({ title, href }) => ({ title, href })),
  /** Social or contact links, once Mel provides them: { label, href }. */
  social: [] as Array<{ label: string; href: string }>,
  signoff: '[Placeholder: handwritten sign-off]',
};

export const isOffPage = (href: string) => href.startsWith('/') || href.startsWith('http');
