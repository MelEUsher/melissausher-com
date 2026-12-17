# melissausher.com

Source for Melissa Usher's personal site. The first page is the engineering showcase at `/engineer-showcase/`.

## Stack

- Astro (static output, one on-demand endpoint for the contact form)
- TypeScript (strict)
- Tailwind CSS v4 through `@tailwindcss/vite`
- Netlify

## Local development

```sh
nvm use        # Node 22, see .nvmrc
npm ci
npm run dev    # http://localhost:4321/engineer-showcase/
npm run check  # astro check
npm test       # unit tests
npm run build
```

Copy `.env.example` to `.env` and fill in values only if you need to exercise the contact endpoint locally. Real values live in Netlify environment variables and are never committed.

## License

Copyright (c) 2026 Melissa Usher. All rights reserved. No license is granted to copy, modify, or redistribute this code or its content.
