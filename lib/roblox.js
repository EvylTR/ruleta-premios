// APIs públicas de Roblox (sin clave). Devuelve null si el usuario no existe o está baneado;
// lanza error si Roblox no responde, para no dejar girar sin verificar.
export async function lookupUser(username) {
  const opts = { signal: AbortSignal.timeout(6000), cache: 'no-store' };
  const r = await fetch('https://users.roblox.com/v1/usernames/users', {
    ...opts, method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
  });
  if (!r.ok) throw new Error('roblox ' + r.status);
  const u = (await r.json()).data?.[0];
  if (!u) return null;

  let avatar = '';
  try {
    const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${u.id}&size=150x150&format=Png&isCircular=false`, opts);
    avatar = (await t.json()).data?.[0]?.imageUrl || '';
  } catch {} // sin avatar no pasa nada
  return { id: u.id, name: u.name, displayName: u.displayName, verified: !!u.hasVerifiedBadge, avatar };
}
