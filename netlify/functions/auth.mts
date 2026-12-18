import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import {
  buildSessionCookie,
  getAuthenticatedUser,
  parseCookieToken,
  SESSION_TTL_SEC,
  SESSIONS_STORE,
  USERS_STORE,
  type SessionRecord,
  type SessionUser,
} from './_session';

interface StoredUser extends SessionUser {
  passwordHash: string;
  salt: string;
  createdAt: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

async function createSession(user: SessionUser, req: Request): Promise<string> {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  const record: SessionRecord = {
    ...user,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_SEC * 1000).toISOString(),
  };
  const sessionStore = getStore(SESSIONS_STORE);
  await sessionStore.set(`session:${token}`, JSON.stringify(record));
  return buildSessionCookie(token, req, SESSION_TTL_SEC);
}

export default async (req: Request): Promise<Response> => {
  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    if (req.method === 'GET') {
      const user = await getAuthenticatedUser(req);
      return new Response(
        JSON.stringify({ authenticated: Boolean(user), user }),
        { status: 200, headers: baseHeaders },
      );
    }

    if (req.method === 'POST') {
      const body = (await req.json().catch(() => null)) as {
        action?: string;
        email?: string;
        password?: string;
        name?: string;
        teamName?: string;
      } | null;

      const action = body?.action || '';

      if (action === 'logout') {
        const token = parseCookieToken(req);
        if (token) {
          const sessionStore = getStore(SESSIONS_STORE);
          await sessionStore.delete(`session:${token}`).catch(() => {});
        }
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: {
            ...baseHeaders,
            'Set-Cookie': buildSessionCookie('', req, 0),
          },
        });
      }

      const email = (body?.email || '').trim().toLowerCase();
      const password = typeof body?.password === 'string' ? body.password : '';

      if (!EMAIL_PATTERN.test(email)) {
        return new Response(JSON.stringify({ error: 'Invalid email format', code: 'INVALID_EMAIL' }), {
          status: 400,
          headers: baseHeaders,
        });
      }

      const usersStore = getStore(USERS_STORE);

      if (action === 'register') {
        const name = (body?.name || '').trim().slice(0, 60);
        const teamName = (body?.teamName || '').trim().slice(0, 80);

        if (!name || !teamName) {
          return new Response(
            JSON.stringify({ error: 'Name and team name are required', code: 'MISSING_FIELDS' }),
            { status: 400, headers: baseHeaders },
          );
        }
        if (password.length < 8 || password.length > 128) {
          return new Response(
            JSON.stringify({ error: 'Password must be at least 8 characters', code: 'WEAK_PASSWORD' }),
            { status: 400, headers: baseHeaders },
          );
        }

        const existing = await usersStore.get(`user:${email}`, { type: 'text' });
        if (existing) {
          return new Response(
            JSON.stringify({ error: 'Email already registered', code: 'EMAIL_EXISTS' }),
            { status: 409, headers: baseHeaders },
          );
        }

        const salt = randomBytes(16).toString('hex');
        const user: StoredUser = {
          id: `u_${randomBytes(12).toString('hex')}`,
          email,
          name,
          teamName,
          salt,
          passwordHash: hashPassword(password, salt),
          createdAt: new Date().toISOString(),
        };

        await usersStore.set(`user:${email}`, JSON.stringify(user));

        const publicUser: SessionUser = {
          id: user.id,
          email: user.email,
          name: user.name,
          teamName: user.teamName,
        };
        const cookie = await createSession(publicUser, req);

        return new Response(JSON.stringify({ authenticated: true, user: publicUser }), {
          status: 201,
          headers: { ...baseHeaders, 'Set-Cookie': cookie },
        });
      }

      if (action === 'login') {
        const raw = await usersStore.get(`user:${email}`, { type: 'text' });
        if (!raw) {
          return new Response(
            JSON.stringify({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }),
            { status: 401, headers: baseHeaders },
          );
        }

        const stored = JSON.parse(raw) as StoredUser;
        if (!verifyPassword(password, stored.salt, stored.passwordHash)) {
          return new Response(
            JSON.stringify({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }),
            { status: 401, headers: baseHeaders },
          );
        }

        const publicUser: SessionUser = {
          id: stored.id,
          email: stored.email,
          name: stored.name,
          teamName: stored.teamName,
        };
        const cookie = await createSession(publicUser, req);

        return new Response(JSON.stringify({ authenticated: true, user: publicUser }), {
          status: 200,
          headers: { ...baseHeaders, 'Set-Cookie': cookie },
        });
      }

      return new Response(JSON.stringify({ error: 'Unknown action' }), {
        status: 400,
        headers: baseHeaders,
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: baseHeaders,
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Authentication service unavailable' }), {
      status: 500,
      headers: baseHeaders,
    });
  }
};

export const config: Config = {
  path: '/api/auth',
};
