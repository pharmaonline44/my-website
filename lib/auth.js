import crypto from 'crypto';
import { cookies } from 'next/headers';

const SECRET = process.env.SESSION_SECRET || 'dev-secret';
const COOKIE_NAME = 'pm_admin_session';
const MAX_AGE_SEC = 7 * 24 * 60 * 60; // 7 days

function sign(payload) {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
}

export function makeSessionToken() {
  const exp = Date.now() + MAX_AGE_SEC * 1000;
  const payload = `${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (expected.length !== sig.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return false;
  const exp = parseInt(payload, 10);
  if (!Number.isFinite(exp)) return false;
  return Date.now() < exp;
}

export async function isAdminAuthed() {
  const cookieStore = await cookies();
  const c = cookieStore.get(COOKIE_NAME);
  return verifySessionToken(c?.value);
}

export function sessionCookieOptions() {
  return { name: COOKIE_NAME, httpOnly: true, sameSite: 'lax', path: '/', maxAge: MAX_AGE_SEC, secure: true };
}

export const COOKIE = COOKIE_NAME;
