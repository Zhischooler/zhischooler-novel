import { readSession } from './auth.js';

export const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
export const fail = (message, status = 400) => json({ error: message }, status);
export function db(env) {
  if (!env.DB) throw new Error('D1 binding DB is not configured');
  return env.DB;
}
export async function userFromRequest(request, env) {
  return readSession(request, env.SESSION_SECRET);
}
export async function isAdmin(user, env) {
  if (!user) return false;
  const ids = (env.ADMIN_GITHUB_IDS || '').split(',').map(value => value.trim()).filter(Boolean);
  const logins = (env.ADMIN_GITHUB_LOGINS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
  return ids.includes(String(user.id)) || logins.includes(String(user.login || '').toLowerCase());
}
export async function requireUser(request, env) {
  const user = await userFromRequest(request, env);
  return user ? { user } : { response: fail('请先使用 GitHub 登录。', 401) };
}
export async function requireAdmin(request, env) {
  const result = await requireUser(request, env);
  if (result.response) return result;
  if (!(await isAdmin(result.user, env))) return { response: fail('仅管理员可执行此操作。', 403) };
  return result;
}
export function pagination(url, defaultLimit = 12) {
  const page = Math.max(1, Math.min(100000, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1));
  const limit = Math.max(1, Math.min(50, Number.parseInt(url.searchParams.get('limit') || String(defaultLimit), 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}
export async function readJson(request, maxLength = 200000) {
  const text = await request.text();
  if (text.length > maxLength) throw new Error('请求内容过大。');
  try { return JSON.parse(text); } catch { throw new Error('请求 JSON 格式无效。'); }
}
export function cleanText(value, max, field, required = false) {
  if (typeof value !== 'string') throw new Error(`${field} 格式无效。`);
  const cleaned = value.trim();
  if (required && !cleaned) throw new Error(`${field}不能为空。`);
  if (cleaned.length > max) throw new Error(`${field}不能超过 ${max} 个字符。`);
  return cleaned;
}
export function novelId(title) {
  const slug = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'novel';
  return `${slug}-${crypto.randomUUID().slice(0, 8)}`;
}
export async function ensureUser(database, user) {
  await database.prepare(`INSERT INTO users (github_id,login,name,avatar_url) VALUES (?,?,?,?)
    ON CONFLICT(github_id) DO UPDATE SET login=excluded.login,name=excluded.name,avatar_url=excluded.avatar_url,updated_at=datetime('now')`)
    .bind(String(user.id), user.login, user.name || user.login, user.avatar_url || '').run();
}
export function parseNovelInput(body) {
  const title = cleanText(body.title, 120, '书名', true);
  const author = cleanText(body.author, 80, '作者', true);
  const category = cleanText(body.category, 40, '分类', true);
  const description = cleanText(body.description || '', 2000, '简介');
  const intro = cleanText(body.intro || '', 500, '推荐语');
  const coverAllowed = new Set(['cover-south','cover-star','cover-alley','cover-moon']);
  const cover = coverAllowed.has(body.cover) ? body.cover : 'cover-south';
  const statusAllowed = new Set(['draft','pending','published','rejected']);
  const status = statusAllowed.has(body.status) ? body.status : 'draft';
  const tags = Array.isArray(body.tags) ? body.tags.slice(0, 10).map(tag => cleanText(String(tag), 32, '标签')).filter(Boolean) : [];
  const chapters = Array.isArray(body.chapters) ? body.chapters.slice(0, 500).map((chapter, index) => ({
    title: cleanText(chapter.title, 160, '章节标题', true),
    content: cleanText(chapter.content, 100000, '章节正文', true),
    status: statusAllowed.has(chapter.status) ? chapter.status : (status === 'published' ? 'published' : 'draft'),
    order: index + 1
  })) : [];
  return { title, author, category, description, intro, cover, status, tags, chapters };
}
export const noContent = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
