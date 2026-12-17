import { q, getSettings } from '@/lib/db';
import { isAdmin, passwordOk, setAdminCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const deny = () => Response.json({ error: 'No autorizado' }, { status: 401 });
const bad = (m) => Response.json({ error: m }, { status: 400 });

export async function GET(req) {
  if (!(await isAdmin())) return deny();
  const term = new URL(req.url).searchParams.get('q')?.trim() || '';
  return Response.json({
    prizes: await q(`SELECT p.*,
        (SELECT count(*)::int FROM prize_codes c WHERE c.prize_id = p.id AND NOT c.used) AS codes_left,
        (SELECT count(*)::int FROM prize_codes c WHERE c.prize_id = p.id AND c.used) AS codes_used
      FROM prizes p ORDER BY is_blank DESC, id`),
    spins: await q(`SELECT * FROM spins WHERE $1 = '' OR username ILIKE '%' || $1 || '%' OR code ILIKE '%' || $1 || '%'
      ORDER BY id DESC LIMIT 300`, [term]),
    settings: await getSettings(),
  });
}

// Valida y limpia un premio que viene del formulario.
function cleanPrize(p) {
  const name = String(p.name ?? '').trim().slice(0, 60);
  const image = String(p.image ?? '').trim();
  const color = String(p.color ?? '');
  const weight = Number(p.weight);
  const stock = p.stock === '' || p.stock == null ? null : Number(p.stock);
  if (!name) return 'El premio necesita nombre.';
  if (image && !/^https?:\/\/\S+$/.test(image)) return 'La imagen debe ser un enlace http(s).';
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return 'Color inválido.';
  if (!Number.isInteger(weight) || weight < 0 || weight > 1000) return 'La probabilidad debe ser un número entero de 0 a 1000.';
  if (stock !== null && (!Number.isInteger(stock) || stock < 0)) return 'La cantidad debe ser un número entero (o vacío = sin límite).';
  const isBlank = !!p.is_blank; // casilla de perder: sin cantidad, sin códigos, no destacada
  return { name, image, color, weight, stock: isBlank ? null : stock, active: !!p.active, featured: !isBlank && !!p.featured, isBlank };
}

// La ruleta necesita al menos una casilla de perder activa (se usa cuando se acaban los premios).
async function otherActiveBlanks(id) {
  const [{ n }] = await q('SELECT count(*)::int AS n FROM prizes WHERE is_blank AND active AND id <> $1', [id || 0]);
  return n;
}

export async function POST(req) {
  const b = await req.json().catch(() => ({}));

  if (b.action === 'login') {
    if (!passwordOk(b.password)) {
      await new Promise((r) => setTimeout(r, 800)); // frena a quien prueba contraseñas
      return Response.json({ error: 'Contraseña incorrecta' }, { status: 401 });
    }
    await setAdminCookie(true);
    return Response.json({ ok: true });
  }
  if (!(await isAdmin())) return deny();

  switch (b.action) {
    case 'logout':
      await setAdminCookie(false);
      break;
    case 'savePrize': {
      const p = cleanPrize(b.prize || {});
      if (typeof p === 'string') return bad(p);
      if (p.isBlank && b.prize.newCodes?.trim()) return bad('Una casilla de perder no lleva códigos.');
      if ((!p.isBlank || !p.active) && !(await otherActiveBlanks(b.prize.id))) {
        return bad('Debe quedar al menos una casilla de perder activa (ej. "¡Inténtalo de nuevo!").');
      }
      if (p.isBlank && b.prize.id) {
        const [{ n }] = await q('SELECT count(*)::int AS n FROM prize_codes WHERE prize_id = $1', [b.prize.id]);
        if (n) return bad('Este premio ya tiene códigos: borra sus códigos antes de convertirlo en casilla de perder.');
      }
      // Códigos nuevos (uno por línea), validados antes de guardar nada.
      const codes = [...new Set(String(b.prize.newCodes ?? '').split(/\r?\n/).map((c) => c.trim()).filter(Boolean))];
      if (codes.length > 2000) return bad('Máximo 2000 códigos a la vez.');
      if (codes.some((c) => c.length > 100)) return bad('Hay un código demasiado largo (máx. 100 caracteres).');

      if (p.featured) await q('UPDATE prizes SET featured = FALSE');
      const vals = [p.name, p.image, p.color, p.weight, p.stock, p.active, p.featured, p.isBlank];
      let id = b.prize.id;
      if (id) await q(`UPDATE prizes SET name=$1, image=$2, color=$3, weight=$4, stock=$5, active=$6, featured=$7, is_blank=$8 WHERE id=$9`, [...vals, id]);
      else [{ id }] = await q(`INSERT INTO prizes (name, image, color, weight, stock, active, featured, is_blank) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, vals);

      for (const c of codes) await q('INSERT INTO prize_codes (prize_id, code) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, c]);
      // Si el premio tiene códigos, la cantidad = códigos libres.
      await q(`UPDATE prizes SET stock = (SELECT count(*)::int FROM prize_codes WHERE prize_id = $1 AND NOT used)
        WHERE id = $1 AND NOT is_blank AND EXISTS (SELECT 1 FROM prize_codes WHERE prize_id = $1)`, [id]);
      break;
    }
    case 'deleteCodes': // borra solo los códigos que nadie ha ganado; el premio queda agotado
      await q('DELETE FROM prize_codes WHERE prize_id = $1 AND NOT used', [b.id]);
      await q('UPDATE prizes SET stock = 0 WHERE id = $1', [b.id]);
      break;
    case 'deletePrize': {
      const [pr] = await q('SELECT is_blank, active FROM prizes WHERE id = $1', [b.id]);
      if (pr?.is_blank && pr.active && !(await otherActiveBlanks(b.id))) return bad('Debe quedar al menos una casilla de perder activa.');
      await q('DELETE FROM prizes WHERE id = $1', [b.id]);
      await q('DELETE FROM prize_codes WHERE prize_id = $1 AND NOT EXISTS (SELECT 1 FROM prizes WHERE id = $1)', [b.id]);
      break;
    }
    case 'setDelivered':
      await q('UPDATE spins SET delivered = $1 WHERE id = $2', [!!b.delivered, b.id]);
      break;
    case 'deleteSpin':
      await q('DELETE FROM spins WHERE id = $1', [b.id]);
      break;
    case 'saveSettings':
      for (const k of ['paused', 'ip_lock', 'admin_infinite', 'headline']) {
        if (b.settings?.[k] == null) continue;
        const v = k === 'headline' ? String(b.settings[k]).slice(0, 120) : b.settings[k] ? '1' : '0';
        await q('UPDATE settings SET value = $1 WHERE key = $2', [v, k]);
      }
      if (b.settings?.admin_luck != null) {
        const luck = Math.max(0, Math.min(100, Math.round(Number(b.settings.admin_luck)) || 0));
        const [prev] = await q("SELECT value FROM settings WHERE key = 'admin_luck'");
        await q("UPDATE settings SET value = $1 WHERE key = 'admin_luck'", [String(luck)]);
        // Al cambiar la suerte, la cuenta de giros empieza de cero.
        if (prev?.value !== String(luck)) await q(`UPDATE settings SET value = (SELECT COALESCE(max(id), 0)::text FROM spins) WHERE key = 'admin_luck_from'`);
      }
      break;
    default:
      return bad('Acción desconocida');
  }
  return Response.json({ ok: true });
}
