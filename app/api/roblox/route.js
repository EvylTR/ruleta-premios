import { lookupUser } from '@/lib/roblox';
import { normalizeUser } from '@/lib/logic';

// Vista previa del perfil mientras el niño escribe su usuario.
export async function GET(req) {
  const u = new URL(req.url).searchParams.get('u') || '';
  if (!normalizeUser(u)) return Response.json({ user: null });
  try {
    return Response.json({ user: await lookupUser(u.trim()) }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch {
    return Response.json({ error: 'Roblox no responde ahora mismo.' }, { status: 503 });
  }
}
