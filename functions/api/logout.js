import { clearCookie } from '../_shared/auth.js';

export async function onRequestPost({ request }) {
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).origin !== new URL(request.url).origin) return new Response(null, { status: 403 });
  return new Response(null, { status: 204, headers: { 'Set-Cookie': clearCookie('paper_session'), 'Cache-Control': 'no-store' } });
}
