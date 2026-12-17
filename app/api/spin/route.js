import { randomInt, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { q, getSettings } from '@/lib/db';
import { isAdmin, ipHash } from '@/lib/auth';
import { normalizeUser, pickPrize, makeCode, luckToSpins } from '@/lib/logic';
import { lookupUser } from '@/lib/roblox';

const out = (r) => ({ username: r.username, avatar: r.avatar, prize_id: r.prize_id, prize_name: r.prize_name, is_blank: r.is_blank, code: r.code });
const ALREADY = 'Ya usaste tu giro. ¡Solo hay uno por persona!';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const s = await getSettings();
  // Admin con "giros infinitos" activado en Ajustes: gira sin límite en la ruleta real.
  const admin = s.admin_infinite === '1' && (await isAdmin());
  if (s.paused === '1' && !admin) return Response.json({ error: 'La ruleta está en pausa. ¡Vuelve pronto!' }, { status: 403 });

  const typed = String(body.username ?? '').trim();
  if (!normalizeUser(typed)) return Response.json({ error: 'Escribe tu usuario de Roblox (3 a 20 letras, números o _).' }, { status: 400 });
  let rb;
  try { rb = await lookupUser(typed); } catch {
    return Response.json({ error: 'Roblox no responde ahora mismo. Intenta en un momento.' }, { status: 503 });
  }
  if (!rb) return Response.json({ error: 'Ese usuario no existe en Roblox. ¡Revisa cómo se escribe!' }, { status: 404 });
  // La clave es el ID de Roblox: cambiarse el nombre no da otro giro.
  const username = rb.name;
  const userKey = 'rbx:' + rb.id;

  const jar = await cookies();
  let device = jar.get('rid')?.value;
  if (!device) {
    device = randomUUID();
    jar.set('rid', device, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  const ip = ipHash(req);

  if (!admin) {
    const [prev] = await q(`SELECT * FROM spins WHERE NOT is_test AND NOT by_admin
      AND (user_key = $1 OR device = $2 OR ($3 AND ip_hash = $4)) ORDER BY id LIMIT 1`,
      [userKey, device, s.ip_lock === '1', ip]);
    // El código solo se muestra en el navegador que giró: escribir el usuario de otro no debe revelar su premio.
    if (prev) return Response.json({ error: ALREADY, previous: prev.device === device ? out(prev) : null }, { status: 409 });
  }

  const isTest = false;
  const prizes = await q('SELECT * FROM prizes');
  const blanks = prizes.filter((p) => p.is_blank && p.active);
  const blank = (blanks.length ? pickPrize(blanks.map((p) => ({ ...p, weight: p.weight || 1 })), randomInt(1_000_000) / 1_000_000) : null)
    || prizes.find((p) => p.is_blank);
  const r = randomInt(1_000_000) / 1_000_000;
  let prize = pickPrize(prizes, r);

  // Suerte del admin: pierde hasta el giro N y en el N gana seguro; tras ganar, la cuenta reinicia.
  const target = admin ? luckToSpins(s.admin_luck) : null;
  if (target) {
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM spins WHERE by_admin AND id > GREATEST($1::int,
      COALESCE((SELECT max(id) FROM spins WHERE by_admin AND NOT is_blank), 0))`, [Number(s.admin_luck_from) || 0]);
    prize = n + 1 >= target ? pickPrize(prizes.filter((p) => !p.is_blank), r) || blank : blank;
  }

  let code = prize.is_blank ? null : makeCode();
  if (!prize.is_blank && !isTest) {
    const [{ n }] = await q('SELECT count(*)::int AS n FROM prize_codes WHERE prize_id = $1', [prize.id]);
    if (n) {
      // Premio con códigos del admin: se reserva uno libre de forma atómica.
      const [c] = await q(`UPDATE prize_codes SET used = TRUE WHERE id = (
        SELECT id FROM prize_codes WHERE prize_id = $1 AND NOT used ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)
        RETURNING code`, [prize.id]);
      if (c) {
        code = c.code;
        await q('UPDATE prizes SET stock = GREATEST(stock - 1, 0) WHERE id = $1 AND stock IS NOT NULL', [prize.id]);
      } else prize = blank;
    } else {
      const ok = await q(`UPDATE prizes SET stock = stock - 1 WHERE id = $1 AND stock IS NOT NULL AND stock > 0
        RETURNING id`, [prize.id]);
      // Sin límite (stock NULL) no se descuenta; si se agotó justo ahora, cae en "Sin premio".
      if (!ok.length && prize.stock != null) prize = blank;
    }
    if (prize.is_blank) code = null;
  }

  try {
    const [row] = await q(`INSERT INTO spins (username, user_key, device, ip_hash, prize_id, prize_name, is_blank, code, is_test, by_admin, avatar)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [username, userKey, device, ip, prize.id, prize.name, prize.is_blank, code, isTest, admin, rb.avatar]);
    return Response.json({ result: out(row), test: isTest });
  } catch (e) {
    if (e.code !== '23505') throw e;
    // Otro giro del mismo usuario ganó la carrera: devolvemos el stock.
    if (!prize.is_blank && !isTest) {
      await q('UPDATE prizes SET stock = stock + 1 WHERE id = $1 AND stock IS NOT NULL', [prize.id]);
      await q('UPDATE prize_codes SET used = FALSE WHERE prize_id = $1 AND code = $2', [prize.id, code]);
    }
    return Response.json({ error: ALREADY }, { status: 409 });
  }
}
