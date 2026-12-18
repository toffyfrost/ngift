import { getStore } from '@netlify/blobs';

export const USERS_STORE = 'ngift-users';
export const SESSIONS_STORE = 'ngift-sessions';
export const SESSION_COOKIE = 'ngift_session';
export const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  teamName: string;
}

export interface SessionRecord extends SessionUser {
  createdAt: string;
  expiresAt: string;
}

export function parseCookieToken(req: Request): string | null {
  const cookieHeader = req.headers.get('cookie') || '';
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === SESSION_COOKIE) {
      const val = decodeURIComponent(rest.join('=').trim());
      if (/^[a-f0-9]{64}$/.test(val)) return val;
    }
  }
  return null;
}

export function buildSessionCookie(token: string, req: Request, maxAge = SESSION_TTL_SEC): string {
  const isHttps = req.url.startsWith('https://');
  const attrs = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export async function getAuthenticatedUser(req: Request): Promise<SessionUser | null> {
  const token = parseCookieToken(req);
  if (!token) return null;

  try {
    const store = getStore(SESSIONS_STORE);
    const raw = await store.get(`session:${token}`, { type: 'text' });
    if (!raw) return null;

    const session = JSON.parse(raw) as SessionRecord;
    if (!session?.id || !session?.expiresAt) return null;

    if (Date.now() > Date.parse(session.expiresAt)) {
      await store.delete(`session:${token}`).catch(() => {});
      return null;
    }

    return {
      id: session.id,
      email: session.email,
      name: session.name,
      teamName: session.teamName,
    };
  } catch {
    return null;
  }
}
