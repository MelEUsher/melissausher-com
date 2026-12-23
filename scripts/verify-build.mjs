// Build-time privacy and consistency checks. Fails the build when:
//  1. the Save PDF and the resume page say different things;
//  2. any phone number appears in any built file (HTML, JS, CSS, PDF, ...);
//  3. the email address appears anywhere except the resume page and the PDF;
//  4. a long dash (em dash, en dash, horizontal bar) appears in a built page,
//     except the exact passages in APPROVED_DASH_COPY, on the homepage only;
//  5. a built page contains an inline script, inline style or style attribute,
//     which the Content-Security-Policy in public/_headers would block.
// Optional: FORBIDDEN_PHONE_NUMBERS="digits,digits" (set in Netlify, never committed)
// adds an explicit check for specific numbers.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';
import { extractText, getDocumentProxy } from 'unpdf';

import { containsAddress, findLongDashes, findPhones, findSpecificNumbers, firstDifference } from './lib/checks.mjs';
import { startServer } from './serve-dist.mjs';

const ROOT = resolve('.');
const DIST = resolve(process.env.SITE_DIST ?? 'dist');
const EXTRA_DIRS = ['.netlify'].map((d) => resolve(d)).filter((d) => existsSync(d));
const RESUME_HTML = join(DIST, 'engineer-showcase', 'resume', 'index.html');
const RESUME_PDF = join(DIST, 'engineer-showcase', 'Melissa-Usher-Resume.pdf');
const TEXT_EXT = new Set(['.html', '.js', '.mjs', '.cjs', '.css', '.json', '.txt', '.xml', '.svg', '.map', '.webmanifest', '']);
const PORT = 4611;

const [resume] = JSON.parse(readFileSync(resolve('src/data/resume.json'), 'utf8'));
const ADDRESS = resume.email;
const SPECIFIC = (process.env.FORBIDDEN_PHONE_NUMBERS ?? '').split(',').map((s) => s.trim()).filter(Boolean);

// Mel's own homepage copy (brief of 2026-12-23), to be published exactly as she
// wrote it. Keyed by page: these passages are still caught anywhere else.
const APPROVED_DASH_COPY = {
  [join(DIST, 'index.html')]: ['learning alongside my boys\u2014especially when it involves', 'Stay curious. \u2014 Mel'],
};

const failures = [];
const fail = (msg) => failures.push(msg);
const rel = (p) => relative(ROOT, p).split(sep).join('/');

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? (name === 'node_modules' ? [] : walk(p)) : [p];
  });

// ---- 1. PDF matches the page ----
if (!existsSync(RESUME_PDF)) fail(`Missing ${rel(RESUME_PDF)}`);
const pdfBytes = existsSync(RESUME_PDF) ? new Uint8Array(readFileSync(RESUME_PDF)) : null;
const pdfText = pdfBytes ? (await extractText(await getDocumentProxy(pdfBytes), { mergePages: true })).text : '';

const server = await startServer(PORT, DIST);
const browser = await chromium.launch();
let pageText = '';
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/engineer-showcase/resume/`);
  await page.emulateMedia({ media: 'print' });
  pageText = await page.locator('#resume').innerText();
} finally {
  await browser.close();
  server.close();
}

if (pdfBytes) {
  const diff = firstDifference(pageText, pdfText);
  if (diff) fail(`Resume PDF does not match the resume page at character ${diff.index}:\n    page: …${diff.page}…\n    pdf:  …${diff.pdf}…`);
}
if (!containsAddress(readFileSync(RESUME_HTML, 'utf8'), ADDRESS)) fail('Sanity: the address is missing from the resume page.');

// ---- Images: every derivative stays under 200KB (Wren, Section 7) ----
const IMAGE_EXT = new Set(['.avif', '.webp', '.jpg', '.jpeg', '.png']);
for (const f of walk(DIST)) {
  if (IMAGE_EXT.has(extname(f).toLowerCase()) && statSync(f).size > 200 * 1024) {
    fail(`Image over 200KB: ${rel(f)} (${Math.round(statSync(f).size / 1024)}KB)`);
  }
}

// ---- 2-4. Scan every built file ----
const files = [DIST, ...EXTRA_DIRS].flatMap(walk);
const sources = [];
for (const f of files) {
  if (f === RESUME_PDF) continue;
  if (!TEXT_EXT.has(extname(f)) && !f.endsWith('_headers') && !f.endsWith('_redirects')) continue;
  sources.push({ name: rel(f), file: f, text: readFileSync(f, 'utf8') });
}
sources.push({ name: `${rel(RESUME_PDF)} (text)`, file: RESUME_PDF, text: pdfText });

const addressAllowed = new Set([RESUME_HTML, RESUME_PDF]);
let scanned = 0;
for (const { name, file, text } of sources) {
  scanned++;
  const phones = [...findPhones(text), ...findSpecificNumbers(text, SPECIFIC)];
  if (phones.length) fail(`Phone number in ${name}: ${[...new Set(phones)].join(', ')}`);

  if (!addressAllowed.has(file) && containsAddress(text, ADDRESS)) fail(`Email address outside the resume: ${name}`);

  if (file.endsWith('.html') && file.startsWith(DIST)) {
    const inlineScript = /<script\b(?![^>]*\bsrc=)[^>]*>/i.test(text);
    const inlineStyle = /<style\b/i.test(text);
    const styleAttr = /<[a-z][^>]*\sstyle=/i.test(text);
    if (inlineScript || inlineStyle || styleAttr) {
      fail(`Inline ${[inlineScript && 'script', inlineStyle && 'style', styleAttr && 'style attribute'].filter(Boolean).join(', ')} in ${name}; the CSP allows 'self' only`);
    }
  }

  if (file.endsWith('.html') || file === RESUME_PDF) {
    // Check visible copy, not code: drop scripts and styles from pages.
    const copy = file.endsWith('.html') ? text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '') : text;
    const dashes = findLongDashes(copy, APPROVED_DASH_COPY[file]);
    if (dashes.length) fail(`Long dash in ${name}:\n    ${dashes.join('\n    ')}`);
  }
}

if (failures.length) {
  console.error(`\n[verify-build] FAILED (${failures.length}):\n  - ${failures.join('\n  - ')}\n`);
  process.exit(1);
}
console.log(
  `[verify-build] OK: ${scanned} files scanned. PDF matches the resume page (${pageText.length} chars). ` +
    `No phone numbers. Address only in the resume page and PDF. No unapproved long dashes. No inline scripts or styles. Images under 200KB.` +
    (SPECIFIC.length ? ` ${SPECIFIC.length} specific number(s) checked.` : ''),
);
