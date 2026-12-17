// Contact form handler, ported from TFRD src/app/api/contact/route.ts.
// Kept free of Astro imports so it can be unit tested; the API route supplies
// the secrets, the client address and fetch.
import { z } from 'astro/zod';

import { enforceRateLimit } from './rate-limit';

export const HONEYPOT_FIELD = 'website';
export const SENT_PATH = '/engineer-showcase/sent/';
export const NOT_SENT_PATH = '/engineer-showcase/not-sent/';
const MAX_BODY_BYTES = 32 * 1024;

/** Control characters (including CR and LF) are removed from anything that reaches a header. */
const stripControl = (s: string) => s.replace(/\p{Cc}+/gu, ' ').replace(/\s+/g, ' ').trim();

export const contactSchema = z.object({
  name: z.string().transform(stripControl).pipe(z.string().min(1).max(100)),
  email: z.string().trim().max(254).pipe(z.email()),
  message: z.string().trim().min(1).max(5000),
});

export type ContactPayload = z.infer<typeof contactSchema>;

export type ContactEnv = {
  RESEND_API_KEY?: string | undefined;
  CONTACT_TO_EMAIL?: string | undefined;
  CONTACT_FROM_EMAIL?: string | undefined;
};

export type ContactDeps = {
  env: ContactEnv;
  clientAddress: string;
  fetch: typeof fetch;
  log?: (message: string) => void;
};

const SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

type Mode = 'json' | 'form';

const json = (body: Record<string, unknown>, status: number, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY_HEADERS, ...extra },
  });

/** Without JavaScript the browser posted the form: answer with a redirect to a plain page. */
const redirect = (location: string, extra: Record<string, string> = {}) =>
  new Response(null, { status: 303, headers: { Location: location, ...SECURITY_HEADERS, ...extra } });

const reply = (mode: Mode, outcome: 'ok' | 'invalid' | 'limited' | 'failed' | 'too-large', extra: Record<string, string> = {}) => {
  if (mode === 'form') return redirect(outcome === 'ok' ? SENT_PATH : NOT_SENT_PATH, extra);
  switch (outcome) {
    case 'ok':
      return json({ ok: true }, 200, extra);
    case 'invalid':
      return json({ ok: false, error: 'Invalid or missing fields' }, 422, extra);
    case 'limited':
      return json({ ok: false, error: 'Too many requests' }, 429, extra);
    case 'too-large':
      return json({ ok: false, error: 'Request too large' }, 413, extra);
    case 'failed':
      return json({ ok: false, error: 'Unable to send message right now' }, 500, extra);
  }
};

export const methodNotAllowed = () => json({ ok: false, error: 'Method not allowed' }, 405, { Allow: 'POST' });

const modeFor = (request: Request): Mode => {
  const type = request.headers.get('content-type')?.toLowerCase() ?? '';
  return type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data') ? 'form' : 'json';
};

const readBody = async (request: Request, mode: Mode): Promise<Record<string, unknown> | null> => {
  try {
    if (mode === 'form') {
      const form = await request.formData();
      const get = (key: string) => {
        const value = form.get(key);
        return typeof value === 'string' ? value : '';
      };
      return { name: get('name'), email: get('email'), message: get('message'), [HONEYPOT_FIELD]: get(HONEYPOT_FIELD) };
    }
    const data: unknown = await request.json();
    return typeof data === 'object' && data !== null && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

const send = async (payload: ContactPayload, deps: ContactDeps) => {
  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL } = deps.env;
  if (!RESEND_API_KEY || !CONTACT_TO_EMAIL || !CONTACT_FROM_EMAIL) {
    throw new Error('Contact email environment variables are not configured');
  }

  const text = [`Name: ${payload.name}`, `Email: ${payload.email}`, '', payload.message].join('\n');

  const response = await deps.fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: CONTACT_FROM_EMAIL,
      to: [CONTACT_TO_EMAIL],
      reply_to: payload.email,
      subject: `Showcase contact from ${payload.name}`,
      text,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    // Log the status only. Never the visitor's message, and never echo Resend's body to the client.
    throw new Error(`Resend delivery failed with status ${response.status}`);
  }
};

export const handleContact = async (request: Request, deps: ContactDeps): Promise<Response> => {
  const mode = modeFor(request);

  const limit = enforceRateLimit(deps.clientAddress || 'unknown');
  if (!limit.success) {
    const retryAfter = Math.max(1, Math.ceil(Math.max(0, limit.reset - Date.now()) / 1000)).toString();
    return reply(mode, 'limited', { 'Retry-After': retryAfter });
  }

  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY_BYTES) return reply(mode, 'too-large');

  const raw = await readBody(request, mode);
  if (!raw) return reply(mode, 'invalid');

  // Honeypot: a person never sees this field. If it has a value, answer exactly
  // as a success would and send nothing, so a bot learns nothing.
  const trap = raw[HONEYPOT_FIELD];
  if (typeof trap === 'string' && trap.trim() !== '') return reply(mode, 'ok');

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return reply(mode, 'invalid');

  try {
    await send(parsed.data, deps);
  } catch (error) {
    (deps.log ?? console.error)(`[contact] ${error instanceof Error ? error.message : 'Unknown delivery error'}`);
    return reply(mode, 'failed');
  }

  return reply(mode, 'ok');
};
