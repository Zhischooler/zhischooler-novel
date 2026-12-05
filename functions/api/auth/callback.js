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

  let tokenResponse;
  try {
    tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: new URL('/api/auth/callback', request.url).toString(), state })
    });
  } catch {
    return htmlError('连接 GitHub 授权服务失败，请稍后重试。');
  }
  let tokenData;
  try { tokenData = await tokenResponse.json(); } catch { tokenData = null; }
  if (!tokenResponse.ok || !tokenData?.access_token) return htmlError('GitHub 授权失败。请检查 OAuth Client ID、Client Secret 和回调地址是否匹配。');

  let userResponse;
  try {
    userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Zhischooler-Novel',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    });
  } catch {
    return htmlError('连接 GitHub 用户信息服务失败，请稍后重试。');
  }
  if (!userResponse.ok) return htmlError(`无法读取 GitHub 账号信息（GitHub API HTTP ${userResponse.status}）。请重新授权；若问题持续，请检查 Cloudflare Pages 对 GitHub API 的网络访问。`);
  let githubUser;
  try { githubUser = await userResponse.json(); } catch { return htmlError('GitHub 返回的账号信息格式无效，请重试。'); }
  if (!githubUser?.id || !githubUser?.login) return htmlError('GitHub 返回的账号信息不完整，请重试。');

  const user = { id: githubUser.id, login: githubUser.login, name: githubUser.name || githubUser.login, avatar_url: githubUser.avatar_url, html_url: githubUser.html_url };
  const session = await makeSession(user, env.SESSION_SECRET);
  let returnTo = '/';
  try { returnTo = safeReturnPath(decodeURIComponent(readCookie(request, 'paper_auth_return') || '/')); } catch {}
  const destination = returnTo === '/admin.html' ? '/admin.html?admin_login=success' : '/?login=success';
  const headers = new Headers({ Location: new URL(destination, request.url).toString(), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie('paper_session', session, 60 * 60 * 24 * 7));
  headers.append('Set-Cookie', clearCookie(STATE_COOKIE));
  headers.append('Set-Cookie', clearCookie('paper_auth_return'));
  return new Response(null, { status: 302, headers });
}
