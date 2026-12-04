import { readSession } from '../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  const user = await readSession(request, env.SESSION_SECRET);
  return Response.json({ user }, { headers: { 'Cache-Control': 'no-store', 'Vary': 'Cookie' } });
}
