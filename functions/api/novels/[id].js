import { db, fail, json, pagination } from '../../../_shared/db.js';

export async function onRequestGet({ request, env, params }) {
  const database = db(env); const url = new URL(request.url); const { page, limit, offset } = pagination(url, 20);
  const novel = await database.prepare(`SELECT n.id,n.title,n.author,n.category,n.status,n.description,n.cover,n.tags,n.rating,n.intro,n.updated_at,
    (SELECT COUNT(*) FROM chapters c WHERE c.novel_id=n.id AND c.status='published') AS chapter_count
    FROM novels n WHERE n.id=? AND n.status='published'`).bind(params.id).first();
  if (!novel) return fail('找不到这部作品。', 404);
  const count = await database.prepare("SELECT COUNT(*) AS total FROM chapters WHERE novel_id=? AND status='published'").bind(params.id).first();
  const chapters = await database.prepare("SELECT id,chapter_order,title FROM chapters WHERE novel_id=? AND status='published' ORDER BY chapter_order LIMIT ? OFFSET ?").bind(params.id, limit, offset).all();
  return json({ novel, chapters: chapters.results, page, limit, total: count.total, pages: Math.ceil(count.total / limit) });
}
