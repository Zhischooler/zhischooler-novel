import { cookie, clearCookie, makeSession, htmlError, STATE_COOKIE } from '../../_shared/auth.js';

function readCookie(request, name) {
  return request.headers.get('Cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);
}
function safeReturnPath(value) {
  return value === '/admin.html' ? '/admin.html' : '/';
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.has('error')) return Response.redirect(new URL('/login.html?login=cancelled', request.url), 302);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = readCookie(request, STATE_COOKIE);
  if (!code || !state || !savedState || state !== savedState) return htmlError('登录验证未通过，请返回登录页面重新发起登录。');
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.SESSION_SECRET) return htmlError('GitHub OAuth 尚未完整配置，请检查 Cloudflare Pages 环境变量。');

  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: new URL('/api/auth/callback', request.url).toString(), state })
  });
  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenData.access_token) return htmlError('GitHub 授权失败，请稍后重试。');

  const userResponse = await fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } });
  if (!userResponse.ok) return htmlError('无法读取 GitHub 账号信息，请重新登录。');
  const githubUser = await userResponse.json();
  const user = { id: githubUser.id, login: githubUser.login, name: githubUser.name || githubUser.login, avatar_url: githubUser.avatar_url, html_url: githubUser.html_url };
  const session = await makeSession(user, env.SESSION_SECRET);
  const returnTo = safeReturnPath(decodeURIComponent(readCookie(request, 'paper_auth_return') || '/'));
  const destination = returnTo === '/admin.html' ? '/admin.html?admin_login=success' : '/?login=success';
  const headers = new Headers({ Location: new URL(destination, request.url).toString(), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie('paper_session', session, 60 * 60 * 24 * 7));
  headers.append('Set-Cookie', clearCookie(STATE_COOKIE));
  headers.append('Set-Cookie', clearCookie('paper_auth_return'));
  return new Response(null, { status: 302, headers });
}
