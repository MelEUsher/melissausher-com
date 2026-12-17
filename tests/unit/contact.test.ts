import { beforeEach, describe, expect, it, vi } from 'vitest';

import { handleContact, methodNotAllowed, NOT_SENT_PATH, SENT_PATH, type ContactDeps } from '../../src/lib/contact/handler';
import { resetRateLimit } from '../../src/lib/contact/rate-limit';

const URL_ = 'https://melissausher.com/api/contact';
const ENV = {
  RESEND_API_KEY: 're_test_key',
  CONTACT_TO_EMAIL: 'inbox@example.test',
  CONTACT_FROM_EMAIL: 'Showcase <showcase@example.test>',
};
const VALID = { name: 'Pat Recruiter', email: 'pat@company.example', message: 'We have a backend role open.' };

const jsonRequest = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(URL_, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const formRequest = (fields: Record<string, string>) =>
  new Request(URL_, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  });

const okFetch = () =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ id: 'email_1' }), { status: 200 }));

const deps = (overrides: Partial<ContactDeps> = {}): ContactDeps => ({
  env: ENV,
  clientAddress: '203.0.113.7',
  fetch: okFetch(),
  log: () => {},
  ...overrides,
});

const SECURITY_HEADERS = ['Cache-Control', 'Content-Security-Policy', 'Referrer-Policy', 'X-Content-Type-Options', 'X-Frame-Options'];

beforeEach(() => resetRateLimit());

describe('POST /api/contact (JSON, the JavaScript path)', () => {
  it('200: sends one plain-text email to the secret recipient with reply-to set to the visitor', async () => {
    const d = deps();
    const res = await handleContact(jsonRequest(VALID), d);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    for (const h of SECURITY_HEADERS) expect(res.headers.get(h)).toBeTruthy();

    expect(d.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = vi.mocked(d.fetch).mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails');
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer re_test_key');
    const sent = JSON.parse(String(init!.body));
    expect(sent).toEqual({
      from: ENV.CONTACT_FROM_EMAIL,
      to: [ENV.CONTACT_TO_EMAIL],
      reply_to: VALID.email,
      subject: 'Showcase contact from Pat Recruiter',
      text: `Name: Pat Recruiter\nEmail: pat@company.example\n\nWe have a backend role open.`,
    });
    expect(sent).not.toHaveProperty('html');
  });

  it('strips control characters from the name before it reaches the subject line', async () => {
    const d = deps();
    await handleContact(jsonRequest({ ...VALID, name: 'Pat\r\nBcc: evil@example.test\u0007' }), d);
    const sent = JSON.parse(String(vi.mocked(d.fetch).mock.calls[0]![1]!.body));
    expect(sent.subject).toBe('Showcase contact from Pat Bcc: evil@example.test');
    expect(sent.subject).not.toMatch(/[\r\n]/);
  });

  it.each([
    ['missing name', { ...VALID, name: '' }],
    ['name of only control characters', { ...VALID, name: '\u0000\u0007' }],
    ['name over 100', { ...VALID, name: 'a'.repeat(101) }],
    ['invalid email', { ...VALID, email: 'not-an-email' }],
    ['email over 254', { ...VALID, email: `${'a'.repeat(250)}@x.co` }],
    ['missing message', { ...VALID, message: '   ' }],
    ['message over 5000', { ...VALID, message: 'a'.repeat(5001) }],
  ])('422: %s', async (_label, body) => {
    const d = deps();
    const res = await handleContact(jsonRequest(body), d);
    expect(res.status).toBe(422);
    expect(d.fetch).not.toHaveBeenCalled();
  });

  it('422: malformed JSON and non-object JSON', async () => {
    expect((await handleContact(jsonRequest('{not json'), deps())).status).toBe(422);
    expect((await handleContact(jsonRequest('["a"]'), deps())).status).toBe(422);
  });

  it('429 on the sixth request inside a minute from one address, with Retry-After', async () => {
    const d = deps();
    for (let i = 0; i < 5; i++) expect((await handleContact(jsonRequest(VALID), d)).status).toBe(200);
    const res = await handleContact(jsonRequest(VALID), d);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(d.fetch).toHaveBeenCalledTimes(5);

    // A different client address has its own window.
    expect((await handleContact(jsonRequest(VALID), deps({ clientAddress: '198.51.100.2' }))).status).toBe(200);
  });

  it('keys the limit on the platform client address, not a spoofable X-Forwarded-For', async () => {
    const d = deps();
    for (let i = 0; i < 5; i++) {
      await handleContact(jsonRequest(VALID, { 'x-forwarded-for': `10.0.0.${i}` }), d);
    }
    expect((await handleContact(jsonRequest(VALID, { 'x-forwarded-for': '10.9.9.9' }), d)).status).toBe(429);
  });

  it('honeypot filled: answers exactly like success and sends nothing', async () => {
    const d = deps();
    const res = await handleContact(jsonRequest({ ...VALID, website: 'https://spam.example' }), d);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(d.fetch).not.toHaveBeenCalled();
  });

  it('honeypot filled with otherwise invalid data still answers success', async () => {
    const d = deps();
    const res = await handleContact(jsonRequest({ website: 'x' }), d);
    expect(res.status).toBe(200);
    expect(d.fetch).not.toHaveBeenCalled();
  });

  it('500 when Resend fails, without leaking its response or the secret', async () => {
    const log = vi.fn();
    const failing = vi.fn<typeof fetch>(async () => new Response('Invalid API key re_test_key for domain', { status: 403 }));
    const res = await handleContact(jsonRequest(VALID), deps({ fetch: failing, log }));
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ ok: false, error: 'Unable to send message right now' });
    expect(text).not.toContain('re_test_key');
    expect(text).not.toContain('403');
    // The log line carries the status only, never the visitor's message.
    expect(log).toHaveBeenCalledWith('[contact] Resend delivery failed with status 403');
    expect(String(log.mock.calls[0]![0])).not.toContain(VALID.message);
  });

  it('500 when fetch throws (network or timeout)', async () => {
    const throwing = vi.fn<typeof fetch>(async () => {
      throw new Error('socket hang up');
    });
    const res = await handleContact(jsonRequest(VALID), deps({ fetch: throwing }));
    expect(res.status).toBe(500);
  });

  it('500 when the secrets are not configured, and nothing is sent', async () => {
    const d = deps({ env: {} });
    const res = await handleContact(jsonRequest(VALID), d);
    expect(res.status).toBe(500);
    expect(d.fetch).not.toHaveBeenCalled();
  });

  it('413 for an oversized body', async () => {
    const res = await handleContact(jsonRequest(VALID, { 'content-length': String(40 * 1024) }), deps());
    expect(res.status).toBe(413);
  });
});

describe('POST /api/contact (form post, the no-JavaScript path)', () => {
  it('303 to the sent page on success', async () => {
    const d = deps();
    const res = await handleContact(formRequest(VALID), d);
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe(SENT_PATH);
    expect(d.fetch).toHaveBeenCalledTimes(1);
  });

  it('303 to the not-sent page on invalid input', async () => {
    const res = await handleContact(formRequest({ ...VALID, email: 'nope' }), deps());
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe(NOT_SENT_PATH);
  });

  it('303 to the sent page when the honeypot is filled, and nothing is sent', async () => {
    const d = deps();
    const res = await handleContact(formRequest({ ...VALID, website: 'spam' }), d);
    expect(res.headers.get('Location')).toBe(SENT_PATH);
    expect(d.fetch).not.toHaveBeenCalled();
  });

  it('303 to the not-sent page when Resend fails', async () => {
    const failing = vi.fn<typeof fetch>(async () => new Response('', { status: 500 }));
    const res = await handleContact(formRequest(VALID), deps({ fetch: failing }));
    expect(res.headers.get('Location')).toBe(NOT_SENT_PATH);
  });
});

describe('other methods', () => {
  it('405 with Allow: POST', async () => {
    const res = methodNotAllowed();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
    for (const h of SECURITY_HEADERS) expect(res.headers.get(h)).toBeTruthy();
  });
});
