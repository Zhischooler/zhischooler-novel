import { db, fail, json, requireAdmin } from '../../../_shared/db.js';

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  const rows = await db(env).prepare(`SELECT c.id,c.novel_id,c.chapter_order,c.title,c.status,c.updated_at,n.title AS novel_title
    FROM chapters c JOIN novels n ON n.id=c.novel_id WHERE c.status IN ('pending','draft') ORDER BY c.updated_at ASC LIMIT 100`).all();
  return json({ chapters: rows.results });
}
export async function onRequestPatch({ request, env }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  let body; try { body = await request.json(); } catch { return fail('请求 JSON 格式无效。'); }
  const status = body.status; const id = Number(body.chapter_id);
  if (!Number.isInteger(id) || !['draft','pending','published','rejected'].includes(status)) return fail('审核状态或章节 ID 无效。');
  const result = await db(env).prepare("UPDATE chapters SET status=?,updated_at=datetime('now') WHERE id=?").bind(status,id).run();
  if (!result.meta.changes) return fail('找不到该章节。',404);
  return json({ updated: true, status });
}
