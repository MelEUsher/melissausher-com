// @ts-check
import { defineConfig, envField } from 'astro/config';
import netlify from '@astrojs/netlify';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://melissausher.com',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) =>
        ![
          '/creator-portfolio/',
          '/engineer-showcase/resume/',
          '/engineer-showcase/sent/',
          '/engineer-showcase/not-sent/',
        ].includes(new URL(page).pathname),
    }),
  ],
  // Static by default. Only src/pages/api/contact.ts opts out of prerendering.
  // imageCDN off: the portrait derivatives are generated at build time with sharp,
  // so the page has no runtime image dependency.
  adapter: netlify({ imageCDN: false }),
  security: {
    // Explicit, though it is the default: rejects cross-site form posts to on-demand routes.
    checkOrigin: true,
  },
  env: {
    schema: {
      // Server-only secrets, read at request time and never inlined into a bundle.
      // Set in Netlify (scoped to Functions, marked secret). Missing values make
      // the endpoint answer 500 instead of failing the static build.
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_FROM_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
    // Never inline scripts or assets into the HTML, so the CSP can stay
    // script-src 'self' / style-src 'self' with no hashes.
    build: { assetsInlineLimit: 0 },
  },
  build: {
    inlineStylesheets: 'never',
  },
});
