import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const PW = () => process.env.ADMIN_PASSWORD || '';
const token = () => createHmac('sha256', PW()).update('admin-v1').digest('hex');
const eq = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const passwordOk = (p) => !!PW() && typeof p === 'string' && eq(createHash('sha256').update(p).digest('hex'), createHash('sha256').update(PW()).digest('hex'));

export async function isAdmin() {
  const c = (await cookies()).get('adm')?.value;
  return !!PW() && !!c && eq(c, token());
}

export async function setAdminCookie(on) {
  const jar = await cookies();
  if (on) jar.set('adm', token(), { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 7 });
  else jar.delete('adm');
}

export function ipHash(req) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  return createHash('sha256').update(ip + PW()).digest('hex').slice(0, 32);
}
