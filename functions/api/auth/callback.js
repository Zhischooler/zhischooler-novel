import { cookie, clearCookie, makeSession, htmlError, STATE_COOKIE } from '../../_shared/auth.js';

function readCookie(request, name) {
  return request.headers.get('Cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);
}
function allowedReturn(value) {
  return value === '/admin.html' ? '/admin.html' : '/';
}
function errorPage(message) {
  return new Response(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>登录失败</title><body style="font:16px sans-serif;max-width:640px;margin:12vh auto;padding:24px;color:#272c28"><h1>GitHub 登录失败</h1><p>${message}</p><p><a href="/login.html">返回登录页重试</a></p></body></html>`, {
    status: 400, headers: { 'content-type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.has('error')) return Response.redirect(new URL('/login.html?login=cancelled', url.origin), 302);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = readCookie(request, STATE_COOKIE);
  if (!code || !state || !savedState || state !== savedState) return errorPage('登录校验已过期或无效。请从登录页重新开始。');
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.SESSION_SECRET) {
    return errorPage('Cloudflare Pages 缺少 GITHUB_CLIENT_ID、GITHUB_CLIENT_SECRET 或 SESSION_SECRET。请确认这些变量在当前部署环境中已配置。');
  }

  let tokenResponse;
  try {
    tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'Zhischooler-Novel' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: new URL('/api/auth/callback', url.origin).toString(), state })
    });
  } catch {
    return errorPage('Cloudflare 无法连接 GitHub OAuth 服务，请稍后重试。');
  }
  let tokenData;
  try { tokenData = await tokenResponse.json(); } catch { tokenData = null; }
  if (!tokenResponse.ok || !tokenData?.access_token) {
    return errorPage(`GitHub OAuth 换取令牌失败（HTTP ${tokenResponse.status}）。请检查 OAuth App 的 Client ID、Client Secret 和 Authorization callback URL 是否与当前网站域名一致。`);
  }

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
    return errorPage('Cloudflare 无法连接 GitHub 用户 API。请检查网络策略后重试。');
  }
  if (!userResponse.ok) return errorPage(`GitHub 用户 API 返回 HTTP ${userResponse.status}。请重新授权；若重复出现，请确认 OAuth App 和 Cloudflare 设置正确。`);
  let githubUser;
  try { githubUser = await userResponse.json(); } catch { return errorPage('GitHub 返回的用户信息不是有效 JSON。'); }
  if (!githubUser?.id || !githubUser?.login) return errorPage('GitHub 返回的用户信息缺少账号 ID 或用户名。');

  const user = { id: githubUser.id, login: githubUser.login, name: githubUser.name || githubUser.login, avatar_url: githubUser.avatar_url || '', html_url: githubUser.html_url || '' };
  let session;
  try { session = await makeSession(user, env.SESSION_SECRET); } catch { return errorPage('创建登录会话失败，请检查 SESSION_SECRET 是否正确配置。'); }

  let returnTo = '/';
  try { returnTo = allowedReturn(decodeURIComponent(readCookie(request, 'paper_auth_return') || '/')); } catch {}
  const destination = returnTo === '/admin.html' ? '/admin.html?admin_login=success' : '/?login=success';
  const headers = new Headers({ Location: new URL(destination, url.origin).toString(), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie('paper_session', session, 60 * 60 * 24 * 7));
  headers.append('Set-Cookie', clearCookie(STATE_COOKIE));
  headers.append('Set-Cookie', clearCookie('paper_auth_return'));
  return new Response(null, { status: 302, headers });
}
