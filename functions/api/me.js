import { isAdmin, json, userFromRequest } from '../_shared/db.js';

export async function onRequestGet({ request, env }) {
  const user = await userFromRequest(request, env);
  return json({ user, isAdmin: await isAdmin(user, env) }, 200, { Vary: 'Cookie' });
}
