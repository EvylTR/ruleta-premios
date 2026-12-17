import { randomInt } from 'node:crypto';

// Usuarios de Roblox: 3–20 caracteres, letras, números y guion bajo.
export function normalizeUser(s) {
  const u = String(s ?? '').trim();
  return /^[A-Za-z0-9_]{3,20}$/.test(u) ? u.toLowerCase() : null;
}

const available = (p) => p.active && p.weight > 0 && (p.stock == null || p.stock > 0);

// r en [0,1). Si nada está disponible, cae en "Sin premio".
export function pickPrize(prizes, r) {
  const pool = prizes.filter(available);
  const total = pool.reduce((s, p) => s + p.weight, 0);
  if (!total) return prizes.find((p) => p.is_blank);
  let x = r * total;
  for (const p of pool) if ((x -= p.weight) < 0) return p;
  return pool[pool.length - 1];
}

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O/1/I para dictarlo fácil
export function makeCode() {
  const part = () => Array.from({ length: 4 }, () => ALPHA[randomInt(ALPHA.length)]).join('');
  return `PREMIO-${part()}-${part()}`;
}

// Suerte del admin: en qué giro gana seguro. 100%→1º, 80%→2º, 70%→3º… (cada 10% menos, un giro más). 0 = normal.
export function luckToSpins(pct) {
  const p = Math.min(100, Math.round(Number(pct)));
  return p > 0 ? Math.max(1, Math.round((100 - p) / 10)) : null;
}

export function maskUser(s) {
  return s.length >= 6
    ? s.slice(0, 2) + '*'.repeat(s.length - 4) + s.slice(-2)
    : s[0] + '*'.repeat(s.length - 1);
}
