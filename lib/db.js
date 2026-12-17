// Postgres: Neon en Vercel (DATABASE_URL), PGlite en local para probar sin cuenta.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS prizes (
    id SERIAL PRIMARY KEY, name TEXT NOT NULL, image TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL DEFAULT '#ff9f1c', weight INT NOT NULL DEFAULT 1, stock INT,
    active BOOLEAN NOT NULL DEFAULT TRUE, is_blank BOOLEAN NOT NULL DEFAULT FALSE,
    featured BOOLEAN NOT NULL DEFAULT FALSE)`,
  `CREATE TABLE IF NOT EXISTS spins (
    id SERIAL PRIMARY KEY, username TEXT NOT NULL, user_key TEXT NOT NULL, device TEXT, ip_hash TEXT,
    prize_id INT, prize_name TEXT NOT NULL, is_blank BOOLEAN NOT NULL DEFAULT TRUE, code TEXT,
    is_test BOOLEAN NOT NULL DEFAULT FALSE, by_admin BOOLEAN NOT NULL DEFAULT FALSE,
    delivered BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  // Un solo giro real por usuario, garantizado por la base de datos (evita giros dobles simultáneos).
  `CREATE UNIQUE INDEX IF NOT EXISTS spins_one_per_user ON spins(user_key) WHERE NOT is_test AND NOT by_admin`,
  `ALTER TABLE spins ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT ''`,
  // Códigos que pega el admin; cada ganador se lleva uno distinto.
  `CREATE TABLE IF NOT EXISTS prize_codes (
    id SERIAL PRIMARY KEY, prize_id INT NOT NULL, code TEXT NOT NULL, used BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (prize_id, code))`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `INSERT INTO settings (key, value) VALUES ('paused','0'), ('ip_lock','1'),
    ('headline','¡Gira la ruleta y gana premios REALES!'),
    ('admin_infinite','0'), ('admin_luck','0'), ('admin_luck_from','0') ON CONFLICT (key) DO NOTHING`,
];

const SEED = `INSERT INTO prizes (name, color, weight, stock, is_blank, featured) VALUES
  ('¡Inténtalo de nuevo!', '#8d99ae', 10, NULL, TRUE, FALSE),
  ('Peluche sorpresa', '#ff595e', 1, 3, FALSE, TRUE),
  ('400 Robux', '#1982c4', 2, 10, FALSE, FALSE),
  ('Pase VIP', '#8ac926', 3, 20, FALSE, FALSE)`;

async function connect() {
  if (process.env.DATABASE_URL) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    return (text, params) => sql.query(text, params);
  }
  if (process.env.VERCEL) throw new Error('Falta DATABASE_URL: conecta una base Neon en Vercel → Storage.');
  const { PGlite } = await import('@electric-sql/pglite');
  (await import('node:fs')).mkdirSync('./.data', { recursive: true });
  const db = new PGlite('./.data/pglite');
  return async (text, params) => (await db.query(text, params)).rows;
}

async function init() {
  const run = await connect();
  for (const s of SCHEMA) await run(s, []);
  const [{ n }] = await run('SELECT count(*)::int AS n FROM prizes', []);
  if (!n) await run(SEED, []);
  return run;
}

// globalThis: sobrevive a las recargas en modo dev (PGlite no admite dos aperturas).
export async function q(text, params = []) {
  globalThis.__db ??= init().catch((e) => { globalThis.__db = null; throw e; });
  return (await globalThis.__db)(text, params);
}

export async function getSettings() {
  const rows = await q('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
