import { db, fail, json, pagination, readJson, requireAdmin, parseNovelInput } from '../../../_shared/db.js';

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  const database = db(env); const url = new URL(request.url); const { page, limit, offset } = pagination(url, 20);
  const status = url.searchParams.get('status') || ''; const query = url.searchParams.get('q')?.trim().slice(0, 100) || '';
  const where = ['1=1']; const values = [];
  if (['draft','pending','published','rejected'].includes(status)) { where.push('n.status=?'); values.push(status); }
  if (query) { where.push('(n.title LIKE ? OR n.author LIKE ?)'); values.push(`%${query}%`,`%${query}%`); }
  const clause = where.join(' AND ');
  const [count, rows] = await Promise.all([
    database.prepare(`SELECT COUNT(*) AS total FROM novels n WHERE ${clause}`).bind(...values).first(),
    database.prepare(`SELECT n.*, (SELECT COUNT(*) FROM chapters c WHERE c.novel_id=n.id) AS chapter_count
      FROM novels n WHERE ${clause} ORDER BY CASE n.status WHEN 'pending' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END,n.updated_at DESC LIMIT ? OFFSET ?`).bind(...values, limit, offset).all()
  ]);
  return json({ novels: rows.results, page, limit, total: count.total, pages: Math.ceil(count.total / limit) });
}
export async function onRequestPost({ request, env }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  let body; try { body = await readJson(request); } catch (error) { return fail(error.message); }
  try {
    const data = parseNovelInput(body); const id = `novel-${crypto.randomUUID()}`; const database = db(env);
    const statements = [database.prepare(`INSERT INTO novels (id,title,author,category,status,description,cover,tags,rating,intro,created_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).bind(id,data.title,data.author,data.category,data.status,data.description,data.cover,JSON.stringify(data.tags),String(body.rating || '9.0').slice(0,8),data.intro,String(auth.user.id))];
    data.chapters.forEach(chapter => statements.push(database.prepare('INSERT INTO chapters (novel_id,chapter_order,title,content,status) VALUES (?,?,?,?,?)').bind(id,chapter.order,chapter.title,chapter.content,chapter.status)));
    await database.batch(statements);
    return json({ id, status: data.status }, 201);
  } catch (error) { return fail(error.message || '保存作品失败。'); }
}
