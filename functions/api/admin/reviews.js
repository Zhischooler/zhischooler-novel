import { db, fail, json, requireAdmin } from '../../../_shared/db.js';

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  const rows = await db(env).prepare("SELECT id,title,author,status,updated_at FROM novels WHERE status IN ('pending','draft') ORDER BY updated_at ASC LIMIT 100").all();
  return json({ novels: rows.results });
}
export async function onRequestPatch({ request, env }) {
  const auth = await requireAdmin(request, env); if (auth.response) return auth.response;
  let body; try { body = await request.json(); } catch { return fail('请求 JSON 格式无效。'); }
  const status = body.status; const id = String(body.novel_id || '').slice(0,100);
  if (!id || !['draft','pending','published','rejected'].includes(status)) return fail('审核状态或作品 ID 无效。');
  const result = await db(env).prepare("UPDATE novels SET status=?,updated_at=datetime('now') WHERE id=?").bind(status,id).run();
  if (!result.meta.changes) return fail('找不到该作品。',404);
  return json({ updated: true, status });
}
