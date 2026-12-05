import { cookie, STATE_COOKIE } from '../../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) return new Response('GitHub OAuth 尚未配置：缺少 GITHUB_CLIENT_ID', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const url = new URL(request.url);
  const stateBytes = crypto.getRandomValues(new Uint8Array(32));
  const state = Array.from(stateBytes, byte => byte.toString(16).padStart(2, '0')).join('');
  const authorize = new URL('https://github.com/login/oauth/authorize');
  authorize.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  authorize.searchParams.set('redirect_uri', new URL('/api/auth/callback', url.origin).toString());
  authorize.searchParams.set('scope', 'read:user');
  authorize.searchParams.set('state', state);
  const returnTo = url.searchParams.get('return') === '/admin.html' ? '/admin.html' : '/';
  const headers = new Headers({ Location: authorize.toString(), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie(STATE_COOKIE, state, 600));
  headers.append('Set-Cookie', cookie('paper_auth_return', encodeURIComponent(returnTo), 600));
  return new Response(null, { status: 302, headers });
}
