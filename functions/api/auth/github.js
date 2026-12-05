import { cookie, STATE_COOKIE } from '../../_shared/auth.js';

const returnCookie = 'paper_auth_return';
function allowedReturn(value) {
  return value === '/admin.html' ? '/admin.html' : '/';
}

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) {
    return new Response('缺少 GITHUB_CLIENT_ID。请在 Cloudflare Pages 的 Production 和 Preview 环境变量中配置，然后重新部署。', {
      status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
  const url = new URL(request.url);
  const state = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
  const redirectUri = new URL('/api/auth/callback', url.origin).toString();
  const authorize = new URL('https://github.com/login/oauth/authorize');
  authorize.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  authorize.searchParams.set('redirect_uri', redirectUri);
  authorize.searchParams.set('scope', 'read:user');
  authorize.searchParams.set('state', state);
  const returnTo = allowedReturn(url.searchParams.get('return'));
  const headers = new Headers({ Location: authorize.toString(), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie(STATE_COOKIE, state, 600));
  headers.append('Set-Cookie', cookie(returnCookie, encodeURIComponent(returnTo), 600));
  return new Response(null, { status: 302, headers });
}
