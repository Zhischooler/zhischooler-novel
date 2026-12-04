import { db, fail, json, userFromRequest } from '../../_shared/db.js';

export async function onRequestGet({ request, env, params }) {
  const database = db(env);
  const chapter = await database.prepare(`SELECT c.id,c.novel_id,c.chapter_order,c.title,c.content,n.title AS novel_title,n.author,n.category
    FROM chapters c JOIN novels n ON n.id=c.novel_id WHERE c.id=? AND c.status='published' AND n.status='published'`).bind(Number(params.id)).first();
  if (!chapter) return fail('找不到这一章。', 404);
  const user = await userFromRequest(request, env);
  if (user) {
    await database.prepare(`INSERT INTO reading_progress (user_id,novel_id,chapter_id) VALUES (?,?,?)
      ON CONFLICT(user_id,novel_id) DO UPDATE SET chapter_id=excluded.chapter_id,updated_at=datetime('now')`)
      .bind(String(user.id), chapter.novel_id, chapter.id).run();
  }
  const [previous, next] = await Promise.all([
    database.prepare("SELECT id,title FROM chapters WHERE novel_id=? AND status='published' AND chapter_order<? ORDER BY chapter_order DESC LIMIT 1").bind(chapter.novel_id, chapter.chapter_order).first(),
    database.prepare("SELECT id,title FROM chapters WHERE novel_id=? AND status='published' AND chapter_order>? ORDER BY chapter_order LIMIT 1").bind(chapter.novel_id, chapter.chapter_order).first()
  ]);
  return json({ chapter, previous, next });
}
