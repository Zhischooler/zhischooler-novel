import { db, fail, json, readJson, requireAdmin, parseNovelInput } from '../../../../_shared/db.js';

export async function onRequestPut({ request, env, params }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  let body; try { body = await readJson(request); } catch (error) { return fail(error.message); }
  try {
    const data = parseNovelInput(body); const database = db(env);
    const existing = await database.prepare('SELECT id FROM novels WHERE id=?').bind(params.id).first();
    if (!existing) return fail('找不到这部作品。', 404);
    const statements = [database.prepare(`UPDATE novels SET title=?,author=?,category=?,status=?,description=?,cover=?,tags=?,rating=?,intro=?,updated_at=datetime('now') WHERE id=?`)
      .bind(data.title,data.author,data.category,data.status,data.description,data.cover,JSON.stringify(data.tags),String(body.rating || '9.0').slice(0,8),data.intro,params.id),
      database.prepare('DELETE FROM chapters WHERE novel_id=?').bind(params.id)];
    data.chapters.forEach(chapter => statements.push(database.prepare('INSERT INTO chapters (novel_id,chapter_order,title,content,status) VALUES (?,?,?,?,?)').bind(params.id,chapter.order,chapter.title,chapter.content,chapter.status)));
    await database.batch(statements);
    return json({ id: params.id, status: data.status });
  } catch (error) { return fail(error.message || '保存作品失败。'); }
}
export async function onRequestDelete({ request, env, params }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  const result = await db(env).prepare('DELETE FROM novels WHERE id=?').bind(params.id).run();
  if (!result.meta.changes) return fail('找不到这部作品。', 404);
  return json({ deleted: true });
}
export async function onRequestGet({ request, env, params }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  const database = db(env);
  const novel = await database.prepare('SELECT * FROM novels WHERE id=?').bind(params.id).first();
  if (!novel) return fail('找不到这部作品。', 404);
  const chapters = await database.prepare('SELECT chapter_order,title,content,status FROM chapters WHERE novel_id=? ORDER BY chapter_order').bind(params.id).all();
  return json({ novel: { ...novel, tags: JSON.parse(novel.tags || '[]') }, chapters: chapters.results });
}
