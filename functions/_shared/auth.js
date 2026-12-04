const encoder = new TextEncoder();
const COOKIE = 'paper_session';
const STATE_COOKIE = 'paper_oauth_state';
const cookieOptions = 'Path=/; HttpOnly; Secure; SameSite=Lax';
function base64url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function fromBase64url(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
function sessionKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function makeSession(user, secret) {
  const payload = base64url(encoder.encode(JSON.stringify({ user, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 })));
  const key = await sessionKey(secret);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
  return `${payload}.${base64url(signature)}`;
}
export async function readSession(request, secret) {
  const value = request.headers.get('Cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!value || !secret) return null;
  try {
    const [payload, signature, extra] = value.split('.');
    if (!payload || !signature || extra) return null;
    const key = await sessionKey(secret);
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64url(signature), encoder.encode(payload));
    if (!valid) return null;
    const data = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    return data.exp > Math.floor(Date.now() / 1000) ? data.user : null;
  } catch { return null; }
}
export function cookie(name, value, maxAge) {
  return `${name}=${value}; ${cookieOptions}; Max-Age=${maxAge}`;
}
export function clearCookie(name) {
  return `${name}=; ${cookieOptions}; Max-Age=0`;
}
export function htmlError(message) {
  return new Response(`<!doctype html><meta charset="utf-8"><title>登录暂不可用</title><p>${message}</p><a href="/">返回纸间</a>`, { status: 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
export { COOKIE, STATE_COOKIE };
