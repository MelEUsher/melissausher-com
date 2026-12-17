// Prints the built resume page to the Save PDF with headless Chromium, using
// the page's own print stylesheet. Runs after `astro build`.
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

import { startServer } from './serve-dist.mjs';

const DIST = resolve(process.env.SITE_DIST ?? 'dist');
const PORT = 4610;
const OUT = join(DIST, 'engineer-showcase', 'Melissa-Usher-Resume.pdf');

const server = await startServer(PORT, DIST);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const res = await page.goto(`http://127.0.0.1:${PORT}/engineer-showcase/resume/`, { waitUntil: 'networkidle' });
  if (!res?.ok()) throw new Error(`Resume page returned ${res?.status()}`);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(OUT), { recursive: true });
  await page.pdf({ path: OUT, format: 'Letter', preferCSSPageSize: true, printBackground: false, tagged: true, outline: false });
  console.log(`[resume-pdf] wrote ${OUT}`);
} finally {
  await browser.close();
  server.close();
}
