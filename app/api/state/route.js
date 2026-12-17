import { cookies } from 'next/headers';
import { q, getSettings } from '@/lib/db';
import { maskUser } from '@/lib/logic';
import { isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Estado público: segmentos de la ruleta, destacado, ganadores y el giro previo de este navegador.
export async function GET() {
  const s = await getSettings();
  const prizes = await q(`SELECT id, name, image, color, stock, is_blank, featured FROM prizes
    WHERE active AND (weight > 0 OR is_blank) AND (stock IS NULL OR stock > 0) ORDER BY is_blank, id`);
  const winners = await q(`SELECT username, avatar, prize_name, created_at FROM spins
    WHERE NOT is_test AND NOT is_blank AND NOT by_admin ORDER BY id DESC LIMIT 10`);
  const device = (await cookies()).get('rid')?.value;
  const [mine] = device
    ? await q(`SELECT username, avatar, prize_id, prize_name, is_blank, code FROM spins
        WHERE device = $1 AND NOT is_test AND NOT by_admin ORDER BY id LIMIT 1`, [device])
    : [];
  return Response.json({
    paused: s.paused === '1',
    headline: s.headline,
    infinite: s.admin_infinite === '1' && (await isAdmin()),
    prizes,
    winners: winners.map((w) => ({ ...w, username: maskUser(w.username) })),
    mine: mine || null,
  });
}
