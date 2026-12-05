import { cookie, clearCookie, makeSession, htmlError, STATE_COOKIE } from '../../_shared/auth.js';

function readCookie(request, name) {
  return request.headers.get('Cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.has('error')) return Response.redirect(new URL('/login.html?login=cancelled', url.origin), 302);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = readCookie(request, STATE_COOKIE);
  if (!code || !state || !savedState || state !== savedState) return htmlError('登录校验已过期，请返回登录页重新登录。');
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.SESSION_SECRET) return htmlError('缺少 GitHub OAuth 或 SESSION_SECRET 环境变量，请检查 Cloudflare Pages 配置。');

  try {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'Zhischooler-Novel' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: new URL('/api/auth/callback', url.origin).toString(), state })
    });
    const tokenData = await tokenResponse.json().catch(() => null);
    if (!tokenResponse.ok || !tokenData?.access_token) return htmlError(`GitHub OAuth 换取令牌失败（HTTP ${tokenResponse.status}）。请检查 OAuth Secret 和回调地址。`);

    const userResponse = await fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'Zhischooler-Novel', 'X-GitHub-Api-Version': '2022-11-28' } });
    if (!userResponse.ok) return htmlError(`GitHub 用户信息读取失败（HTTP ${userResponse.status}）。请重新授权。`);
    const githubUser = await userResponse.json();
    if (!githubUser?.id || !githubUser?.login) return htmlError('GitHub 返回的账号信息不完整，请重试。');

    const user = { id: githubUser.id, login: githubUser.login, name: githubUser.name || githubUser.login, avatar_url: githubUser.avatar_url || '', html_url: githubUser.html_url || '' };
    const session = await makeSession(user, env.SESSION_SECRET);
    let returnTo = '/';
    try { if (decodeURIComponent(readCookie(request, 'paper_auth_return') || '') === '/admin.html') returnTo = '/admin.html'; } catch {}
    const destination = returnTo === '/admin.html' ? '/admin.html?admin_login=success' : '/?login=success';
    const headers = new Headers({ Location: new URL(destination, url.origin).toString(), 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', cookie('paper_session', session, 60 * 60 * 24 * 7));
    headers.append('Set-Cookie', clearCookie(STATE_COOKIE));
    headers.append('Set-Cookie', clearCookie('paper_auth_return'));
    return new Response(null, { status: 302, headers });
  } catch {
    return htmlError('与 GitHub 通信或创建登录会话失败，请检查 Cloudflare 网络和环境变量后重试。');
  }
}
