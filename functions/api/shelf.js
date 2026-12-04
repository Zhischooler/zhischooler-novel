import { db, ensureUser, fail, json, requireUser } from '../../_shared/db.js';

export async function onRequestGet({ request, env }) {
  const auth = await requireUser(request, env); if (auth.response) return auth.response;
  const database = db(env); const rows = await database.prepare(`SELECT n.id,n.title,n.author,n.category,n.description,n.cover,n.tags,n.rating,n.intro,
    (SELECT COUNT(*) FROM chapters c WHERE c.novel_id=n.id AND c.status='published') AS chapter_count,
    p.chapter_id AS progress_chapter_id,p.updated_at AS progress_updated_at
    FROM bookshelf b JOIN novels n ON n.id=b.novel_id LEFT JOIN reading_progress p ON p.user_id=b.user_id AND p.novel_id=n.id
    WHERE b.user_id=? AND n.status='published' ORDER BY b.created_at DESC`).bind(String(auth.user.id)).all();
  return json({ novels: rows.results });
}
export async function onRequestPost({ request, env }) {
  const auth = await requireUser(request, env); if (auth.response) return auth.response;
  let body; try { body = await request.json(); } catch { return fail('请求 JSON 格式无效。'); }
  const novelId = String(body.novel_id || '').slice(0, 100); const database = db(env);
  await ensureUser(database, auth.user);
  const novel = await database.prepare("SELECT id FROM novels WHERE id=? AND status='published'").bind(novelId).first();
  if (!novel) return fail('找不到这部作品。', 404);
  await database.prepare('INSERT OR IGNORE INTO bookshelf (user_id,novel_id) VALUES (?,?)').bind(String(auth.user.id), novelId).run();
  return json({ saved: true });
}
export async function onRequestDelete({ request, env }) {
  const auth = await requireUser(request, env); if (auth.response) return auth.response;
  const novelId = new URL(request.url).searchParams.get('novel_id'); if (!novelId) return fail('缺少作品 ID。');
  await db(env).prepare('DELETE FROM bookshelf WHERE user_id=? AND novel_id=?').bind(String(auth.user.id), novelId).run();
  return json({ saved: false });
}
