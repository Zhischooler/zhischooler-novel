import { cookie, STATE_COOKIE } from '../../_shared/auth.js';

function safeReturnPath(value) {
  return value === '/admin.html' ? '/admin.html' : '/';
}

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) return new Response('GitHub OAuth 尚未配置。请在 Cloudflare Pages 设置 GITHUB_CLIENT_ID。', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const stateBytes = crypto.getRandomValues(new Uint8Array(32));
  let state = '';
  for (const byte of stateBytes) state += byte.toString(16).padStart(2, '0');
  const url = new URL(request.url);
  const redirectUri = new URL('/api/auth/callback', request.url).toString();
  const authorize = new URL('https://github.com/login/oauth/authorize');
  authorize.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  authorize.searchParams.set('redirect_uri', redirectUri);
  authorize.searchParams.set('scope', 'read:user user:email');
  authorize.searchParams.set('state', state);
  const returnTo = safeReturnPath(url.searchParams.get('return') || '/');
  const headers = new Headers({ Location: authorize.toString(), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie(STATE_COOKIE, state, 600));
  headers.append('Set-Cookie', cookie('paper_auth_return', encodeURIComponent(returnTo), 600));
  return new Response(null, { status: 302, headers });
}
