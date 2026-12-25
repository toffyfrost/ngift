import { getStore } from '@netlify/blobs';

export const USERS_STORE = 'ngift-users';
export const SESSIONS_STORE = 'ngift-sessions';
export const OTP_STORE = 'ngift-otp';
export const ANALYTICS_STORE = 'ngift-analytics';
export const TICKETS_STORE = 'ngift-tickets';

export const SESSION_COOKIE = 'ngift_session';
export const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'suspended';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  teamName: string;
  role: UserRole;
  status: UserStatus;
}

export interface StoredUser extends SessionUser {
  passwordHash: string;
  salt: string;
  verified: boolean;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  email: string;
  name: string;
  teamName: string;
  role: UserRole;
  createdAt: string;
  expiresAt: string;
}

export function hasEnvAdminList(): boolean {
  return Boolean((process.env.ADMIN_EMAILS || '').trim());
}

export function isEnvAdminEmail(email: string): boolean {
  const raw = process.env.ADMIN_EMAILS || '';
  if (!raw.trim()) return false;
  const list = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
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
    const sessionStore = getStore(SESSIONS_STORE);
    const raw = await sessionStore.get(`session:${token}`, { type: 'text' });
    if (!raw) return null;

    const session = JSON.parse(raw) as SessionRecord;
    if (!session?.id || !session?.email || !session?.expiresAt) return null;

    if (Date.now() > Date.parse(session.expiresAt)) {
      await sessionStore.delete(`session:${token}`).catch(() => {});
      return null;
    }

    // Cross-check latest user record so suspension or role changes take effect immediately
    const usersStore = getStore(USERS_STORE);
    const userRaw = await usersStore.get(`user:${session.email}`, { type: 'text' });
    if (!userRaw) return null;

    const stored = JSON.parse(userRaw) as StoredUser;
    if (stored.status === 'suspended') {
      return null;
    }

    // When ADMIN_EMAILS is configured, strictly restrict admin access to those emails only.
    const effectiveRole: UserRole = hasEnvAdminList()
      ? isEnvAdminEmail(stored.email)
        ? 'admin'
        : 'user'
      : stored.role === 'admin'
        ? 'admin'
        : 'user';

    return {
      id: stored.id,
      email: stored.email,
      name: stored.name,
      teamName: stored.teamName,
      role: effectiveRole,
      status: stored.status || 'active',
    };
  } catch {
    return null;
  }
}

export async function recordAnalyticsEvent(
  event: 'card_created' | 'card_viewed',
  occasion?: string,
): Promise<void> {
  try {
    const store = getStore(ANALYTICS_STORE);
    const dayKey = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

    // Update daily counter
    const rawDay = await store.get(`day:${dayKey}`, { type: 'text' });
    const dayData = rawDay
      ? (JSON.parse(rawDay) as { date: string; cardsCreated: number; cardViews: number })
      : { date: dayKey, cardsCreated: 0, cardViews: 0 };

    if (event === 'card_created') dayData.cardsCreated += 1;
    if (event === 'card_viewed') dayData.cardViews += 1;
    await store.set(`day:${dayKey}`, JSON.stringify(dayData));

    // Update totals & occasion breakdown
    const rawSum = await store.get('summary', { type: 'text' });
    const sum = rawSum
      ? (JSON.parse(rawSum) as {
          totalCards: number;
          totalViews: number;
          occasions: Record<string, number>;
        })
      : {
          totalCards: 0,
          totalViews: 0,
          occasions: { newyear2027: 0, christmas: 0, cny: 0, thankyou: 0, birthday: 0 },
        };

    if (event === 'card_created') {
      sum.totalCards += 1;
      if (occasion && typeof occasion === 'string') {
        sum.occasions[occasion] = (sum.occasions[occasion] || 0) + 1;
      }
    }
    if (event === 'card_viewed') {
      sum.totalViews += 1;
    }
    await store.set('summary', JSON.stringify(sum));
  } catch {
    // Non-blocking analytics
  }
}
