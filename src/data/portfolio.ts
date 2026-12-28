/**
 * Creator portfolio content. Edit the text and the lists of videos and photos
 * here; the layout in src/pages/creator-portfolio/index.astro reads this file.
 * A list of strings is one piece of text, split where the line should break.
 */
import portraitPhoto from '../assets/home-portrait.jpg';

export const EMAIL = 'ugcbymelusher@gmail.com';
export const EMAIL_HREF = `mailto:${EMAIL}`;
export const EMAIL_BUTTON = 'Email Me About a Project';

export const intro = {
  name: 'Melissa Usher',
  role: 'UGC Creator',
  headline: 'I turn everyday moments into product stories.',
  text: 'I develop video concepts and bring them to life on camera for brands’ channels and my own.',
};

export const portrait = {
  src: portraitPhoto,
  alt: 'Melissa Usher, a woman with long copper hair, looking into the camera',
};

export const about = {
  heading: 'Meet Melissa',
  text: 'I’m Melissa, a Gen X creator and entrepreneur with a systems-thinking brain and a practical streak. I like seeing how things work, how they connect to real life, and where the story is. I bring that whole-picture perspective along with my own personality to the camera.',
};

export const pitchVideo = {
  label: ['Pitch video', 'to come'],
  note: 'Me on camera, introducing myself and my work',
};

const videoToCome = ['Product', 'video', 'to come'];

export const skills = {
  heading: 'What I Can Do for Brands',
  cards: [
    { title: ['Concept', 'Development'], label: videoToCome },
    { title: ['Problem &', 'Solution'], label: videoToCome },
    { title: ['Clear', 'Product', 'Demo'], label: videoToCome },
    { title: ['Relatable', 'Everyday', 'Story'], label: videoToCome },
  ],
};

const photoToCome = ['Photo', 'to come'];

export const photos = {
  heading: 'Product Photos',
  items: [
    { label: photoToCome, note: 'Me with a product' },
    { label: photoToCome, note: 'Me with a product' },
    { label: photoToCome, note: 'Me with a product' },
    { label: photoToCome, note: 'Product only' },
    { label: photoToCome, note: 'Product only' },
    { label: photoToCome, note: 'Product only' },
  ],
};

export const contact = {
  heading: 'Let’s Make a Video Together',
  text: 'Tell me about your product, your goals, and where the video will go.',
};
