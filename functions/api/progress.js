import { db, ensureUser, fail, json, requireUser } from '../../_shared/db.js';

export async function onRequestGet({ request, env }) {
  const auth = await requireUser(request, env); if (auth.response) return auth.response;
  const rows = await db(env).prepare(`SELECT p.novel_id,p.chapter_id,p.updated_at,c.chapter_order,c.title AS chapter_title,n.title AS novel_title
    FROM reading_progress p JOIN novels n ON n.id=p.novel_id JOIN chapters c ON c.id=p.chapter_id
    WHERE p.user_id=? AND n.status='published' ORDER BY p.updated_at DESC LIMIT 100`).bind(String(auth.user.id)).all();
  return json({ progress: rows.results });
}
export async function onRequestPut({ request, env }) {
  const auth = await requireUser(request, env); if (auth.response) return auth.response;
  let body; try { body = await request.json(); } catch { return fail('请求 JSON 格式无效。'); }
  const novelId = String(body.novel_id || '').slice(0, 100); const chapterId = Number(body.chapter_id);
  if (!novelId || !Number.isInteger(chapterId) || chapterId < 1) return fail('作品或章节信息无效。');
  const database = db(env);
  const chapter = await database.prepare(`SELECT c.id FROM chapters c JOIN novels n ON n.id=c.novel_id
    WHERE c.id=? AND c.novel_id=? AND c.status='published' AND n.status='published'`).bind(chapterId, novelId).first();
  if (!chapter) return fail('找不到可保存的章节。', 404);
  await ensureUser(database, auth.user);
  await database.prepare(`INSERT INTO reading_progress (user_id,novel_id,chapter_id) VALUES (?,?,?)
    ON CONFLICT(user_id,novel_id) DO UPDATE SET chapter_id=excluded.chapter_id,updated_at=datetime('now')`).bind(String(auth.user.id), novelId, chapterId).run();
  return json({ saved: true });
}
