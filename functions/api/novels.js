import { db, fail, json, pagination } from '../../_shared/db.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url); const { page, limit, offset } = pagination(url, 8);
  const category = (url.searchParams.get('category') || '').trim().slice(0, 40);
  const query = (url.searchParams.get('q') || '').trim().slice(0, 100);
  const where = ["n.status='published'"]; const values = [];
  if (category && category !== '全部') { where.push('n.category=?'); values.push(category); }
  if (query) { where.push('(n.title LIKE ? OR n.author LIKE ? OR n.category LIKE ? OR n.tags LIKE ?)'); const match = `%${query}%`; values.push(match, match, match, match); }
  const clause = where.join(' AND '); const database = db(env);
  const [count, rows] = await Promise.all([
    database.prepare(`SELECT COUNT(*) AS total FROM novels n WHERE ${clause}`).bind(...values).first(),
    database.prepare(`SELECT n.id,n.title,n.author,n.category,n.status,n.description,n.cover,n.tags,n.rating,n.intro,n.updated_at,
      (SELECT COUNT(*) FROM chapters c WHERE c.novel_id=n.id AND c.status='published') AS chapter_count
      FROM novels n WHERE ${clause} ORDER BY n.updated_at DESC,n.title LIMIT ? OFFSET ?`).bind(...values, limit, offset).all()
  ]);
  return json({ novels: rows.results, page, limit, total: count.total, pages: Math.ceil(count.total / limit) });
}
