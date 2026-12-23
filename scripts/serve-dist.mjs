// Minimal static server for the built site, used by Playwright and the PDF step.
// It serves dist/ only. The contact endpoint is not served here; e2e tests mock it.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(process.argv[3] ?? 'dist');
const PORT = Number(process.argv[2] ?? 4400);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Parse Netlify's _headers file (path rules with indented "Name: value" lines)
 * so local tests run under the same headers as the deploy. Supports exact paths
 * and a trailing "*" wildcard, which is all this site uses.
 */
export const parseHeaders = (text) => {
  const rules = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = { path: line.trim(), headers: {} };
      rules.push(current);
    } else if (current) {
      const i = line.indexOf(':');
      current.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return rules;
};

const headersFor = (rules, pathname) => {
  const out = {};
  for (const rule of rules) {
    const match = rule.path.endsWith('*') ? pathname.startsWith(rule.path.slice(0, -1)) : pathname === rule.path;
    if (match) Object.assign(out, rule.headers);
  }
  return out;
};

export const startServer = (port = PORT, root = ROOT) =>
  new Promise((resolveStart) => {
    const headersFile = join(root, '_headers');
    const rules = existsSync(headersFile) ? parseHeaders(readFileSync(headersFile, 'utf8')) : [];
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      let path = normalize(join(root, decodeURIComponent(url.pathname)));
      if (!path.startsWith(root)) {
        res.writeHead(403).end();
        return;
      }
      if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
      if (!existsSync(path)) {
        res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
        return;
      }
      res.writeHead(200, { ...headersFor(rules, url.pathname), 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
      createReadStream(path).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolveStart(server));
  });

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await startServer();
  console.log(`Serving ${ROOT} on http://127.0.0.1:${PORT}`);
}
