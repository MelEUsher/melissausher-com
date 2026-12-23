/**
 * Homepage content. Edit text, links and photos here; the layout in
 * src/pages/index.astro reads from this file.
 *
 * Links: an href starting with "/" or "http" is another page and opens in a new tab.
 */
import aboutPlayful from '../assets/about-playful.jpg';
import homePortrait from '../assets/home-portrait.jpg';

export interface Photo {
  src: ImageMetadata;
  alt: string;
}

export const site = {
  name: 'Melissa Usher',
  /** Shown on the creator portfolio page only, until that page is built. */
  banner: 'This page is under construction. Sorry for the temporary mess.',
};

/** ---- FOR MEL: paste each full https:// address between the quotes. ----
 *  While a value is empty, the footer shows the label as plain text, not a link. */
export const INSTAGRAM_URL = '';
export const FACEBOOK_URL = '';

export const hero = {
  intro: 'I’m Mel, and I’m building a life with room for family, curiosity, meaningful work, and a little bit of chaos.',
  button: 'Explore what I’m into',
  portrait: {
    src: homePortrait,
    alt: 'Mel, with long wavy auburn hair, giving the camera a small smile.',
  } satisfies Photo,
};

export interface Piece {
  id: 'code' | 'create' | 'learn' | 'grow' | 'explore';
  label: string;
  line: string;
  /** Set this once the page exists. Without it the piece is not a link and carries the "coming together" note. */
  href?: string;
}

export const pieces: Piece[] = [
  { id: 'code', label: 'Code', line: 'Where complex ideas become useful systems.', href: '/engineer-showcase/' },
  { id: 'create', label: 'Create', line: 'Where curiosity gets a camera and a caption.' },
  { id: 'learn', label: 'Learn', line: 'Where learning becomes an adventure we explore together.' },
  { id: 'grow', label: 'Grow', line: 'Where we get our hands dirty and ideas take root.' },
  { id: 'explore', label: 'Explore', line: 'Where curiosity takes the wheel.' },
];

/** Main navigation: finished pages open in a new tab, the rest scroll to their piece. */
export const nav = [
  ...pieces.map(({ id, label, href }) => ({ label, href: href ?? `#${id}` })),
  { label: 'About', href: '#about' },
];

/** Illustrated for now. The drawings live in src/components/home/Sketch.astro. */
export const loves = [
  { label: 'Family', sketch: 'house' },
  { label: 'Learning', sketch: 'books' },
  { label: 'Gardening', sketch: 'tomatoes' },
  { label: 'Travel', sketch: 'van' },
  { label: 'Building useful things', sketch: 'birdhouse' },
  { label: 'Sustainable living', sketch: 'solar' },
] as const;

export const about = {
  paragraphs: [
    'Family is at the center of my life. I’m a wife, a mom, and a homeschooler who loves learning alongside my boys—especially when it involves getting our hands dirty, trying something unfamiliar, or seeing where a good question leads.',
    'I’m also a software engineer, creator, gardener, traveler, and enthusiastic collector of useful skills. This site is where all those pieces get to live together.',
  ],
  photo: {
    src: aboutPlayful,
    alt: 'Mel sticking out her tongue at the camera while lifting her sunglasses onto her head.',
  } satisfies Photo,
};

/** Two phrases, so a narrow screen breaks the line between the sentences. */
export const signoff = ['Thanks for stopping by.', 'Stay curious. — Mel'];

/** Contact goes to the existing form. An empty href shows the label as plain text. */
export const footerLinks: Array<{ label: string; href: string }> = [
  { label: 'Contact', href: '/engineer-showcase/#contact' },
  { label: 'Instagram', href: INSTAGRAM_URL },
  { label: 'Facebook', href: FACEBOOK_URL },
];

export const isOffPage = (href: string) => href.startsWith('/') || href.startsWith('http');
