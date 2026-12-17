import type { APIRoute } from 'astro';
import { CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, RESEND_API_KEY } from 'astro:env/server';

import { handleContact, methodNotAllowed } from '../../lib/contact/handler';

// The one on-demand route. Every page stays prerendered.
export const prerender = false;

export const POST: APIRoute = ({ request, clientAddress }) =>
  handleContact(request, {
    env: { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL },
    clientAddress,
    fetch,
  });

export const GET: APIRoute = () => methodNotAllowed();
export const PUT: APIRoute = () => methodNotAllowed();
export const PATCH: APIRoute = () => methodNotAllowed();
export const DELETE: APIRoute = () => methodNotAllowed();
export const OPTIONS: APIRoute = () => methodNotAllowed();
