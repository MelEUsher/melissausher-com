/**
 * Creator portfolio content. Edit text, videos and links here; the layout in
 * src/pages/creator-portfolio/index.astro reads from this file.
 */
import portraitPhoto from '../assets/home-portrait.jpg';

export const EMAIL = 'ugcbymelusher@gmail.com';
export const EMAIL_HREF = `mailto:${EMAIL}?subject=${encodeURIComponent('UGC or Partnership Project')}`;
export const EMAIL_BUTTON = 'Email Me About a Project';

export const portrait = {
  src: portraitPhoto,
  alt: 'Melissa Usher, a woman with long copper hair, looking into the camera',
};

export interface PortfolioVideo {
  id: string;
  /** The type of video, shown inside its box while it is a placeholder. */
  kind: string;
  title: string;
  caption: string;
  // Media details. All optional, and empty until a finished video exists.
  /** URL of the web-ready video file. */
  src?: string;
  /** A frame from this video. */
  poster?: ImageMetadata;
  /** URL of the captions file (WebVTT). */
  captions?: string;
  durationSeconds?: number;
  /** Where to watch it if it cannot play on this page. */
  fallback?: { platform: string; url: string };
}

/** Shown on the first screen. */
export const featuredVideo: PortfolioVideo = {
  id: 'haircare',
  kind: 'Demo',
  title: 'Haircare, Step by Step',
  caption: 'How much to use and how to apply it',
};

/** Shown under Product Videos, in this order. */
export const productVideos: PortfolioVideo[] = [
  {
    id: 'two-knives',
    kind: 'Problem and solution',
    title: 'One Tomato, Two Knives',
    caption: 'A dull knife, a sharp knife, and the same tomato',
  },
  {
    id: 'skincare',
    kind: 'Talking head',
    title: 'What I Look For in Skincare',
    caption: 'How I decide whether a product earns its place',
  },
  {
    id: 'wearable',
    kind: 'Unboxing',
    title: 'Opening a Wellness Wearable',
    caption: 'What’s in the box and what setup takes',
  },
  {
    id: 'evening',
    kind: 'No talking, everyday use',
    title: 'An Evening Wind-Down',
    caption: 'An evening product in use, without talking',
  },
];

export const intro = {
  name: 'Melissa Usher',
  role: 'UGC and Brand Partnerships',
  headline: 'I look for products that earn their place.',
  text: 'I create videos that show what a product is designed to do and how it fits into real life.',
};

export const evaluation = {
  heading: 'How I Evaluate a Product',
  lead: 'I want to understand why it was designed that way, so every product gets the same four questions.',
  questions: [
    {
      question: 'How does it fit into real life?',
      answer: 'I notice the details that affect whether people will use it.',
    },
    { question: 'What is it designed to do?', answer: 'I say it plainly, without a hard sell.' },
    {
      question: 'What evidence supports it?',
      answer: 'I look for evidence, and I keep my own experience separate from the brand’s product claims.',
    },
    { question: 'Is it worth keeping?', answer: 'It has to offer practical value in a real routine.' },
  ],
};

export interface CategoryGroup {
  /** Also the link target used by the category navigation. */
  id: string;
  name: string;
  phrase?: string;
  categories: { name: string; text: string }[];
}

export const categoryGroups: CategoryGroup[] = [
  {
    id: 'skin-and-hair',
    name: 'Skin and Hair',
    categories: [
      {
        name: 'Skin longevity and age-supportive skincare',
        text: 'I’m interested in hydration, firmness, texture, and lightweight complexion products that work well with skincare. I treat aging as normal.',
      },
      {
        name: 'Natural, effective haircare',
        text: 'I look at strength, nourishment, and different hair textures. Thoughtful formulation matters, and so does performance.',
      },
    ],
  },
  {
    id: 'wellness-tech-and-testing',
    name: 'Wellness Tech and Testing',
    categories: [
      {
        name: 'Wellness technology and personal health data',
        text: 'I’m interested in wearables, recovery technology, and red and near-infrared light. Personal data helps me notice patterns and make informed choices. It doesn’t replace medical care.',
      },
      {
        name: 'At-home testing and health insights',
        text: 'I’m open to at-home labs, biomarker testing, and services that help people understand their own data.',
      },
    ],
  },
  {
    id: 'nutrition-and-movement',
    name: 'Nutrition and Movement',
    categories: [
      {
        name: 'Nutrition and supplements',
        text: 'For nutrition products, delivery services, and supplements, I focus on ingredients, usability, and routines.',
      },
      {
        name: 'Fitness, recovery, and healthy aging',
        text: 'I look for equipment and recovery products designed for strength, mobility, and sustainable routines.',
      },
    ],
  },
  {
    id: 'rest-and-restoration',
    name: 'Rest and Restoration',
    categories: [
      {
        name: 'Mental restoration and stress support',
        text: 'I’m interested in meditation, sound therapy, and relaxation tools that people will keep using.',
      },
      {
        name: 'Sleep and evening routines',
        text: 'I show how sleep technology and calming products fit into a realistic evening.',
      },
    ],
  },
  {
    id: 'kitchen-and-home',
    name: 'Kitchen and Home',
    phrase: 'Made to Keep',
    categories: [
      {
        name: 'Durable kitchen knives and practical home tools',
        text: 'A knife should be sharp, durable, and substantial enough to sharpen well. I look for long-term value.',
      },
    ],
  },
];

export const work = {
  heading: 'Ways to Work Together',
  lead: 'I look at your product the way a consumer would, and I know you need content that’s useful and effective.',
  ways: [
    { name: 'UGC for your channels', text: 'I create the content, and you publish it.' },
    {
      name: 'Paid partnerships on my channels',
      text: 'I publish content when the partnership and product fit my audience and values.',
    },
    { name: 'Affiliate partnerships', text: 'I share your product and earn a commission on sales.' },
    { name: 'Gifted products', text: 'I consider these when there’s a strong fit.' },
  ],
  disclosure: 'I disclose paid, gifted, and affiliate relationships in content I publish.',
  steps: [
    'You send the product and the brief.',
    'I film and edit the content.',
    'You review it.',
    'You receive the finished files, or I publish the content.',
  ],
  rights: 'We agree on usage rights for each project.',
};

export const about = {
  text: 'I’m a Gen X woman and entrepreneur. I approach health, wellness, aging, and everyday choices with a systems-thinking mindset. I share personal experience, and I’m not a clinician.',
  missionLabel: 'My mission is:',
  mission:
    '“Empowering people to become informed, active participants in their own health, wellness and aging through education, technology, personal data and intentional lifestyle choices.”',
};

export const contact = {
  heading: 'Tell Me About Your Product',
  text: 'Tell me why you made it the way you did. Include the content you need, where you’ll use it, and your deadline.',
};

export const footerLine = 'Powered by curiosity';
